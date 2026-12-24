const STORAGE_KEY = "karachipulse_areas_v3";
const ALERT_THRESHOLD = 3; // 3 VERIFIED reports = High Alert
const ADMIN_PASS = "admin123";

const DEFAULT_AREAS = [
  {
    id: 1,
    name: "Shahrah-e-Faisal (Nursery)",
    zone: "East District",
    complaints: [
      { id: 101, user: "Ahmed Raza", level: "Knee Deep", comment: "Nursery bus stop ke samne service road par bohat paani hai.", time: "10:15 AM", verified: true },
      { id: 102, user: "Sana Tariq", level: "Knee Deep", comment: "Cars slow chal rahi hain, traffic jam shuru ho gaya hai.", time: "10:40 AM", verified: true },
      { id: 103, user: "Bilal Sheikh", level: "Bumper Deep", comment: "PECHS signal ke qareeb bikes band ho rahi hain, avoid karein.", time: "11:05 AM", verified: true }
    ]
  },
  {
    id: 2,
    name: "Gulshan-e-Iqbal (Block 4)",
    zone: "East District",
    complaints: [
      { id: 201, user: "Usman Ali", level: "Ankle Deep", comment: "Rashid Minhas road turning par halka paani khara hai.", time: "09:50 AM", verified: true },
      { id: 202, user: "Hina Kamran", level: "Ankle Deep", comment: "Disco bakery ke paas drainage block lag raha hai.", time: "10:20 AM", verified: false }
    ]
  },
  { id: 3, name: "Clifton (Block 4)", zone: "South District", complaints: [] },
  {
    id: 4,
    name: "Saddar (Empress Market)",
    zone: "South District",
    complaints: [
      { id: 401, user: "Kamran Siddiqui", level: "Bumper Deep", comment: "Parking plaza ke bahar ghutnon tak paani jama hai.", time: "09:30 AM", verified: true },
      { id: 402, user: "Faisal Khan", level: "Open Manhole", comment: "Corner par gutter ka dhakkan khula hua hai, ehtiyat karein.", time: "10:00 AM", verified: true },
      { id: 403, user: "Zainab Noor", level: "Knee Deep", comment: "Gadiyan phans rahi hain, alternative route use karein.", time: "10:55 AM", verified: false }
    ]
  },
  {
    id: 5,
    name: "Nazimabad No. 4",
    zone: "Central District",
    complaints: [
      { id: 501, user: "Danish Mahmood", level: "Ankle Deep", comment: "Petrol pump ke samne road par paani aa gaya hai.", time: "11:10 AM", verified: false }
    ]
  },
  { id: 6, name: "Korangi Crossing", zone: "Korangi District", complaints: [] },
  { id: 7, name: "Malir Halt", zone: "Malir District", complaints: [] },
  { id: 8, name: "Tariq Road", zone: "East District", complaints: [] }
];

let areas = JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(DEFAULT_AREAS);
let currentFilter = "all";
let searchQuery = "";
let activeViewAreaId = null;
let isAdminUnlocked = false;

const areasGrid = document.getElementById("areasGrid");
const recentReportsList = document.getElementById("recentReportsList");
const areaSelect = document.getElementById("areaSelect");
const searchInput = document.getElementById("searchInput");
const filterGroup = document.getElementById("filterGroup");
const reportModal = document.getElementById("reportModal");
const viewReportsModal = document.getElementById("viewReportsModal");
const reportForm = document.getElementById("reportForm");
const adminLoginModal = document.getElementById("adminLoginModal");
const adminPanelModal = document.getElementById("adminPanelModal");
const adminLoginForm = document.getElementById("adminLoginForm");
const addAreaForm = document.getElementById("addAreaForm");
const toastEl = document.getElementById("toast");

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(areas));
}

function getVerifiedCount(area) {
  return area.complaints.filter(c => c.verified).length;
}

function getStatus(verifiedCount) {
  if (verifiedCount >= ALERT_THRESHOLD) {
    return { key: "alert", label: "HIGH ALERT" };
  }
  if (verifiedCount >= 1) {
    return { key: "caution", label: `VERIFYING ${verifiedCount}/${ALERT_THRESHOLD}` };
  }
  return { key: "safe", label: "SAFE" };
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 2800);
}

function getCurrentTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function verifyBadgeHTML(isVerified) {
  return isVerified
    ? `<span class="verify-badge verified">✓ Verified</span>`
    : `<span class="verify-badge pending">⏳ Pending</span>`;
}

