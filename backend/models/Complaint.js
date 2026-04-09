const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema({
  date:          { type: Date, default: Date.now },
  action:        { type: String, required: true },
  note:          { type: String, default: '' },
  status:        { type: String, default: '' },
  updatedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  updatedByName: { type: String, default: '' }
}, { _id: true });

const complaintSchema = new mongoose.Schema({
  complaintId: {
    type: String, unique: true
    // generated in pre('save') below — NOT pre('validate') to avoid circular ref
  },

  // Citizen Info
  citizen: {
    name:    { type: String, required: true, trim: true },
    phone:   { type: String, required: true },
    email:   { type: String, default: '' },
    aadhaar: { type: String, default: '' }
  },

  // Location
  district: { type: String, required: true },
  location: { type: String, required: true },

  // Complaint Details
  category: {
    type: String,
    enum: ['water','electricity','aadhaar','ration','road','sanitation',
           'property','pension','police','health','education','sachivalayam','other'],
    required: true
  },
  issueDescription: { type: String, required: true },
  priority: {
    type: String, enum: ['normal','urgent','critical'], default: 'normal'
  },
  issueSince:     { type: Date },
  attachmentPath: { type: String },

  // Auto-routed Department
  assignedDepartment: {
    id:      { type: String },
    name:    { type: String },
    nameTe:  { type: String },
    icon:    { type: String },
    officer: { type: String }
  },

  // Workflow
  status: {
    type: String,
    enum: ['Pending','Assigned','In Progress','Resolved','Closed','Rejected'],
    default: 'Pending'
  },
  assignedTo:     { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  assignedToName: { type: String },
  assignedAt:     { type: Date },

  // Resolution
  resolutionNote:  { type: String },
  resolvedAt:      { type: Date },
  resolvedBy:      { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  resolvedByName:  { type: String },

  // Audit
  timeline: [timelineSchema],

  // Citizen Feedback
  feedback: {
    rating:  { type: Number, min: 1, max: 5 },
    comment: { type: String },
    givenAt: { type: Date }
  },

  // Generated letter
  letterText: { type: String },

  // Reopen tracking
  reopenCount:  { type: Number, default: 0 },
  reopenReason: { type: String }

}, { timestamps: true });

// ── Generate complaintId before saving (pre 'save', NOT 'validate')
// Using this.constructor avoids circular-ref issue with mongoose.model()
complaintSchema.pre('save', async function(next) {
  if (this.complaintId) return next(); // already set (e.g. seed)
  try {
    const today = new Date();
    const dateStr =
      today.getFullYear().toString().slice(2) +
      String(today.getMonth() + 1).padStart(2, '0') +
      String(today.getDate()).padStart(2, '0');
    const count = await this.constructor.countDocuments();
    this.complaintId = `CC-${dateStr}-${String(count + 1).padStart(4, '0')}`;
    next();
  } catch (err) {
    next(err);
  }
});

// Indexes
complaintSchema.index({ complaintId: 1 });
complaintSchema.index({ 'citizen.phone': 1 });
complaintSchema.index({ 'assignedDepartment.id': 1 });
complaintSchema.index({ district: 1 });
complaintSchema.index({ status: 1 });
complaintSchema.index({ priority: 1 });
complaintSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
