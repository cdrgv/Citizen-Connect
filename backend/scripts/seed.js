require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Admin    = require('../models/Admin');
const Complaint = require('../models/Complaint');
const { getDeptForCategory }    = require('../config/departments');
const { generateComplaintLetter } = require('../config/letterGenerator');

const ADMINS = [
  {
    name:'Super Admin', email:'superadmin@ap.gov.in', password:'Admin@123',
    role:'superadmin', districts:[], employeeId:'SA001', phone:'9000000001'
  },
  {
    name:'District Admin - Visakhapatnam', email:'admin.vizag@ap.gov.in', password:'Admin@123',
    role:'district_admin', districts:['Visakhapatnam'], employeeId:'DA001', phone:'9000000002'
  },
  {
    name:'District Admin - Guntur', email:'admin.guntur@ap.gov.in', password:'Admin@123',
    role:'district_admin', districts:['Guntur'], employeeId:'DA002', phone:'9000000003'
  },
  {
    name:'Water Dept Officer', email:'officer.water@ap.gov.in', password:'Officer@123',
    role:'department_officer', department:'water', districts:[], employeeId:'WO001', phone:'9000000004'
  },
  {
    name:'Electricity Officer', email:'officer.elec@ap.gov.in', password:'Officer@123',
    role:'department_officer', department:'electricity', districts:[], employeeId:'EO001', phone:'9000000005'
  },
  {
    name:'Roads Officer', email:'officer.roads@ap.gov.in', password:'Officer@123',
    role:'department_officer', department:'roads', districts:[], employeeId:'RO001', phone:'9000000006'
  },
  {
    name:'Health Officer', email:'officer.health@ap.gov.in', password:'Officer@123',
    role:'department_officer', department:'health', districts:[], employeeId:'HO001', phone:'9000000007'
  },
  {
    name:'Sachivalayam Officer', email:'officer.sach@ap.gov.in', password:'Officer@123',
    role:'department_officer', department:'sachivalayam', districts:[], employeeId:'SO001', phone:'9000000008'
  },
  {
    name:'Revenue Officer', email:'officer.revenue@ap.gov.in', password:'Officer@123',
    role:'department_officer', department:'revenue', districts:[], employeeId:'REV001', phone:'9000000009'
  },
  {
    name:'Police Officer', email:'officer.police@ap.gov.in', password:'Officer@123',
    role:'department_officer', department:'police', districts:[], employeeId:'PO001', phone:'9000000010'
  },
];

const SAMPLE_COMPLAINTS = [
  { citizen:{name:'Ravi Kumar',phone:'9876543210',email:'ravi@test.com'}, district:'Visakhapatnam', location:'Ward 5, Dwaraka Nagar', category:'water', issueDescription:'Major water pipe leakage near main road for 2 weeks. Water wastage and road damage.', priority:'urgent', status:'In Progress' },
  { citizen:{name:'Lakshmi Devi',phone:'9123456789',email:''}, district:'Guntur', location:'Kothapet Colony', category:'aadhaar', issueDescription:'Aadhaar address update pending for 3 months at Meeseva center. No response given.', priority:'normal', status:'Pending' },
  { citizen:{name:'Suresh Babu',phone:'9988776655',email:''}, district:'NTR (Vijayawada)', location:'Benz Circle Area', category:'electricity', issueDescription:'Power cuts 8-10 hours daily for a week without notification from APEPDCL.', priority:'urgent', status:'Resolved' },
  { citizen:{name:'Priya Sharma',phone:'8765432109',email:'priya@test.com'}, district:'Tirupati', location:'Alipiri Main Road', category:'road', issueDescription:'Large pothole near school gate causing daily accidents to school children.', priority:'critical', status:'Assigned' },
  { citizen:{name:'Venkata Rao',phone:'9012345678',email:''}, district:'Kakinada', location:'Suryaraopet', category:'sanitation', issueDescription:'Garbage not collected for 10 days. Stench and health hazard in residential area.', priority:'urgent', status:'Pending' },
  { citizen:{name:'Anitha Reddy',phone:'7890123456',email:'anitha@test.com'}, district:'Kurnool', location:'Budhavarapeta', category:'pension', issueDescription:'Old age pension not credited for 4 months. 74 years old with no other income source.', priority:'critical', status:'Pending' },
  { citizen:{name:'Mohammed Rizwan',phone:'9345678901',email:''}, district:'Srikakulam', location:'Town Center', category:'health', issueDescription:'Primary Health Center closed for 2 weeks. No staff. Patients travelling 30km for care.', priority:'critical', status:'In Progress' },
  { citizen:{name:'Savitri Naidu',phone:'8234567890',email:''}, district:'Nandyal', location:'Gandhi Nagar', category:'education', issueDescription:'Government school teacher absent for 3 weeks. 6th and 7th class students have no teaching.', priority:'urgent', status:'Assigned' },
  { citizen:{name:'Ramesh Babu',phone:'9112233445',email:''}, district:'Guntur', location:'Brodipet', category:'road', issueDescription:'Bridge on NH-16 has cracks and is dangerous. Requested repair 3 times but no action.', priority:'critical', status:'Pending' },
  { citizen:{name:'Durga Prasad',phone:'9876012345',email:''}, district:'Visakhapatnam', location:'Gajuwaka', category:'water', issueDescription:'No water supply for 5 days in our area. Tanker also not coming regularly.', priority:'urgent', status:'Pending' },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB:', process.env.MONGO_URI ? process.env.MONGO_URI.split('@')[1] : 'local');

    // Clear
    await Admin.deleteMany({});
    await Complaint.deleteMany({});
    console.log('🗑️  Cleared existing data\n');

    // Create admins
    for (const a of ADMINS) {
      await Admin.create(a);
      console.log(`👤  ${a.role.padEnd(22)} | ${a.email}`);
    }

    // Create complaints (must be sequential so IDs don't collide)
    console.log('');
    for (const c of SAMPLE_COMPLAINTS) {
      const dept   = getDeptForCategory(c.category);
      const letter = generateComplaintLetter({ ...c, dept });
      const timeline = [{ action: 'Complaint Registered', note: `Routed to ${dept.name}.`, status: 'Pending' }];
      if (c.status !== 'Pending') {
        timeline.push({ action: `Status updated to ${c.status}`, note: 'Department review initiated.', status: c.status });
      }
      const comp = await Complaint.create({
        ...c,
        assignedDepartment: { id: dept.id, name: dept.name, nameTe: dept.nameTe, icon: dept.icon, officer: dept.officer },
        letterText: letter,
        timeline
      });
      console.log(`📋  ${comp.complaintId} | ${c.category.padEnd(14)} | ${c.status}`);
    }

    console.log('\n✅  Seed complete!\n');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log(' ROLE                   | EMAIL                              | PASSWORD');
    console.log('═══════════════════════════════════════════════════════════════');
    ADMINS.forEach(a => {
      console.log(` ${a.role.padEnd(23)} | ${a.email.padEnd(35)} | ${a.password}`);
    });
    console.log('═══════════════════════════════════════════════════════════════\n');
    process.exit(0);
  } catch (err) {
    console.error('\n❌  Seed failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
}

seed();
