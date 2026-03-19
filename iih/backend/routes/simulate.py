"""
Simulation API Routes - Digital Twin What-If Scenarios

Endpoints:
  POST /simulate/scenario     - Run what-if scenario
  POST /simulate/traffic      - Simulate traffic impact
  POST /simulate/demand       - Simulate demand change
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, List, Any
import os
import sys

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models.delay_model import DelayPredictionModel
from config import MODEL_PATH

router = APIRouter(prefix="/simulate", tags=["Simulation"])

# Global model instance
_model = None


def get_model():
    """Load and cache the model"""
    global _model
    if _model is None:
        if not os.path.exists(MODEL_PATH):
            raise ValueError(f"Model file not found at {MODEL_PATH}. Run train_model.py first!")

        _model = DelayPredictionModel()
        _model.load_model(MODEL_PATH)

    return _model


class ScenarioRequest(BaseModel):
    """Request model for scenario simulation"""
    distance_km: int
    current_stock: int
    predicted_demand: int
    lead_time_days: int
    scenario_name: str = "Custom Scenario"


class TrafficScenarioRequest(BaseModel):
    """Request model for traffic simulation"""
    distance_km: int
    current_stock: int
    predicted_demand: int
    lead_time_days: int
    traffic_increase_percent: int = 20  # % increase in distance


class DemandScenarioRequest(BaseModel):
    """Request model for demand simulation"""
    distance_km: int
    current_stock: int
    predicted_demand: int
    lead_time_days: int
    demand_increase_percent: int = 20  # % increase in demand


@router.post("/scenario", response_model=Dict[str, Any])
def run_scenario(request: ScenarioRequest):
    """
    Run a custom what-if scenario

    Args:
        request: Scenario parameters

    Returns:
        Prediction result for the scenario
    """
    try:
        model = get_model()

        features = {
            'Distance_km': request.distance_km,
            'Current_Stock': request.current_stock,
            'Predicted_Demand': request.predicted_demand,
            'Lead_Time_days': request.lead_time_days
        }

        result = model.predict(features)

        return {
            'scenario_name': request.scenario_name,
            'parameters': {
                'distance_km': request.distance_km,
                'current_stock': request.current_stock,
                'predicted_demand': request.predicted_demand,
                'lead_time_days': request.lead_time_days
            },
            'prediction': {
                'delay_risk': result['delay_risk'],
                'confidence': result['confidence'],
                'probability_high_risk': result['probability_high_risk']
            },
            'recommendation': f"In this scenario, delay risk is {result['delay_risk']} with {result['confidence']}% confidence"
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error running scenario: {str(e)}")


@router.post("/traffic", response_model=Dict[str, Any])
def simulate_traffic_impact(request: TrafficScenarioRequest):
    """
    Simulate impact of increased traffic on delivery delays

    Args:
        request: Traffic scenario parameters with traffic_increase_percent

    Returns:
        Comparison of baseline vs traffic scenario
    """
    try:
        model = get_model()

        # Baseline prediction
        baseline_features = {
            'Distance_km': request.distance_km,
            'Current_Stock': request.current_stock,
            'Predicted_Demand': request.predicted_demand,
            'Lead_Time_days': request.lead_time_days
        }

        baseline_result = model.predict(baseline_features)

        # Traffic scenario: increased distance due to longer routes
        increased_distance = int(request.distance_km * (1 + request.traffic_increase_percent / 100))
        traffic_features = {
            'Distance_km': increased_distance,
            'Current_Stock': request.current_stock,
            'Predicted_Demand': request.predicted_demand,
            'Lead_Time_days': request.lead_time_days
        }

        traffic_result = model.predict(traffic_features)

        # Calculate impact
        risk_changed = baseline_result['delay_risk'] != traffic_result['delay_risk']
        confidence_change = traffic_result['confidence'] - baseline_result['confidence']

        return {
            'scenario': 'Traffic Impact Analysis',
            'traffic_increase_percent': request.traffic_increase_percent,
            'baseline': {
                'distance_km': request.distance_km,
                'delay_risk': baseline_result['delay_risk'],
                'confidence': baseline_result['confidence'],
                'probability_high_risk': baseline_result['probability_high_risk']
            },
            'with_traffic': {
                'distance_km': increased_distance,
                'delay_risk': traffic_result['delay_risk'],
                'confidence': traffic_result['confidence'],
                'probability_high_risk': traffic_result['probability_high_risk']
            },
            'impact_analysis': {
                'risk_increased': risk_changed,
                'confidence_change': round(confidence_change, 2),
                'severity': 'Critical' if risk_changed else 'Minimal'
            },
            'recommendation': get_traffic_recommendation(
                baseline_result['delay_risk'],
                traffic_result['delay_risk'],
                request.traffic_increase_percent
            )
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error simulating traffic: {str(e)}")


@router.post("/demand", response_model=Dict[str, Any])
def simulate_demand_change(request: DemandScenarioRequest):
    """
    Simulate impact of increased demand on inventory and delays

    Args:
        request: Demand scenario parameters with demand_increase_percent

    Returns:
        Comparison of baseline vs increased demand scenario
    """
    try:
        model = get_model()

        # Baseline prediction
        baseline_features = {
            'Distance_km': request.distance_km,
            'Current_Stock': request.current_stock,
            'Predicted_Demand': request.predicted_demand,
            'Lead_Time_days': request.lead_time_days
        }

        baseline_result = model.predict(baseline_features)

        # Demand increase scenario
        increased_demand = int(request.predicted_demand * (1 + request.demand_increase_percent / 100))
        demand_features = {
            'Distance_km': request.distance_km,
            'Current_Stock': request.current_stock,
            'Predicted_Demand': increased_demand,
            'Lead_Time_days': request.lead_time_days
        }

        demand_result = model.predict(demand_features)

        # Calculate inventory impact
        baseline_coverage = request.current_stock / request.predicted_demand
        new_coverage = request.current_stock / increased_demand
        coverage_change = new_coverage - baseline_coverage

        return {
            'scenario': 'Demand Increase Analysis',
            'demand_increase_percent': request.demand_increase_percent,
            'baseline': {
                'predicted_demand': request.predicted_demand,
                'current_stock': request.current_stock,
                'stock_coverage_days': round(baseline_coverage, 2),
                'delay_risk': baseline_result['delay_risk'],
                'confidence': baseline_result['confidence']
            },
            'with_demand_increase': {
                'predicted_demand': increased_demand,
                'current_stock': request.current_stock,
                'stock_coverage_days': round(new_coverage, 2),
                'delay_risk': demand_result['delay_risk'],
                'confidence': demand_result['confidence']
            },
            'impact_analysis': {
                'coverage_reduction_days': round(coverage_change, 2),
                'delay_risk_increased': baseline_result['delay_risk'] != demand_result['delay_risk'],
                'confidence_change': round(demand_result['confidence'] - baseline_result['confidence'], 2),
                'stock_shortage_risk': 'High' if new_coverage < 1 else 'Normal'
            },
            'recommendation': get_demand_recommendation(new_coverage, demand_result['delay_risk'])
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error simulating demand: {str(e)}")


@router.post("/combined", response_model=Dict[str, Any])
def simulate_combined_scenario(
    baseline_distance: int,
    baseline_stock: int,
    baseline_demand: int,
    baseline_lead_time: int,
    traffic_increase_percent: int = 20,
    demand_increase_percent: int = 20
):
    """
    Simulate combined scenario (traffic + demand increase)

    Returns:
        Impact analysis of combined factors
    """
    try:
        model = get_model()

        # Baseline
        baseline_features = {
            'Distance_km': baseline_distance,
            'Current_Stock': baseline_stock,
            'Predicted_Demand': baseline_demand,
            'Lead_Time_days': baseline_lead_time
        }
        baseline_result = model.predict(baseline_features)

        # Combined scenario
        increased_distance = int(baseline_distance * (1 + traffic_increase_percent / 100))
        increased_demand = int(baseline_demand * (1 + demand_increase_percent / 100))

        combined_features = {
            'Distance_km': increased_distance,
            'Current_Stock': baseline_stock,
            'Predicted_Demand': increased_demand,
            'Lead_Time_days': baseline_lead_time
        }
        combined_result = model.predict(combined_features)

        return {
            'scenario': 'Combined Impact Analysis (Traffic + Demand)',
            'baseline': {
                'delay_risk': baseline_result['delay_risk'],
                'confidence': baseline_result['confidence']
            },
            'with_combined_factors': {
                'delay_risk': combined_result['delay_risk'],
                'confidence': combined_result['confidence']
            },
            'changes': {
                'distance_increase_percent': traffic_increase_percent,
                'demand_increase_percent': demand_increase_percent,
                'risk_escalation': baseline_result['delay_risk'] != combined_result['delay_risk'],
                'confidence_change': round(combined_result['confidence'] - baseline_result['confidence'], 2)
            },
            'severity': 'CRITICAL' if combined_result['delay_risk'] == 'High' else 'MANAGEABLE',
            'recommendation': '🚨 Urgent action required: Consider expedited shipping or buffer stock increase.'
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error in combined simulation: {str(e)}")


def get_traffic_recommendation(baseline_risk: str, traffic_risk: str, percent_increase: int) -> str:
    """Get recommendation based on traffic impact"""
    if baseline_risk == 'Low' and traffic_risk == 'High':
        return f"⚠️ ALERT: {percent_increase}% traffic increase escalates risk to HIGH. Recommend expedited shipping."
    elif traffic_risk == 'High':
        return f"🚨 CRITICAL: High traffic impact. Increase buffer time by 2-3 hours per {percent_increase}% increase."
    else:
        return "✅ Traffic impact is manageable. Standard procedures can be followed."


def get_demand_recommendation(stock_coverage: float, delay_risk: str) -> str:
    """Get recommendation based on demand scenario"""
    if stock_coverage < 1:
        return f"⚠️ WARNING: Stock coverage below 1 day. Urgent reorder required!"
    elif delay_risk == 'High':
        return "🚨 CRITICAL: Increased demand triggers high delay risk. Recommend 2x buffer stock."
    else:
        return "✅ Demand increase manageable. Monitor stock levels closely."
