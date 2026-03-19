"""
Integration Tests - End-to-End Testing of All Features

Run this after both backend and frontend are running:
    python integration_tests.py
"""

import requests
import json
from datetime import datetime
import time

BASE_URL = "http://localhost:8000"

# Color codes
GREEN = '\033[92m'
RED = '\033[91m'
BLUE = '\033[94m'
YELLOW = '\033[93m'
END = '\033[0m'

# Test counters
passed = 0
failed = 0


def print_header(text):
    """Print section header"""
    print(f"\n{BLUE}{'=' * 70}")
    print(f"  {text}")
    print(f"{'=' * 70}{END}\n")


def print_test(test_name, status, details=""):
    """Print test result"""
    global passed, failed
    if status:
        print(f"{GREEN}✅ PASS{END}: {test_name}")
        passed += 1
    else:
        print(f"{RED}❌ FAIL{END}: {test_name}")
        if details:
            print(f"   Details: {details}")
        failed += 1


def test_api_health():
    """Test 1: API Health & Connectivity"""
    print_header("TEST 1: API HEALTH & CONNECTIVITY")

    try:
        response = requests.get(f"{BASE_URL}/health")
        status = response.status_code == 200
        print_test("Health Check Endpoint", status)

        if status:
            data = response.json()
            print(f"   Status: {data.get('status')}")
            print(f"   Message: {data.get('message')}")

        # Root endpoint
        response = requests.get(f"{BASE_URL}/")
        status = response.status_code == 200
        print_test("API Root Endpoint", status)

    except Exception as e:
        print_test("API Health Check", False, str(e))


def test_inventory_operations():
    """Test 2: Inventory API Operations"""
    print_header("TEST 2: INVENTORY OPERATIONS")

    try:
        # Get all inventory
        response = requests.get(f"{BASE_URL}/inventory/")
        status = response.status_code == 200 and len(response.json()) > 0
        print_test("GET All Inventory", status, f"Retrieved {len(response.json())} items")

        # Get specific order
        response = requests.get(f"{BASE_URL}/inventory/2001")
        status = response.status_code == 200
        print_test("GET Specific Order (2001)", status)

        if status:
            data = response.json()
            print(f"   Part: {data.get('part_name')}")
            print(f"   Warehouse: {data.get('warehouse')}")
            print(f"   Status: {data.get('status')}")

        # Analyze inventory status
        payload = {
            "current_stock": 100,
            "reorder_level": 150,
            "predicted_demand": 200
        }
        response = requests.post(f"{BASE_URL}/inventory/status", json=payload)
        status = response.status_code == 200
        print_test("POST Inventory Status Analysis", status)

        if status:
            data = response.json()
            print(f"   Status: {data.get('status')}")
            print(f"   Suggested Reorder: {data.get('suggested_reorder_qty')}")

        # Get alerts
        response = requests.get(f"{BASE_URL}/inventory/alerts/shortages")
        status = response.status_code == 200
        print_test("GET Shortage Alerts", status, f"Found {len(response.json())} alerts")

        response = requests.get(f"{BASE_URL}/inventory/alerts/overstock")
        status = response.status_code == 200
        print_test("GET Overstock Alerts", status, f"Found {len(response.json())} alerts")

    except Exception as e:
        print_test("Inventory Operations", False, str(e))


def test_prediction_model():
    """Test 3: ML Prediction Model"""
    print_header("TEST 3: ML DELAY PREDICTION")

    try:
        # Get model info
        response = requests.get(f"{BASE_URL}/predict/model/info")
        status = response.status_code == 200
        print_test("GET Model Information", status)

        if status:
            data = response.json()
            print(f"   Model Type: {data.get('model_type')}")
            print(f"   Number of Features: {len(data.get('features', []))}")

        # Test prediction - High Risk Case
        payload = {
            "distance_km": 500,
            "current_stock": 80,
            "predicted_demand": 200,
            "lead_time_days": 4
        }
        response = requests.post(f"{BASE_URL}/predict/", json=payload)
        status = response.status_code == 200
        print_test("POST Predict (New Order - High Risk)", status)

        if status:
            data = response.json()
            risk = data.get('prediction', {}).get('delay_risk')
            confidence = data.get('prediction', {}).get('confidence')
            print(f"   Prediction: {risk} Risk (Confidence: {confidence}%)")

        # Test prediction - Low Risk Case
        payload = {
            "distance_km": 150,
            "current_stock": 350,
            "predicted_demand": 200,
            "lead_time_days": 2
        }
        response = requests.post(f"{BASE_URL}/predict/", json=payload)
        status = response.status_code == 200
        print_test("POST Predict (New Order - Low Risk)", status)

        if status:
            data = response.json()
            risk = data.get('prediction', {}).get('delay_risk')
            confidence = data.get('prediction', {}).get('confidence')
            print(f"   Prediction: {risk} Risk (Confidence: {confidence}%)")

        # Predict for existing order
        response = requests.get(f"{BASE_URL}/predict/2001")
        status = response.status_code == 200
        print_test("GET Predict for Existing Order", status)

        if status:
            data = response.json()
            print(f"   Order: {data.get('order_id')}")
            print(f"   Part: {data.get('part_name')}")
            print(f"   Predicted Risk: {data.get('prediction', {}).get('delay_risk')}")

        # Batch prediction
        payload = [
            {"distance_km": 300, "current_stock": 150, "predicted_demand": 200, "lead_time_days": 2},
            {"distance_km": 600, "current_stock": 50, "predicted_demand": 200, "lead_time_days": 4}
        ]
        response = requests.post(f"{BASE_URL}/predict/batch", json=payload)
        status = response.status_code == 200
        print_test("POST Batch Predictions", status)

        if status:
            data = response.json()
            print(f"   Total Predictions: {data.get('total_predictions')}")
            print(f"   High Risk Count: {data.get('high_risk_count')}")

    except Exception as e:
        print_test("ML Predictions", False, str(e))


