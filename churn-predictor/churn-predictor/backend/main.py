from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import numpy as np
import joblib
from model import generate_sample_data, train_and_save_model
import os

app = FastAPI(title="Churn Predictor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

if not os.path.exists("churn_model.pkl"):
    train_and_save_model()

model = joblib.load("churn_model.pkl")
features = joblib.load("feature_names.pkl")

@app.get("/api/clients")
def get_clients():
    df = generate_sample_data(200)
    df['monthly_spend'] = df['monthly_spend'].fillna(df['monthly_spend'].median())
    X = df[features].copy()
    for col in X.columns:
        X[col] = X[col].fillna(X[col].median())
    df['churn_probability'] = model.predict_proba(X)[:, 1]
    
    def get_risk(prob):
        if prob >= 0.6:
            return 'High'
        elif prob >= 0.3:
            return 'Medium'
        else:
            return 'Low'
    
    df['risk_level'] = df['churn_probability'].apply(get_risk)
    df['client_name'] = [f"Client_{i:03d}" for i in df['client_id']]
    
    result = df[['client_id', 'client_name', 'churn_probability',
               'risk_level', 'monthly_spend', 'contract_months',
               'support_tickets', 'last_login_days']].copy()
    result['churn_probability'] = result['churn_probability'].round(3)
    result['monthly_spend'] = result['monthly_spend'].round(2)
    return result.to_dict('records')
@app.get("/api/factors")
def get_churn_factors():
    importances = model.feature_importances_
    return [
        {"factor": f, "importance": round(float(i), 3)}
        for f, i in sorted(zip(features, importances),
                           key=lambda x: x[1], reverse=True)
    ]

@app.get("/api/revenue-forecast")
def get_revenue_forecast():
    df = generate_sample_data(200)
    df['monthly_spend'] = df['monthly_spend'].fillna(df['monthly_spend'].median())
    base_revenue = df['monthly_spend'].sum()
    months = []
    revenue = base_revenue
    for m in range(1, 13):
        monthly_churn = revenue * 0.05
        revenue -= monthly_churn
        months.append({"month": m, "revenue": round(revenue, 2),
                        "churned": round(monthly_churn, 2)})
    return months

@app.get("/api/strategies")
def get_strategies():
    return [
        {"title": "Proactive Support Outreach",
         "impact": "High", "churn_reduction": "2%",
         "description": "High-risk clients ko monthly check-in calls karo"},
        {"title": "Contract Renewal Incentives",
         "impact": "High", "churn_reduction": "1.5%",
         "description": "Long-term contracts par 10% discount do"},
        {"title": "Service Bundling",
         "impact": "Medium", "churn_reduction": "0.8%",
         "description": "Single-service clients ko bundle upgrade offer karo"},
        {"title": "Payment Flexibility",
         "impact": "Medium", "churn_reduction": "0.5%",
         "description": "Delayed payers ko EMI option do"},
        {"title": "Dedicated Account Manager",
         "impact": "High", "churn_reduction": "0.2%",
         "description": "Top 20 high-risk clients ko dedicated manager do"},
    ]