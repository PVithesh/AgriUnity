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
import pandas as pd

app = Flask(__name__)
CORS(app)

BASE_DIR  = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")
DATA_PATH = os.path.join(BASE_DIR, "data", "mandi_prices.csv")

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

# Load historical mandi dataset
try:
    MANDI_DF = pd.read_csv(DATA_PATH)
    MANDI_DF["date"] = pd.to_datetime(MANDI_DF["date"], errors="coerce")
    MANDI_DF["crop_clean"] = MANDI_DF["crop"].astype(str).str.strip().str.lower()
    MANDI_DF["state_clean"] = MANDI_DF["state"].astype(str).str.strip().str.lower()
    MANDI_DF["market_clean"] = MANDI_DF["market"].astype(str).str.strip()
    DATA_READY = True
    print(f"Historical dataset loaded ({len(MANDI_DF):,} records).")
except Exception as e:
    print(f"WARNING: Historical dataset not loaded ({e}).")
    MANDI_DF = None
    DATA_READY = False

CROP_ALIASES = {
    "soyabean": "soybean",
    "chickpea (gram)": "chickpea",
    "gram": "chickpea",
    "chana": "chickpea",
    "bajra (pearl millet)": "bajra",
    "pearl millet": "bajra"
}

def get_historical_mandi_data(crop_raw, state_raw, market_raw=None, limit=15):
    if not DATA_READY or MANDI_DF is None:
        return {
            "available": False,
            "source": "Prototype Mandi Dataset (Synthetic)",
            "reason": "Historical market dataset is unavailable on the server.",
            "message": "Historical mandi-price data is unavailable for this selection. The model estimate is still available.",
            "observations": []
        }

    if not crop_raw or not state_raw:
        return {
            "available": False,
            "source": "Prototype Mandi Dataset (Synthetic)",
            "reason": "Crop and State are required to retrieve historical mandi observations.",
            "message": "Historical mandi-price data is unavailable for this selection. The model estimate is still available.",
            "observations": []
        }

    crop_key = str(crop_raw).strip().lower()
    crop_key = CROP_ALIASES.get(crop_key, crop_key)
    state_key = str(state_raw).strip().lower()

    # Filter by crop
    subset = MANDI_DF[MANDI_DF["crop_clean"] == crop_key]
    if subset.empty:
        return {
            "available": False,
            "crop": crop_raw,
            "state": state_raw,
            "source": "Prototype Mandi Dataset (Synthetic)",
            "reason": f"No records found for commodity '{crop_raw}' in the prototype mandi dataset.",
            "message": "Historical mandi-price data is unavailable for this selection. The model estimate is still available.",
            "observations": []
        }

    # Filter by state
    subset = subset[subset["state_clean"] == state_key]
    if subset.empty:
        return {
            "available": False,
            "crop": crop_raw,
            "state": state_raw,
            "source": "Prototype Mandi Dataset (Synthetic)",
            "reason": f"Prototype mandi records are unavailable for '{state_raw.title()}' in the reference dataset.",
            "message": "Historical mandi-price data is unavailable for this selection. The model estimate is still available.",
            "observations": []
        }

    # Match Mandi if specified
    market_str = str(market_raw).strip() if market_raw else ""
    is_mandi_selected = bool(
        market_str and market_str.lower() not in ["", "none", "null", "all", "select nearest market / mandi"]
    )

    scope_desc = ""
    matched_market = None

    if is_mandi_selected:
        state_markets = subset["market_clean"].unique().tolist()
        # Exact match (case insensitive)
        matched = [m for m in state_markets if m.lower() == market_str.lower()]
        if not matched:
            # Unambiguous substring match within state
            matched = [m for m in state_markets if market_str.lower() in m.lower() or m.lower() in market_str.lower()]

        if matched:
            matched_market = matched[0]
            subset = subset[subset["market_clean"] == matched_market]
            scope_desc = f"Market: {matched_market} ({state_raw.title()})"
        else:
            return {
                "available": False,
                "crop": crop_raw,
                "state": state_raw,
                "market": market_raw,
                "source": "Prototype Mandi Dataset (Synthetic)",
                "reason": f"No historical records found for mandi '{market_str}' in {state_raw.title()}.",
                "message": "Historical mandi-price data is unavailable for this selection. The model estimate is still available.",
                "observations": []
            }
    else:
        # Broader state-level aggregate scope
        scope_desc = f"State-level modal average ({state_raw.title()} prototype mandis)"

    if subset.empty:
        return {
            "available": False,
            "crop": crop_raw,
            "state": state_raw,
            "source": "Prototype Mandi Dataset (Synthetic)",
            "reason": "Insufficient matching historical records in dataset.",
            "message": "Historical mandi-price data is unavailable for this selection. The model estimate is still available.",
            "observations": []
        }

    # If state-level (multiple mandis), group by date and compute mean modal price
    if not is_mandi_selected:
        grouped = subset.groupby("date").agg({
            "modal_price": "mean",
            "min_price": "mean",
            "max_price": "mean",
            "arrivals_tonnes": "sum"
        }).reset_index().sort_values("date")
    else:
        grouped = subset.sort_values("date")

    # Take most recent `limit` observations
    tail_obs = grouped.tail(limit)
    if tail_obs.empty:
        return {
            "available": False,
            "crop": crop_raw,
            "state": state_raw,
            "source": "Prototype Mandi Dataset (Synthetic)",
            "reason": "No recent observations available for this selection.",
            "message": "Historical mandi-price data is unavailable for this selection. The model estimate is still available.",
            "observations": []
        }

    observations = []
    for _, row in tail_obs.iterrows():
        d_str = row["date"].strftime("%Y-%m-%d")
        observations.append({
            "date": d_str,
            "modal_price": round(float(row["modal_price"]), 2),
            "min_price": round(float(row["min_price"]), 2) if "min_price" in row and not pd.isna(row["min_price"]) else None,
            "max_price": round(float(row["max_price"]), 2) if "max_price" in row and not pd.isna(row["max_price"]) else None,
            "arrivals_tonnes": round(float(row["arrivals_tonnes"]), 1) if "arrivals_tonnes" in row and not pd.isna(row["arrivals_tonnes"]) else None
        })

    start_date = observations[0]["date"]
    end_date = observations[-1]["date"]

    return {
        "available": True,
        "crop": crop_raw,
        "state": state_raw,
        "scope": scope_desc,
        "market": matched_market,
        "source": "Prototype Mandi Dataset (Synthetic)",
        "date_range": {
            "start": start_date,
            "end": end_date
        },
        "observation_count": len(observations),
        "observations": observations,
        "note": f"Synthetic prototype modal APMC prices from {start_date} to {end_date} (prototype dataset coverage spans 2020 through mid-2025 across 8 states; sample_data records formatted after APMC mandis)."
    }


