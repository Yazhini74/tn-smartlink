"""
Delay Prediction API Routes

Endpoints:
  POST /predict           - Predict delay risk for new order
  GET  /predict/{order_id} - Predict delay for existing order
  GET  /predict/model/info - Get model information and feature importance
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any
import os
import sys

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models.delay_model import DelayPredictionModel
from utils.helpers import load_data
from config import MODEL_PATH

router = APIRouter(prefix="/predict", tags=["Prediction"])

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


class PredictionRequest(BaseModel):
    """Request model for delay prediction"""
    distance_km: int
    current_stock: int
    predicted_demand: int
    lead_time_days: int


class PredictionResponse(BaseModel):
    """Response model for prediction"""
    delay_risk: str
    confidence: float
    probability_high_risk: float
    probability_low_risk: float


@router.post("/", response_model=Dict[str, Any])
def predict_delay(request: PredictionRequest):
    """
    Predict delay risk for a delivery

    Args:
        request: Prediction parameters

    Returns:
        Delay risk prediction with confidence score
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
            'input': {
                'distance_km': request.distance_km,
                'current_stock': request.current_stock,
                'predicted_demand': request.predicted_demand,
                'lead_time_days': request.lead_time_days
            },
            'prediction': {
                'delay_risk': result['delay_risk'],
                'confidence': result['confidence'],
                'probability_high_risk': result['probability_high_risk'],
                'probability_low_risk': result['probability_low_risk']
            },
            'recommendation': get_prediction_recommendation(result['delay_risk'])
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error making prediction: {str(e)}")


@router.get("/{order_id}", response_model=Dict[str, Any])
def predict_delay_for_order(order_id: int):
    """
    Predict delay risk for an existing order

    Args:
        order_id: Order ID to predict

    Returns:
        Delay prediction for the order
    """
    try:
        df = load_data()
        order = df[df['Order_ID'] == order_id]

        if order.empty:
            raise HTTPException(status_code=404, detail=f"Order {order_id} not found")

        row = order.iloc[0]
        model = get_model()

        features = {
            'Distance_km': row['Distance_km'],
            'Current_Stock': row['Current_Stock'],
            'Predicted_Demand': row['Predicted_Demand'],
            'Lead_Time_days': row['Lead_Time_days']
        }

        result = model.predict(features)

        return {
            'order_id': int(row['Order_ID']),
            'part_name': row['Part_Name'],
            'destination': row['Destination_Dealer'],
            'input': {
                'distance_km': int(row['Distance_km']),
                'current_stock': int(row['Current_Stock']),
                'predicted_demand': int(row['Predicted_Demand']),
                'lead_time_days': int(row['Lead_Time_days'])
            },
            'prediction': {
                'delay_risk': result['delay_risk'],
                'confidence': result['confidence'],
                'probability_high_risk': result['probability_high_risk'],
                'probability_low_risk': result['probability_low_risk']
            },
            'recommendation': get_prediction_recommendation(result['delay_risk']),
            'actual_delay_risk': row['Delay_Risk']  # For comparison with model
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error predicting delay: {str(e)}")


@router.get("/model/info", response_model=Dict[str, Any])
def get_model_info():
    """
    Get model information and feature importance

    Returns:
        Model metadata and feature importance scores
    """
    try:
        model = get_model()

        importance = model.get_feature_importance()

        return {
            'model_type': 'RandomForestClassifier',
            'status': 'Trained and Ready',
            'model_path': MODEL_PATH,
            'features': model.feature_columns,
            'feature_importance': importance,
            'classes': ['Low Risk', 'High Risk'],
            'description': 'Predicts delivery delay risk based on distance, stock, demand, and lead time'
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving model info: {str(e)}")


@router.post("/batch", response_model=Dict[str, Any])
def predict_batch(requests: list[PredictionRequest]):
    """
    Predict delay risk for multiple orders at once

    Args:
        requests: List of prediction requests

    Returns:
        List of predictions
    """
    try:
        model = get_model()
        predictions = []

        for i, request in enumerate(requests):
            features = {
                'Distance_km': request.distance_km,
                'Current_Stock': request.current_stock,
                'Predicted_Demand': request.predicted_demand,
                'Lead_Time_days': request.lead_time_days
            }

            result = model.predict(features)

            predictions.append({
                'request_index': i,
                'delay_risk': result['delay_risk'],
                'confidence': result['confidence'],
                'probability_high_risk': result['probability_high_risk']
            })

        return {
            'total_predictions': len(predictions),
            'predictions': predictions,
            'high_risk_count': sum(1 for p in predictions if p['delay_risk'] == 'High')
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error in batch prediction: {str(e)}")


def get_prediction_recommendation(delay_risk: str) -> str:
    """Get action recommendation based on prediction"""
    recommendations = {
        'High': '🚨 HIGH RISK: Consider expedited shipping or increase buffer stock.',
        'Low': '✅ LOW RISK: Proceed with standard delivery schedule.'
    }
    return recommendations.get(delay_risk, 'Unknown risk level')