function updateStats() {
  const counts = { total: areas.length, safe: 0, caution: 0, alert: 0 };
  let totalReports = 0;

  areas.forEach(a => {
    totalReports += a.complaints.length;
    counts[getStatus(getVerifiedCount(a)).key]++;
  });

  document.getElementById("statTotal").textContent = counts.total;
  document.getElementById("statSafe").textContent = counts.safe;
  document.getElementById("statCaution").textContent = counts.caution;
  document.getElementById("statAlert").textContent = counts.alert;
  document.getElementById("totalReportsBadge").textContent = `${totalReports} Total Reports`;
}

function populateSelect() {
  areaSelect.innerHTML = areas
    .map(a => `<option value="${a.id}">${a.name}</option>`)
    .join("");
}

function openReportModal(preselectedAreaId = null) {
  if (preselectedAreaId) areaSelect.value = preselectedAreaId;
  reportModal.classList.add("open");
}

function openViewReportsModal(areaId) {
  const area = areas.find(a => a.id === areaId);
  if (!area) return;

  activeViewAreaId = areaId;
  const vCount = getVerifiedCount(area);
  document.getElementById("viewModalTitle").textContent = area.name;
  document.getElementById("viewModalSubtitle").textContent =
    `${area.complaints.length} total complaint(s) · ${vCount} verified by Admin`;

  const container = document.getElementById("areaReportsContainer");
  if (area.complaints.length === 0) {
    container.innerHTML = `<p style="color: var(--text-muted); text-align: center; padding: 24px;">No complaints reported yet. This area is currently <strong>SAFE</strong>.</p>`;
  } else {
    container.innerHTML = area.complaints.slice().reverse().map(c => `
      <div class="complaint-item">
        <div class="complaint-top">
          <span class="reporter-name">${c.user}</span>
          <span class="complaint-time mono">${c.time}</span>
        </div>
        <div class="badge-row">
          <span class="complaint-level">${c.level}</span>
          ${verifyBadgeHTML(c.verified)}
        </div>
        <p class="complaint-comment">${c.comment}</p>
      </div>
    `).join("");
  }

  viewReportsModal.classList.add("open");
}

function addComplaint(areaId, user, level, comment) {
  const area = areas.find(a => a.id === areaId);
  if (!area) return;

  const newComplaint = {
    id: Date.now(),
    user: user.trim(),
    level,
    comment: comment.trim(),
    time: getCurrentTime(),
    verified: false
  };

  area.complaints.push(newComplaint);
  saveData();
  render();

  showToast(`Report submitted by ${newComplaint.user}! Status: PENDING Admin verification.`);
}

function renderRecentFeed() {
  const allComplaints = [];
  areas.forEach(area => {
    area.complaints.forEach(c => {
      allComplaints.push({ ...c, areaName: area.name });
    });
  });

  allComplaints.sort((a, b) => b.id - a.id);

  if (allComplaints.length === 0) {
    recentReportsList.innerHTML = `<p style="color: var(--text-muted);">Abhi tak koi report submit nahi hui.</p>`;
    return;
  }

  recentReportsList.innerHTML = allComplaints.map(c => `
    <div class="complaint-item">
      <div class="complaint-top">
        <span class="reporter-name">${c.user}</span>
        <span class="complaint-time mono">${c.time}</span>
      </div>
      <span class="complaint-area">${c.areaName}</span>
      <div class="badge-row">
        <span class="complaint-level">${c.level}</span>
        ${verifyBadgeHTML(c.verified)}
      </div>
      <p class="complaint-comment">${c.comment}</p>
    </div>
  `).join("");
}

