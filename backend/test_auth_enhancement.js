const BASE_URL = "http://localhost:3001/api";

async function runAuthEnhancementTests() {
  const { default: fetch } = await import("node-fetch");
  console.log("==================================================================");
  console.log("   AgriUnity Registration & Login Enhancement Test Suite (16 Items)");
  console.log("==================================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, extraInfo = "") {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName} ${extraInfo ? "(" + extraInfo + ")" : ""}`);
      failed++;
    }
  }

  const rand = Math.floor(100000 + Math.random() * 900000);
  const genPhone = (prefix = "98") => prefix + Math.floor(10000000 + Math.random() * 90000000);
  const farmerPhone = genPhone("98");
  const farmerEmail = `farmer_${rand}@example.com`;
  const buyerPhone  = genPhone("97");
  const buyerEmail  = `buyer_${rand}@example.com`;
  const testPassword = "Password@123";

  let farmerToken = null;
  let farmerId = null;
  let buyerToken = null;
  let buyerId = null;

  // -------------------------------------------------------------
  // Test 1: Farmer Registration Succeeds (With Farm Fields)
  // -------------------------------------------------------------
  console.log("--> Testing 1: Farmer Registration Succeeds with Farm Details...");
  const farmerRegRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: `Kavitha Farmer ${rand}`,
      phone: farmerPhone,
      email: farmerEmail,
      password: testPassword,
      confirmPassword: testPassword,
      role: "farmer",
      termsAccepted: true,
      state: "Telangana",
      district: "Warangal",
      village: "Narsampet",
      pincode: "506132",
      farmSize: 5.5,
      primaryCrop: "Cotton",
      soilType: "Black Soil"
    })
  });
  const farmerRegData = await farmerRegRes.json();
  assert(farmerRegRes.status === 201, "Test 1.1: Farmer registration returned HTTP 201");
  assert(!!farmerRegData.token, "Test 1.2: Registration issued JWT authentication token");
  assert(farmerRegData.user?.role === "farmer", "Test 1.3: User role is verified as 'farmer'");
  assert(farmerRegData.user?.state === "Telangana" && farmerRegData.user?.primaryCrop === "Cotton", "Test 1.4: Farm details saved on registration");
  farmerToken = farmerRegData.token;
  farmerId = farmerRegData.user?._id;

  // -------------------------------------------------------------
  // Test 2: Buyer Registration Succeeds
  // -------------------------------------------------------------
  console.log("\n--> Testing 2 & 4: Buyer Registration Succeeds without Farm Fields...");
  const buyerRegRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: `Suresh Trader ${rand}`,
      phone: buyerPhone,
      email: buyerEmail,
      password: testPassword,
      confirmPassword: testPassword,
      role: "buyer",
      termsAccepted: true
    })
  });
  const buyerRegData = await buyerRegRes.json();
  assert(buyerRegRes.status === 201, "Test 2.1: Buyer registration returned HTTP 201");
  assert(!!buyerRegData.token, "Test 2.2: Buyer registration issued JWT authentication token");
  assert(buyerRegData.user?.role === "buyer", "Test 2.3: User role is verified as 'buyer'");
  buyerToken = buyerRegData.token;
  buyerId = buyerRegData.user?._id;

  // -------------------------------------------------------------
  // Test 3: Farmer-Only Fields Are Stripped for Buyers
  // -------------------------------------------------------------
  console.log("\n--> Testing 3: Backend strips farm-specific fields if sent for Buyer...");
  const buyerSneakRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: `Sneaky Buyer ${rand}`,
      phone: genPhone("96"),
      email: `sneaky_${rand}@example.com`,
      password: testPassword,
      confirmPassword: testPassword,
      role: "buyer",
      state: "Telangana",
      district: "Warangal",
      primaryCrop: "Tomato",
      farmSize: 10
    })
  });
  const buyerSneakData = await buyerSneakRes.json();
  assert(buyerSneakRes.status === 201, "Test 3.1: Account creation succeeded");
  assert(!buyerSneakData.user?.farmSize && !buyerSneakData.user?.primaryCrop, "Test 3.2: Farm-specific fields stripped for buyer role");

  // -------------------------------------------------------------
  // Test 5: Duplicate Email Is Rejected (409 Conflict)
  // -------------------------------------------------------------
  console.log("\n--> Testing 5: Duplicate Email is Rejected with HTTP 409 Conflict...");
  const dupEmailRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Duplicate Email Test",
      phone: genPhone("95"),
      email: farmerEmail, // same as farmer
      password: testPassword,
      confirmPassword: testPassword,
      role: "farmer"
    })
  });
  assert(dupEmailRes.status === 409, "Test 5.1: Duplicate email rejected with 409 Conflict");
  const dupEmailData = await dupEmailRes.json();
  assert(dupEmailData.error?.toLowerCase().includes("email"), "Test 5.2: Error message explicitly identifies email collision");

  // -------------------------------------------------------------
  // Test 6: Duplicate Mobile Number Is Rejected (409 Conflict)
  // -------------------------------------------------------------
  console.log("\n--> Testing 6: Duplicate Mobile Number is Rejected with HTTP 409 Conflict...");
  const dupPhoneRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Duplicate Mobile Test",
      phone: farmerPhone, // same as farmer
      email: `other_${rand}@example.com`,
      password: testPassword,
      confirmPassword: testPassword,
      role: "farmer"
    })
  });
  assert(dupPhoneRes.status === 409, "Test 6.1: Duplicate mobile rejected with 409 Conflict");
  const dupPhoneData = await dupPhoneRes.json();
  assert(dupPhoneData.error?.toLowerCase().includes("mobile") || dupPhoneData.error?.toLowerCase().includes("number"), "Test 6.2: Error message explicitly identifies mobile collision");

  // -------------------------------------------------------------
  // Test 7: Invalid Inputs and Password Mismatch Handled
  // -------------------------------------------------------------
  console.log("\n--> Testing 7: Invalid Inputs & Password Mismatch Handled (400 Bad Request)...");
  const mismatchRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Mismatch Test",
      phone: genPhone("94"),
      email: `valid_${rand}@example.com`,
      password: "password123",
      confirmPassword: "password999",
      role: "farmer"
    })
  });
  assert(mismatchRes.status === 400, "Test 7.1: Password mismatch rejected with 400 Bad Request");

  const invalidEmailRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Bad Email Test",
      phone: `93${String(rand).slice(0, 8)}`,
      email: "not-an-email",
      password: "password123",
      confirmPassword: "password123",
      role: "farmer"
    })
  });
  assert(invalidEmailRes.status === 400, "Test 7.2: Invalid email address format rejected with 400");

  const shortPhoneRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Bad Phone Test",
      phone: "12345",
      email: `badphone_${rand}@example.com`,
      password: "password123",
      confirmPassword: "password123",
      role: "farmer"
    })
  });
  assert(shortPhoneRes.status === 400, "Test 7.3: Invalid mobile length rejected with 400");

  // -------------------------------------------------------------
  // Test 8: Login Works Using Registered Mobile Number
  // -------------------------------------------------------------
  console.log("\n--> Testing 8: Login Works Using Registered Mobile Number...");
  const phoneLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: farmerPhone,
      password: testPassword
    })
  });
  const phoneLoginData = await phoneLoginRes.json();
  assert(phoneLoginRes.status === 200, "Test 8.1: Login with 10-digit mobile returned 200 OK");
  assert(!!phoneLoginData.token, "Test 8.2: Token returned on mobile login");
  assert(phoneLoginData.user?.email === farmerEmail, "Test 8.3: Returned correct user matching mobile");

  // -------------------------------------------------------------
  // Test 9: Login Works Using Registered Email Address
  // -------------------------------------------------------------
  console.log("\n--> Testing 9: Login Works Using Registered Email Address...");
  const emailLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: farmerEmail,
      password: testPassword
    })
  });
  const emailLoginData = await emailLoginRes.json();
  assert(emailLoginRes.status === 200, "Test 9.1: Login with email address returned 200 OK");
  assert(!!emailLoginData.token, "Test 9.2: Token returned on email login");
  assert(emailLoginData.user?.phone === farmerPhone, "Test 9.3: Returned correct user matching email");

  // -------------------------------------------------------------
  // Test 10: Incorrect Password Rejected (401 Unauthorized)
  // -------------------------------------------------------------
  console.log("\n--> Testing 10: Incorrect Password Rejected with 401 Unauthorized...");
  const badPassRes = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: farmerEmail,
      password: "WrongPassword!"
    })
  });
  assert(badPassRes.status === 401, "Test 10.1: Incorrect password rejected with 401");

  // -------------------------------------------------------------
  // Test 11: Registration Establishes Authentication Session Securely
  // -------------------------------------------------------------
  console.log("\n--> Testing 11: Auto-Authentication Token Validated Against /auth/me...");
  const meRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  const meData = await meRes.json();
  assert(meRes.status === 200, "Test 11.1: Registration token successfully authenticates /auth/me");
  assert(meData.user?._id === farmerId, "Test 11.2: Authenticated session matches created user ID");

  // -------------------------------------------------------------
  // Test 12: Each Role Reaches the Correct Dashboard / Profile State
  // -------------------------------------------------------------
  console.log("\n--> Testing 12: Role verification for dashboard routing...");
  const buyerMeRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${buyerToken}` }
  });
  const buyerMeData = await buyerMeRes.json();
  assert(buyerMeData.user?.role === "buyer", "Test 12.1: Buyer authenticated as 'buyer'");
  assert(meData.user?.role === "farmer", "Test 12.2: Farmer authenticated as 'farmer'");

  // -------------------------------------------------------------
  // Test 13: Role-Based Authorization cannot be Bypassed
  // -------------------------------------------------------------
  console.log("\n--> Testing 13: Buyer blocked from farmer endpoints (Role Protection)...");
  const sneakCropRes = await fetch(`${BASE_URL}/crops`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${buyerToken}` },
    body: JSON.stringify({
      cropType: "wheat",
      quantityKg: 2000,
      expectedPriceKg: 30
    })
  });
  assert(sneakCropRes.status === 403, "Test 13.1: Buyer blocked from creating crops with 403 Forbidden");

  const sneakGroupRes = await fetch(`${BASE_URL}/groups`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${buyerToken}` },
    body: JSON.stringify({
      name: "Unauthorized Buyer Collective",
      crop: "wheat",
      location: "Warangal"
    })
  });
  assert(sneakGroupRes.status === 403, "Test 13.2: Buyer blocked from creating farmer groups with 403 Forbidden");

  // -------------------------------------------------------------
  // Test 14: Farmer Profile Update (Edit details later via PUT /me)
  // -------------------------------------------------------------
  console.log("\n--> Testing 14: Farmer can complete/update farm details via PUT /auth/me...");
  const updateProfileRes = await fetch(`${BASE_URL}/auth/me`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${farmerToken}` },
    body: JSON.stringify({
      state: "Telangana",
      district: "Warangal",
      village: "Narsampet Town",
      pincode: "506132",
      farmSize: 8.0,
      primaryCrop: "Chilli",
      soilType: "Red Soil"
    })
  });
  const updateProfileData = await updateProfileRes.json();
  assert(updateProfileRes.status === 200, "Test 14.1: PUT /auth/me succeeded with 200 OK");
  assert(updateProfileData.user?.farmSize === 8.0, "Test 14.2: Farm size updated to 8.0 acres");
  assert(updateProfileData.user?.primaryCrop === "Chilli", "Test 14.3: Primary crop updated to Chilli");
  assert(updateProfileData.user?.soilType === "Red Soil", "Test 14.4: Soil type updated to Red Soil");

  // -------------------------------------------------------------
  // Test 15: Existing Integrations (Price Prediction, Groups, Negotiation)
  // -------------------------------------------------------------
  console.log("\n--> Testing 15: Verifying ML Prediction, Farmer Groups & AI Negotiation...");
  // ML Prediction
  const predictRes = await fetch(`${BASE_URL}/prediction`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${farmerToken}` },
    body: JSON.stringify({
      cropType: "tomato",
      state: "Karnataka",
      season: "rabi",
      quantityKg: 1000
    })
  });
  const predictData = await predictRes.json();
  assert(predictRes.status === 200 && (predictData.predicted_price_per_kg || predictData.predicted_price_per_quintal || predictData.cropId), "Test 15.1: Price prediction endpoint functional");

  // Farmer Groups
  const groupsRes = await fetch(`${BASE_URL}/groups`, {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  const groupsData = await groupsRes.json();
  assert(groupsRes.status === 200 && Array.isArray(groupsData.groups), "Test 15.2: Farmer grouping endpoint functional");

  // Negotiation Deal Creation
  const negRes = await fetch(`${BASE_URL}/negotiations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${buyerToken}` },
    body: JSON.stringify({
      crop: "Cotton",
      quantityKg: 2000,
      askingPrice: 85,
      buyerOffer: 75,
      targetPrice: 80,
      minimumPrice: 72,
      farmerId: farmerId
    })
  });
  const negData = await negRes.json();
  assert(negRes.status === 201 && negData.negotiation?._id, "Test 15.3: AI Deal Negotiation endpoint functional");

  // -------------------------------------------------------------
  // Test 16: Account ID Authenticity in Registration Response
  // -------------------------------------------------------------
  console.log("\n--> Testing 16: Success popup data authenticity (No hardcoding)...");
  assert(farmerId && typeof farmerId === "string" && farmerId.length > 5, "Test 16.1: Real backend MongoDB/Store ID generated");
  assert(buyerId && typeof buyerId === "string" && buyerId.length > 5, "Test 16.2: Real Buyer ID generated and returned");

  console.log("\n==================================================================");
  console.log(`   Final Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================================");
  process.exit(failed > 0 ? 1 : 0);
}

runAuthEnhancementTests().catch(err => {
  console.error("Test runner encountered an error:", err);
  process.exit(1);
});
