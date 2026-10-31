import urllib.request
import json
import sys

# Ensure stdout handles UTF-8 on Windows
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

def test_api():
    print("=== 1. Testing Health Endpoints ===")
    with urllib.request.urlopen("http://localhost:5001/health") as r:
        ml_health = json.loads(r.read())
        print(f"Flask ML Health: status={ml_health.get('status')}, model_ready={ml_health.get('model_ready')}")
        assert ml_health.get("status") == "ok"
        assert ml_health.get("model_ready") is True

    with urllib.request.urlopen("http://localhost:3001/api/health") as r:
        node_health = json.loads(r.read())
        print(f"Node API Health: status={node_health.get('status')}, service={node_health.get('service')}")
        assert node_health.get("status") == "ok"

    print("\n=== 2. Testing ML Known Values & Metrics ===")
    with urllib.request.urlopen("http://localhost:3001/api/prediction/known-values") as r:
        kv = json.loads(r.read())
        crops = kv.get("crop", [])
        states = kv.get("state", [])
        print(f"Crops ({len(crops)}): {crops}")
        print(f"States ({len(states)}): {states}")

    with urllib.request.urlopen("http://localhost:3001/api/prediction/metrics") as r:
        m = json.loads(r.read())
        rf = m.get("random_forest", {})
        print(f"Random Forest Metrics: R2={rf.get('r2')} | MAE=Rs {rf.get('mae')}/quintal | Samples={rf.get('train_samples')}")

    print("\n=== 3. Testing Seeded Login & JWT ===")
    login_data = json.dumps({"phone": "9876543210", "password": "password123"}).encode()
    req = urllib.request.Request("http://localhost:3001/api/auth/login", data=login_data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as r:
        res = json.loads(r.read())
        token = res.get("token")
        user = res.get("user", {})
        print(f"Logged in as: {user.get('name')} (Role: {user.get('role')}, Phone: {user.get('phone')})")
        assert token is not None

    print("\n=== 4. Testing ML Price Prediction ===")
    # 4a. Supported Region Prediction (Happy Path)
    pred_data = json.dumps({
        "cropType": "tomato",
        "state": "karnataka",
        "market": "Yeshwanthpur (Bengaluru APMC)",
        "season": "kharif",
        "harvestMonth": 10,
        "quantityKg": 5000
    }).encode()
    req = urllib.request.Request("http://localhost:3001/api/prediction", data=pred_data, headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}"
    })
    with urllib.request.urlopen(req) as r:
        pred_res = json.loads(r.read())
        print(f"Supported Prediction: Crop: {pred_res.get('crop')} | State: {pred_res.get('state')} | Quantity: {pred_res.get('quantity_kg')} kg")
        print(f"Predicted Price: Rs {pred_res.get('predicted_price_per_quintal')}/quintal (Rs {pred_res.get('predicted_price_per_kg')}/kg)")
        print(f"Estimated Revenue: Rs {pred_res.get('estimated_revenue'):,}")
        print(f"7-Day Trend: {pred_res.get('seven_day_trend')}")
        print(f"Model: {pred_res.get('model')}")
        print(f"Saved Crop Record ID: {pred_res.get('cropId')}")
        assert pred_res.get("predicted_price_per_kg") > 0

    # 4b. Unsupported Region Rejection (Phase 1 Fix: HTTP 422)
    unsupported_data = json.dumps({
        "cropType": "tomato",
        "state": "telangana",
        "season": "kharif",
        "harvestMonth": 10,
        "quantityKg": 5000
    }).encode()
    req_unsup = urllib.request.Request("http://localhost:3001/api/prediction", data=unsupported_data, headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}"
    })
    try:
        with urllib.request.urlopen(req_unsup) as r:
            assert False, "Should have received HTTP 422 for unsupported Telangana"
    except urllib.error.HTTPError as e:
        print(f"Unsupported State Validation: HTTP {e.code} correctly returned for Telangana")
        assert e.code == 422
        err_body = json.loads(e.read())
        print(f"Coverage Notice: {err_body.get('error')[:90]}...")
        assert err_body.get("field") == "state"

    print("\n=== 5. Testing Farmer Groups Listing & Creation ===")
    req = urllib.request.Request("http://localhost:3001/api/groups", headers={"Authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req) as r:
        groups_res = json.loads(r.read())
        groups = groups_res.get("groups", [])
        print(f"Found {len(groups)} existing farmer groups:")
        for g in groups:
            print(f"  * {g.get('name')} | Crop: {g.get('crop')} | Total: {g.get('totalQuantityKg')} kg | Status: {g.get('status')}")

    # Create new group
    new_group_payload = json.dumps({
        "name": "Hyderabad Organic Tomato Cluster",
        "crop": "tomato",
        "location": "Rangareddy, Telangana",
        "description": "Bulk selling to retail chains.",
        "quantityKg": 3000
    }).encode()
    req = urllib.request.Request("http://localhost:3001/api/groups", data=new_group_payload, headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}"
    })
    with urllib.request.urlopen(req) as r:
        ng_res = json.loads(r.read())
        print(f"Created new group: {ng_res.get('group', {}).get('name')}")

    print("\n=== 6. Testing AI Negotiation Start & Interactive Chat ===")
    neg_data = json.dumps({
        "crop": "tomato",
        "quantityKg": 5000,
        "askingPrice": 28.0,
        "buyerOffer": 19.0,
        "targetPrice": 24.0,
        "minimumPrice": 21.0
    }).encode()
    req = urllib.request.Request("http://localhost:3001/api/negotiations", data=neg_data, headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}"
    })
    with urllib.request.urlopen(req) as r:
        neg_res = json.loads(r.read())
        neg = neg_res.get("negotiation", {})
        neg_id = neg.get("_id")
        print(f"Negotiation Session Started: ID = {neg_id}")
        print(f"AI Opening: {neg.get('messages', [{}])[0].get('content')}")

    print("\n=== 7. Sending Counter-Offer Message to AI Mediator ===")
    msg_data = json.dumps({
        "content": "Our crop is fresh Grade-A harvested yesterday. Rs 19 is too low, we request Rs 25.",
        "offerPrice": 25.0
    }).encode()
    req = urllib.request.Request(f"http://localhost:3001/api/negotiations/{neg_id}/message", data=msg_data, headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}"
    })
    with urllib.request.urlopen(req) as r:
        msg_res = json.loads(r.read())
        last_msg = msg_res.get("negotiation", {}).get("messages", [])[-1]
        print(f"AI Mediator Responded: {last_msg.get('content')}")
        print(f"New Revised Buyer Offer: Rs {last_msg.get('offer')}/kg")

    print("\n[SUCCESS] ALL END-TO-END TESTS PASSED CLEANLY!")

if __name__ == "__main__":
    try:
        test_api()
    except urllib.error.HTTPError as e:
        print(f"\n[FAILED] HTTPError {e.code}: {e.read().decode()}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
    except Exception as e:
        print(f"\n[FAILED] Test failed with error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
