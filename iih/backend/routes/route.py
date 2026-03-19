"""
Route Optimization API Routes

Endpoints:
  GET  /route/optimal/{order_id}  - Get optimal route for order
  POST /route/optimize            - Find optimal warehouse and route
  GET  /route/warehouse/{dealer}  - Get best warehouse for dealer
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, List, Any
import os
import sys

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.helpers import (
    load_data, find_nearest_warehouse, calculate_distance,
    calculate_inventory_status
)
from config import WAREHOUSE_LOCATIONS, DEALER_LOCATIONS

router = APIRouter(prefix="/route", tags=["Route Optimization"])


class RouteOptimizationRequest(BaseModel):
    """Request model for route optimization"""
    destination_dealer: str
    required_quantity: int


@router.get("/optimal/{order_id}", response_model=Dict[str, Any])
def get_optimal_route(order_id: int):
    """
    Get optimal route and warehouse for an order

    Args:
        order_id: Order ID

    Returns:
        Optimized route with warehouse selection
    """
    try:
        df = load_data()
        order = df[df['Order_ID'] == order_id]

        if order.empty:
            raise HTTPException(status_code=404, detail=f"Order {order_id} not found")

        row = order.iloc[0]
        destination = row['Destination_Dealer']
        required_qty = row['Predicted_Demand']

        # Find available warehouses with sufficient stock
        available_warehouses = []
        for warehouse_name in WAREHOUSE_LOCATIONS.keys():
            warehouse_orders = df[df['Warehouse'] == warehouse_name]
            total_stock = warehouse_orders['Current_Stock'].sum()

            if total_stock >= required_qty:
                available_warehouses.append({
                    'warehouse': warehouse_name,
                    'available_stock': int(total_stock),
                    'required_quantity': int(required_qty)
                })

        if not available_warehouses:
            raise HTTPException(
                status_code=400,
                detail=f"No warehouse has sufficient stock for {required_qty} units"
            )

        # Find nearest warehouse
        best_warehouse = find_nearest_warehouse(destination, available_warehouses)

        if not best_warehouse:
            raise HTTPException(status_code=400, detail="Could not find optimal warehouse")

        # Calculate route details
        route_distance = best_warehouse['distance_to_dealer']
        estimated_transit_time = calculate_transit_time(route_distance, row['Transport_Mode'])

        return {
            'order_id': int(row['Order_ID']),
            'part_name': row['Part_Name'],
            'destination_dealer': destination,
            'required_quantity': int(required_qty),
            'selected_warehouse': best_warehouse['warehouse'],
            'available_stock': best_warehouse['available_stock'],
            'route': {
                'from': best_warehouse['warehouse'],
                'to': destination,
                'distance_km': best_warehouse['distance_to_dealer'],
                'transport_mode': row['Transport_Mode'],
                'estimated_transit_hours': round(estimated_transit_time, 1)
            },
            'optimization_score': calculate_route_score(
                best_warehouse['distance_to_dealer'],
                best_warehouse['available_stock'],
                required_qty
            ),
            'recommendation': '✅ Optimal route selected based on distance and stock availability'
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error optimizing route: {str(e)}")


@router.post("/optimize", response_model=Dict[str, Any])
def optimize_route(request: RouteOptimizationRequest):
    """
    Optimize route for a specific destination and order quantity

    Args:
        request: Route optimization parameters

    Returns:
        Optimized warehouse and route recommendation
    """
    try:
        if request.destination_dealer not in DEALER_LOCATIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Dealer '{request.destination_dealer}' not found. Available: {list(DEALER_LOCATIONS.keys())}"
            )

        df = load_data()

        # Find available warehouses
        available_warehouses = []
        for warehouse_name in WAREHOUSE_LOCATIONS.keys():
            warehouse_orders = df[df['Warehouse'] == warehouse_name]
            total_stock = warehouse_orders['Current_Stock'].sum()

            if total_stock >= request.required_quantity:
                available_warehouses.append({
                    'warehouse': warehouse_name,
                    'available_stock': int(total_stock),
                    'required_quantity': int(request.required_quantity)
                })

        if not available_warehouses:
            return {
                'status': 'No inventory available',
                'destination': request.destination_dealer,
                'required_quantity': request.required_quantity,
                'available_warehouses': [],
                'recommendation': '⚠️ Insufficient stock across all warehouses'
            }

        # Find nearest warehouse
        best_warehouse = find_nearest_warehouse(request.destination_dealer, available_warehouses)

        # Get typical transport mode from data
        sample_transport = df.iloc[0]['Transport_Mode']

        route_distance = best_warehouse['distance_to_dealer']
        transit_time = calculate_transit_time(route_distance, sample_transport)

        return {
            'status': 'Optimized',
            'destination': request.destination_dealer,
            'required_quantity': request.required_quantity,
            'recommended_warehouse': best_warehouse['warehouse'],
            'available_stock': best_warehouse['available_stock'],
            'route': {
                'from': best_warehouse['warehouse'],
                'to': request.destination_dealer,
                'distance_km': best_warehouse['distance_to_dealer'],
                'transport_mode': sample_transport,
                'estimated_transit_hours': round(transit_time, 1)
            },
            'alternative_warehouses': [w for w in available_warehouses if w['warehouse'] != best_warehouse['warehouse']],
            'optimization_metrics': {
                'distance_optimized': True,
                'stock_availability': True,
                'score': round(calculate_route_score(route_distance, best_warehouse['available_stock'], request.required_quantity), 2)
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error optimizing route: {str(e)}")


@router.get("/warehouse/{dealer}", response_model=Dict[str, Any])
def get_best_warehouse_for_dealer(dealer: str):
    """
    Get best warehouse for a dealer based on distance

    Args:
        dealer: Dealer name

    Returns:
        Nearest warehouse with details
    """
    try:
        if dealer not in DEALER_LOCATIONS:
            raise HTTPException(
                status_code=404,
                detail=f"Dealer '{dealer}' not found. Available: {list(DEALER_LOCATIONS.keys())}"
            )

        dealer_loc = DEALER_LOCATIONS[dealer]

        # Calculate distance to all warehouses
        warehouse_distances = []
        for wh_name, wh_loc in WAREHOUSE_LOCATIONS.items():
            distance = calculate_distance(wh_loc, dealer_loc)
            warehouse_distances.append({
                'warehouse': wh_name,
                'distance_km': distance,
                'location': {
                    'latitude': wh_loc[0],
                    'longitude': wh_loc[1]
                }
            })

        # Sort by distance
        warehouse_distances.sort(key=lambda x: x['distance_km'])

        return {
            'dealer': dealer,
            'location': {
                'latitude': dealer_loc[0],
                'longitude': dealer_loc[1]
            },
            'nearest_warehouse': warehouse_distances[0],
            'all_warehouses_ranked': warehouse_distances
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error finding warehouse: {str(e)}")


@router.get("/all-warehouses", response_model=Dict[str, Any])
def get_all_warehouses():
    """Get all warehouse locations and stock information"""
    try:
        df = load_data()
        warehouses = []

        for wh_name, wh_loc in WAREHOUSE_LOCATIONS.items():
            warehouse_stock = df[df['Warehouse'] == wh_name]
            total_stock = warehouse_stock['Current_Stock'].sum()
            num_items = len(warehouse_stock)

            warehouses.append({
                'name': wh_name,
                'location': {
                    'latitude': wh_loc[0],
                    'longitude': wh_loc[1]
                },
                'total_stock': int(total_stock),
                'number_of_items': int(num_items),
                'capacity_utilization': round((total_stock / 1000) * 100, 2)  # Assuming 1000 unit capacity
            })

        return {
            'total_warehouses': len(warehouses),
            'warehouses': warehouses,
            'total_network_stock': sum(w['total_stock'] for w in warehouses)
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching warehouses: {str(e)}")


def calculate_transit_time(distance_km: float, transport_mode: str) -> float:
    """
    Calculate estimated transit time based on distance and transport mode

    Args:
        distance_km: Distance in kilometers
        transport_mode: Type of transport (Truck, Van, etc.)

    Returns:
        Estimated transit time in hours
    """
    # Speed in km/h for different transport modes
    speeds = {
        'Truck': 60,   # km/h
        'Van': 50,
        'Rail': 80,
        'Ship': 20
    }

    speed = speeds.get(transport_mode, 60)
    transit_time = distance_km / speed

    # Add buffer time (loading, unloading, delays)
    buffer_hours = 2
    return transit_time + buffer_hours


def calculate_route_score(distance: float, available_stock: int, required_qty: int) -> float:
    """
    Calculate optimization score (0-100)

    Args:
        distance: Distance in km
        available_stock: Available stock in warehouse
        required_qty: Required quantity

    Returns:
        Score from 0-100 (higher is better)
    """
    # Distance score: closer is better (max score at <200km)
    distance_score = max(0, 100 - (distance * 0.15))

    # Stock availability score: higher stock is better
    stock_ratio = min(available_stock / required_qty, 2.0)  # Cap at 2x
    stock_score = (stock_ratio / 2.0) * 100

    # Combined score (weighted average)
    final_score = (distance_score * 0.6) + (stock_score * 0.4)

    return min(100, max(0, final_score))
