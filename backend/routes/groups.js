const router      = require("express").Router();
const requireAuth = require("../middleware/auth");
const Group       = require("../models/Group");

const { requireRole } = requireAuth;

// GET /api/groups?crop=&location= - find groups
router.get("/", requireAuth, async (req, res) => {
  try {
    const { crop, location } = req.query;
    const filter = { status: "open" };
    if (crop)     filter.crop     = { $regex: crop, $options: "i" };
    if (location) filter.location = { $regex: location, $options: "i" };

    const groups = await Group.find(filter).sort({ createdAt: -1 }).limit(20);
    res.json({ groups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/groups - create group (Farmer only)
router.post("/", requireAuth, requireRole("farmer"), async (req, res) => {
  try {
    const { name, crop, location, description, quantityKg } = req.body;
    if (!name || !crop || !location) return res.status(400).json({ error: "name, crop, and location are required." });

    const group = await Group.create({
      name, crop, location, description,
      createdBy: req.user._id,
      members: [{ user: req.user._id, name: req.user.name, location: req.user.location, quantityKg: quantityKg || 0 }],
      totalQuantityKg: quantityKg || 0
    });
    res.status(201).json({ group });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/groups/:id/join (Farmer only)
router.post("/:id/join", requireAuth, requireRole("farmer"), async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ error: "Group not found." });
    if (group.status !== "open") return res.status(400).json({ error: "Group is not accepting new members." });

    const alreadyMember = group.members.some(m => String(m.user) === String(req.user._id));
    if (alreadyMember) return res.status(400).json({ error: "You are already a member of this group." });

    const quantityKg = parseFloat(req.body.quantityKg) || 0;
    group.members.push({ user: req.user._id, name: req.user.name, location: req.user.location, quantityKg });
    group.totalQuantityKg += quantityKg;
    if (group.members.length >= group.maxMembers) group.status = "full";
    await group.save();
    res.json({ message: "Joined group successfully.", group });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/groups/:id/leave (Farmer only)
router.post("/:id/leave", requireAuth, requireRole("farmer"), async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ error: "Group not found." });

    const memberIdx = group.members.findIndex(m => String(m.user) === String(req.user._id));
    if (memberIdx === -1) return res.status(400).json({ error: "You are not a member of this group." });

    group.totalQuantityKg -= group.members[memberIdx].quantityKg || 0;
    group.members.splice(memberIdx, 1);
    if (group.status === "full") group.status = "open";
    await group.save();
    res.json({ message: "Left group.", group });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/groups/my - groups user belongs to
router.get("/my", requireAuth, async (req, res) => {
  try {
    const groups = await Group.find({ "members.user": req.user._id });
    res.json({ groups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
