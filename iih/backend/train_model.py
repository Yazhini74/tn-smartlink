"""
Script to train the delay prediction model

Run this ONCE to train and save the model:
    python train_model.py
"""

import os
import sys
import pandas as pd

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from models.delay_model import DelayPredictionModel
from config import DATA_PATH, MODEL_PATH


def main():
    print("=" * 60)
    print("🤖 TN SmartLogix - Delay Prediction Model Training")
    print("=" * 60)

    # Load data
    print(f"\n📂 Loading data from {DATA_PATH}...")
    df = pd.read_csv(DATA_PATH)
    print(f"✅ Loaded {len(df)} records")
    print(f"\nDataset columns: {list(df.columns)}")
    print(f"\nFirst few rows:")
    print(df.head())

    # Create and train model
    print("\n" + "=" * 60)
    print("TRAINING MODEL")
    print("=" * 60)

    model = DelayPredictionModel()
    metrics = model.train(df)

    # Display metrics
    print("\n✅ MODEL TRAINING COMPLETE!")
    print("\n📊 Training Metrics:")
    print(f"  • Accuracy:  {metrics['accuracy']:.2%}")
    print(f"  • Precision: {metrics['precision']:.2%}")
    print(f"  • Recall:    {metrics['recall']:.2%}")
    print(f"  • F1 Score:  {metrics['f1']:.2%}")
    print(f"  • Train Size: {metrics['train_size']} samples")
    print(f"  • Test Size:  {metrics['test_size']} samples")

    # Feature importance
    print("\n📈 Feature Importance:")
    importance = model.get_feature_importance()
    for i, (feature, score) in enumerate(importance.items(), 1):
        print(f"  {i}. {feature}: {score:.4f}")

    # Save model
    print("\n" + "=" * 60)
    print("SAVING MODEL")
    print("=" * 60)

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    model.save_model(MODEL_PATH)

    print(f"\n✅ Model saved to: {MODEL_PATH}")

    # Test prediction
    print("\n" + "=" * 60)
    print("TESTING PREDICTIONS")
    print("=" * 60)

    test_cases = [
        {
            'name': 'High Risk (Far, Low Stock, High Demand)',
            'Distance_km': 500,
            'Current_Stock': 80,
            'Predicted_Demand': 200,
            'Lead_Time_days': 4
        },
        {
            'name': 'Low Risk (Near, High Stock, Low Demand)',
            'Distance_km': 150,
            'Current_Stock': 350,
            'Predicted_Demand': 200,
            'Lead_Time_days': 2
        },
        {
            'name': 'Medium Risk (Medium Distance, Medium Stock)',
            'Distance_km': 350,
            'Current_Stock': 200,
            'Predicted_Demand': 250,
            'Lead_Time_days': 3
        }
    ]

    for test_case in test_cases:
        name = test_case.pop('name')
        result = model.predict(test_case)
        print(f"\n🧪 {name}")
        print(f"   Input: {test_case}")
        print(f"   Prediction: {result['delay_risk']} (Confidence: {result['confidence']}%)")
        print(f"   Probability - High Risk: {result['probability_high_risk']}%, Low Risk: {result['probability_low_risk']}%")

    print("\n" + "=" * 60)
    print("✅ TRAINING COMPLETE - Model is ready for API!")
    print("=" * 60)


if __name__ == "__main__":
    main()
