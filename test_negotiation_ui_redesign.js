const fs = require("fs");
const path = require("path");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3001/api";

async function runTests() {
  console.log("==================================================================");
  console.log("   AgriUnity AI Negotiation UI Redesign Test Suite");
  console.log("==================================================================");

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

  // 1. Inspect negotiation.html DOM Structure
  console.log("\n--> Section 1: Validating 3-Panel DOM Architecture in negotiation.html...");
  const htmlPath = path.join(__dirname, "frontend", "negotiation.html");
  const html = fs.readFileSync(htmlPath, "utf-8");

  // Three-panel layout container
  assert(html.includes('class="negotiation-layout"'), "1.1: Container .negotiation-layout exists");
  assert(html.includes('class="deal-details-panel"'), "1.2: Panel 1 (Left): .deal-details-panel exists");
  assert(html.includes('class="chat-workspace-panel"'), "1.3: Panel 2 (Center): .chat-workspace-panel exists");
  assert(html.includes('class="deal-tracker-panel"'), "1.4: Panel 3 (Right): .deal-tracker-panel exists");

  // Left Panel Elements
  assert(html.includes('id="negForm"'), "1.5: Deal parameters form #negForm present");
  assert(html.includes('id="negCrop"'), "1.6: Crop selector #negCrop present");
  assert(html.includes('id="negQty"'), "1.7: Quantity input #negQty present");
  assert(html.includes('id="negAsking"'), "1.8: Asking rate input #negAsking present");
  assert(html.includes('id="negBuyerOffer"'), "1.9: Buyer offer input #negBuyerOffer present");
  assert(html.includes('id="negTarget"'), "1.10: Target rate input #negTarget present");
  assert(html.includes('id="negMinimum"'), "1.11: Floor price input #negMinimum present");
  assert(html.includes('id="startNegBtn"'), "1.12: Initiate button #startNegBtn present");
  assert(html.includes('class="floor-safeguard-box"'), "1.13: Floor safeguard callout present");
  assert(html.includes('id="myNegsList"'), "1.14: Negotiation archives section #myNegsList present");
  assert(html.includes('id="toggleArchiveBtn"'), "1.15: Collapsible archive toggle button #toggleArchiveBtn present");
  assert(html.includes('id="archiveCountBadge"'), "1.16: Archive count badge #archiveCountBadge present");
  assert(html.includes('id="archiveChevron"'), "1.17: Archive chevron icon #archiveChevron present");
  assert(html.includes('id="archiveCollapseBody"'), "1.18: Collapsible body #archiveCollapseBody present");
  assert(html.includes('id="myNegsContainer"'), "1.19: Archive cards container #myNegsContainer present");

  // Center Panel Elements
  assert(html.includes('class="chat-workspace-card"'), "1.20: Chat workspace card present");
  assert(html.includes('class="chat-workspace-header"'), "1.21: Chat workspace header present");
  assert(html.includes('class="chat-agent-pulse"'), "1.22: Agent online pulse indicator present");
  assert(html.includes('id="chatSubtitle"'), "1.23: Dynamic subtitle #chatSubtitle present");
  assert(html.includes('id="chatRoundBadge"'), "1.24: Status/round badge #chatRoundBadge present");
  assert(html.includes('id="chatBox"'), "1.25: Scrollable transcript container #chatBox present");
  assert(html.includes('id="chatComposerWrap"'), "1.26: Bottom pinned composer #chatComposerWrap present");
  assert(html.includes('id="chatInput"'), "1.27: Input row #chatInput present");
  assert(html.includes('id="chatMsgInput"'), "1.28: Message text input #chatMsgInput present");
  assert(html.includes('id="counterPrice"'), "1.29: Counter rate input #counterPrice present");
  assert(html.includes('id="sendMsgBtn"'), "1.30: Send button #sendMsgBtn present");

  // Right Panel Elements
  assert(html.includes('class="deal-tracker-card"'), "1.31: Deal tracker card present");
  assert(html.includes('class="tracker-header"'), "1.32: Tracker header present");
  assert(html.includes('id="negStatus"'), "1.33: Status indicator #negStatus present");
  assert(html.includes('id="trackerEmpty"'), "1.34: Empty state #trackerEmpty present");
  assert(html.includes('id="trackerActive"'), "1.35: Active tracker container #trackerActive present");
  assert(html.includes('id="trMinimum"'), "1.36: Enforced floor metric #trMinimum present");
  assert(html.includes('id="trTarget"'), "1.37: Target rate metric #trTarget present");
  assert(html.includes('id="trBuyerOffer"'), "1.38: Buyer offer metric #trBuyerOffer present");
  assert(html.includes('id="trAskingPrice"'), "1.39: Asking rate metric #trAskingPrice present");
  assert(html.includes('id="trackGap"'), "1.40: Gap metric #trackGap present");
  assert(html.includes('id="gapFill"'), "1.41: Gap progress bar #gapFill present");
  assert(html.includes('id="trRevenue"'), "1.42: Revenue metric #trRevenue present");
  assert(html.includes('id="dealActions"'), "1.43: Deal action buttons container #dealActions present");
  assert(html.includes('id="acceptBtn"'), "1.44: Accept button #acceptBtn present");
  assert(html.includes('id="rejectBtn"'), "1.45: Reject button #rejectBtn present");
  assert(html.includes('id="dealFinal"'), "1.46: Agreed banner #dealFinal present");
  assert(html.includes('id="finalPrice"'), "1.47: Final price metric #finalPrice present");
  assert(html.includes('id="finalRevenue"'), "1.48: Final revenue metric #finalRevenue present");
  assert(html.includes('id="dealRejected"'), "1.49: Rejected banner #dealRejected present");

  // 2. Inspect CSS Styles in styles.css
  console.log("\n--> Section 2: Validating CSS Styling & Responsive Layout Rules...");
  const cssPath = path.join(__dirname, "frontend", "styles.css");
  const css = fs.readFileSync(cssPath, "utf-8");

  assert(css.includes(".negotiation-layout {") && css.includes("grid-template-columns: 290px minmax(380px, 1fr) 290px;"), "2.1: Desktop 3-panel CSS grid layout defined");
  assert(css.includes(".deal-tracker-card {") && css.includes("position: sticky;") && css.includes("top: 88px;"), "2.2: Sticky positioning on right tracker defined");
  assert(!css.match(/\.deal-tracker-card\s*\{[^}]*overflow-y:\s*auto/), "2.3: Live Deal Tracker has no internal overflow-y: auto scrolling");
  assert(!css.match(/\.deal-tracker-card\s*\{[^}]*max-height:\s*calc/), "2.4: Live Deal Tracker has no max-height restriction allowing natural expansion");
  assert(!css.includes(".deal-tracker-card::-webkit-scrollbar"), "2.5: No internal vertical scrollbar styling on .deal-tracker-card");
  assert(css.includes(".chat-box {") && css.includes("overflow-y: auto;"), "2.6: Chat box independent vertical scroll defined");
  assert(css.includes(".chat-msg.farmer") && css.includes("align-self: flex-end;"), "2.7: Farmer message aligned to right");
  assert(css.includes(".chat-msg.ai_mediator") && css.includes("align-self: flex-start;"), "2.8: AI mediator message aligned to left with emerald border");
  assert(css.includes("@media (max-width: 660px)") && css.includes("grid-template-columns: 1fr;"), "2.9: Mobile breakpoint stacks panels vertically");
  assert(!css.match(/@media[^{]+\{[^}]*\.deal-tracker-card\s*\{[^}]*overflow-y/), "2.10: Responsive breakpoints maintain zero internal vertical scrolling on tracker");

  // 3. Live Backend Negotiation Flow Verification
  console.log("\n--> Section 3: Executing Live End-to-End Negotiation Flow against Backend...");
  try {
    // 3.1 Register / Login a test user
    const userEmail = `farmer_neg_${Date.now()}@example.com`;
    const userMobile = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Farmer Neg",
        email: userEmail,
        password: "Password123!",
        confirmPassword: "Password123!",
        role: "farmer",
        phone: userMobile,
        termsAccepted: true,
        farmSize: 5.5,
        primaryCrop: "Tomato"
      })
    });
    const regData = await regRes.json();
    assert(regRes.status === 201 && regData.token, "3.1: Successfully registered test farmer with token");
    const token = regData.token;

    // 3.2 Initiate Negotiation (First opened deal)
    const startRes = await fetch(`${BASE_URL}/negotiations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        crop: "tomato",
        quantityKg: 5000,
        askingPrice: 28.0,
        buyerOffer: 20.0,
        targetPrice: 25.0,
        minimumPrice: 22.0
      })
    });
    const startData = await startRes.json();
    assert(startRes.status === 201 && startData.negotiation, "3.2: POST /api/negotiations starts negotiation");
    const neg1 = startData.negotiation;
    assert(neg1.crop === "tomato" && neg1.quantityKg === 5000, "3.3: Negotiation parameters properly populated");
    assert(neg1.askingPrice === 28.0 && neg1.buyerOffer === 20.0, "3.4: Initial asking price (₹28) and buyer offer (₹20) match");
    assert(neg1.messages && neg1.messages.length === 1, "3.5: Initial AI mediator message generated");
    assert(neg1.status === "active", "3.6: Negotiation status is 'active'");

    // Initial Tracker Metrics Calculation Verification
    const initialRev = Math.round(neg1.buyerOffer * neg1.quantityKg);
    assert(initialRev === 100000, `3.7: Initial estimated deal value is ₹${initialRev} (₹20 x 5000kg)`);
    const initialGap = Math.max(0, neg1.targetPrice - neg1.buyerOffer);
    assert(initialGap === 5.0, `3.8: Initial price gap to target is ₹${initialGap}/kg`);

    // 3.3 Send Counter Offer & Verify Tracker Values Actually Change
    const msgRes = await fetch(`${BASE_URL}/negotiations/${neg1._id}/message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        content: "I can consider ₹24.50/kg for prompt payment and immediate transport.",
        offerPrice: 24.5
      })
    });
    const msgData = await msgRes.json();
    assert(msgRes.status === 200 && msgData.negotiation, "3.9: POST /api/negotiations/:id/message sends counter");
    const negUpdated = msgData.negotiation;
    assert(negUpdated.messages.length >= 3, "3.10: Conversation contains farmer counter and AI mediator response");
    assert(negUpdated.status === "countered", "3.11: Status updated to 'countered'");
    assert(negUpdated.askingPrice === 24.5, `3.12: Farmer revised asking price updated in deal: ₹${negUpdated.askingPrice}/kg (was ₹28.00)`);
    assert(negUpdated.buyerOffer !== neg1.buyerOffer, `3.13: Live tracker buyer offer changed: ₹${negUpdated.buyerOffer}/kg (was ₹${neg1.buyerOffer}/kg)`);
    const updatedRev = Math.round(negUpdated.buyerOffer * negUpdated.quantityKg);
    assert(updatedRev !== initialRev, `3.14: Live tracker estimated revenue dynamically updated to ₹${updatedRev} (was ₹${initialRev})`);
    const updatedGap = Math.max(0, negUpdated.targetPrice - negUpdated.buyerOffer);
    assert(updatedGap < initialGap, `3.15: Price gap reduced from ₹${initialGap}/kg to ₹${updatedGap}/kg`);

    // 3.4 Verify Protection: Failed API action does not create false deal state
    // Create deal where offer is strictly below floor price to test accept rejection
    const floorTestRes = await fetch(`${BASE_URL}/negotiations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        crop: "wheat",
        quantityKg: 2000,
        askingPrice: 30.0,
        buyerOffer: 18.0,
        targetPrice: 26.0,
        minimumPrice: 24.0
      })
    });
    const floorTestData = await floorTestRes.json();
    const floorNeg = floorTestData.negotiation;
    assert(floorNeg.buyerOffer < floorNeg.minimumPrice, "3.16: Test deal created with offer (₹18) below minimum floor (₹24)");

    const badAcceptRes = await fetch(`${BASE_URL}/negotiations/${floorNeg._id}/accept`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      }
    });
    const badAcceptData = await badAcceptRes.json();
    assert(badAcceptRes.status === 400 && badAcceptData.offerBelowMinimum, "3.17: Backend blocks accept when offer is below floor price");

    // Verify deal is NOT accepted in database
    const verifyNegRes = await fetch(`${BASE_URL}/negotiations/${floorNeg._id}`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    const verifyNegData = await verifyNegRes.json();
    assert(verifyNegData.negotiation.status !== "accepted", "3.18: Failed accept action does NOT create false accepted state (still active)");

    // 3.5 Accept Deal & Verify Authoritative Final State
    const acceptRes = await fetch(`${BASE_URL}/negotiations/${neg1._id}/accept`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      }
    });
    const acceptData = await acceptRes.json();
    assert(acceptRes.status === 200 && acceptData.negotiation, "3.19: POST /api/negotiations/:id/accept confirms deal");
    assert(acceptData.negotiation.status === "accepted", "3.20: Final deal status is 'accepted'");
    assert(acceptData.negotiation.finalPrice > 0, `3.21: Confirmed final agreed price: ₹${acceptData.negotiation.finalPrice}/kg`);
    const finalRev = Math.round(acceptData.negotiation.finalPrice * acceptData.negotiation.quantityKg);
    assert(finalRev > 0, `3.22: Final agreed revenue confirmed: ₹${finalRev}`);

    // 3.6 Start Deal to Test Rejection & Verify Terminated State
    const startRes2 = await fetch(`${BASE_URL}/negotiations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        crop: "onion",
        quantityKg: 3000,
        askingPrice: 32.0,
        buyerOffer: 15.0,
        targetPrice: 28.0,
        minimumPrice: 25.0
      })
    });
    const startData2 = await startRes2.json();
    const neg2 = startData2.negotiation;

    const rejectRes = await fetch(`${BASE_URL}/negotiations/${neg2._id}/reject`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      }
    });
    const rejectData = await rejectRes.json();
    assert(rejectRes.status === 200 && rejectData.negotiation.status === "rejected", "3.23: POST /api/negotiations/:id/reject terminates offer");

    // 3.7 Fetch Archives List (GET /api/negotiations/my)
    const archivesRes = await fetch(`${BASE_URL}/negotiations/my`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    const archivesData = await archivesRes.json();
    assert(archivesRes.status === 200 && Array.isArray(archivesData.negotiations), "3.24: GET /api/negotiations/my returns archive array");
    assert(archivesData.negotiations.length >= 3, `3.25: Archives count is ${archivesData.negotiations.length} items`);

    // 3.8 Verify Archived Deal Retrieval (GET /api/negotiations/:id)
    const getArchiveRes = await fetch(`${BASE_URL}/negotiations/${neg1._id}`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    const getArchiveData = await getArchiveRes.json();
    assert(getArchiveRes.status === 200 && getArchiveData.negotiation._id === neg1._id, "3.26: GET /api/negotiations/:id returns authoritative archived deal");
    assert(getArchiveData.negotiation.status === "accepted", "3.27: Archived deal reflects accepted status");

    // 3.9 Delete Archived Record
    const delRes = await fetch(`${BASE_URL}/negotiations/${neg2._id}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    const delData = await delRes.json();
    assert(delRes.status === 200 && delData.success === true, "3.28: DELETE /api/negotiations/:id deletes record");

    // 4. Validating Collapsible Deal Details & Compact-Expandable Tracker Workspace
    console.log("\n--> Section 4: Validating Collapsible Deal Details & Expandable Tracker Controls...");
    assert(html.includes('id="activeDealSummary"'), "4.1: Compact active deal summary #activeDealSummary present");
    assert(html.includes('id="toggleParamsBtn"'), "4.2: Obvious Deal Details expand/collapse control #toggleParamsBtn present");
    assert(html.includes('id="dealFormCollapseBody"'), "4.3: Collapsible deal form container #dealFormCollapseBody present");
    assert(html.includes('id="newDealBtn"'), "4.4: Start New Deal button #newDealBtn present");
    assert(html.includes('id="lockedDealNotice"'), "4.5: Parameter locked notice #lockedDealNotice present");
    assert(html.includes('id="toggleTrackerDetailsBtn"'), "4.6: Tracker expand/collapse control #toggleTrackerDetailsBtn present");
    assert(html.includes('id="trackerDetailsCollapse"'), "4.7: Tracker expandable container #trackerDetailsCollapse present");
    assert(html.includes('currentNegRequestId'), "4.8: Request sequencing currentNegRequestId present to prevent stale async responses");

    // Check CSS styles for new controls
    assert(css.includes(".btn-details-toggle"), "4.9: .btn-details-toggle CSS defined");
    assert(css.includes(".btn-tracker-toggle"), "4.10: .btn-tracker-toggle CSS defined");
    assert(css.includes(".deal-summary-box"), "4.11: .deal-summary-box CSS defined");
    assert(css.includes(".tracker-details-collapse"), "4.12: .tracker-details-collapse CSS defined");

  } catch (err) {
    console.error("Error during live negotiation test:", err);
    failed++;
  }

  console.log("\n==================================================================");
  console.log(`   Negotiation UI Redesign Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
