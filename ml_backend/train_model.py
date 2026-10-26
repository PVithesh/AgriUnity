"""
AgriUnity-Antigravity -- ML Training Script
Trains Random Forest + Linear Regression on mandi prices dataset.
Run: python train_model.py
"""
import os, warnings, json
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import joblib

warnings.filterwarnings("ignore")

BASE_DIR  = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "data", "mandi_prices.csv")
MODEL_DIR = os.path.join(BASE_DIR, "models")
os.makedirs(MODEL_DIR, exist_ok=True)

print("[1/5] Loading dataset...")
df = pd.read_csv(DATA_PATH)
print(f"      Rows: {len(df):,}  Columns: {list(df.columns)}")
df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
REQUIRED = ["crop", "state", "season", "date", "modal_price"]
df = df.dropna(subset=REQUIRED)
df = df[df["modal_price"] > 0]
df = df.drop_duplicates()
df["crop"]   = df["crop"].str.strip().str.lower()
df["state"]  = df["state"].str.strip().str.lower()
df["season"] = df["season"].str.strip().str.lower()
df["date"]   = pd.to_datetime(df["date"], errors="coerce")
df = df.dropna(subset=["date"])
df["month"]  = df["date"].dt.month
print(f"      After cleaning: {len(df):,} rows")
print(f"      Crops: {sorted(df['crop'].unique())}")

print("[2/5] Encoding features...")
encoders = {}
CAT_COLS = ["crop", "state", "season"]
for col in CAT_COLS:
    le = LabelEncoder()
    df[col + "_enc"] = le.fit_transform(df[col])
    encoders[col] = le

FEATURE_COLS = [c + "_enc" for c in CAT_COLS] + ["month"]
TARGET_COL   = "modal_price"

df_sorted = df.sort_values("date")
X_sorted  = df_sorted[FEATURE_COLS].values
y_sorted  = df_sorted[TARGET_COL].values
split_idx = int(len(df_sorted) * 0.80)
X_train, X_test = X_sorted[:split_idx], X_sorted[split_idx:]
y_train, y_test = y_sorted[:split_idx], y_sorted[split_idx:]
print(f"      Train: {len(X_train):,}   Test: {len(X_test):,}")

print("[3/5] Training Random Forest Regressor...")
rf = RandomForestRegressor(n_estimators=200, max_depth=16, min_samples_leaf=4, n_jobs=-1, random_state=42)
rf.fit(X_train, y_train)
rf_preds = rf.predict(X_test)
rf_mae   = mean_absolute_error(y_test, rf_preds)
rf_rmse  = float(np.sqrt(mean_squared_error(y_test, rf_preds)))
rf_r2    = r2_score(y_test, rf_preds)
print(f"      RF  -> MAE={rf_mae:.2f}  RMSE={rf_rmse:.2f}  R2={rf_r2:.4f}")

print("[4/5] Training Linear Regression (baseline)...")
lr = LinearRegression()
lr.fit(X_train, y_train)
lr_preds = lr.predict(X_test)
lr_mae   = mean_absolute_error(y_test, lr_preds)
lr_rmse  = float(np.sqrt(mean_squared_error(y_test, lr_preds)))
lr_r2    = r2_score(y_test, lr_preds)
print(f"      LR  -> MAE={lr_mae:.2f}  RMSE={lr_rmse:.2f}  R2={lr_r2:.4f}")

print("[5/5] Saving artefacts...")
joblib.dump(rf,       os.path.join(MODEL_DIR, "rf_model.pkl"))
joblib.dump(encoders, os.path.join(MODEL_DIR, "encoders.pkl"))

known_values = {col: list(le.classes_) for col, le in encoders.items()}
metrics = {
    "random_forest": {"mae": round(rf_mae, 2), "rmse": round(rf_rmse, 2), "r2": round(rf_r2, 4),
                      "train_samples": int(len(X_train)), "test_samples": int(len(X_test))},
    "linear_regression": {"mae": round(lr_mae, 2), "rmse": round(lr_rmse, 2), "r2": round(lr_r2, 4)},
    "features": FEATURE_COLS, "target": TARGET_COL,
    "note": "Price in Rs/quintal (100 kg). Divide by 100 for Rs/kg. Trained on sample AGMARKNET-style data."
}
with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
    json.dump(metrics, f, indent=2)
with open(os.path.join(MODEL_DIR, "known_values.json"), "w") as f:
    json.dump(known_values, f, indent=2)

print("\nTraining complete.")
print(f"  MAE : Rs{rf_mae:.2f}/quintal")
print(f"  RMSE: Rs{rf_rmse:.2f}/quintal")
print(f"  R2  : {rf_r2:.4f}")
