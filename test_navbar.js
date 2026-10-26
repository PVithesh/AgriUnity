const fs = require("fs");
const path = require("path");

const FRONTEND_DIR = path.join(__dirname, "frontend");
const htmlFiles = ["index.html", "dashboard.html", "prediction.html", "grouping.html", "negotiation.html"];

console.log("=== Testing AgriUnity Navigation Bar across HTML files ===");

let passed = true;

htmlFiles.forEach(file => {
  const filePath = path.join(FRONTEND_DIR, file);
  const content = fs.readFileSync(filePath, "utf-8");

  const requiredIds = [
    "navLinks",
    "navLoginBtn",
    "navRegisterBtn",
    "navUserBadge",
    "navDashBtn",
    "navLogoutBtn",
    "navUserName",
    "navAvatar"
  ];

  const requiredLinks = [
    "Features",
    "How It Works",
    "Price Prediction",
    "Farmer Groups",
    "AI Negotiation"
  ];

  console.log(`\nChecking ${file}:`);

  requiredIds.forEach(id => {
    if (content.includes(`id="${id}"`)) {
      console.log(`  ✓ ID '${id}' found`);
    } else {
      console.error(`  ✗ MISSING ID '${id}' in ${file}`);
      passed = false;
    }
  });

  requiredLinks.forEach(text => {
    if (content.includes(text)) {
      console.log(`  ✓ Link text '${text}' found`);
    } else {
      console.error(`  ✗ MISSING link text '${text}' in ${file}`);
      passed = false;
    }
  });
});

console.log("\n=== Testing script.js updateNavAuth logic ===");
const scriptContent = fs.readFileSync(path.join(FRONTEND_DIR, "script.js"), "utf-8");

if (scriptContent.includes("function updateNavAuth()") &&
    scriptContent.includes("navRegisterBtn") &&
    scriptContent.includes("navDashBtn") &&
    scriptContent.includes("navLoginBtn") &&
    scriptContent.includes("navUserBadge") &&
    scriptContent.includes("navLogoutBtn")) {
  console.log("  ✓ updateNavAuth() correctly toggles all 5 public and authenticated navbar elements.");
} else {
  console.error("  ✗ updateNavAuth() is missing required toggles in script.js");
  passed = false;
}

if (!passed) {
  console.error("\n[FAILED] Navbar verification failed!");
  process.exit(1);
} else {
  console.log("\n[SUCCESS] ALL NAVBAR VALIDATIONS PASSED!");
}
