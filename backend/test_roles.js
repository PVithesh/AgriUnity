const BASE_URL = "http://localhost:3001/api";

async function runTests() {
  const { default: fetch } = await import("node-fetch");
  console.log("=================================================");
  console.log("   AgriUnity Role-Based Access Control Test Suite");
  console.log("=================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName}`);
      failed++;
    }
  }

  const rand = Math.floor(1000 + Math.random() * 9000);
  const farmerPhone = `900000${rand}`;
  const buyerPhone = `910000${rand}`;
  const farmerEmail = `farmer_${rand}@example.com`;
  const buyerEmail = `buyer_${rand}@example.com`;

  // 1. Register a new Farmer with required fields
  console.log("1. Testing Farmer Registration (Required Fields)...");
  const farmerRegRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: `Kishore Farmer ${rand}`,
      phone: farmerPhone,
      email: farmerEmail,
      location: "Warangal, Telangana",
      password: "password123",
      confirmPassword: "password123",
      role: "farmer"
    })
  });
  const farmerRegData = await farmerRegRes.json();
  assert(farmerRegRes.status === 201, "Farmer registration returned 201");
  assert(farmerRegData.user?.role === "farmer", "Farmer role correctly saved as 'farmer'");
  assert(farmerRegData.user?.name === `Kishore Farmer ${rand}`, "Farmer name persisted");
  assert(farmerRegData.user?.email === farmerEmail, "Farmer email persisted");
  assert(farmerRegData.user?.location === "Warangal, Telangana", "Farmer location persisted");
  const farmerToken = farmerRegData.token;

  // 2. Register a new Buyer with required fields
  console.log("\n2. Testing Buyer Registration (Required Fields)...");
  const buyerRegRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: `Rajesh Buyer ${rand}`,
      phone: buyerPhone,
      email: buyerEmail,
      location: "Hyderabad, Telangana",
      password: "password123",
      confirmPassword: "password123",
      role: "buyer"
    })
  });
  const buyerRegData = await buyerRegRes.json();
  assert(buyerRegRes.status === 201, "Buyer registration returned 201");
  assert(buyerRegData.user?.role === "buyer", "Buyer role correctly saved as 'buyer'");
  assert(buyerRegData.user?.name === `Rajesh Buyer ${rand}`, "Buyer name persisted");
  assert(buyerRegData.user?.email === buyerEmail, "Buyer email persisted");
  assert(buyerRegData.user?.location === "Hyderabad, Telangana", "Buyer location persisted");
  const buyerToken = buyerRegData.token;

  // 3. Verify Server-Side Role Retrieval (/api/auth/me)
  console.log("\n3. Testing /api/auth/me server-authenticated role check...");
  const farmerMeRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  const farmerMe = await farmerMeRes.json();
  assert(farmerMe.user?.role === "farmer", "Server returned authenticated role 'farmer'");

  const buyerMeRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${buyerToken}` }
  });
  const buyerMe = await buyerMeRes.json();
  assert(buyerMe.user?.role === "buyer", "Server returned authenticated role 'buyer'");

  // 4. Role Authorization: Farmer calls farmer endpoints
  console.log("\n4. Testing Farmer Permissions...");
  const cropAddRes = await fetch(`${BASE_URL}/crops`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${farmerToken}` },
    body: JSON.stringify({
      cropType: "onion",
      market: "Warangal APMC",
      quantityKg: 3000,
      expectedPriceKg: 22,
      season: "rabi"
    })
  });
  assert(cropAddRes.status === 201, "Farmer allowed to create crop harvest (201)");

  const farmerMyCropsRes = await fetch(`${BASE_URL}/crops/my`, {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  const farmerMyCrops = await farmerMyCropsRes.json();
  assert(farmerMyCropsRes.status === 200, "Farmer allowed to fetch /crops/my (200)");
  assert(farmerMyCrops.crops?.length > 0, "Farmer harvest listing returned");

  // 5. Role Authorization: Buyer CANNOT call farmer-only endpoints (403 Forbidden)
  console.log("\n5. Testing Security: Buyer blocked from farmer-only APIs...");
  const buyerCropAddRes = await fetch(`${BASE_URL}/crops`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${buyerToken}` },
    body: JSON.stringify({
      cropType: "tomato",
      quantityKg: 5000,
      expectedPriceKg: 25
    })
  });
  assert(buyerCropAddRes.status === 403, "Buyer blocked from POST /api/crops with 403 Forbidden");

  const buyerMyCropsRes = await fetch(`${BASE_URL}/crops/my`, {
    headers: { Authorization: `Bearer ${buyerToken}` }
  });
  assert(buyerMyCropsRes.status === 403, "Buyer blocked from GET /api/crops/my with 403 Forbidden");

  const buyerCreateGroupRes = await fetch(`${BASE_URL}/groups`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${buyerToken}` },
    body: JSON.stringify({
      name: "Illicit Buyer Group",
      crop: "tomato",
      location: "Hyderabad"
    })
  });
  assert(buyerCreateGroupRes.status === 403, "Buyer blocked from POST /api/groups with 403 Forbidden");

  // 6. Buyer browsing produce and creating purchase negotiation
  console.log("\n6. Testing Buyer Produce Search & Deal Creation...");
  const browseRes = await fetch(`${BASE_URL}/crops?crop=tomato`);
  const browseData = await browseRes.json();
  assert(browseRes.status === 200, "Buyer can browse /api/crops?crop=tomato (200)");
  assert(Array.isArray(browseData.crops), "Produce marketplace returns array of crops");

  const buyerOfferRes = await fetch(`${BASE_URL}/negotiations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${buyerToken}` },
    body: JSON.stringify({
      crop: "tomato",
      quantityKg: 4000,
      askingPrice: 26,
      buyerOffer: 20,
      targetPrice: 23,
      minimumPrice: 18,
      farmerId: farmerMe.user._id
    })
  });
  const buyerOfferData = await buyerOfferRes.json();
  assert(buyerOfferRes.status === 201, "Buyer can initiate negotiation (201)");
  assert(buyerOfferData.negotiation?.initiatorRole === "buyer", "Negotiation initiatorRole recorded as 'buyer'");
  assert(String(buyerOfferData.negotiation?.buyer) === String(buyerMe.user._id), "Negotiation associated with correct buyer ID");

  console.log("\n=================================================");
  console.log(`   Test Results: ${passed} Passed, ${failed} Failed`);
  console.log("=================================================");
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => {
  console.error("Test runner error:", err);
  process.exit(1);
});
