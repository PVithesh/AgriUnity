/* ============================================================
   AgriUnity-Antigravity — Global Shared Script
   Handles: auth state, role verification, navbar, nav-toggle, user badge
   ============================================================ */

const API = (typeof window !== "undefined" && window.location.origin && window.location.origin.startsWith("http"))
  ? window.location.origin + "/api"
  : "http://localhost:3001/api";

// ── Auth helpers ────────────────────────────────────────────
function getToken()  { return localStorage.getItem("agriunity_token"); }
function getUser()   { try { return JSON.parse(localStorage.getItem("agriunity_user")); } catch { return null; } }
function setAuth(token, user) { localStorage.setItem("agriunity_token", token); localStorage.setItem("agriunity_user", JSON.stringify(user)); }
function clearAuth() { localStorage.removeItem("agriunity_token"); localStorage.removeItem("agriunity_user"); }
function isLoggedIn(){ return !!getToken(); }

// ── Redirect helpers ────────────────────────────────────────
function requireLogin() {
  if (!isLoggedIn()) { window.location.href = "login.html"; return false; }
  return true;
}
function redirectIfLoggedIn() {
  if (isLoggedIn()) { window.location.href = "dashboard.html"; }
}

// ── API fetch wrapper ────────────────────────────────────────
async function apiFetch(path, opts = {}) {
  const token = getToken();
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const resp = await fetch(API + path, { ...opts, headers });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw Object.assign(new Error(data.error || "Request failed"), { status: resp.status, data });
  return data;
}

// Synchronize server-validated user role & profile on page load
async function syncUserSession() {
  const token = getToken();
  if (!token) return null;
  try {
    const data = await apiFetch("/auth/me");
    if (data.user) {
      setAuth(token, data.user);
      updateNavAuth();
      return data.user;
    }
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      clearAuth();
      updateNavAuth();
      if (!window.location.pathname.includes("login.html") && 
          !window.location.pathname.includes("register.html") &&
          !window.location.pathname.includes("index.html") &&
          window.location.pathname !== "/" &&
          !window.location.pathname.endsWith("/")) {
        window.location.href = "login.html";
      }
    }
  }
  return getUser();
}

// ── Navbar active link ──────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  // Mobile nav toggle
  const toggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  if (toggle && navLinks) {
    toggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
    document.addEventListener("click", (e) => {
      if (!toggle.contains(e.target) && !navLinks.contains(e.target)) {
        navLinks.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    navLinks.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) {
        navLinks.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Active nav link
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a:not(.btn)").forEach(link => {
    const href = link.getAttribute("href");
    if (href === currentPage || ((currentPage === "index.html" || currentPage === "") && href === "index.html")) {
      link.classList.add("active");
    }
  });

  // User badge / logout in nav (immediate from cache, then sync from server)
  updateNavAuth();
  if (isLoggedIn()) {
    syncUserSession();
  }
});

function updateNavAuth() {
  const user = getUser();
  const loggedIn = isLoggedIn() && !!user;

  const loginBtn    = document.getElementById("navLoginBtn");
  const registerBtn = document.getElementById("navRegisterBtn");
  const userBadge   = document.getElementById("navUserBadge");
  const dashBtn     = document.getElementById("navDashBtn");
  const logoutBtn   = document.getElementById("navLogoutBtn");
  const userNameEl  = document.getElementById("navUserName");
  const avatarEl    = document.getElementById("navAvatar");

  if (loggedIn) {
    // Authenticated state: Show Badge, Dashboard, Logout; Hide Login, Register
    if (loginBtn)    loginBtn.hidden = true;
    if (registerBtn) registerBtn.hidden = true;

    const isBuyer = (user.role === "buyer");
    const displayName = isBuyer 
      ? (user.businessName || user.name || "Buyer")
      : (user.name || "Farmer");
    const roleLabel = isBuyer ? "Buyer" : "Farmer";

    if (userBadge) {
      userBadge.hidden = false;
      if (avatarEl) {
        avatarEl.textContent = displayName.charAt(0).toUpperCase();
        avatarEl.style.background = isBuyer ? "#2563eb" : "var(--green-600)";
      }
      if (userNameEl) {
        userNameEl.textContent = `${displayName} (${roleLabel})`;
      }
      userBadge.setAttribute("title", `${displayName} (${roleLabel})`);
    }

    if (dashBtn) {
      dashBtn.hidden = false;
      dashBtn.innerHTML = `<span class="nav-dash-role">${roleLabel} </span>Dashboard`;
    }

    if (logoutBtn) {
      logoutBtn.hidden = false;
      logoutBtn.onclick = async () => {
        try { await apiFetch("/auth/logout", { method: "POST" }); } catch {}
        clearAuth();
        window.location.href = "index.html";
      };
    }
  } else {
    // Public state: Show Login, Register; Hide Badge, Dashboard, Logout
    if (loginBtn)    loginBtn.hidden = false;
    if (registerBtn) registerBtn.hidden = false;

    if (userBadge) userBadge.hidden = true;
    if (dashBtn)   dashBtn.hidden = true;
    if (logoutBtn) logoutBtn.hidden = true;
  }
}

// ── Alert helper ────────────────────────────────────────────
function showAlert(el, msg, type = "error") {
  if (!el) return;
  el.className = `alert alert-${type}`;
  el.textContent = msg;
  el.hidden = false;
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function hideAlert(el) { if (el) el.hidden = true; }

// ── Button loading state ─────────────────────────────────────
function setLoading(btn, loading, text = "") {
  if (!btn) return;
  btn.disabled = loading;
  if (loading) {
    if (!btn._origHtml || btn._origHtml.includes("spinner")) {
      btn._origHtml = btn.innerHTML;
    }
    btn.innerHTML = `<span class="spinner"></span> ${text || "Loading..."}`;
  } else {
    if (text) {
      btn.innerHTML = text;
    } else if (btn._origHtml && !btn._origHtml.includes("spinner")) {
      btn.innerHTML = btn._origHtml;
    }
    btn._origHtml = null;
  }
}

// ── HTML escaping helper ─────────────────────────────────────
function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
