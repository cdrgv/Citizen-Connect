# 🏛️ Citizen Connect AP — Full Stack v4.0

Role-Based Civic Complaint Management for Andhra Pradesh Government

---

## 🐛 Bugs Fixed in v4.0

| # | Bug | Fix |
|---|-----|-----|
| 1 | **Admin login failing** | Added `select: false` to password field in Admin schema; login now correctly fetches password with `.select('+password')` |
| 2 | **department enum with null** broke Mongoose validation | Removed `null` from enum; `department` field is now optional (no enum check when not set) |
| 3 | **Track showing server error** | Route `/admin/stats` was placed *after* `/:id`, so Express was treating "admin" as a complaint ID. All named routes now come before `/:id` |
| 4 | **Complaint ID generation** circular reference | Moved ID generation from `pre('validate')` to `pre('save')` and used `this.constructor` instead of `mongoose.model()` |
| 5 | **CORS in development** blocking requests | Added wildcard CORS allow in `NODE_ENV=development` mode |
| 6 | **Seed admin update** `validateBeforeSave` error | Replaced with `findByIdAndUpdate` to avoid triggering schema validation on lastLogin update |

---

## 📁 Project Structure

```
citizen-connect-v4/
├── backend/
│   ├── config/
│   │   ├── db.js                  # MongoDB connection
│   │   ├── departments.js         # 13 department definitions
│   │   └── letterGenerator.js     # Formal letter generator
│   ├── middleware/
│   │   ├── auth.js                # JWT verify + role guard
│   │   ├── mailer.js              # Email notifications (nodemailer)
│   │   └── upload.js              # Multer file handling
│   ├── models/
│   │   ├── Admin.js               # Admin/Officer model (fixed)
│   │   └── Complaint.js           # Complaint model (fixed)
│   ├── routes/
│   │   ├── auth.js                # /api/auth/* (fixed login)
│   │   └── complaints.js          # /api/complaints/* (fixed routing)
│   ├── scripts/
│   │   └── seed.js                # Seed demo data
│   ├── server.js                  # Express app entry point
│   ├── package.json
│   └── .env.example               # Copy to .env and fill in
│
└── frontend/
    ├── index.html                 # Citizen Portal (EN + Telugu)
    └── admin.html                 # Role-Based Admin Dashboard
```

---

## ⚡ Quick Start

### Step 1 — Install dependencies
```bash
cd backend
npm install
```

### Step 2 — Configure environment
```bash
cp .env.example .env
# Edit .env with your MongoDB URI
```

### Step 3 — Seed the database
```bash
npm run seed
```

### Step 4 — Start the server
```bash
npm start
# or for development with auto-reload:
npm run dev
```

### Step 5 — Open the frontend
Open `frontend/index.html` in a browser.
Use **Live Server** (VS Code extension) for best results — it runs on `http://127.0.0.1:5500`.

---

## 🔑 Login Credentials (after seed)

| Role | Email | Password |
|------|-------|----------|
| Super Admin | superadmin@ap.gov.in | Admin@123 |
| District Admin (Vizag) | admin.vizag@ap.gov.in | Admin@123 |
| District Admin (Guntur) | admin.guntur@ap.gov.in | Admin@123 |
| Water Officer | officer.water@ap.gov.in | Officer@123 |
| Electricity Officer | officer.elec@ap.gov.in | Officer@123 |
| Roads Officer | officer.roads@ap.gov.in | Officer@123 |
| Health Officer | officer.health@ap.gov.in | Officer@123 |
| Sachivalayam Officer | officer.sach@ap.gov.in | Officer@123 |
| Revenue Officer | officer.revenue@ap.gov.in | Officer@123 |
| Police Officer | officer.police@ap.gov.in | Officer@123 |

---

## 🏢 Role-Based Access

| Role | What they see |
|------|---------------|
| **Super Admin** | All complaints, all districts, all departments + manage admin users |
| **District Admin** | All complaints in their assigned district(s) only |
| **Department Officer** | Only complaints routed to their specific department |

---

## 📡 API Endpoints

### Public (No Auth Required)
```
POST /api/complaints              — File a new complaint
GET  /api/complaints/track        — Track by ?id= or ?phone= or ?name=
GET  /api/complaints/:id          — Get single complaint detail
GET  /api/complaints/:id/letter   — Download complaint letter as .txt
POST /api/complaints/:id/feedback — Submit citizen feedback
```

### Protected (JWT Bearer Token Required)
```
GET   /api/complaints             — List complaints (scoped by role)
GET   /api/complaints/admin/stats — Dashboard statistics
PATCH /api/complaints/:id/status  — Update complaint status
PATCH /api/complaints/:id/assign  — Assign to officer (admin only)
DELETE /api/complaints/:id        — Delete (superadmin only)
```

### Authentication
```
POST /api/auth/login              — Login, returns JWT token
POST /api/auth/register           — Create admin (superadmin JWT required)
GET  /api/auth/me                 — Get current admin profile
GET  /api/auth/admins             — List all admins (superadmin only)
PATCH /api/auth/admins/:id        — Update admin
DELETE /api/auth/admins/:id       — Delete admin
```

---

## 🗄️ MongoDB Atlas Setup

1. Visit https://mongodb.com/atlas/database → create free M0 cluster
2. Database Access → Add user → username + password
3. Network Access → Add IP → `0.0.0.0/0` (allow all, for dev)
4. Connect → Drivers → copy the connection string
5. Paste into `.env` as `MONGO_URI`, replacing `<password>` with your actual password

---

## 🚀 Deployment

### Backend → Render.com
1. Push `backend/` folder to GitHub
2. New Web Service → connect repo
3. Start command: `npm start`
4. Add all env vars from `.env`

### Frontend → Netlify
1. Edit the `const API = '...'` line in both HTML files → point to your Render URL
2. Drag `frontend/` folder to netlify.com drop zone
