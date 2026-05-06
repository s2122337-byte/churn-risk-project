import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from imblearn.over_sampling import SMOTE
import joblib

def generate_sample_data(n=10000):
    np.random.seed(42)
    df = pd.DataFrame({
        'client_id': range(n),
        'contract_months': np.random.randint(1, 60, n),
        'monthly_spend': np.random.uniform(500, 50000, n),
        'support_tickets': np.random.randint(0, 20, n),
        'last_login_days': np.random.randint(1, 180, n),
        'services_used': np.random.randint(1, 5, n),
        'payment_delays': np.random.randint(0, 5, n),
    })
    mask = np.random.random(n) < 0.12
    df.loc[mask, 'monthly_spend'] = np.nan
    churn_prob = (
        0.4 * (df['last_login_days'] > 90).astype(int) +
        0.3 * (df['support_tickets'] > 10).astype(int) +
        0.2 * (df['payment_delays'] > 2).astype(int) +
        0.1 * (df['services_used'] < 2).astype(int)
    )
    df['churn'] = (np.random.random(n) < churn_prob * 0.5).astype(int)
    return df

def train_and_save_model():
    df = generate_sample_data()
    
    # NaN fix — inplace nahi, direct assignment
    df['monthly_spend'] = df['monthly_spend'].fillna(df['monthly_spend'].median())
    
    X = df.drop(['client_id', 'churn'], axis=1)
    y = df['churn']
    
    # Har column ka NaN fill karo
    for col in X.columns:
        X[col] = X[col].fillna(X[col].median())
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    sm = SMOTE(random_state=42)
    X_res, y_res = sm.fit_resample(X_train, y_train)
    
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_res, y_res)
    
    joblib.dump(model, 'churn_model.pkl')
    joblib.dump(list(X.columns), 'feature_names.pkl')
    print("Model saved!")
    return model

if __name__ == '__main__':
    train_and_save_model()