function render() {
  updateStats();

  const filtered = areas.filter(area => {
    const status = getStatus(getVerifiedCount(area)).key;
    const matchesFilter = currentFilter === "all" || status === currentFilter;
    const matchesSearch =
      area.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      area.zone.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  if (filtered.length === 0) {
    areasGrid.innerHTML = `<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center; padding: 32px;">No matching areas found.</p>`;
  } else {
    areasGrid.innerHTML = filtered.map(area => {
      const totalCount = area.complaints.length;
      const verifiedCount = getVerifiedCount(area);
      const pendingCount = totalCount - verifiedCount;
      const latestVerified = area.complaints.filter(c => c.verified).slice(-1)[0];
      const latestLevel = latestVerified ? latestVerified.level : "Clear";
      const status = getStatus(verifiedCount);
      const pct = Math.min((verifiedCount / ALERT_THRESHOLD) * 100, 100);

      return `
        <article class="area-card ${status.key}">
          <div>
            <div class="card-top">
              <div>
                <h3 class="area-name">${area.name}</h3>
                <p class="area-zone">${area.zone}</p>
              </div>
              <span class="status-badge ${status.key}">${status.label}</span>
            </div>

            <div style="margin-top: 16px;">
              <div class="card-meta">
                <span>Water Level: <strong>${latestLevel}</strong></span>
                <span class="mono"><strong>${verifiedCount}</strong>/${ALERT_THRESHOLD} Verified</span>
              </div>
              ${pendingCount > 0 ? `<div style="font-size: 0.74rem; color: var(--caution); margin-top: 4px;">⏳ ${pendingCount} report(s) pending admin verification</div>` : ""}
              <div class="progress-track">
                <div class="progress-fill ${status.key}" style="width: ${pct}%"></div>
              </div>
            </div>
          </div>

          <div class="card-actions">
            <button class="report-btn" onclick="openReportModal(${area.id})">
              + Report Water
            </button>
            <button class="view-btn" onclick="openViewReportsModal(${area.id})">
              View Reports (${totalCount})
            </button>
          </div>
        </article>
      `;
    }).join("");
  }

  renderRecentFeed();
}

/* ============== ADMIN PANEL LOGIC ============== */
function renderAdminPanel() {
  const totalReports = areas.reduce((sum, a) => sum + a.complaints.length, 0);
  const alertZones = areas.filter(a => getVerifiedCount(a) >= ALERT_THRESHOLD).length;

  document.getElementById("adminStatAreas").textContent = areas.length;
  document.getElementById("adminStatReports").textContent = totalReports;
  document.getElementById("adminStatAlerts").textContent = alertZones;

  // Manage Areas
  const areasList = document.getElementById("adminAreasList");
  areasList.innerHTML = areas.map(area => {
    const vCount = getVerifiedCount(area);
    const status = getStatus(vCount);
    return `
      <div class="admin-row">
        <div class="admin-row-info">
          <strong>${area.name}</strong>
          <span class="admin-row-sub">${area.zone} · ${vCount} verified / ${area.complaints.length} total · Status: ${status.label}</span>
        </div>
        <div class="admin-row-actions">
          <button class="btn-xs btn-safe-xs" onclick="adminMarkAreaSafe(${area.id})">Mark Safe</button>
          <button class="btn-xs btn-danger-xs" onclick="adminDeleteArea(${area.id})">Delete Area</button>
        </div>
      </div>
    `;
  }).join("");

  // Moderate Complaints (Pending first!)
  const complaintsList = document.getElementById("adminComplaintsList");
  const allComplaints = [];
  areas.forEach(area => {
    area.complaints.forEach(c => {
      allComplaints.push({ ...c, areaId: area.id, areaName: area.name });
    });
  });

  allComplaints.sort((a, b) => Number(a.verified) - Number(b.verified) || b.id - a.id);

  if (allComplaints.length === 0) {
    complaintsList.innerHTML = `<p style="color: var(--text-muted); font-size: 0.84rem; padding: 8px;">No complaints to moderate.</p>`;
  } else {
    complaintsList.innerHTML = allComplaints.map(c => `
      <div class="admin-row">
        <div class="admin-row-info">
          <div class="badge-row">
            <strong>${c.user} <span style="color: var(--accent); font-weight: 500;">(${c.areaName})</span></strong>
            ${verifyBadgeHTML(c.verified)}
          </div>
          <span class="admin-row-sub">${c.level} · ${c.time} — "${c.comment}"</span>
        </div>
        <div class="admin-row-actions">
          <button class="btn-xs ${c.verified ? "btn-ghost" : "btn-verify-xs"}" onclick="adminToggleVerify(${c.areaId}, ${c.id})">
            ${c.verified ? "Unverify" : "✓ Verify"}
          </button>
          <button class="btn-xs btn-danger-xs" onclick="adminDeleteComplaint(${c.areaId}, ${c.id})">Delete</button>
        </div>
      </div>
    `).join("");
  }
}

function adminToggleVerify(areaId, complaintId) {
  const area = areas.find(a => a.id === areaId);
  if (!area) return;
  const complaint = area.complaints.find(c => c.id === complaintId);
  if (!complaint) return;

  complaint.verified = !complaint.verified;
  saveData();
  render();
  renderAdminPanel();

  if (complaint.verified) {
    const vCount = getVerifiedCount(area);
    showToast(vCount >= ALERT_THRESHOLD
      ? `Verified! ${area.name} is now HIGH ALERT (${vCount}/${ALERT_THRESHOLD}).`
      : `Report verified for ${area.name} (${vCount}/${ALERT_THRESHOLD}).`);
  } else {
    showToast(`Report moved back to PENDING.`);
  }
}

function adminMarkAreaSafe(areaId) {
  const area = areas.find(a => a.id === areaId);
  if (!area) return;
  area.complaints = [];
  saveData();
  render();
  renderAdminPanel();
  showToast(`${area.name} marked SAFE (reports cleared).`);
}

function adminDeleteArea(areaId) {
  const area = areas.find(a => a.id === areaId);
  if (!area) return;
  areas = areas.filter(a => a.id !== areaId);
  saveData();
  populateSelect();
  render();
  renderAdminPanel();
  showToast(`Area "${area.name}" removed.`);
}

function adminDeleteComplaint(areaId, complaintId) {
  const area = areas.find(a => a.id === areaId);
  if (!area) return;
  area.complaints = area.complaints.filter(c => c.id !== complaintId);
  saveData();
  render();
  renderAdminPanel();
  showToast(`Complaint deleted. ${area.name} status updated.`);
}

// Events
searchInput.addEventListener("input", e => {
  searchQuery = e.target.value;
  render();
});

filterGroup.addEventListener("click", e => {
  if (!e.target.classList.contains("filter-btn")) return;
  document.querySelectorAll(".filter-btn").forEach(btn => btn.classList.remove("active"));
  e.target.classList.add("active");
  currentFilter = e.target.dataset.filter;
  render();
});

document.getElementById("openModalBtn").addEventListener("click", () => openReportModal());
document.getElementById("closeModalBtn").addEventListener("click", () => reportModal.classList.remove("open"));
document.getElementById("cancelModalBtn").addEventListener("click", () => reportModal.classList.remove("open"));
document.getElementById("closeViewModalBtn").addEventListener("click", () => viewReportsModal.classList.remove("open"));

document.getElementById("addReportFromViewBtn").addEventListener("click", () => {
  viewReportsModal.classList.remove("open");
  openReportModal(activeViewAreaId);
});

reportForm.addEventListener("submit", e => {
  e.preventDefault();
  const id = Number(areaSelect.value);
  const user = document.getElementById("reporterName").value;
  const level = document.getElementById("waterLevel").value;
  const comment = document.getElementById("reportComment").value;

  addComplaint(id, user, level, comment);
  reportForm.reset();
  reportModal.classList.remove("open");
});

document.getElementById("resetDemoBtn").addEventListener("click", () => {
  areas = structuredClone(DEFAULT_AREAS);
  saveData();
  render();
  showToast("Demo data reset to default.");
});

document.getElementById("openAdminBtn").addEventListener("click", () => {
  if (isAdminUnlocked) {
    renderAdminPanel();
    adminPanelModal.classList.add("open");
  } else {
    adminLoginModal.classList.add("open");
  }
});

document.getElementById("closeAdminLoginBtn").addEventListener("click", () => adminLoginModal.classList.remove("open"));
document.getElementById("cancelAdminLoginBtn").addEventListener("click", () => adminLoginModal.classList.remove("open"));
document.getElementById("closeAdminPanelBtn").addEventListener("click", () => adminPanelModal.classList.remove("open"));

document.getElementById("adminLogoutBtn").addEventListener("click", () => {
  isAdminUnlocked = false;
  adminPanelModal.classList.remove("open");
  showToast("Admin panel locked.");
});

adminLoginForm.addEventListener("submit", e => {
  e.preventDefault();
  const pass = document.getElementById("adminPassword").value;
  if (pass === ADMIN_PASS) {
    isAdminUnlocked = true;
    adminLoginForm.reset();
    adminLoginModal.classList.remove("open");
    renderAdminPanel();
    adminPanelModal.classList.add("open");
    showToast("Admin unlocked.");
  } else {
    showToast("Wrong password! Demo password is: admin123");
  }
});

addAreaForm.addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("newAreaName").value.trim();
  const zone = document.getElementById("newAreaZone").value.trim();
  if (!name || !zone) return;

  areas.push({ id: Date.now(), name, zone, complaints: [] });
  saveData();
  populateSelect();
  render();
  renderAdminPanel();
  addAreaForm.reset();
  showToast(`New area "${name}" added!`);
});

// Init
populateSelect();
render();