"""
Demo Scenarios - Pre-built demonstrations for presentations

Shows realistic use cases and how the system responds
"""

import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:8000"


def print_demo(title, subtitle=""):
    """Print demo section header"""
    print(f"\n{'=' * 70}")
    print(f"🎬 {title}")
    if subtitle:
        print(f"   {subtitle}")
    print(f"{'=' * 70}\n")


def demo_1_inventory_crisis():
    """Demo 1: Detecting Shortage Crisis"""
    print_demo("DEMO 1: SHORTAGE DETECTION & ALERT",
              "Real-time alerting when stock falls below safety threshold")

    # Get shortage alerts
    response = requests.get(f"{BASE_URL}/inventory/alerts/shortages")
    alerts = response.json()

    print(f"📊 System detected {len(alerts)} shortage alerts:\n")

    for alert in alerts:
        print(f"🚨 ALERT: {alert['part_name']}")
        print(f"   Warehouse: {alert['warehouse']}")
        print(f"   Current Stock: {alert['current_stock']} units")
        print(f"   Predicted Demand: {alert['predicted_demand']} units")
        print(f"   ⚠️  ACTION REQUIRED: Reorder {alert['suggested_reorder']} units immediately\n")

    # Show detailed analysis for first shortage
    if alerts:
        order = alerts[0]
        response = requests.get(f"{BASE_URL}/inventory/{order['order_id']}")
        details = response.json()

        print(f"📋 DETAILED ANALYSIS for {details['part_name']}:")
        print(f"   Stock Coverage: {details['stock_coverage_days']:.1f} days")
        print(f"   Lead Time: {details['lead_time_days']} days")
        print(f"   Supplier: {details['supplier']}")
        print(f"   ✅ Recommendation: Expedite order with {details['supplier']}\n")


def demo_2_delay_prediction():
    """Demo 2: AI Delay Risk Prediction"""
    print_demo("DEMO 2: ML-BASED DELAY PREDICTION",
              "Predicting delivery delays using machine learning")

    # Scenario: Long distance + Low stock + High demand = HIGH RISK
    print("📍 SCENARIO 1: High-Risk Delivery")
    print("   Distance: 500 km | Stock: 80 units | Demand: 200 units | Lead Time: 4 days\n")

    payload = {
        "distance_km": 500,
        "current_stock": 80,
        "predicted_demand": 200,
        "lead_time_days": 4
    }

    response = requests.post(f"{BASE_URL}/predict/", json=payload)
    result = response.json()

    pred = result['prediction']
    print(f"🤖 AI PREDICTION: {pred['delay_risk']} Risk")
    print(f"   Confidence: {pred['confidence']}%")
    print(f"   High Risk Probability: {pred['probability_high_risk']}%")
    print(f"   Low Risk Probability: {pred['probability_low_risk']}%")
    print(f"   💡 {result['recommendation']}\n")

    # Scenario 2: Short distance + High stock = LOW RISK
    print("📍 SCENARIO 2: Low-Risk Delivery")
    print("   Distance: 150 km | Stock: 350 units | Demand: 200 units | Lead Time: 2 days\n")

    payload = {
        "distance_km": 150,
        "current_stock": 350,
        "predicted_demand": 200,
        "lead_time_days": 2
    }

    response = requests.post(f"{BASE_URL}/predict/", json=payload)
    result = response.json()

    pred = result['prediction']
    print(f"🤖 AI PREDICTION: {pred['delay_risk']} Risk")
    print(f"   Confidence: {pred['confidence']}%")
    print(f"   💡 {result['recommendation']}\n")


def demo_3_route_optimization():
    """Demo 3: Smart Route & Warehouse Selection"""
    print_demo("DEMO 3: AUTOMATED ROUTE OPTIMIZATION",
              "Intelligently selecting warehouses and routes")

    # Get warehouse network status
    print("🏭 WAREHOUSE NETWORK STATUS:\n")
    response = requests.get(f"{BASE_URL}/route/all-warehouses")
    data = response.json()

    for wh in data['warehouses']:
        print(f"📦 {wh['name']}")
        print(f"   Total Stock: {wh['total_stock']} units")
        print(f"   Items: {wh['number_of_items']}")
        print(f"   Utilization: {wh['capacity_utilization']}%\n")

    # Optimize route for order
    print("🚚 ROUTE OPTIMIZATION:\n")
    print("Requirement: Deliver 200 units to Dealer_Madurai\n")

    payload = {
        "destination_dealer": "Dealer_Madurai",
        "required_quantity": 200
    }

    response = requests.post(f"{BASE_URL}/route/optimize", json=payload)
    route = response.json()

    print(f"✅ OPTIMAL SELECTION:")
    print(f"   Recommended Warehouse: {route['recommended_warehouse']}")
    print(f"   Available Stock: {route['available_stock']} units")
    print(f"   Distance to Dealer: {route['route']['distance_km']} km")
    print(f"   Transport Mode: {route['route']['transport_mode']}")
    print(f"   Estimated Transit: {route['route']['estimated_transit_hours']} hours")
    print(f"   Optimization Score: {route['optimization_metrics']['score']}%\n")

    if route['alternative_warehouses']:
        print("📋 ALTERNATIVE WAREHOUSES:")
        for alt in route['alternative_warehouses']:
            print(f"   • {alt['warehouse']}: {alt['available_stock']} units\n")


