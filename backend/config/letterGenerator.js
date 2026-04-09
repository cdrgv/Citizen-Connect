function generateComplaintLetter({ citizen, district, location, category, issueDescription, priority, issueSince, dept }) {
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const urgencyLine = priority === 'critical'
    ? '\n⚠️  CRITICAL / URGENT — IMMEDIATE ATTENTION REQUIRED\n'
    : priority === 'urgent' ? '\n⚠️  URGENT COMPLAINT\n' : '';

  const catText = {
    water:'Water Supply / Leakage', electricity:'Electricity / Power Supply',
    aadhaar:'Aadhaar Card', ration:'Ration Card / PDS', road:'Roads / Infrastructure',
    sanitation:'Sanitation / Garbage', property:'Property / Land Records',
    pension:'Pension / Social Welfare', police:'Law & Order', health:'Health / Medical',
    education:'Education', sachivalayam:'Sachivalayam Services', other:'General Grievance'
  }[category] || 'General Grievance';

  const sinceLine = issueSince
    ? `\n  This problem has been ongoing since ${new Date(issueSince).toLocaleDateString('en-IN', {day:'2-digit',month:'long',year:'numeric'})}, and no satisfactory resolution has been provided.\n`
    : '';

  return `Date: ${today}
${urgencyLine}
To,
The Officer In-Charge,
${dept.officer},
${dept.name},
${district} District, Andhra Pradesh.

Subject: Complaint Regarding ${catText} — Immediate Resolution Requested

Respected Sir/Madam,

  I, ${citizen.name}, a resident of ${location}, ${district}, Andhra Pradesh, write to bring to your urgent attention a serious grievance affecting myself and fellow residents.

  ${issueDescription}
${sinceLine}
  Despite the gravity of this matter, no adequate action has been taken. I respectfully urge your office to intervene immediately and resolve this at the earliest possible opportunity.

  Contact Details:
  Name    : ${citizen.name}
  Phone   : ${citizen.phone}${citizen.email ? '\n  Email   : ' + citizen.email : ''}
  Address : ${location}, ${district}, Andhra Pradesh

  I trust in the efficiency of your department to address this grievance with due urgency and diligence.

Yours faithfully,

${citizen.name}
${location}, ${district}, Andhra Pradesh
Phone: ${citizen.phone}
Date : ${today}`;
}

module.exports = { generateComplaintLetter };
