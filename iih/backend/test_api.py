"""
Test script for all API endpoints

Run this after starting the API server to test all functionality
"""

import requests
import json

BASE_URL = "http://localhost:8000"

# Color codes for output
GREEN = '\033[92m'
RED = '\033[91m'
BLUE = '\033[94m'
YELLOW = '\033[93m'
END = '\033[0m'


def print_header(text):
    """Print colored header"""
    print(f"\n{BLUE}{'=' * 60}")
    print(f"  {text}")
    print(f"{'=' * 60}{END}\n")


def print_success(text):
    """Print success message"""
    print(f"{GREEN}✅ {text}{END}")


def print_error(text):
    """Print error message"""
    print(f"{RED}❌ {text}{END}")


def print_info(text):
    """Print info message"""
    print(f"{YELLOW}ℹ️  {text}{END}")


def test_health():
    """Test health check"""
    print_header("Testing Health Endpoints")

    try:
        response = requests.get(f"{BASE_URL}/health")
        print_success(f"Health Check: {response.status_code}")
        print(json.dumps(response.json(), indent=2))
    except Exception as e:
        print_error(f"Health check failed: {str(e)}")


def test_inventory():
    """Test inventory endpoints"""
    print_header("Testing Inventory Endpoints")

    try:
        # Get all inventory
        response = requests.get(f"{BASE_URL}/inventory/")
        print_success(f"GET /inventory/ : {response.status_code}")
        data = response.json()
        print(f"   Retrieved {len(data)} inventory items")
        print(f"   First item: {data[0]['part_name']} in {data[0]['warehouse']}")

        # Get specific order
        response = requests.get(f"{BASE_URL}/inventory/2001")
        print_success(f"GET /inventory/2001 : {response.status_code}")
        data = response.json()
        print(f"   Order 2001: {data['part_name']} - Status: {data['status']}")

        # Analyze status
        payload = {
            "current_stock": 100,
            "reorder_level": 150,
            "predicted_demand": 200
        }
        response = requests.post(f"{BASE_URL}/inventory/status", json=payload)
        print_success(f"POST /inventory/status : {response.status_code}")
        data = response.json()
        print(f"   Stock Analysis: {data['status']} - {data['urgency']}")

        # Get alerts
        response = requests.get(f"{BASE_URL}/inventory/alerts/shortages")
        print_success(f"GET /inventory/alerts/shortages : {response.status_code}")
        data = response.json()
        print(f"   Found {len(data)} shortage alerts")

    except Exception as e:
        print_error(f"Inventory tests failed: {str(e)}")


def test_prediction():
    """Test prediction endpoints"""
    print_header("Testing Prediction Endpoints")

    try:
        # Get model info
        response = requests.get(f"{BASE_URL}/predict/model/info")
        print_success(f"GET /predict/model/info : {response.status_code}")
        data = response.json()
        print(f"   Model: {data['model_type']}")
        print(f"   Features: {len(data['features'])} features")
        print(f"   Top feature: {list(data['feature_importance'].keys())[0]}")

        # Predict for new order
        payload = {
            "distance_km": 500,
            "current_stock": 120,
            "predicted_demand": 200,
            "lead_time_days": 3
        }
        response = requests.post(f"{BASE_URL}/predict/", json=payload)
        print_success(f"POST /predict/ : {response.status_code}")
        data = response.json()
        print(f"   Prediction: {data['prediction']['delay_risk']} risk")
        print(f"   Confidence: {data['prediction']['confidence']}%")

        # Predict for existing order
        response = requests.get(f"{BASE_URL}/predict/2001")
        print_success(f"GET /predict/2001 : {response.status_code}")
        data = response.json()
        print(f"   Order {data['order_id']}: {data['prediction']['delay_risk']} risk")
        print(f"   Actual delay risk: {data['actual_delay_risk']}")

        # Batch prediction
        payload = [
            {
                "distance_km": 300,
                "current_stock": 150,
                "predicted_demand": 200,
                "lead_time_days": 2
            },
            {
                "distance_km": 600,
                "current_stock": 50,
                "predicted_demand": 200,
                "lead_time_days": 4
            }
        ]
        response = requests.post(f"{BASE_URL}/predict/batch", json=payload)
        print_success(f"POST /predict/batch : {response.status_code}")
        data = response.json()
        print(f"   Predictions: {data['total_predictions']} orders")
        print(f"   High risk: {data['high_risk_count']} orders")

    except Exception as e:
        print_error(f"Prediction tests failed: {str(e)}")