def test_route_optimization():
    """Test 4: Route Optimization"""
    print_header("TEST 4: ROUTE OPTIMIZATION")

    try:
        # Get all warehouses
        response = requests.get(f"{BASE_URL}/route/all-warehouses")
        status = response.status_code == 200
        print_test("GET All Warehouses", status)

        if status:
            data = response.json()
            print(f"   Total Warehouses: {data.get('total_warehouses')}")
            print(f"   Network Stock: {data.get('total_network_stock')} units")

        # Get optimal route for order
        response = requests.get(f"{BASE_URL}/route/optimal/2001")
        status = response.status_code == 200
        print_test("GET Optimal Route for Order", status)

        if status:
            data = response.json()
            print(f"   From: {data.get('route', {}).get('from')}")
            print(f"   To: {data.get('route', {}).get('to')}")
            print(f"   Distance: {data.get('route', {}).get('distance_km')} km")

        # Optimize route
        payload = {
            "destination_dealer": "Dealer_Coimbatore",
            "required_quantity": 200
        }
        response = requests.post(f"{BASE_URL}/route/optimize", json=payload)
        status = response.status_code == 200
        print_test("POST Route Optimization", status)

        if status:
            data = response.json()
            print(f"   Warehouse: {data.get('recommended_warehouse')}")
            print(f"   Distance: {data.get('route', {}).get('distance_km')} km")
            print(f"   Score: {data.get('optimization_metrics', {}).get('score')}%")

        # Best warehouse for dealer
        response = requests.get(f"{BASE_URL}/route/warehouse/Dealer_Madurai")
        status = response.status_code == 200
        print_test("GET Best Warehouse for Dealer", status)

        if status:
            data = response.json()
            nearest = data.get('nearest_warehouse', {})
            print(f"   Nearest: {nearest.get('warehouse')}")
            print(f"   Distance: {nearest.get('distance_km')} km")

    except Exception as e:
        print_test("Route Optimization", False, str(e))


def test_simulation_scenarios():
    """Test 5: What-If Scenario Simulation"""
    print_header("TEST 5: WHAT-IF SCENARIO SIMULATION")

    try:
        base_params = {
            "distance_km": 500,
            "current_stock": 120,
            "predicted_demand": 200,
            "lead_time_days": 3
        }

        # Custom scenario
        params = {**base_params, "scenario_name": "Peak Season"}
        response = requests.post(f"{BASE_URL}/simulate/scenario", json=params)
        status = response.status_code == 200
        print_test("POST Custom Scenario", status)

        if status:
            data = response.json()
            print(f"   Scenario: {data.get('scenario_name')}")
            print(f"   Risk: {data.get('prediction', {}).get('delay_risk')}")

        # Traffic simulation
        params = {**base_params, "traffic_increase_percent": 25}
        response = requests.post(f"{BASE_URL}/simulate/traffic", json=params)
        status = response.status_code == 200
        print_test("POST Traffic Impact Simulation", status)

        if status:
            data = response.json()
            baseline_risk = data.get('baseline', {}).get('delay_risk')
            traffic_risk = data.get('with_traffic', {}).get('delay_risk')
            print(f"   Baseline Risk: {baseline_risk}")
            print(f"   With Traffic: {traffic_risk}")
            print(f"   Severity: {data.get('impact_analysis', {}).get('severity')}")

        # Demand simulation
        params = {**base_params, "demand_increase_percent": 30}
        response = requests.post(f"{BASE_URL}/simulate/demand", json=params)
        status = response.status_code == 200
        print_test("POST Demand Impact Simulation", status)

        if status:
            data = response.json()
            baseline_coverage = data.get('baseline', {}).get('stock_coverage_days')
            new_coverage = data.get('with_demand_increase', {}).get('stock_coverage_days')
            print(f"   Baseline Coverage: {baseline_coverage} days")
            print(f"   With Demand Increase: {new_coverage} days")

        # Combined scenario
        params = {
            **base_params,
            "traffic_increase_percent": 20,
            "demand_increase_percent": 20
        }
        response = requests.post(f"{BASE_URL}/simulate/combined", json=params)
        status = response.status_code == 200
        print_test("POST Combined Scenario Simulation", status)

        if status:
            data = response.json()
            print(f"   Baseline Risk: {data.get('baseline', {}).get('delay_risk')}")
            print(f"   Combined Risk: {data.get('with_combined_factors', {}).get('delay_risk')}")

    except Exception as e:
        print_test("Simulation Scenarios", False, str(e))