def demo_4_traffic_simulation():
    """Demo 4: What-If Traffic Impact"""
    print_demo("DEMO 4: TRAFFIC IMPACT SIMULATION",
              "Analyzing how traffic affects delivery delays")

    print("📍 BASE SCENARIO:")
    print("   Distance: 500 km | Stock: 120 units | Demand: 200 units | Lead Time: 3 days\n")

    payload = {
        "distance_km": 500,
        "current_stock": 120,
        "predicted_demand": 200,
        "lead_time_days": 3,
        "traffic_increase_percent": 30
    }

    response = requests.post(f"{BASE_URL}/simulate/traffic", json=payload)
    sim = response.json()

    print("🚦 TRAFFIC IMPACT ANALYSIS (30% increase):\n")

    baseline = sim['baseline']
    with_traffic = sim['with_traffic']
    impact = sim['impact_analysis']

    print(f"BEFORE TRAFFIC:")
    print(f"  Delay Risk: {baseline['delay_risk']}")
    print(f"  Confidence: {baseline['confidence']}%\n")

    print(f"AFTER 30% TRAFFIC INCREASE:")
    print(f"  Delay Risk: {with_traffic['delay_risk']}")
    print(f"  Confidence: {with_traffic['confidence']}%")
    print(f"  Distance Impact: {baseline['distance_km']} km → {with_traffic['distance_km']} km\n")

    print(f"IMPACT ANALYSIS:")
    print(f"  Risk Escalation: {'Yes ⚠️' if impact['risk_increased'] else 'No ✅'}")
    print(f"  Confidence Change: {impact['confidence_change']}%")
    print(f"  Severity: {impact['severity']}\n")

    print(f"💡 RECOMMENDATION: {sim['recommendation']}\n")


def demo_5_demand_simulation():
    """Demo 5: What-If Demand Surge"""
    print_demo("DEMO 5: DEMAND INCREASE SIMULATION",
              "Planning for seasonal demand spikes")

    print("📍 BASE SCENARIO:")
    print("   Current Stock: 120 units | Demand: 200 units\n")

    payload = {
        "distance_km": 500,
        "current_stock": 120,
        "predicted_demand": 200,
        "lead_time_days": 3,
        "demand_increase_percent": 40
    }

    response = requests.post(f"{BASE_URL}/simulate/demand", json=payload)
    sim = response.json()

    baseline = sim['baseline']
    with_demand = sim['with_demand_increase']
    impact = sim['impact_analysis']

    print("📈 DEMAND SURGE ANALYSIS (40% increase):\n")

    print(f"CURRENT SITUATION:")
    print(f"  Demand: {baseline['predicted_demand']} units")
    print(f"  Stock: {baseline['current_stock']} units")
    print(f"  Coverage: {baseline['stock_coverage_days']} days")
    print(f"  Delay Risk: {baseline['delay_risk']}\n")

    print(f"WITH 40% DEMAND INCREASE:")
    print(f"  Demand: {with_demand['predicted_demand']} units")
    print(f"  Stock: {with_demand['current_stock']} units (unchanged)")
    print(f"  Coverage: {with_demand['stock_coverage_days']} days")
    print(f"  Delay Risk: {with_demand['delay_risk']}\n")

    print(f"IMPACT ANALYSIS:")
    print(f"  Stock Coverage Loss: {impact['coverage_reduction_days']} days")
    print(f"  Risk Escalation: {'Yes ⚠️' if impact['delay_risk_increased'] else 'No ✅'}")
    print(f"  Shortage Risk: {impact['stock_shortage_risk']}\n")

    print(f"💡 RECOMMENDATION: {sim['recommendation']}\n")


