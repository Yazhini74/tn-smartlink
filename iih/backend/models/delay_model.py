"""
Delay Prediction Model using RandomForest

Predicts whether a delivery will have delay risk (High/Low)
"""

import pickle
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
from sklearn.preprocessing import StandardScaler
import os


class DelayPredictionModel:
    def __init__(self):
        self.model = RandomForestClassifier(
            n_estimators=100,
            max_depth=10,
            random_state=42,
            n_jobs=-1
        )
        self.scaler = StandardScaler()
        self.feature_columns = None
        self.is_trained = False

    def prepare_data(self, df):
        """
        Prepare data for training

        Args:
            df: Input DataFrame

        Returns:
            X (features), y (target)
        """
        # Create engineered features
        df['Stock_Demand_Ratio'] = df['Current_Stock'] / (df['Predicted_Demand'] + 1)
        df['Lead_Time_Demand_Ratio'] = df['Lead_Time_days'] / (df['Predicted_Demand'] + 1)
        df['Distance_Per_Unit'] = df['Distance_km'] / (df['Predicted_Demand'] + 1)

        # Feature columns
        feature_cols = [
            'Distance_km',
            'Current_Stock',
            'Predicted_Demand',
            'Lead_Time_days',
            'Stock_Demand_Ratio',
            'Lead_Time_Demand_Ratio',
            'Distance_Per_Unit'
        ]

        self.feature_columns = feature_cols

        # Prepare features
        X = df[feature_cols].fillna(0)

        # Prepare target: 1 if High delay risk, 0 if Low
        y = (df['Delay_Risk'] == 'High').astype(int)

        return X, y

    def train(self, df):
        """
        Train the model

        Args:
            df: Input DataFrame with training data

        Returns:
            Training metrics
        """
        print("🔧 Preparing data...")
        X, y = self.prepare_data(df)

        # Split data: 80% train, 20% test
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )

        print("🚀 Training RandomForest model...")
        # Scale features
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)

        # Train model
        self.model.fit(X_train_scaled, y_train)

        # Evaluate
        y_pred = self.model.predict(X_test_scaled)

        metrics = {
            'accuracy': accuracy_score(y_test, y_pred),
            'precision': precision_score(y_test, y_pred, zero_division=0),
            'recall': recall_score(y_test, y_pred, zero_division=0),
            'f1': f1_score(y_test, y_pred, zero_division=0),
            'train_size': len(X_train),
            'test_size': len(X_test)
        }

        self.is_trained = True

        return metrics

    def predict(self, features_dict):
        """
        Make prediction on new data

        Args:
            features_dict: Dictionary with feature values
                Example: {
                    'Distance_km': 500,
                    'Current_Stock': 120,
                    'Predicted_Demand': 200,
                    'Lead_Time_days': 3
                }

        Returns:
            Prediction result dictionary
        """
        if not self.is_trained:
            raise ValueError("Model is not trained yet!")

        # Create feature vector
        X = pd.DataFrame([features_dict])

        # Add engineered features
        X['Stock_Demand_Ratio'] = X['Current_Stock'] / (X['Predicted_Demand'] + 1)
        X['Lead_Time_Demand_Ratio'] = X['Lead_Time_days'] / (X['Predicted_Demand'] + 1)
        X['Distance_Per_Unit'] = X['Distance_km'] / (X['Predicted_Demand'] + 1)

        # Select feature columns in same order as training
        X = X[self.feature_columns]

        # Scale
        X_scaled = self.scaler.transform(X)

        # Predict
        prediction = self.model.predict(X_scaled)[0]
        probability = self.model.predict_proba(X_scaled)[0]

        delay_risk = "High" if prediction == 1 else "Low"
        confidence = float(max(probability)) * 100

        return {
            'delay_risk': delay_risk,
            'confidence': round(confidence, 2),
            'probability_high_risk': round(probability[1] * 100, 2),
            'probability_low_risk': round(probability[0] * 100, 2)
        }

    def get_feature_importance(self):
        """Get feature importance from the trained model"""
        if not self.is_trained:
            raise ValueError("Model is not trained yet!")

        importance_dict = {}
        for feature, importance in zip(self.feature_columns, self.model.feature_importances_):
            importance_dict[feature] = round(float(importance), 4)

        # Sort by importance
        return dict(sorted(importance_dict.items(), key=lambda x: x[1], reverse=True))

    def save_model(self, filepath):
        """Save trained model to disk"""
        if not self.is_trained:
            raise ValueError("Model is not trained yet!")

        model_data = {
            'model': self.model,
            'scaler': self.scaler,
            'feature_columns': self.feature_columns
        }

        with open(filepath, 'wb') as f:
            pickle.dump(model_data, f)

        print(f"✅ Model saved to {filepath}")

    def load_model(self, filepath):
        """Load trained model from disk"""
        with open(filepath, 'rb') as f:
            model_data = pickle.load(f)

        self.model = model_data['model']
        self.scaler = model_data['scaler']
        self.feature_columns = model_data['feature_columns']
        self.is_trained = True

        print(f"✅ Model loaded from {filepath}")

    def __repr__(self):
        return f"DelayPredictionModel(trained={self.is_trained}, features={len(self.feature_columns) if self.feature_columns else 0})"
