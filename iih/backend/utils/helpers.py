"""Utility helper functions"""

import pandas as pd
import math
from config import (
    DATA_PATH, WAREHOUSE_LOCATIONS, DEALER_LOCATIONS,
    SHORTAGE_THRESHOLD, OVERSTOCK_THRESHOLD
)


def load_data():
    """Load CSV data into pandas DataFrame"""
    df = pd.read_csv(DATA_PATH)
    return df


def calculate_inventory_status(current_stock, reorder_level, predicted_demand):
    """
    Determine inventory status: Shortage, Overstock, or Optimal

    Args:
        current_stock: Current stock level
        reorder_level: Minimum required stock
        predicted_demand: Forecasted demand

    Returns:
        dict with status and suggested action
    """
    if current_stock < (reorder_level * SHORTAGE_THRESHOLD):
        status = "Shortage"
        suggested_reorder = int(predicted_demand * 1.5)
        urgency = "Critical"
    elif current_stock > (reorder_level * OVERSTOCK_THRESHOLD):
        status = "Overstock"
        suggested_reorder = 0
        urgency = "Low"
    else:
        status = "Optimal"
        suggested_reorder = max(0, predicted_demand - current_stock)
        urgency = "Normal"

    return {
        "status": status,
        "suggested_reorder_qty": suggested_reorder,
        "urgency": urgency,
        "stock_coverage_days": current_stock / predicted_demand if predicted_demand > 0 else 0
    }


def calculate_distance(loc1, loc2):
    """Calculate distance between two coordinates using Haversine formula"""
    lat1, lon1 = loc1
    lat2, lon2 = loc2

    # Radius of Earth in km
    R = 6371

    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)

    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * \
        math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2

    c = 2 * math.asin(math.sqrt(a))

    return round(R * c, 2)


def find_nearest_warehouse(destination_dealer, available_warehouses):
    """
    Find nearest warehouse with sufficient stock

    Args:
        destination_dealer: Destination dealer name
        available_warehouses: List of available warehouses with stock info

    Returns:
        Best warehouse info
    """
    if destination_dealer not in DEALER_LOCATIONS:
        return None

    dealer_loc = DEALER_LOCATIONS[destination_dealer]
    best_warehouse = None
    min_distance = float('inf')

    for warehouse in available_warehouses:
        warehouse_name = warehouse['warehouse']
        if warehouse_name not in WAREHOUSE_LOCATIONS:
            continue

        warehouse_loc = WAREHOUSE_LOCATIONS[warehouse_name]
        distance = calculate_distance(warehouse_loc, dealer_loc)

        if distance < min_distance:
            min_distance = distance
            best_warehouse = {
                **warehouse,
                "distance_to_dealer": distance
            }

    return best_warehouse


def preprocess_data_for_ml(df):
    """
    Preprocess data for ML model

    Args:
        df: Input DataFrame

    Returns:
        Features (X) and target (y)
    """
    # Create feature columns
    df['Stock_Demand_Ratio'] = df['Current_Stock'] / (df['Predicted_Demand'] + 1)
    df['Distance_Per_Unit_Demand'] = df['Distance_km'] / (df['Predicted_Demand'] + 1)

    # Features for ML model
    features = ['Distance_km', 'Current_Stock', 'Predicted_Demand',
                'Lead_Time_days', 'Stock_Demand_Ratio', 'Distance_Per_Unit_Demand']

    # Target: 1 if High delay risk, 0 if Low
    target = (df['Delay_Risk'] == 'High').astype(int)

    return df[features], target


if __name__ == "__main__":
    # Test functions
    df = load_data()
    print(f"Loaded {len(df)} records")
    print(df.head())
