const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema({
  name: {
    type: String, required: true, trim: true
  },
  email: {
    type: String, required: true, unique: true, lowercase: true, trim: true
  },
  // select: false so password never leaks in normal queries
  password: {
    type: String, required: true, minlength: 6, select: false
  },
  role: {
    type: String,
    enum: ['superadmin', 'district_admin', 'department_officer'],
    default: 'department_officer'
  },
  // null means no department restriction (superadmin/district_admin)
  department: {
    type: String,
    enum: ['water','electricity','aadhaar','ration','roads','sanitation','revenue',
           'welfare','police','health','education','sachivalayam','collector'],
    default: null
  },
  districts: [{ type: String }],
  employeeId: {
    type: String, unique: true, sparse: true
  },
  phone: String,
  isActive: { type: Boolean, default: true },
  lastLogin: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' }
}, { timestamps: true });

// Hash password before save
adminSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
adminSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Remove password from JSON output
adminSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('Admin', adminSchema);