def validate_category(col, val):
    """
    Validates that a category value is recognized and supported by the trained label encoder.
    Returns (encoded_int, None) if supported.
    Returns (None, error_dict) if unsupported.
    """
    if not MODEL_READY or col not in ENCODERS:
        return None, {"error": "Model encoders not ready.", "field": col}

    val_str = str(val).strip().lower()
    if col == "crop":
        val_str = CROP_ALIASES.get(val_str, val_str)

    le = ENCODERS[col]
    classes = list(le.classes_)
    if val_str in classes:
        return int(le.transform([val_str])[0]), None

    # Unsupported value - generate informative response
    supported_list = sorted(classes)
    formatted_supported = ", ".join(s.title() for s in supported_list)

    if col == "state":
        if val_str in ["telangana", "andhra pradesh"]:
            err_msg = (
                f"Crop price prediction is not yet available for {val_str.title()} in the current model. "
                f"The Random Forest model is trained on synthetic prototype mandi-price data covering 8 states: {formatted_supported}. "
                f"Authentic {val_str.title()} market data (AGMARKNET) is planned for future ingestion."
            )
        else:
            err_msg = (
                f"State '{val}' is not supported by the price prediction model. "
                f"Supported prototype states: {formatted_supported}."
            )
    elif col == "crop":
        err_msg = (
            f"Crop '{val}' is not supported by the price prediction model. "
            f"Supported crops ({len(supported_list)}): {formatted_supported}."
        )
    elif col == "season":
        err_msg = (
            f"Season '{val}' is not supported by the price prediction model. "
            f"Supported seasons: {formatted_supported}."
        )
    else:
        err_msg = f"Unsupported value '{val}' for field '{col}'."

    return None, {
        "error": err_msg,
        "field": col,
        "unsupported_value": val,
        "supported_values": supported_list,
        "coverage_available": False
    }


