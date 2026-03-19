"""Configuration settings for TN SmartLogix"""

# Server configuration
HOST = "127.0.0.1"
PORT = 8000
DEBUG = True

# Data paths
DATA_PATH = "data/sample_data.csv"
MODEL_PATH = "models/delay_model.pkl"

# Inventory thresholds
SHORTAGE_THRESHOLD = 0.7  # If Current_Stock < 70% of Reorder_Level
OVERSTOCK_THRESHOLD = 1.5  # If Current_Stock > 150% of Reorder_Level

# Route optimization settings
DISTANCE_WEIGHT = 0.6
TRAFFIC_WEIGHT = 0.4

# Warehouse locations (latitude, longitude - approximate)
WAREHOUSE_LOCATIONS = {
    "WH_Chennai": (13.0827, 80.2707),
    "WH_Hosur": (12.7408, 77.8333),
    "WH_Bangalore": (12.9716, 77.5946),
    "WH_Ennore": (13.2242, 80.3164),
}

# Dealer locations (approximate)
DEALER_LOCATIONS = {
    "Dealer_Coimbatore": (11.0026, 76.6755),
    "Dealer_Madurai": (9.9252, 78.1198),
    "Dealer_Salem": (11.6643, 78.1460),
    "Dealer_Bangalore": (12.9716, 77.5946),
    "Dealer_Trichy": (10.7905, 78.7047),
    "Dealer_Erode": (11.3410, 77.7172),
    "Dealer_Pondicherry": (12.0084, 79.8498),
    "Dealer_Mysore": (12.2958, 76.6394),
}
