/**
 * AgriUnity - ML Prediction Category Coverage Test Suite
 * Validates Phase 1: Removal of silent index-0 fallback and enforcement of HTTP 422
 * on unsupported regions, commodities, and seasons.
 */
const assert = require("assert");
const http = require("http");

const FLASK_URL = "http://127.0.0.1:5001";
const NODE_URL  = "http://127.0.0.1:3001";

function postJson(url, payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const u = new URL(url);
    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data)
      }
    }, res => {
      let body = "";
      res.on("data", chunk => body += chunk);
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

async function runCoverageTests() {
  console.log("==================================================================");
  console.log("   AgriUnity Prediction Category Coverage & Validation Suite");
  console.log("==================================================================");

  let passed = 0;
  let failed = 0;

  function test(desc, fn) {
    try {
      fn();
      console.log(`✅ [PASS] ${desc}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] ${desc} -> ${err.message}`);
      failed++;
    }
  }

  console.log("\n--> 1. Testing Supported Crop & State Combinations (Happy Path)...");
  
  const sup1 = await postJson(`${FLASK_URL}/predict`, {
    crop: "tomato",
    state: "karnataka",
    season: "kharif",
    month: 7,
    quantity_kg: 5000
  });
  test("1.1: Flask /predict returns HTTP 200 for Tomato in Karnataka", () => {
    assert.strictEqual(sup1.status, 200);
    assert(sup1.data.predicted_price_per_kg > 0, "Predicted per-kg rate should be positive");
    assert(sup1.data.predicted_price_per_quintal > 0, "Predicted quintal rate should be positive");
    assert(Array.isArray(sup1.data.seven_day_trend) && sup1.data.seven_day_trend.length === 7, "7-day trend array returned");
  });

  const sup2 = await postJson(`${NODE_URL}/api/prediction/estimate`, {
    cropType: "onion",
    state: "maharashtra",
    harvestMonth: 10,
    quantityKg: 3000
  });
  test("1.2: Node /api/prediction/estimate returns HTTP 200 for Onion in Maharashtra", () => {
    assert.strictEqual(sup2.status, 200);
    assert(sup2.data.predicted_price_per_kg > 0, "Predicted price should be positive");
    assert.strictEqual(sup2.data.crop, "onion");
    assert.strictEqual(sup2.data.state, "maharashtra");
  });

  const supAlias = await postJson(`${NODE_URL}/api/prediction/estimate`, {
    cropType: "soyabean", // alias for soybean
    state: "madhya pradesh",
    harvestMonth: 9
  });
  test("1.3: Normalizes alias 'soyabean' to 'soybean' and returns HTTP 200", () => {
    assert.strictEqual(supAlias.status, 200);
    assert(supAlias.data.predicted_price_per_kg > 0, "Alias prediction succeeds");
  });

  console.log("\n--> 2. Testing Unsupported State: Telangana (HTTP 422)...");
  
  const telFlask = await postJson(`${FLASK_URL}/predict`, {
    crop: "tomato",
    state: "telangana",
    season: "kharif",
    month: 8
  });
  test("2.1: Flask /predict returns HTTP 422 for Telangana", () => {
    assert.strictEqual(telFlask.status, 422);
    assert.strictEqual(telFlask.data.field, "state");
    assert.strictEqual(telFlask.data.coverage_available, false);
    assert(telFlask.data.error.includes("Telangana"), "Error message explicitly references Telangana");
    assert(telFlask.data.error.includes("synthetic prototype"), "Error message notes synthetic prototype corpus");
    assert(telFlask.data.error.includes("AGMARKNET"), "Error message distinguishes authentic AGMARKNET data");
    assert(Array.isArray(telFlask.data.supported_values), "Returns array of supported states");
  });

  const telNode = await postJson(`${NODE_URL}/api/prediction/estimate`, {
    cropType: "tomato",
    state: "telangana",
    harvestMonth: 8
  });
  test("2.2: Node /api/prediction/estimate forwards HTTP 422 for Telangana", () => {
    assert.strictEqual(telNode.status, 422);
    assert.strictEqual(telNode.data.field, "state");
    assert(telNode.data.error.includes("Telangana"));
  });

  console.log("\n--> 3. Testing Unsupported State: Andhra Pradesh (HTTP 422)...");
  
  const apFlask = await postJson(`${FLASK_URL}/predict`, {
    crop: "chickpea",
    state: "andhra pradesh",
    season: "rabi",
    month: 11
  });
  test("3.1: Flask /predict returns HTTP 422 for Andhra Pradesh", () => {
    assert.strictEqual(apFlask.status, 422);
    assert.strictEqual(apFlask.data.field, "state");
    assert.strictEqual(apFlask.data.coverage_available, false);
    assert(apFlask.data.error.includes("Andhra Pradesh"), "Error message explicitly references Andhra Pradesh");
  });

  const apNode = await postJson(`${NODE_URL}/api/prediction/estimate`, {
    cropType: "chickpea",
    state: "andhra pradesh",
    harvestMonth: 11
  });
  test("3.2: Node /api/prediction/estimate forwards HTTP 422 for Andhra Pradesh", () => {
    assert.strictEqual(apNode.status, 422);
    assert.strictEqual(apNode.data.field, "state");
    assert(apNode.data.error.includes("Andhra Pradesh"));
  });

  console.log("\n--> 4. Testing Unsupported Crop (HTTP 422)...");
  
  const cropFlask = await postJson(`${FLASK_URL}/predict`, {
    crop: "coffee",
    state: "karnataka",
    season: "kharif",
    month: 6
  });
  test("4.1: Flask /predict returns HTTP 422 for unsupported crop 'coffee'", () => {
    assert.strictEqual(cropFlask.status, 422);
    assert.strictEqual(cropFlask.data.field, "crop");
    assert(cropFlask.data.error.includes("coffee"), "Error message references unsupported crop");
    assert(cropFlask.data.supported_values.includes("tomato"), "Supported list includes tomato");
    assert(cropFlask.data.supported_values.includes("wheat"), "Supported list includes wheat");
  });

  const cropNode = await postJson(`${NODE_URL}/api/prediction/estimate`, {
    cropType: "dragonfruit",
    state: "gujarat",
    harvestMonth: 6
  });
  test("4.2: Node /api/prediction/estimate forwards HTTP 422 for 'dragonfruit'", () => {
    assert.strictEqual(cropNode.status, 422);
    assert.strictEqual(cropNode.data.field, "crop");
    assert(cropNode.data.error.includes("dragonfruit"));
  });

  console.log("\n--> 5. Testing Unsupported Season (HTTP 422)...");
  
  const seasonFlask = await postJson(`${FLASK_URL}/predict`, {
    crop: "rice",
    state: "punjab",
    season: "monsoon", // invalid season
    month: 7
  });
  test("5.1: Flask /predict returns HTTP 422 for unsupported season 'monsoon'", () => {
    assert.strictEqual(seasonFlask.status, 422);
    assert.strictEqual(seasonFlask.data.field, "season");
    assert(seasonFlask.data.error.includes("monsoon"));
    assert.deepStrictEqual(seasonFlask.data.supported_values, ["kharif", "rabi", "zaid"]);
  });

  console.log("\n--> 6. Verifying Valid Prediction Still Works Reliably...");
  
  const validFlask = await postJson(`${FLASK_URL}/predict`, {
    crop: "wheat",
    state: "punjab",
    season: "rabi",
    month: 3,
    quantity_kg: 10000
  });
  test("6.1: Valid prediction for Wheat in Punjab calculates expected revenue", () => {
    assert.strictEqual(validFlask.status, 200);
    assert(validFlask.data.predicted_price_per_kg > 0);
    assert(validFlask.data.estimated_revenue > 0);
    assert.strictEqual(validFlask.data.quantity_kg, 10000);
    assert.strictEqual(validFlask.data.crop, "wheat");
    assert.strictEqual(validFlask.data.state, "punjab");
  });

  console.log("\n==================================================================");
  console.log(`   Final Coverage Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runCoverageTests().catch(err => {
  console.error("Test execution fatal error:", err);
  process.exit(1);
});