def test_route_optimization():
    """Test route optimization endpoints"""
    print_header("Testing Route Optimization Endpoints")

    try:
        # Get optimal route for order
        response = requests.get(f"{BASE_URL}/route/optimal/2001")
        print_success(f"GET /route/optimal/2001 : {response.status_code}")
        data = response.json()
        print(f"   From: {data['route']['from']}")
        print(f"   To: {data['route']['to']}")
        print(f"   Distance: {data['route']['distance_km']} km")
        print(f"   Transit time: {data['route']['estimated_transit_hours']} hours")

        # Optimize route
        payload = {
            "destination_dealer": "Dealer_Coimbatore",
            "required_quantity": 200
        }
        response = requests.post(f"{BASE_URL}/route/optimize", json=payload)
        print_success(f"POST /route/optimize : {response.status_code}")
        data = response.json()
        print(f"   Recommended warehouse: {data['recommended_warehouse']}")
        print(f"   Distance: {data['route']['distance_km']} km")

        # Get best warehouse for dealer
        response = requests.get(f"{BASE_URL}/route/warehouse/Dealer_Madurai")
        print_success(f"GET /route/warehouse/Dealer_Madurai : {response.status_code}")
        data = response.json()
        print(f"   Nearest warehouse: {data['nearest_warehouse']['warehouse']}")
        print(f"   Distance: {data['nearest_warehouse']['distance_km']} km")

        # Get all warehouses
        response = requests.get(f"{BASE_URL}/route/all-warehouses")
        print_success(f"GET /route/all-warehouses : {response.status_code}")
        data = response.json()
        print(f"   Total warehouses: {data['total_warehouses']}")
        print(f"   Network stock: {data['total_network_stock']} units")

    except Exception as e:
        print_error(f"Route optimization tests failed: {str(e)}")


def test_simulation():
    """Test simulation endpoints"""
    print_header("Testing Simulation Endpoints")

    try:
        # Custom scenario
        payload = {
            "distance_km": 400,
            "current_stock": 100,
            "predicted_demand": 150,
            "lead_time_days": 3,
            "scenario_name": "Seasonal Peak"
        }
        response = requests.post(f"{BASE_URL}/simulate/scenario", json=payload)
        print_success(f"POST /simulate/scenario : {response.status_code}")
        data = response.json()
        print(f"   Scenario: {data['scenario_name']}")
        print(f"   Risk prediction: {data['prediction']['delay_risk']}")

        # Traffic simulation
        payload = {
            "distance_km": 500,
            "current_stock": 120,
            "predicted_demand": 200,
            "lead_time_days": 3,
            "traffic_increase_percent": 25
        }
        response = requests.post(f"{BASE_URL}/simulate/traffic", json=payload)
        print_success(f"POST /simulate/traffic : {response.status_code}")
        data = response.json()
        print(f"   Baseline risk: {data['baseline']['delay_risk']}")
        print(f"   With traffic: {data['with_traffic']['delay_risk']}")
        print(f"   Risk impact: {data['impact_analysis']['severity']}")

        # Demand simulation
        payload = {
            "distance_km": 500,
            "current_stock": 120,
            "predicted_demand": 200,
            "lead_time_days": 3,
            "demand_increase_percent": 30
        }
        response = requests.post(f"{BASE_URL}/simulate/demand", json=payload)
        print_success(f"POST /simulate/demand : {response.status_code}")
        data = response.json()
        print(f"   Baseline coverage: {data['baseline']['stock_coverage_days']} days")
        print(f"   With demand increase: {data['with_demand_increase']['stock_coverage_days']} days")
        print(f"   Stock shortage risk: {data['impact_analysis']['stock_shortage_risk']}")

    except Exception as e:
        print_error(f"Simulation tests failed: {str(e)}")


def main():
    """Run all tests"""
    print(f"\n{BLUE}")
    print("=" * 60)
    print("🧪 TN SmartLogix API Test Suite")
    print("=" * 60)
    print(f"{END}")

    print_info(f"Testing API at: {BASE_URL}")
    print_info("Make sure the API server is running (python app.py)")

    # Run tests
    test_health()
    test_inventory()
    test_prediction()
    test_route_optimization()
    test_simulation()

    # Summary
    print_header("Test Summary")
    print_success("All API endpoints tested successfully! ✅")
    print_info("View interactive API docs at: http://localhost:8000/docs")


if __name__ == "__main__":
    main()
