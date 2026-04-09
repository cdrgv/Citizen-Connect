const nodemailer = require('nodemailer');

const createTransporter = () => nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendConfirmationEmail = async ({ to, name, complaintId, department, district }) => {
  if (!process.env.EMAIL_USER) return;
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Citizen Connect AP" <${process.env.EMAIL_USER}>`,
      to,
      subject: `Complaint Registered - ${complaintId}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;">
          <h2 style="color:#00d4ff;">🏛️ Citizen Connect AP</h2>
          <p>Dear <b>${name}</b>,</p>
          <p>Your complaint has been successfully registered and routed to the <b>${department}</b>.</p>
          <div style="background:#f0f9ff;border-left:4px solid #00d4ff;padding:16px;margin:16px 0;border-radius:4px;">
            <b>Complaint ID:</b> <code style="font-size:1.2em;color:#0369a1;">${complaintId}</code><br>
            <b>District:</b> ${district}<br>
            <b>Department:</b> ${department}
          </div>
          <p>Use your Complaint ID to track the status at any time.</p>
          <p style="color:#64748b;font-size:0.85em;">This is an automated message from Citizen Connect AP.</p>
        </div>
      `
    });
  } catch (err) {
    console.error('Email send error:', err.message);
  }
};

const sendStatusUpdateEmail = async ({ to, name, complaintId, newStatus, note }) => {
  if (!process.env.EMAIL_USER) return;
  try {
    const transporter = createTransporter();
    const colorMap = { 'Assigned':'#f59e0b','In Progress':'#3b82f6','Resolved':'#10b981','Closed':'#64748b','Rejected':'#ef4444' };
    await transporter.sendMail({
      from: `"Citizen Connect AP" <${process.env.EMAIL_USER}>`,
      to,
      subject: `Complaint ${complaintId} — Status Updated to "${newStatus}"`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;">
          <h2 style="color:#00d4ff;">🏛️ Citizen Connect AP</h2>
          <p>Dear <b>${name}</b>,</p>
          <p>Your complaint <b>${complaintId}</b> status has been updated.</p>
          <div style="background:#f8fafc;border-left:4px solid ${colorMap[newStatus]||'#64748b'};padding:16px;margin:16px 0;border-radius:4px;">
            <b>New Status:</b> <span style="color:${colorMap[newStatus]};font-weight:700;">${newStatus}</span><br>
            ${note?`<b>Note:</b> ${note}`:''}
          </div>
          <p style="color:#64748b;font-size:0.85em;">Citizen Connect AP — Andhra Pradesh Government</p>
        </div>
      `
    });
  } catch (err) {
    console.error('Email send error:', err.message);
  }
};

module.exports = { sendConfirmationEmail, sendStatusUpdateEmail };