def demo_6_combined_crisis():
    """Demo 6: Combined Crisis Scenario"""
    print_demo("DEMO 6: COMBINED CRISIS SCENARIO",
              "Traffic + Demand surge happening simultaneously")

    print("🆘 CRISIS SCENARIO:")
    print("   Traffic increases 25% + Demand increases 35%\n")

    response = requests.post(
        f"{BASE_URL}/simulate/combined",
        json={
            "baseline_distance": 500,
            "baseline_stock": 120,
            "baseline_demand": 200,
            "baseline_lead_time": 3,
            "traffic_increase_percent": 25,
            "demand_increase_percent": 35
        }
    )

    sim = response.json()

    print(f"BASELINE STATE:")
    print(f"  Risk Level: {sim['baseline']['delay_risk']}")
    print(f"  Confidence: {sim['baseline']['confidence']}%\n")

    print(f"WITH COMBINED IMPACT:")
    print(f"  Risk Level: {sim['with_combined_factors']['delay_risk']}")
    print(f"  Confidence: {sim['with_combined_factors']['confidence']}%\n")

    print(f"IMPACT SUMMARY:")
    print(f"  Traffic Impact: +25%")
    print(f"  Demand Impact: +35%")
    print(f"  Risk Escalation: {'Critical ⚠️⚠️' if sim['with_combined_factors']['delay_risk'] == 'High' else 'Manageable'}")
    print(f"  Severity Level: {sim['severity']}\n")

    print(f"🚨 {sim['recommendation']}\n")


def demo_7_full_workflow():
    """Demo 7: Complete End-to-End Workflow"""
    print_demo("DEMO 7: COMPLETE WORKFLOW",
              "Full supply chain decision-making process")

    print("STEP 1️⃣  CHECK INVENTORY STATUS")
    response = requests.get(f"{BASE_URL}/inventory/2003")
    order = response.json()
    status = order['status']
    coverage = order['stock_coverage_days']
    print(f"   Order 2003: {order['part_name']}")
    print(f"   Status: {status} | Coverage: {coverage:.1f} days\n")

    print("STEP 2️⃣  PREDICT DELIVERY DELAY RISK")
    pred_response = requests.post(f"{BASE_URL}/predict/", json={
        "distance_km": order['distance_km'],
        "current_stock": order['current_stock'],
        "predicted_demand": order['predicted_demand'],
        "lead_time_days": order['lead_time_days']
    })
    risk = pred_response.json()['prediction']['delay_risk']
    confidence = pred_response.json()['prediction']['confidence']
    print(f"   Predicted Risk: {risk} ({confidence}% confidence)\n")

    print("STEP 3️⃣  OPTIMIZE DELIVERY ROUTE")
    route_response = requests.get(f"{BASE_URL}/route/optimal/{order['order_id']}")
    route = route_response.json()
    print(f"   From: {route['route']['from']}")
    print(f"   To: {route['route']['to']}")
    print(f"   Distance: {route['route']['distance_km']} km")
    print(f"   Transit Time: {route['route']['estimated_transit_hours']} hours\n")

    print("STEP 4️⃣  SIMULATE TRAFFIC IMPACT")
    sim_response = requests.post(f"{BASE_URL}/simulate/traffic", json={
        "distance_km": order['distance_km'],
        "current_stock": order['current_stock'],
        "predicted_demand": order['predicted_demand'],
        "lead_time_days": order['lead_time_days'],
        "traffic_increase_percent": 20
    })
    sim = sim_response.json()
    print(f"   With 20% traffic: Risk changes to {sim['with_traffic']['delay_risk']}\n")

    print("STEP 5️⃣  GENERATE FINAL RECOMMENDATION")
    if risk == "High":
        print(f"   ⚠️  HIGH RISK DELIVERY")
        print(f"   → Recommend expedited shipping")
        print(f"   → Increase buffer stock")
        print(f"   → Monitor closely during transit\n")
    else:
        print(f"   ✅ LOW RISK DELIVERY")
        print(f"   → Standard shipping acceptable")
        print(f"   → Normal monitoring sufficient\n")

    print("✅ WORKFLOW COMPLETE\n")


def main():
    """Run all demos"""
    print(f"\n{'=' * 70}")
    print("  🎬 TN SMARTLOGIX - DEMO SCENARIOS")
    print(f"{'=' * 70}")
    print(f"\nThese demonstrations show real-world use cases")
    print(f"Make sure both backend and frontend are running!\n")

    try:
        demo_1_inventory_crisis()
        demo_2_delay_prediction()
        demo_3_route_optimization()
        demo_4_traffic_simulation()
        demo_5_demand_simulation()
        demo_6_combined_crisis()
        demo_7_full_workflow()

        print("=" * 70)
        print("🎉 DEMO COMPLETE - All scenarios demonstrated successfully!")
        print("=" * 70 + "\n")

    except requests.exceptions.ConnectionError:
        print(f"\n❌ ERROR: Cannot connect to API at {BASE_URL}")
        print("Make sure the backend is running: python app.py\n")
    except Exception as e:
        print(f"\n❌ ERROR: {str(e)}\n")


if __name__ == "__main__":
    main()
