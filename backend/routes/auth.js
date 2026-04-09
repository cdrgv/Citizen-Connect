const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const Admin   = require('../models/Admin');
const { protect, requireRole } = require('../middleware/auth');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });

// ── POST /api/auth/login ─────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    // Explicitly select password (marked select:false in schema)
    const admin = await Admin.findOne({ email: email.trim().toLowerCase() }).select('+password');

    if (!admin) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (!admin.isActive) {
      return res.status(401).json({ success: false, message: 'Account deactivated. Contact superadmin.' });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Update last login (skip validation to avoid enum issues with null department)
    await Admin.findByIdAndUpdate(admin._id, { lastLogin: new Date() });

    const token = signToken(admin._id);

    res.json({
      success: true,
      token,
      admin: {
        id:         admin._id,
        name:       admin.name,
        email:      admin.email,
        role:       admin.role,
        department: admin.department,
        districts:  admin.districts,
        employeeId: admin.employeeId,
        phone:      admin.phone
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/auth/register ──────────────────────────────────────────────────
// First ever call → superadmin. Subsequent calls need superadmin JWT.
router.post('/register', async (req, res) => {
  try {
    const count = await Admin.countDocuments();

    if (count > 0) {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'Superadmin auth required.' });
      }
      const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
      const caller  = await Admin.findById(decoded.id);
      if (!caller || caller.role !== 'superadmin') {
        return res.status(403).json({ success: false, message: 'Only superadmin can create admins.' });
      }
    }

    const { name, email, password, role, department, districts, employeeId, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
    }

    const existing = await Admin.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const finalRole = count === 0 ? 'superadmin' : (role || 'department_officer');

    // Only store department for department_officer role
    const adminData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: finalRole,
      districts: districts || [],
      employeeId: employeeId || undefined,
      phone: phone || undefined
    };
    // Only set department field if it has a valid non-empty value
    if (department && finalRole === 'department_officer') {
      adminData.department = department;
    }

    const newAdmin = await Admin.create(adminData);
    const token = signToken(newAdmin._id);

    res.status(201).json({ success: true, token, admin: newAdmin });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/auth/me ─────────────────────────────────────────────────────────
router.get('/me', protect, (req, res) => {
  res.json({ success: true, admin: req.admin });
});

// ── GET /api/auth/admins ─────────────────────────────────────────────────────
// Superadmin sees all admins (for management).
// Other roles (district_admin, department_officer) see only department_officers
// — enough to populate the "Assign To" dropdown without exposing sensitive data.
router.get('/admins', protect, async (req, res) => {
  try {
    let query = {};
    if (req.admin.role !== 'superadmin') {
      // Non-superadmins only receive the officers list (for assignment dropdown)
      query = { role: 'department_officer', isActive: true };
    }
    const admins = await Admin.find(query).sort({ createdAt: -1 });
    res.json({ success: true, admins });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH /api/auth/admins/:id ───────────────────────────────────────────────
router.patch('/admins/:id', protect, requireRole('superadmin'), async (req, res) => {
  try {
    const { name, role, department, districts, isActive, phone } = req.body;

    const updates = { name, role, districts, isActive, phone };
    // Only set department if role is department_officer and value is provided
    if (role === 'department_officer' && department) {
      updates.department = department;
    } else if (role !== 'department_officer') {
      updates.department = undefined; // clear it via $unset
    }

    const admin = await Admin.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: false }
    );
    if (!admin) return res.status(404).json({ success: false, message: 'Admin not found.' });
    res.json({ success: true, admin });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── DELETE /api/auth/admins/:id ──────────────────────────────────────────────
router.delete('/admins/:id', protect, requireRole('superadmin'), async (req, res) => {
  try {
    await Admin.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Admin deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
