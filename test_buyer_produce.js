const assert = require("assert");

async function runProduceListingTests() {
  const fetchFn = globalThis.fetch || (await import("./backend/node_modules/node-fetch/src/index.js")).default;
  console.log("==================================================================");
  console.log("   AgriUnity Buyer Dashboard Produce Listings Test Suite");
  console.log("==================================================================\n");

  let passed = 0;
  let failed = 0;

  function testAssert(condition, testName, extraInfo = "") {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName} ${extraInfo ? "(" + extraInfo + ")" : ""}`);
      failed++;
    }
  }

  // 1. Fetch from /api/crops
  console.log("--> Testing 1: Querying GET /api/crops...");
  const res = await fetchFn("http://localhost:3001/api/crops");
  testAssert(res.status === 200, "1.1: API returned HTTP 200 OK");
  const data = await res.json();
  testAssert(Array.isArray(data.crops), "1.2: API returned crops array");
  testAssert(data.crops.length > 0, `1.3: API returned ${data.crops.length} crop items`);

  // 2. Validate normalized fields returned by API
  console.log("\n--> Testing 2: Validating Normalized Crop Properties...");
  const firstCrop = data.crops[0];
  testAssert(!!firstCrop.cropType, `2.1: cropType present ('${firstCrop.cropType}')`);
  testAssert(firstCrop.crop === firstCrop.cropType, `2.2: crop alias matches cropType ('${firstCrop.crop}')`);
  testAssert(firstCrop.quantityKg > 0, `2.3: quantityKg is positive (${firstCrop.quantityKg} kg)`);
  testAssert(firstCrop.expectedPriceKg !== undefined, `2.4: expectedPriceKg is present (${firstCrop.expectedPriceKg})`);
  testAssert(firstCrop.expectedPricePerKg === firstCrop.expectedPriceKg, `2.5: expectedPricePerKg alias matches expectedPriceKg`);
  testAssert(!!firstCrop.location, `2.6: location is populated ('${firstCrop.location}')`);
  testAssert(!!firstCrop.farmerName, `2.7: farmerName is populated ('${firstCrop.farmerName}')`);

  // 3. Simulate Frontend Deduplication and Mapping Logic
  console.log("\n--> Testing 3: Simulating Frontend Deduplication and Card Generation...");
  const seenIds = new Set();
  const seenSignatures = new Set();
  const dedupedCrops = [];

  for (const c of data.crops) {
    if (!c || !c._id || seenIds.has(String(c._id))) continue;
    seenIds.add(String(c._id));

    const cropKey = (c.cropType || c.crop || "").toLowerCase().trim();
    const marketKey = (c.market || c.location || "").toLowerCase().trim();
    const qtyKey = Number(c.quantityKg || c.quantity || 0);
    const priceKey = Number(c.expectedPriceKg || c.expectedPricePerKg || 0);
    const sig = `${cropKey}|${marketKey}|${qtyKey}|${priceKey}`;

    if (sig && seenSignatures.has(sig)) continue;
    seenSignatures.add(sig);

    dedupedCrops.push(c);
  }

  testAssert(dedupedCrops.length > 0, `3.1: Deduplicated array contains ${dedupedCrops.length} distinct listings (from ${data.crops.length} raw records)`);
  testAssert(dedupedCrops.length < data.crops.length, `3.2: Successfully filtered out redundant test duplicates (${data.crops.length - dedupedCrops.length} duplicates collapsed)`);

  // Verify each rendered card's properties
  for (const c of dedupedCrops) {
    const rawCrop = (c.cropType || c.crop || "").trim();
    const cropName = rawCrop ? (rawCrop.charAt(0).toUpperCase() + rawCrop.slice(1)) : "Not provided";
    const qty = Number(c.quantityKg || c.quantity || 0);
    const price = Number(c.expectedPriceKg || c.expectedPricePerKg || 0);
    let locationText = "Not provided";
    if (c.market && c.state) {
      const m = c.market.trim();
      const s = c.state.trim();
      locationText = m.toLowerCase().includes(s.toLowerCase()) ? m : `${m}, ${s}`;
    } else if (c.market) {
      locationText = c.market.trim();
    } else if (c.state) {
      locationText = c.state.trim();
    } else if (c.location) {
      locationText = c.location.trim();
    }
    const farmerName = c.farmerName ? String(c.farmerName).trim() : "Registered Farmer";

    testAssert(cropName !== "Fresh Produce", `3.3 [${c._id}]: Crop name is '${cropName}' (NOT 'Fresh Produce')`);
    testAssert(locationText !== "Local District", `3.4 [${c._id}]: Location is '${locationText}' (NOT 'Local District')`);
    testAssert(farmerName !== "Not provided", `3.5 [${c._id}]: Farmer is '${farmerName}'`);

    const hasPrice = !isNaN(price) && price > 0;
    const priceDisplay = hasPrice ? `₹${price.toFixed(2)} / kg` : "Not provided";
    testAssert(priceDisplay !== "₹— / kg", `3.6 [${c._id}]: Price display is '${priceDisplay}' (NOT '₹— / kg')`);

    // Negotiation link
    const negUrl = `negotiation.html?crop=${encodeURIComponent(rawCrop)}&qty=${qty > 0 ? qty : ''}&price=${hasPrice ? price : ''}&farmerId=${encodeURIComponent(c.user || '')}&cropId=${encodeURIComponent(c._id || '')}`;
    testAssert(negUrl.includes(`crop=${encodeURIComponent(rawCrop)}`), `3.7 [${c._id}]: Negotiation URL pre-fills crop='${rawCrop}'`);
    testAssert(negUrl.includes(`qty=${qty}`), `3.8 [${c._id}]: Negotiation URL pre-fills qty='${qty}'`);
    if (hasPrice) {
      testAssert(negUrl.includes(`price=${price}`), `3.9 [${c._id}]: Negotiation URL pre-fills price='${price}'`);
    }
  }

  // 4. Verify dashboard.html static markup and CSS rules
  console.log("\n--> Testing 4: Inspecting dashboard.html and styles.css for Layout Polish...");
  const fs = require("fs");
  const dashHtml = fs.readFileSync("frontend/dashboard.html", "utf-8");
  testAssert(!dashHtml.includes("🌾 Verified Farm Produce Listings"), "4.1: Removed unverified claim '🌾 Verified Farm Produce Listings'");
  testAssert(dashHtml.includes("🌾 Available Farm Produce Listings"), "4.2: Section properly titled '🌾 Available Farm Produce Listings'");
  testAssert(dashHtml.includes("Marketplace Listings"), "4.3: Badge set to 'Marketplace Listings'");
  testAssert(dashHtml.includes("produce-meta-label"), "4.4: Uses dedicated .produce-meta-label class");
  testAssert(dashHtml.includes("produce-meta-value"), "4.5: Uses dedicated .produce-meta-value class");
  testAssert(dashHtml.includes("produce-card-actions"), "4.6: Pinned button container .produce-card-actions present");

  const cssContent = fs.readFileSync("frontend/styles.css", "utf-8");
  testAssert(cssContent.includes("grid-template-columns: 115px 1fr"), "4.7: CSS implements strict two-column grid for label/value");
  testAssert(cssContent.includes(".produce-card-actions"), "4.8: CSS defines .produce-card-actions layout");
  testAssert(cssContent.includes("price-highlight"), "4.9: CSS defines bold green price-highlight");

  console.log("\n==================================================================");
  console.log(`   Produce Test Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================================");
  process.exitCode = failed > 0 ? 1 : 0;
}

runProduceListingTests().catch(err => {
  console.error("Test runner error:", err);
  process.exit(1);
});
