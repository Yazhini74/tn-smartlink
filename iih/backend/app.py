"""
TN SmartLogix - FULL WORKING API
All endpoints included: inventory, predict, route, simulate
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
import pandas as pd
import pickle
import os
import sys

app = FastAPI(
    title="TN SmartLogix API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model
MODEL_PATH = "models/delay_model.pkl"
model_data = None
if os.path.exists(MODEL_PATH):
    with open(MODEL_PATH, 'rb') as f:
        model_data = pickle.load(f)
    print(f"✅ Model loaded from {MODEL_PATH}")
else:
    print(f"⚠️ Model not found at {MODEL_PATH}")

# Load data
DATA_PATH = "data/sample_data.csv"
df = None
if os.path.exists(DATA_PATH):
    df = pd.read_csv(DATA_PATH)
    print(f"✅ Data loaded: {len(df)} records")
else:
    print(f"⚠️ Data not found at {DATA_PATH}")

# ============ MODEL PREDICTION FUNCTION ============
def predict_delay_risk(features: dict) -> dict:
    """Make prediction using loaded model"""
    if model_data is None:
        # Fallback if no model
        distance = features.get('Distance_km', 500)
        stock = features.get('Current_Stock', 120)
        demand = features.get('Predicted_Demand', 200)
        lead_time = features.get('Lead_Time_days', 3)
        
        # Simple rule-based fallback
        risk_score = 0
        if distance > 400: risk_score += 30
        if stock < demand * 0.6: risk_score += 40
        if lead_time > 3: risk_score += 20
        if distance > 300 and stock < 100: risk_score += 10
        
        is_high = risk_score > 50
        confidence = min(50 + risk_score, 95) if is_high else min(50 + (100-risk_score), 95)
        
        return {
            'delay_risk': 'High' if is_high else 'Low',
            'confidence': round(confidence, 2),
            'probability_high_risk': round(risk_score, 2),
            'probability_low_risk': round(100 - risk_score, 2)
        }
    
    # Use ML model
    X = pd.DataFrame([features])
    
    # Add engineered features
    X['Stock_Demand_Ratio'] = X['Current_Stock'] / (X['Predicted_Demand'] + 1)
    X['Lead_Time_Demand_Ratio'] = X['Lead_Time_days'] / (X['Predicted_Demand'] + 1)
    X['Distance_Per_Unit'] = X['Distance_km'] / (X['Predicted_Demand'] + 1)
    
    # Select features in correct order
    feature_cols = model_data.get('feature_columns', [
        'Distance_km', 'Current_Stock', 'Predicted_Demand', 'Lead_Time_days',
        'Stock_Demand_Ratio', 'Lead_Time_Demand_Ratio', 'Distance_Per_Unit'
    ])
    X = X[feature_cols]
    
    # Scale and predict
    scaler = model_data['scaler']
    model = model_data['model']
    
    X_scaled = scaler.transform(X)
    prediction = model.predict(X_scaled)[0]
    probability = model.predict_proba(X_scaled)[0]
    
    return {
        'delay_risk': 'High' if prediction == 1 else 'Low',
        'confidence': round(float(max(probability)) * 100, 2),
        'probability_high_risk': round(float(probability[1]) * 100, 2),
        'probability_low_risk': round(float(probability[0]) * 100, 2)
    }

# ============ REQUEST MODELS ============
class PredictionRequest(BaseModel):
    distance_km: int
    current_stock: int
    predicted_demand: int
    lead_time_days: int

class RouteRequest(BaseModel):
    destination_dealer: str
    required_quantity: int

class SimulationRequest(BaseModel):
    traffic_increase_percent: int = 0
    demand_increase_percent: int = 0

# ============ ROOT ENDPOINTS ============
@app.get("/")
def root():
    return {
        "status": "✅ Running",
        "message": "TN SmartLogix API",
        "endpoints": [
            "/inventory/",
            "/inventory/alerts/shortages",
            "/inventory/alerts/overstock",
            "/predict/",
            "/predict/{order_id}",
            "/predict/model/info",
            "/route/optimize",
            "/route/all-warehouses",
            "/simulate/scenario",
            "/simulate/traffic",
            "/simulate/demand",
            "/health"
        ],
        "docs": "/docs"
    }

@app.get("/health")
def health():
    return {"status": "healthy", "model_loaded": model_data is not None, "data_loaded": df is not None}

# ============ INVENTORY ENDPOINTS ============
@app.get("/inventory/")
def get_inventory():
    """Return all inventory data"""
    if df is not None:
        records = df.to_dict('records')
        # Ensure all required fields
        for record in records:
            record['order_id'] = int(record.get('Order_ID', 0))
            record['part_name'] = record.get('Part_Name', '')
            record['warehouse'] = record.get('Warehouse', '')
            record['current_stock'] = int(record.get('Current_Stock', 0))
            record['reorder_level'] = int(record.get('Reorder_Level', 0))
            record['predicted_demand'] = int(record.get('Predicted_Demand', 0))
            record['lead_time_days'] = int(record.get('Lead_Time_days', 0))
            record['distance_km'] = int(record.get('Distance_km', 0))
            
            # Calculate status
            stock_coverage = record['current_stock'] / (record['predicted_demand'] + 1) if record['predicted_demand'] > 0 else 999
            record['stock_coverage_days'] = round(stock_coverage, 1)
            
            if record['current_stock'] < record['reorder_level'] * 0.7:
                record['status'] = 'Shortage'
                record['urgency'] = 'Critical'
            elif record['current_stock'] > record['reorder_level'] * 1.5:
                record['status'] = 'Overstock'
                record['urgency'] = 'Low'
            else:
                record['status'] = 'Optimal'
                record['urgency'] = 'Normal'
            
            # Calculate suggested reorder
            if record['status'] == 'Shortage':
                record['suggested_reorder_qty'] = max(record['predicted_demand'] - record['current_stock'] + 50, 0)
            else:
                record['suggested_reorder_qty'] = 0
        
        return records
    
    # Fallback data
    return [
        {"order_id": 2001, "part_name": "Engine Block", "warehouse": "WH_Chennai", "current_stock": 120, "reorder_level": 150, "predicted_demand": 200, "status": "Shortage", "suggested_reorder_qty": 130, "urgency": "Critical", "stock_coverage_days": 0.6, "lead_time_days": 3, "distance_km": 500},
        {"order_id": 2002, "part_name": "Brake Pads", "warehouse": "WH_Hosur", "current_stock": 300, "reorder_level": 200, "predicted_demand": 250, "status": "Optimal", "suggested_reorder_qty": 0, "urgency": "Normal", "stock_coverage_days": 1.2, "lead_time_days": 2, "distance_km": 420},
        {"order_id": 2003, "part_name": "Battery Unit", "warehouse": "WH_Ennore", "current_stock": 80, "reorder_level": 100, "predicted_demand": 160, "status": "Shortage", "suggested_reorder_qty": 130, "urgency": "Critical", "stock_coverage_days": 0.5, "lead_time_days": 4, "distance_km": 340},
        {"order_id": 2004, "part_name": "Alternator", "warehouse": "WH_Bangalore", "current_stock": 250, "reorder_level": 180, "predicted_demand": 220, "status": "Optimal", "suggested_reorder_qty": 0, "urgency": "Normal", "stock_coverage_days": 1.1, "lead_time_days": 2, "distance_km": 150},
        {"order_id": 2005, "part_name": "Spark Plugs", "warehouse": "WH_Chennai", "current_stock": 400, "reorder_level": 250, "predicted_demand": 300, "status": "Overstock", "suggested_reorder_qty": 0, "urgency": "Low", "stock_coverage_days": 1.3, "lead_time_days": 1, "distance_km": 280},
        {"order_id": 2006, "part_name": "Oil Filter", "warehouse": "WH_Hosur", "current_stock": 150, "reorder_level": 200, "predicted_demand": 280, "status": "Shortage", "suggested_reorder_qty": 180, "urgency": "Critical", "stock_coverage_days": 0.5, "lead_time_days": 3, "distance_km": 380},
        {"order_id": 2007, "part_name": "Air Filter", "warehouse": "WH_Bangalore", "current_stock": 320, "reorder_level": 220, "predicted_demand": 270, "status": "Optimal", "suggested_reorder_qty": 0, "urgency": "Normal", "stock_coverage_days": 1.2, "lead_time_days": 2, "distance_km": 200},
        {"order_id": 2008, "part_name": "Fuel Pump", "warehouse": "WH_Chennai", "current_stock": 90, "reorder_level": 120, "predicted_demand": 150, "status": "Shortage", "suggested_reorder_qty": 110, "urgency": "Critical", "stock_coverage_days": 0.6, "lead_time_days": 4, "distance_km": 450},
        {"order_id": 2009, "part_name": "Radiator", "warehouse": "WH_Ennore", "current_stock": 280, "reorder_level": 200, "predicted_demand": 240, "status": "Overstock", "suggested_reorder_qty": 0, "urgency": "Low", "stock_coverage_days": 1.2, "lead_time_days": 2, "distance_km": 320},
        {"order_id": 2010, "part_name": "Clutch Plate", "warehouse": "WH_Hosur", "current_stock": 180, "reorder_level": 200, "predicted_demand": 260, "status": "Shortage", "suggested_reorder_qty": 130, "urgency": "Critical", "stock_coverage_days": 0.7, "lead_time_days": 3, "distance_km": 400},
    ]

@app.get("/inventory/alerts/shortages")
def get_shortage_alerts():
    """Return shortage alerts"""
    inventory = get_inventory()
    shortages = [item for item in inventory if item['status'] == 'Shortage']
    return [
        {
            "order_id": item['order_id'],
            "part_name": item['part_name'],
            "warehouse": item['warehouse'],
            "current_stock": item['current_stock'],
            "predicted_demand": item['predicted_demand'],
            "suggested_reorder": item['suggested_reorder_qty']
        }
        for item in shortages
    ]

@app.get("/inventory/alerts/overstock")
def get_overstock_alerts():
    """Return overstock alerts"""
    inventory = get_inventory()
    overstock = [item for item in inventory if item['status'] == 'Overstock']
    return [
        {
            "order_id": item['order_id'],
            "part_name": item['part_name'],
            "warehouse": item['warehouse'],
            "current_stock": item['current_stock'],
            "optimal_level": int(item['reorder_level'] * 1.2),
            "excess_quantity": max(item['current_stock'] - int(item['reorder_level'] * 1.2), 0)
        }
        for item in overstock
    ]

# ============ PREDICTION ENDPOINTS ============
@app.post("/predict/")
def predict_endpoint(request: PredictionRequest):
    """Predict delay risk for given parameters"""
    try:
        features = {
            'Distance_km': request.distance_km,
            'Current_Stock': request.current_stock,
            'Predicted_Demand': request.predicted_demand,
            'Lead_Time_days': request.lead_time_days
        }
        
        result = predict_delay_risk(features)
        
        return {
            "input": {
                "distance_km": request.distance_km,
                "current_stock": request.current_stock,
                "predicted_demand": request.predicted_demand,
                "lead_time_days": request.lead_time_days
            },
            "prediction": result,
            "recommendation": "🚨 HIGH RISK: Consider expedited shipping!" if result['delay_risk'] == 'High' else "✅ LOW RISK: Standard shipping OK."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.get("/predict/{order_id}")
def predict_for_order(order_id: int):
    """Predict for existing order"""
    if df is None:
        raise HTTPException(status_code=404, detail="No data available")
    
    order = df[df['Order_ID'] == order_id]
    if order.empty:
        raise HTTPException(status_code=404, detail=f"Order {order_id} not found")
    
    row = order.iloc[0]
    features = {
        'Distance_km': int(row['Distance_km']),
        'Current_Stock': int(row['Current_Stock']),
        'Predicted_Demand': int(row['Predicted_Demand']),
        'Lead_Time_days': int(row['Lead_Time_days'])
    }
    
    result = predict_delay_risk(features)
    
    return {
        "order_id": order_id,
        "part_name": row.get('Part_Name', ''),
        "input": features,
        "prediction": result
    }

@app.get("/predict/model/info")
def model_info():
    """Get model information"""
    return {
        "model_type": "RandomForestClassifier" if model_data else "Rule-Based Fallback",
        "status": "Loaded" if model_data else "Fallback Mode",
        "features": ["Distance_km", "Current_Stock", "Predicted_Demand", "Lead_Time_days"],
        "description": "Predicts delivery delay risk based on logistics parameters"
    }

# ============ ROUTE OPTIMIZATION ENDPOINTS ============
@app.post("/route/optimize")
def optimize_route(request: RouteRequest):
    """Find best warehouse for dealer"""
    dealers = {
        'Dealer_Coimbatore': (11.0026, 76.6755),
        'Dealer_Madurai': (9.9252, 78.1198),
        'Dealer_Salem': (11.6643, 78.1460),
        'Dealer_Bangalore': (12.9716, 77.5946),
        'Dealer_Trichy': (10.7905, 78.7047),
        'Dealer_Erode': (11.3410, 77.7172),
        'Dealer_Pondicherry': (12.0084, 79.8498),
        'Dealer_Mysore': (12.2958, 76.6394),
    }
    
    warehouses = {
        'WH_Chennai': (13.0827, 80.2707),
        'WH_Hosur': (12.7408, 77.8333),
        'WH_Bangalore': (12.9716, 77.5946),
        'WH_Ennore': (13.2242, 80.3164),
    }
    
    import math
    
    def haversine(lat1, lon1, lat2, lon2):
        R = 6371  # Earth radius in km
        lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
        return 2 * R * math.asin(math.sqrt(a))
    
    dealer = request.destination_dealer
    if dealer not in dealers:
        raise HTTPException(status_code=404, detail=f"Dealer {dealer} not found")
    
    dealer_lat, dealer_lon = dealers[dealer]
    
    # Find nearest warehouse
    best_warehouse = None
    best_distance = float('inf')
    
    for wh_name, (wh_lat, wh_lon) in warehouses.items():
        dist = haversine(dealer_lat, dealer_lon, wh_lat, wh_lon)
        if dist < best_distance:
            best_distance = dist
            best_warehouse = wh_name
    
    # Calculate cost
    transport_cost = int(best_distance * 15)  # ₹15 per km
    efficiency = max(0, min(100, int(100 - (best_distance / 10))))
    
    return {
        "source_warehouse": best_warehouse,
        "destination_dealer": dealer,
        "distance_km": round(best_distance, 1),
        "transport_cost": transport_cost,
        "estimated_time_hours": round(best_distance / 50, 1),
        "efficiency_score": efficiency,
        "required_quantity": request.required_quantity
    }

@app.get("/route/all-warehouses")
def get_all_warehouses():
    """Return all warehouse locations"""
    return [
        {"name": "WH_Chennai", "lat": 13.0827, "lon": 80.2707},
        {"name": "WH_Hosur", "lat": 12.7408, "lon": 77.8333},
        {"name": "WH_Bangalore", "lat": 12.9716, "lon": 77.5946},
        {"name": "WH_Ennore", "lat": 13.2242, "lon": 80.3164},
    ]

# ============ SIMULATION ENDPOINTS ============
@app.post("/simulate/scenario")
def run_scenario(request: SimulationRequest):
    """Run traffic and demand simulation"""
    inventory = get_inventory()
    
    # Simulate traffic impact (affects lead time)
    traffic_multiplier = 1 + (request.traffic_increase_percent / 100)
    
    # Simulate demand impact
    demand_multiplier = 1 + (request.demand_increase_percent / 100)
    
    # Calculate new risk scenarios
    results = []
    critical_count = 0
    
    for item in inventory[:5]:  # Sample 5 items
        new_lead_time = item['lead_time_days'] * traffic_multiplier
        new_demand = item['predicted_demand'] * demand_multiplier
        
        # Recalculate status
        if item['current_stock'] < new_demand * 0.6 or new_lead_time > 4:
            new_status = "Critical"
            critical_count += 1
        elif item['current_stock'] < new_demand:
            new_status = "At Risk"
        else:
            new_status = "OK"
        
        results.append({
            "order_id": item['order_id'],
            "part_name": item['part_name'],
            "original_status": item['status'],
            "simulated_status": new_status,
            "new_lead_time": round(new_lead_time, 1),
            "new_demand": int(new_demand)
        })
    
    return {
        "scenario": f"Traffic +{request.traffic_increase_percent}%, Demand +{request.demand_increase_percent}%",
        "total_items_simulated": len(results),
        "critical_items": critical_count,
        "results": results,
        "recommendation": f"⚠️ {critical_count} items need immediate attention under this scenario!" if critical_count > 0 else "✅ All items manageable under this scenario."
    }

@app.post("/simulate/traffic")
def simulate_traffic(request: SimulationRequest):
    """Simulate traffic increase - returns baseline vs traffic comparison"""
    # Calculate baseline prediction
    baseline_features = {
        'Distance_km': 500,  # Default or from request
        'Current_Stock': 120,
        'Predicted_Demand': 200,
        'Lead_Time_days': 3
    }
    
    # Get baseline prediction
    baseline = predict_delay_risk(baseline_features)
    
    # Calculate with traffic (increases lead time)
    traffic_multiplier = 1 + (request.traffic_increase_percent / 100)
    traffic_features = {
        'Distance_km': 500,
        'Current_Stock': 120,
        'Predicted_Demand': 200,
        'Lead_Time_days': min(3 * traffic_multiplier, 7)  # Cap at 7 days
    }
    
    with_traffic = predict_delay_risk(traffic_features)
    
    # Determine impact
    risk_increased = with_traffic['delay_risk'] == 'High' and baseline['delay_risk'] == 'Low'
    confidence_change = with_traffic['confidence'] - baseline['confidence']
    
    if risk_increased:
        severity = 'High'
    elif confidence_change > 10:
        severity = 'Medium'
    else:
        severity = 'Low'
    
    return {
        "traffic_increase_percent": request.traffic_increase_percent,
        "baseline": {
            "distance_km": 500,
            "delay_risk": baseline['delay_risk'],
            "confidence": baseline['confidence']
        },
        "with_traffic": {
            "distance_km": 500,
            "delay_risk": with_traffic['delay_risk'],
            "confidence": with_traffic['confidence']
        },
        "impact_analysis": {
            "risk_increased": risk_increased,
            "confidence_change": round(confidence_change, 1),
            "severity": severity
        },
        "recommendation": "🚨 Consider alternative routes or expedited shipping due to traffic impact." if risk_increased else "✅ Traffic impact manageable with current logistics."
    }

@app.post("/simulate/demand")
def simulate_demand(request: SimulationRequest):
    """Simulate demand increase - returns baseline vs demand comparison"""
    # Calculate baseline
    baseline_demand = 200
    baseline_stock = 120
    baseline_coverage = baseline_stock / (baseline_demand + 1)
    
    # Calculate with increased demand
    demand_multiplier = 1 + (request.demand_increase_percent / 100)
    new_demand = int(baseline_demand * demand_multiplier)
    new_coverage = baseline_stock / (new_demand + 1)
    coverage_change = round(new_coverage - baseline_coverage, 1)
    
    # Determine risk based on coverage
    baseline_risk = 'High' if baseline_coverage < 0.6 else 'Low'
    new_risk = 'High' if new_coverage < 0.6 else 'Low'
    
    risk_increased = new_risk == 'High' and baseline_risk == 'Low'
    
    if risk_increased:
        severity = 'High'
    elif coverage_change < -0.3:
        severity = 'Medium'
    else:
        severity = 'Low'
    
    return {
        "demand_increase_percent": request.demand_increase_percent,
        "baseline": {
            "predicted_demand": baseline_demand,
            "stock_coverage_days": round(baseline_coverage, 1),
            "delay_risk": baseline_risk
        },
        "with_demand": {
            "predicted_demand": new_demand,
            "stock_coverage_days": round(new_coverage, 1),
            "delay_risk": new_risk
        },
        "impact_analysis": {
            "risk_increased": risk_increased,
            "coverage_change": coverage_change,
            "severity": severity
        },
        "recommendation": "🚨 Increase stock levels or expedite procurement due to demand surge." if risk_increased else "✅ Demand increase manageable with current inventory."
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