def test_error_handling():
    """Test 6: Error Handling & Invalid Inputs"""
    print_header("TEST 6: ERROR HANDLING")

    try:
        # Test non-existent order
        response = requests.get(f"{BASE_URL}/inventory/9999")
        status = response.status_code == 404
        print_test("Handle Non-Existent Order (404)", status)

        # Test invalid dealer
        payload = {
            "destination_dealer": "Invalid_Dealer",
            "required_quantity": 100
        }
        response = requests.post(f"{BASE_URL}/route/optimize", json=payload)
        status = response.status_code == 400
        print_test("Handle Invalid Dealer (400)", status)

        # Test missing required fields
        payload = {"distance_km": 500}  # Missing other fields
        response = requests.post(f"{BASE_URL}/predict/", json=payload)
        status = response.status_code in [400, 422]
        print_test("Handle Missing Fields (400/422)", status)

    except Exception as e:
        print_test("Error Handling", False, str(e))


def test_performance():
    """Test 7: Performance & Response Times"""
    print_header("TEST 7: PERFORMANCE METRICS")

    try:
        # Measure response times
        start = time.time()
        response = requests.get(f"{BASE_URL}/inventory/")
        duration = (time.time() - start) * 1000  # Convert to ms

        status = duration < 500  # Should respond in < 500ms
        print_test(f"Inventory Fetch (<500ms)", status, f"Actual: {duration:.1f}ms")

        # Batch prediction performance
        payload = [
            {"distance_km": 300 + i*50, "current_stock": 100 + i*20, "predicted_demand": 200, "lead_time_days": 2}
            for i in range(5)
        ]
        start = time.time()
        response = requests.post(f"{BASE_URL}/predict/batch", json=payload)
        duration = (time.time() - start) * 1000

        status = duration < 1000  # Should respond in < 1 second
        print_test(f"Batch Prediction (<1000ms)", status, f"Actual: {duration:.1f}ms")

    except Exception as e:
        print_test("Performance Tests", False, str(e))


def test_data_consistency():
    """Test 8: Data Consistency"""
    print_header("TEST 8: DATA CONSISTENCY")

    try:
        # Get same inventory twice - should match
        response1 = requests.get(f"{BASE_URL}/inventory/2001")
        response2 = requests.get(f"{BASE_URL}/inventory/2001")

        data1 = response1.json()
        data2 = response2.json()

        status = data1.get('part_name') == data2.get('part_name')
        print_test("Consistent Inventory Data", status)

        # Get all inventory and check specific order
        all_inventory = requests.get(f"{BASE_URL}/inventory/").json()
        order_2001 = next((item for item in all_inventory if item['order_id'] == 2001), None)

        status = order_2001 is not None
        print_test("Order Present in All Inventory", status)

        # Cross-check with prediction
        response = requests.get(f"{BASE_URL}/predict/2001")
        pred_data = response.json()
        status = pred_data.get('order_id') == 2001
        print_test("Prediction Data Consistency", status)

    except Exception as e:
        print_test("Data Consistency", False, str(e))


def print_summary():
    """Print test summary"""
    total = passed + failed
    percentage = (passed / total * 100) if total > 0 else 0

    print(f"\n{BLUE}{'=' * 70}")
    print(f"  TEST SUMMARY")
    print(f"{'=' * 70}{END}\n")

    print(f"{GREEN}✅ PASSED: {passed}{END}")
    print(f"{RED}❌ FAILED: {failed}{END}")
    print(f"TOTAL:    {total}")
    print(f"SUCCESS RATE: {percentage:.1f}%\n")

    if failed == 0:
        print(f"{GREEN}{'🎉 ALL TESTS PASSED! Application is ready for production.':^70}{END}\n")
    else:
        print(f"{YELLOW}{'⚠️  Some tests failed. Please review and fix.':^70}{END}\n")


def main():
    """Run all integration tests"""
    print(f"\n{BLUE}")
    print("=" * 70)
    print("  🧪 TN SMARTLOGIX - INTEGRATION TEST SUITE")
    print("=" * 70)
    print(f"{END}\n")

    print(f"Testing API at: {BLUE}{BASE_URL}{END}")
    print(f"Timestamp: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")

    # Run all tests
    test_api_health()
    test_inventory_operations()
    test_prediction_model()
    test_route_optimization()
    test_simulation_scenarios()
    test_error_handling()
    test_performance()
    test_data_consistency()

    # Print summary
    print_summary()


if __name__ == "__main__":
    main()
