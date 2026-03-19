"""
Inventory Management API Routes

Endpoints:
  GET  /inventory          - Get all inventory
  GET  /inventory/{order_id} - Get specific order inventory
  POST /inventory/status   - Analyze inventory status
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any
import pandas as pd
import sys
import os

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.helpers import load_data, calculate_inventory_status

router = APIRouter(prefix="/inventory", tags=["Inventory"])


class InventoryQuery(BaseModel):
    """Request model for inventory status query"""
    current_stock: int
    reorder_level: int
    predicted_demand: int


class InventoryResponse(BaseModel):
    """Response model for inventory"""
    order_id: int
    part_name: str
    warehouse: str
    current_stock: int
    reorder_level: int
    predicted_demand: int
    status: str
    suggested_reorder_qty: int
    urgency: str
    stock_coverage_days: float


@router.get("/", response_model=List[Dict[str, Any]])
def get_all_inventory():
    """
    Get complete inventory data for all orders

    Returns:
        List of inventory items with status analysis
    """
    try:
        print("🔍 Attempting to load data...")
        df = load_data()
        print(f"✅ Data loaded: {len(df)} rows")

        result = []
        for _, row in df.iterrows():
            status_info = calculate_inventory_status(
                row['Current_Stock'],
                row['Reorder_Level'],
                row['Predicted_Demand']
            )

            item = {
                'order_id': int(row['Order_ID']),
                'part_name': row['Part_Name'],
                'warehouse': row['Warehouse'],
                'plant_location': row['Plant_Location'],
                'destination_dealer': row['Destination_Dealer'],
                'current_stock': int(row['Current_Stock']),
                'reorder_level': int(row['Reorder_Level']),
                'predicted_demand': int(row['Predicted_Demand']),
                'lead_time_days': int(row['Lead_Time_days']),
                'transport_mode': row['Transport_Mode'],
                'status': status_info['status'],
                'suggested_reorder_qty': status_info['suggested_reorder_qty'],
                'urgency': status_info['urgency'],
                'stock_coverage_days': round(status_info['stock_coverage_days'], 2)
            }
            result.append(item)

        print(f"✅ Returning {len(result)} items")
        return result

    except Exception as e:
        print(f"❌ Error in get_all_inventory: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error loading inventory: {str(e)}")


@router.get("/{order_id}", response_model=Dict[str, Any])
def get_inventory_by_order(order_id: int):
    """
    Get inventory for specific order

    Args:
        order_id: Order ID to retrieve

    Returns:
        Detailed inventory information for the order
    """
    try:
        df = load_data()
        order = df[df['Order_ID'] == order_id]

        if order.empty:
            raise HTTPException(status_code=404, detail=f"Order {order_id} not found")

        row = order.iloc[0]

        status_info = calculate_inventory_status(
            row['Current_Stock'],
            row['Reorder_Level'],
            row['Predicted_Demand']
        )

        result = {
            'order_id': int(row['Order_ID']),
            'part_name': row['Part_Name'],
            'warehouse': row['Warehouse'],
            'plant_location': row['Plant_Location'],
            'destination_dealer': row['Destination_Dealer'],
            'distance_km': int(row['Distance_km']),
            'transport_mode': row['Transport_Mode'],
            'current_stock': int(row['Current_Stock']),
            'reorder_level': int(row['Reorder_Level']),
            'predicted_demand': int(row['Predicted_Demand']),
            'lead_time_days': int(row['Lead_Time_days']),
            'supplier': row['Supplier'],
            'status': status_info['status'],
            'suggested_reorder_qty': status_info['suggested_reorder_qty'],
            'urgency': status_info['urgency'],
            'stock_coverage_days': round(status_info['stock_coverage_days'], 2),
            'status_breakdown': status_info
        }

        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving order: {str(e)}")


@router.post("/status", response_model=Dict[str, Any])
def analyze_inventory_status(query: InventoryQuery):
    """
    Analyze inventory status for given parameters

    Args:
        query: InventoryQuery with current_stock, reorder_level, predicted_demand

    Returns:
        Status analysis with recommendations
    """
    try:
        status_info = calculate_inventory_status(
            query.current_stock,
            query.reorder_level,
            query.predicted_demand
        )

        return {
            'status': status_info['status'],
            'urgency': status_info['urgency'],
            'suggested_reorder_qty': status_info['suggested_reorder_qty'],
            'stock_coverage_days': round(status_info['stock_coverage_days'], 2),
            'message': get_status_message(status_info['status'])
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error analyzing status: {str(e)}")


@router.get("/alerts/shortages", response_model=List[Dict[str, Any]])
def get_shortage_alerts():
    """
    Get all inventory items with shortage alerts

    Returns:
        List of items in shortage
    """
    try:
        df = load_data()
        shortage_items = []

        for _, row in df.iterrows():
            status_info = calculate_inventory_status(
                row['Current_Stock'],
                row['Reorder_Level'],
                row['Predicted_Demand']
            )

            if status_info['status'] == 'Shortage':
                shortage_items.append({
                    'order_id': int(row['Order_ID']),
                    'part_name': row['Part_Name'],
                    'warehouse': row['Warehouse'],
                    'current_stock': int(row['Current_Stock']),
                    'predicted_demand': int(row['Predicted_Demand']),
                    'suggested_reorder': status_info['suggested_reorder_qty'],
                    'urgency': status_info['urgency']
                })

        return shortage_items

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching alerts: {str(e)}")


@router.get("/alerts/overstock", response_model=List[Dict[str, Any]])
def get_overstock_alerts():
    """
    Get all inventory items with overstock alerts

    Returns:
        List of items in overstock
    """
    try:
        df = load_data()
        overstock_items = []

        for _, row in df.iterrows():
            status_info = calculate_inventory_status(
                row['Current_Stock'],
                row['Reorder_Level'],
                row['Predicted_Demand']
            )

            if status_info['status'] == 'Overstock':
                overstock_items.append({
                    'order_id': int(row['Order_ID']),
                    'part_name': row['Part_Name'],
                    'warehouse': row['Warehouse'],
                    'current_stock': int(row['Current_Stock']),
                    'reorder_level': int(row['Reorder_Level']),
                    'excess_stock': int(row['Current_Stock'] - row['Reorder_Level'])
                })

        return overstock_items

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching overstock: {str(e)}")


def get_status_message(status: str) -> str:
    """Get user-friendly message for status"""
    messages = {
        'Shortage': '⚠️ Urgent: Stock below safety threshold. Reorder immediately!',
        'Overstock': '📦 Overstock detected. Hold purchases and reduce stock.',
        'Optimal': '✅ Stock level is optimal. No action needed.'
    }
    return messages.get(status, 'Unknown status')
