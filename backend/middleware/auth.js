const jwt  = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET || "agriunity_default_secret";

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token  = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Authentication required. Please log in." });

    const payload = jwt.verify(token, JWT_SECRET);
    const user    = await User.findById(payload.id).select("+passwordHash");
    if (!user || user.isActive === false) return res.status(401).json({ error: "User not found or deactivated." });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token. Please log in again." });
  }
}

function requireRole(...allowedRoles) {
  const roles = allowedRoles.flat().map(r => String(r).toLowerCase());
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required." });
    }
    const userRole = (req.user.role || "").toLowerCase();
    if (!roles.includes(userRole)) {
      return res.status(403).json({
        error: `Access denied. This action is restricted to ${roles.join(" or ")} accounts. Your current role is '${userRole}'.`,
        requiredRoles: roles,
        userRole: userRole
      });
    }
    next();
  };
}

requireAuth.requireAuth = requireAuth;
requireAuth.requireRole = requireRole;

module.exports = requireAuth;
