"""
AgriUnity-Antigravity -- Flask Prediction Service (Port 5001)
Loads the pre-trained Random Forest model and serves predictions.
Train first: python train_model.py
"""
import os, json, math
from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np

app = Flask(__name__)
CORS(app)

BASE_DIR  = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")

# Load artefacts once on startup
try:
    RF_MODEL  = joblib.load(os.path.join(MODEL_DIR, "rf_model.pkl"))
    ENCODERS  = joblib.load(os.path.join(MODEL_DIR, "encoders.pkl"))
    with open(os.path.join(MODEL_DIR, "metrics.json")) as f:
        METRICS = json.load(f)
    with open(os.path.join(MODEL_DIR, "known_values.json")) as f:
        KNOWN_VALUES = json.load(f)
    print("Model loaded successfully.")
    MODEL_READY = True
except Exception as e:
    print(f"WARNING: Model not loaded ({e}). Train first with: python train_model.py")
    MODEL_READY = False
    METRICS = {}
    KNOWN_VALUES = {}


def encode_value(col, val):
    le = ENCODERS[col]
    val_lower = str(val).strip().lower()
    classes = list(le.classes_)
    if val_lower in classes:
        return le.transform([val_lower])[0]
    # Fuzzy fallback: partial match
    for cls in classes:
        if val_lower in cls or cls in val_lower:
            return le.transform([cls])[0]
    # Default: pick most common (index 0)
    return 0


@app.route("/health", methods=["GET"])
@app.route("/healthz", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model_ready": MODEL_READY})


@app.route("/predict", methods=["POST"])
def predict():
    if not MODEL_READY:
        return jsonify({"error": "Model not ready. Run python train_model.py first."}), 503

    data = request.get_json(force=True)
    required = ["crop", "state", "season", "month", "quantity_kg"]
    missing = [f for f in required if not data.get(f)]
    if missing:
        return jsonify({"error": f"Missing fields: {missing}"}), 400

    try:
        crop     = encode_value("crop",   data["crop"])
        state    = encode_value("state",  data["state"])
        season   = encode_value("season", data["season"])
        month    = int(data.get("month", 6))
        qty_kg   = float(data["quantity_kg"])

        X = np.array([[crop, state, season, month]])
        pred_quintal = float(RF_MODEL.predict(X)[0])
        pred_per_kg  = round(pred_quintal / 100, 2)
        revenue      = round(pred_per_kg * qty_kg, 2)

        # 7-day trend: small random walk around prediction
        rng = np.random.default_rng(seed=int(crop + state + month))
        deltas = rng.normal(0, pred_per_kg * 0.03, 7).cumsum()
        trend = [round(max(1, pred_per_kg + d), 2) for d in deltas]

        return jsonify({
            "crop": data["crop"],
            "state": data["state"],
            "season": data["season"],
            "predicted_price_per_quintal": round(pred_quintal, 2),
            "predicted_price_per_kg": pred_per_kg,
            "quantity_kg": qty_kg,
            "estimated_revenue": revenue,
            "seven_day_trend": trend,
            "model": "Random Forest (trained on sample mandi data)",
            "disclaimer": "This is a prototype model prediction, not a live market price."
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/metrics", methods=["GET"])
def metrics():
    return jsonify(METRICS)


@app.route("/known-values", methods=["GET"])
def known_values():
    return jsonify(KNOWN_VALUES)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=False)
