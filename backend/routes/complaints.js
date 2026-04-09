const express = require('express');
const router  = express.Router();
const Complaint = require('../models/Complaint');
const { protect, requireRole } = require('../middleware/auth');
const { getDeptForCategory }   = require('../config/departments');
const { generateComplaintLetter } = require('../config/letterGenerator');
const { sendConfirmationEmail, sendStatusUpdateEmail } = require('../middleware/mailer');
const upload = require('../middleware/upload');

// ─────────────────────────────────────────────────────────────────────────────
// IMPORTANT: specific named routes MUST come before parameterised /:id routes
// so Express doesn't swallow "track", "admin", etc. as complaint IDs.
// ─────────────────────────────────────────────────────────────────────────────

// ── POST /api/complaints  — File a new complaint (public) ───────────────────
router.post('/', upload.single('attachment'), async (req, res) => {
  try {
    const {
      name, phone, email, aadhaar,
      district, location, category,
      issueDescription, priority, issueSince
    } = req.body;

    if (!name || !phone || !district || !location || !category || !issueDescription) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }

    const dept = getDeptForCategory(category);
    const letterText = generateComplaintLetter({
      citizen: { name, phone, email: email || '' },
      district, location, category,
      issueDescription, priority: priority || 'normal', issueSince, dept
    });

    const complaint = await Complaint.create({
      citizen: { name, phone, email: email || '', aadhaar: aadhaar || '' },
      district, location, category,
      issueDescription,
      priority: priority || 'normal',
      issueSince: issueSince ? new Date(issueSince) : undefined,
      attachmentPath: req.file ? req.file.filename : undefined,
      assignedDepartment: {
        id: dept.id, name: dept.name,
        nameTe: dept.nameTe, icon: dept.icon, officer: dept.officer
      },
      status: 'Pending',
      letterText,
      timeline: [{
        action: 'Complaint Registered',
        note:   `Complaint filed and routed to ${dept.name}.`,
        status: 'Pending'
      }]
    });

    if (email) {
      await sendConfirmationEmail({
        to: email, name,
        complaintId: complaint.complaintId,
        department: dept.name, district
      }).catch(() => {}); // non-fatal
    }

    res.status(201).json({
      success: true,
      complaintId: complaint.complaintId,
      data: complaint
    });
  } catch (err) {
    console.error('POST /complaints error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/complaints/public/stats — public homepage stats ────────────────
router.get('/public/stats', async (req, res) => {
  try {
    const [total, resolved] = await Promise.all([
      Complaint.countDocuments({}),
      Complaint.countDocuments({ status: { $in: ['Resolved', 'Closed'] } })
    ]);
    res.json({ success: true, total, resolved });
  } catch (err) {
    console.error('GET /public/stats error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/complaints/track — public tracking ─────────────────────────────
router.get('/track', async (req, res) => {
  try {
    const { id, phone, name } = req.query;

    let query = {};
    if      (id)    query.complaintId   = { $regex: id.trim(), $options: 'i' };
    else if (phone) query['citizen.phone'] = phone.trim();
    else if (name)  query['citizen.name']  = { $regex: name.trim(), $options: 'i' };
    else return res.status(400).json({ success: false, message: 'Provide id, phone, or name query param.' });

    const complaints = await Complaint
      .find(query)
      .sort({ createdAt: -1 })
      .limit(10)
      .select('-letterText -attachmentPath');

    res.json({ success: true, count: complaints.length, data: complaints });
  } catch (err) {
    console.error('GET /track error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/complaints/admin/stats — dashboard stats (protected) ────────────
router.get('/admin/stats', protect, async (req, res) => {
  try {
    const admin = req.admin;
    let base = {};

    if (admin.role === 'department_officer' && admin.department) {
      base['assignedDepartment.id'] = admin.department;
    }
    if (admin.role === 'district_admin' && admin.districts && admin.districts.length) {
      base.district = { $in: admin.districts };
    }

    const [total, pending, assigned, inProgress, resolved, closed, critical] = await Promise.all([
      Complaint.countDocuments(base),
      Complaint.countDocuments({ ...base, status: 'Pending' }),
      Complaint.countDocuments({ ...base, status: 'Assigned' }),
      Complaint.countDocuments({ ...base, status: 'In Progress' }),
      Complaint.countDocuments({ ...base, status: 'Resolved' }),
      Complaint.countDocuments({ ...base, status: 'Closed' }),
      Complaint.countDocuments({ ...base, priority: 'critical' }),
    ]);

    // By dept breakdown (not needed for dept officer)
    let byDept = [];
    if (admin.role !== 'department_officer') {
      byDept = await Complaint.aggregate([
        { $match: base },
        { $group: {
            _id:   '$assignedDepartment.id',
            name:  { $first: '$assignedDepartment.name' },
            icon:  { $first: '$assignedDepartment.icon' },
            count: { $sum: 1 }
        }},
        { $sort: { count: -1 } }
      ]);
    }

    // 7-day trend
    const since = new Date();
    since.setDate(since.getDate() - 6);
    since.setHours(0, 0, 0, 0);
    const trend = await Complaint.aggregate([
      { $match: { ...base, createdAt: { $gte: since } } },
      { $group: {
          _id:   { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
      }},
      { $sort: { _id: 1 } }
    ]);

    // By district (top 10)
    const byDistrict = await Complaint.aggregate([
      { $match: base },
      { $group: { _id: '$district', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      success: true,
      stats: { total, pending, assigned, inProgress, resolved, closed, critical, byDept, trend, byDistrict }
    });
  } catch (err) {
    console.error('GET /admin/stats error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/complaints — list with filters (protected) ─────────────────────
router.get('/', protect, async (req, res) => {
  try {
    const { status, district, priority, search, dept, page = 1, limit = 15 } = req.query;
    const admin = req.admin;
    let query = {};

    // Scope by role
    if (admin.role === 'department_officer' && admin.department) {
      query['assignedDepartment.id'] = admin.department;
    }
    if (admin.role === 'district_admin' && admin.districts && admin.districts.length) {
      query.district = { $in: admin.districts };
    }

    // Additional filters
    if (dept)     query['assignedDepartment.id'] = dept;
    if (status)   query.status   = status;
    if (district && admin.role !== 'district_admin') query.district = district;
    if (priority) query.priority = priority;
    if (search) {
      query.$or = [
        { complaintId:       { $regex: search, $options: 'i' } },
        { 'citizen.name':    { $regex: search, $options: 'i' } },
        { 'citizen.phone':   { $regex: search } },
        { issueDescription:  { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Complaint.countDocuments(query);
    const complaints = await Complaint
      .find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('-letterText');

    res.json({
      success: true,
      total,
      page:  parseInt(page),
      pages: Math.ceil(total / limit),
      data:  complaints
    });
  } catch (err) {
    console.error('GET /complaints error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/complaints/:id — single complaint (public) ─────────────────────
router.get('/:id', async (req, res) => {
  try {
    const complaint = await Complaint.findOne({ complaintId: req.params.id.toUpperCase() });
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    res.json({ success: true, data: complaint });
  } catch (err) {
    console.error('GET /:id error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/complaints/:id/letter — download letter (public) ───────────────
router.get('/:id/letter', async (req, res) => {
  try {
    const complaint = await Complaint.findOne(
      { complaintId: req.params.id.toUpperCase() },
      'letterText complaintId'
    );
    if (!complaint) return res.status(404).json({ success: false, message: 'Not found.' });
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${complaint.complaintId}_letter.txt"`);
    res.send(complaint.letterText || 'Letter not available.');
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/complaints/:id/feedback ───────────────────────────────────────
router.post('/:id/feedback', async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const complaint = await Complaint.findOneAndUpdate(
      { complaintId: req.params.id.toUpperCase() },
      { feedback: { rating, comment, givenAt: new Date() } },
      { new: true }
    );
    if (!complaint) return res.status(404).json({ success: false, message: 'Not found.' });
    res.json({ success: true, message: 'Feedback recorded.', data: complaint });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH /api/complaints/:id/status — update status (protected) ─────────────
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status, note, assignToId } = req.body;
    const admin = req.admin;

    const complaint = await Complaint.findOne({ complaintId: req.params.id.toUpperCase() });
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found.' });

    // Department officer: only their dept
    if (admin.role === 'department_officer') {
      if (complaint.assignedDepartment && complaint.assignedDepartment.id !== admin.department) {
        return res.status(403).json({ success: false, message: 'Not your department.' });
      }
    }

    const oldStatus = complaint.status;
    complaint.status = status;

    if (assignToId) {
      const AdminModel = require('../models/Admin');
      const officer = await AdminModel.findById(assignToId);
      complaint.assignedTo     = assignToId;
      complaint.assignedToName = officer ? officer.name : 'Officer';
      complaint.assignedAt     = new Date();
    }

    if (status === 'Resolved') {
      complaint.resolvedAt      = new Date();
      complaint.resolvedBy      = admin._id;
      complaint.resolvedByName  = admin.name;
      complaint.resolutionNote  = note || '';
    }

    complaint.timeline.push({
      action:        `Status: ${oldStatus} → ${status}`,
      note:          note || '',
      status,
      updatedBy:     admin._id,
      updatedByName: admin.name
    });

    await complaint.save();

    if (complaint.citizen.email) {
      await sendStatusUpdateEmail({
        to:          complaint.citizen.email,
        name:        complaint.citizen.name,
        complaintId: complaint.complaintId,
        newStatus:   status,
        note
      }).catch(() => {}); // non-fatal
    }

    res.json({ success: true, data: complaint });
  } catch (err) {
    console.error('PATCH /:id/status error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH /api/complaints/:id/assign — assign officer (admin) ────────────────
router.patch('/:id/assign', protect, requireRole('superadmin', 'district_admin'), async (req, res) => {
  try {
    const { officerId, officerName, note } = req.body;
    const complaint = await Complaint.findOneAndUpdate(
      { complaintId: req.params.id.toUpperCase() },
      {
        assignedTo:     officerId,
        assignedToName: officerName,
        assignedAt:     new Date(),
        status:         'Assigned',
        $push: {
          timeline: {
            action:        `Assigned to ${officerName}`,
            note:          note || '',
            status:        'Assigned',
            updatedBy:     req.admin._id,
            updatedByName: req.admin.name
          }
        }
      },
      { new: true }
    );
    if (!complaint) return res.status(404).json({ success: false, message: 'Not found.' });
    res.json({ success: true, data: complaint });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── DELETE /api/complaints/:id (superadmin only) ─────────────────────────────
router.delete('/:id', protect, requireRole('superadmin'), async (req, res) => {
  try {
    await Complaint.findOneAndDelete({ complaintId: req.params.id.toUpperCase() });
    res.json({ success: true, message: 'Complaint deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