def encode_value(col, val):
    """
    Encodes category value. Raises ValueError on unsupported values to eliminate silent fallback bugs.
    """
    code, err = validate_category(col, val)
    if err:
        raise ValueError(err["error"])
    return code


@app.route("/health", methods=["GET"])
@app.route("/healthz", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model_ready": MODEL_READY})


@app.route("/predict", methods=["POST"])
def predict():
    if not MODEL_READY:
        return jsonify({"error": "Model not ready. Run python train_model.py first."}), 503

    data = request.get_json(force=True) or {}
    required = ["crop", "state"]
    missing = [f for f in required if not data.get(f)]
    if missing:
        return jsonify({"error": f"Missing required fields: {missing}"}), 400

    try:
        # 1. Validate Crop (case-insensitive, alias-aware)
        crop_code, crop_err = validate_category("crop", data["crop"])
        if crop_err:
            return jsonify(crop_err), 422

        # 2. Validate State (case-insensitive)
        state_code, state_err = validate_category("state", data["state"])
        if state_err:
            return jsonify(state_err), 422

        # 3. Validate / derive Season
        month = int(data.get("month") or 6)
        season_val = str(data.get("season") or "").strip().lower()
        if not season_val:
            if 6 <= month <= 10:
                season_val = "kharif"
            elif 4 <= month <= 5:
                season_val = "zaid"
            else:
                season_val = "rabi"

        season_code, season_err = validate_category("season", season_val)
        if season_err:
            return jsonify(season_err), 422

        qty_kg = float(data.get("quantity_kg") or 100)

        X = np.array([[crop_code, state_code, season_code, month]])
        pred_quintal = float(RF_MODEL.predict(X)[0])
        pred_per_kg  = round(pred_quintal / 100, 2)
        revenue      = round(pred_per_kg * qty_kg, 2)

        # 7-day trend: small random walk around prediction (preserved for backwards-compat)
        rng = np.random.default_rng(seed=int(crop_code + state_code + month))
        deltas = rng.normal(0, pred_per_kg * 0.03, 7).cumsum()
        trend = [round(max(1, pred_per_kg + d), 2) for d in deltas]

        # Retrieve prototype historical mandi-price observations matching selection
        hist_data = get_historical_mandi_data(
            crop_raw=data.get("crop"),
            state_raw=data.get("state"),
            market_raw=data.get("market"),
            limit=15
        )

        return jsonify({
            "crop": data["crop"],
            "state": data["state"],
            "season": data.get("season", season_val),
            "predicted_price_per_quintal": round(pred_quintal, 2),
            "predicted_price_per_kg": pred_per_kg,
            "quantity_kg": qty_kg,
            "estimated_revenue": revenue,
            "seven_day_trend": trend,
            "historical_data": hist_data,
            "model": "Random Forest (trained on synthetic prototype mandi data - 8 states)",
            "disclaimer": "This is a prototype model prediction based on synthetic sample data, not a verified live market price."
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/history", methods=["GET", "POST"])
def history():
    if request.method == "POST":
        req_data = request.get_json(force=True) or {}
    else:
        req_data = request.args.to_dict()

    crop = req_data.get("crop") or req_data.get("cropType")
    state = req_data.get("state")
    market = req_data.get("market")
    limit = int(req_data.get("limit") or 15)

    hist_data = get_historical_mandi_data(crop, state, market, limit=limit)
    return jsonify(hist_data)


@app.route("/metrics", methods=["GET"])
def metrics():
    return jsonify(METRICS)


@app.route("/known-values", methods=["GET"])
def known_values():
    return jsonify(KNOWN_VALUES)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=False)
