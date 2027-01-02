const AUTH_KEY = "tuba_admin_logged_in";
const ADMISSIONS_KEY = "tuba_trial_requests";
const CONFIG_KEY = "tuba_site_config";
const TUTORS_KEY = "tuba_external_tutors";
const DEFAULT_PASS = "tuba2026";

function generateTutorCode(existing) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const used = new Set(existing.map((t) => t.code));
  let code = "";
  do {
    let r = "";
    for (let i = 0; i < 4; i++) r += chars[Math.floor(Math.random() * chars.length)];
    code = `UST-${r}`;
  } while (used.has(code));
  return code;
}

function getTutorPortalUrl(code) {
  const base = window.location.href.replace(/admin\.html.*$/, "");
  return `${base}usthadh.html?code=${encodeURIComponent(code || "")}`;
}

function getTutors() {
  try {
    const list = JSON.parse(localStorage.getItem(TUTORS_KEY) || "[]");
    let changed = false;
    list.forEach((t) => {
      if (!t.code) {
        t.code = generateTutorCode(list);
        changed = true;
      }
    });
    if (changed) localStorage.setItem(TUTORS_KEY, JSON.stringify(list));
    return list;
  } catch {
    return [];
  }
}

const DEFAULT_CONFIG = {
  phone1: "+91 95446 65753",
  phone2: "+91 70346 48647",
  email: "tubaquraninstitute@gmail.com",
  availability: "Mon – Sun · Flexible Global Time Zones",
  heroSubtitle:
    "Structured online Quranic education exclusively for kids. Learn from certified tutors in flexible timings across India, GCC, UK, US & beyond.",
  courses: [
    {
      title: "Basic Qur'an Reading",
      tag: "Foundation",
      duration: "Beginners",
      description:
        "Learn Arabic alphabets, pronunciation (Makharij), and step-by-step reading with confidence."
    },
    {
      title: "Qur'an Recitation & Tajweed",
      tag: "Most Popular",
      duration: "All Levels",
      description:
        "Refine your recitation with practical Tajweed rules—Noon & Meem Sakinah, Madd, Ghunnah, and Qalqalah."
    },
    {
      title: "Complete Qur'an Memorization",
      tag: "Hifz",
      duration: "Custom Pace",
      description:
        "Structured Hifz program for the complete Holy Qur'an with dedicated daily revision."
    },
    {
      title: "Memorization of Key Surahs",
      tag: "Selected Surahs",
      duration: "Flexible",
      description:
        "Memorize Juz Amma and essential Surahs like Ya-Sin, Al-Mulk, Al-Kahf & Ar-Rahman."
    }
  ]
};

const loginScreen = document.getElementById("loginScreen");
const adminLayout = document.getElementById("adminLayout");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const toast = document.getElementById("toast");

function showToast(msg = "Saved!") {
  toast.textContent = msg;
  toast.hidden = false;
  setTimeout(() => { toast.hidden = true; }, 2200);
}

function getConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG_KEY));
    if (saved) return { ...DEFAULT_CONFIG, ...saved };
  } catch {}
  return structuredClone(DEFAULT_CONFIG);
}

function getAdmissions() {
  try {
    return JSON.parse(localStorage.getItem(ADMISSIONS_KEY) || "[]");
  } catch {
    return [];
  }
}

async function setLoggedIn(state) {
  loginScreen.hidden = state;
  adminLayout.hidden = !state;
  if (state) {
    renderOverview();
    renderAdmissions();
    renderAttendance();
    renderHifzProgress();
    renderTutorsEditor();
    renderCoursesEditor();
    renderSyllabusEditors();
    renderSettings();

    if (window.TUBA_DB) {
      let synced = false;
      if (typeof window.TUBA_DB.syncAllDataToLocal === "function") {
        synced = await window.TUBA_DB.syncAllDataToLocal();
      } else {
        const [admOk, tutOk] = await Promise.all([
          typeof window.TUBA_DB.syncAdmissionsToLocal === "function"
            ? window.TUBA_DB.syncAdmissionsToLocal()
            : false,
          typeof window.TUBA_DB.syncTutorsToLocal === "function"
            ? window.TUBA_DB.syncTutorsToLocal()
            : false
        ]);
        synced = admOk || tutOk;
      }
      if (synced) {
        renderOverview();
        renderAdmissions();
        renderAttendance();
        renderHifzProgress();
        renderTutorsEditor();
        renderCoursesEditor();
        renderSyllabusEditors();
        renderSettings();
      }
    }
  }
}

// Auth (initial state restored at bottom of file after all listeners & vars initialize)
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const pw = document.getElementById("adminPassword").value;
  const ok = window.TUBA_AUTH
    ? await window.TUBA_AUTH.verifyAdminPassword(pw)
    : pw === DEFAULT_PASS;
  if (ok) {
    localStorage.setItem(AUTH_KEY, "true");
    document.getElementById("adminPassword").value = "";
    loginError.hidden = true;
    setLoggedIn(true);
  } else {
    loginError.hidden = false;
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem(AUTH_KEY);
  setLoggedIn(false);
});

// Navigation (syncs desktop sidebar, mobile bottom nav, drawer & quick actions)
const navBtns = document.querySelectorAll(".nav-btn");
const mbnBtns = document.querySelectorAll(".mbn-btn");
const panels = document.querySelectorAll(".panel");
const pageTitle = document.getElementById("pageTitle");
const sidebar = document.getElementById("sidebar");
const drawerBackdrop = document.getElementById("drawerBackdrop");

function openDrawer() {
  sidebar?.classList.add("open");
  if (drawerBackdrop) drawerBackdrop.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeDrawer() {
  sidebar?.classList.remove("open");
  if (drawerBackdrop) drawerBackdrop.hidden = true;
  document.body.style.overflow = "";
}

function switchAdminSection(sec) {
  if (!sec || !document.getElementById(`section-${sec}`)) return;
  navBtns.forEach((b) => b.classList.toggle("active", b.dataset.section === sec));
  mbnBtns.forEach((b) => b.classList.toggle("active", b.dataset.section === sec));
  panels.forEach((p) => p.classList.toggle("active", p.id === `section-${sec}`));
  const activeNav = document.querySelector(`.nav-btn[data-section="${sec}"]`);
  if (activeNav) pageTitle.textContent = activeNav.dataset.label || activeNav.textContent.trim();
  closeDrawer();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("drawerToggle")?.addEventListener("click", openDrawer);
document.getElementById("drawerClose")?.addEventListener("click", closeDrawer);
drawerBackdrop?.addEventListener("click", closeDrawer);

navBtns.forEach((btn) => {
  btn.addEventListener("click", () => switchAdminSection(btn.dataset.section));
});
mbnBtns.forEach((btn) => {
  btn.addEventListener("click", () => switchAdminSection(btn.dataset.section));
});
document.querySelectorAll("[data-goto-section]").forEach((btn) => {
  btn.addEventListener("click", () => switchAdminSection(btn.dataset.gotoSection));
});

// Overview
function renderOverview() {
  const admissions = getAdmissions();
  const config = getConfig();
  const pendingCount = admissions.filter((a) => !a.status || a.status === "Pending").length;
  const enrolledCount = admissions.filter((a) => a.status === "Enrolled").length;
  document.getElementById("statTotal").textContent = admissions.length;
  document.getElementById("statPending").textContent = pendingCount;
  document.getElementById("statEnrolled").textContent = enrolledCount;
  document.getElementById("statCourses").textContent = config.courses.length;

  const navBadge = document.getElementById("navPendingBadge");
  const mbnDot = document.getElementById("mbnPendingDot");
  if (navBadge) {
    navBadge.textContent = pendingCount;
    navBadge.hidden = pendingCount === 0;
  }
  if (mbnDot) mbnDot.hidden = pendingCount === 0;

  // Recent Inquiries preview
  const recentEl = document.getElementById("recentAdmissionsList");
  const recentEmpty = document.getElementById("recentEmpty");
  if (recentEl) {
    const recent = admissions.slice(-4).reverse();
    recentEl.innerHTML = "";
    if (recentEmpty) recentEmpty.hidden = recent.length > 0;
    recent.forEach((item) => {
      const st = (item.status || "Pending").toLowerCase();
      const div = document.createElement("div");
      div.className = "recent-item";
      div.innerHTML = `
        <div>
          <strong>${item.studentName || "-"}</strong>
          <small>${item.course || "-"} · ${item.country || item.timezone || "-"}</small>
        </div>
        <span class="status-chip ${st}">${item.status || "Pending"}</span>
      `;
      recentEl.appendChild(div);
    });
  }
}

let admissionsStatusFilter = "all";

// Admissions (Desktop table + Mobile app cards + Search & Status filter)
function renderAdmissions() {
  const allList = getAdmissions();
  const body = document.getElementById("admissionsBody");
  const mobileList = document.getElementById("admissionsMobileList");
  const empty = document.getElementById("admissionsEmpty");
  body.innerHTML = "";
  if (mobileList) mobileList.innerHTML = "";

  const query = (document.getElementById("adminAdmissionsSearch")?.value || "").trim().toLowerCase();
  const filtered = allList
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      const st = item.status || "Pending";
      if (admissionsStatusFilter !== "all" && st !== admissionsStatusFilter) return false;
      if (!query) return true;
      return (
        (item.studentName || "").toLowerCase().includes(query) ||
        (item.studentCode || "").toLowerCase().includes(query) ||
        (item.phone || "").toLowerCase().includes(query) ||
        (item.course || "").toLowerCase().includes(query)
      );
    });

  empty.hidden = filtered.length > 0;
  const tutors = getTutors();

  filtered.forEach(({ item, idx }) => {
    const waPhone = (item.phone || "").replace(/\D/g, "");
    const status = item.status || "Pending";
    const statusCls = status.toLowerCase();
    const assignedTutor = tutors.find((t) => t.name === item.assignedTutor);
    const tutorOptions = [
      `<option value="">-- Unassigned --</option>`,
      ...tutors.map(
        (t) => `<option value="${t.name}" ${item.assignedTutor === t.name ? "selected" : ""}>${t.name}</option>`
      )
    ].join("");

    let connectBtn = "";
    if (assignedTutor && assignedTutor.phone) {
      const tutorWa = assignedTutor.phone.replace(/\D/g, "");
      const portalLink = getTutorPortalUrl(assignedTutor.code);
      const msg = encodeURIComponent(
        `Assalamu Alaikum ${assignedTutor.name},\n\nA new student has been assigned to you from TUBA Global Quranic Institute.\n\n• Student Code: ${item.studentCode || "-"}\n• Student: ${item.studentName || "-"}\n• Course: ${item.course || "-"}\n• Plan: ${item.plan || "-"}\n• Country: ${item.country || item.timezone || "-"}\n\nOpen your Usthadh Portal App (Code: ${assignedTutor.code}):\n${portalLink}\n\nOn first login, you can create your own password. JazakAllahu Khair.`
      );
      connectBtn = `<a href="https://wa.me/${tutorWa}?text=${msg}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Send to Usthadh</a>`;
    }

    const hasStuPw = Boolean(window.TUBA_AUTH && window.TUBA_AUTH.hasPassword(item));
    const resetStuPwBtn = hasStuPw
      ? `<button type="button" class="btn btn-outline btn-sm" data-reset-stu-pw="${idx}">Reset PW</button>`
      : "";

    // Desktop row
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${item.studentCode || "-"}</strong>${hasStuPw ? ` <span class="status-chip enrolled" style="font-size:0.62rem;">PW</span>` : ""}</td>
      <td><strong>${item.studentName || "-"}</strong></td>
      <td>${item.ageGroup || "-"}</td>
      <td>${item.course || "-"}</td>
      <td>${item.plan || "-"}</td>
      <td>${item.phone || "-"}</td>
      <td>
        <select data-tutor-idx="${idx}">${tutorOptions}</select>
      </td>
      <td>
        <select data-status-idx="${idx}">
          <option value="Pending" ${status === "Pending" ? "selected" : ""}>Pending</option>
          <option value="Contacted" ${status === "Contacted" ? "selected" : ""}>Contacted</option>
          <option value="Enrolled" ${status === "Enrolled" ? "selected" : ""}>Enrolled</option>
        </select>
      </td>
      <td>
        ${connectBtn}
        ${resetStuPwBtn}
        ${waPhone ? `<a href="https://wa.me/${waPhone}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Parent WA</a>` : ""}
        <button class="btn btn-danger btn-sm" data-del-idx="${idx}">Delete</button>
      </td>
    `;
    body.appendChild(tr);

    // Mobile card
    if (mobileList) {
      const mCard = document.createElement("div");
      mCard.className = "adm-mobile-card";
      mCard.innerHTML = `
        <div class="adm-mobile-head">
          <div>
            <strong>${item.studentName || "-"}</strong>
            <span class="adm-code-sub">${item.studentCode || "-"} · ${item.ageGroup || "-"}${hasStuPw ? " · PW Set" : ""}</span>
          </div>
          <span class="status-chip ${statusCls}">${status}</span>
        </div>
        <div class="adm-mobile-body">
          <div class="adm-meta-line">
            <div>Course: <strong>${item.course || "-"}</strong></div>
            <div>Plan: <strong>${item.plan || "-"}</strong> · Country: <strong>${item.country || item.timezone || "-"}</strong></div>
            <div>Phone: <strong>${item.phone || "-"}</strong></div>
          </div>
          <div class="adm-selects-grid">
            <label>
              Usthadh
              <select data-tutor-idx="${idx}">${tutorOptions}</select>
            </label>
            <label>
              Status
              <select data-status-idx="${idx}">
                <option value="Pending" ${status === "Pending" ? "selected" : ""}>Pending</option>
                <option value="Contacted" ${status === "Contacted" ? "selected" : ""}>Contacted</option>
                <option value="Enrolled" ${status === "Enrolled" ? "selected" : ""}>Enrolled</option>
              </select>
            </label>
          </div>
          <div class="adm-actions-row">
            ${connectBtn}
            ${resetStuPwBtn}
            ${waPhone ? `<a href="https://wa.me/${waPhone}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Parent WA</a>` : ""}
            <button class="btn btn-danger btn-sm" data-del-idx="${idx}">Delete</button>
          </div>
        </div>
      `;
      mobileList.appendChild(mCard);
    }
  });

  document.querySelectorAll("[data-tutor-idx]").forEach((sel) => {
    sel.addEventListener("change", async () => {
      const updated = getAdmissions();
      const idx = Number(sel.dataset.tutorIdx);
      const chosen = getTutors().find((t) => t.name === sel.value);
      updated[idx].assignedTutor = sel.value;
      updated[idx].assignedTutorCode = chosen ? chosen.code : "";
      localStorage.setItem(ADMISSIONS_KEY, JSON.stringify(updated));
      if (window.TUBA_DB && typeof window.TUBA_DB.pushAdmission === "function") {
        await window.TUBA_DB.pushAdmission(updated[idx]);
      }
      renderAdmissions();
      renderOverview();
      showToast(sel.value ? `Assigned to ${sel.value}` : "Unassigned");
    });
  });

  document.querySelectorAll("[data-status-idx]").forEach((sel) => {
    sel.addEventListener("change", async () => {
      const updated = getAdmissions();
      const idx = Number(sel.dataset.statusIdx);
      updated[idx].status = sel.value;
      localStorage.setItem(ADMISSIONS_KEY, JSON.stringify(updated));
      if (window.TUBA_DB && typeof window.TUBA_DB.pushAdmission === "function") {
        await window.TUBA_DB.pushAdmission(updated[idx]);
      }
      renderAdmissions();
      renderOverview();
      if (sel.value === "Enrolled" && !updated[idx].assignedTutor) {
        showToast("Enrolled! Now assign an Usthadh to activate login.");
      } else {
        showToast("Status updated");
      }
    });
  });

  document.querySelectorAll("[data-reset-stu-pw]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("Reset this student's password? They can create a new password on next login.")) return;
      const updated = getAdmissions();
      const idx = Number(btn.dataset.resetStuPw);
      delete updated[idx].passwordHash;
      delete updated[idx].passwordSalt;
      delete updated[idx].passwordSetAt;
      localStorage.setItem(ADMISSIONS_KEY, JSON.stringify(updated));
      if (window.TUBA_DB && typeof window.TUBA_DB.pushAdmission === "function") {
        await window.TUBA_DB.pushAdmission(updated[idx]);
      }
      renderAdmissions();
      showToast("Student password reset!");
    });
  });

  document.querySelectorAll("[data-del-idx]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("Delete this admission entry permanently?")) return;
      const updated = getAdmissions();
      const idx = Number(btn.dataset.delIdx);
      const removed = updated[idx];
      updated.splice(idx, 1);
      localStorage.setItem(ADMISSIONS_KEY, JSON.stringify(updated));
      if (removed && removed.studentCode && window.TUBA_DB && typeof window.TUBA_DB.deleteAdmission === "function") {
        await window.TUBA_DB.deleteAdmission(removed.studentCode);
      }
      renderAdmissions();
      renderOverview();
      showToast("Entry deleted");
    });
  });
}

document.getElementById("adminAdmissionsSearch")?.addEventListener("input", renderAdmissions);
document.querySelectorAll("#admissionsStatusFilter [data-sf]").forEach((pill) => {
  pill.addEventListener("click", () => {
    admissionsStatusFilter = pill.dataset.sf;
    document.querySelectorAll("#admissionsStatusFilter [data-sf]").forEach((p) => {
      p.classList.toggle("active", p === pill);
    });
    renderAdmissions();
  });
});

document.getElementById("clearAdmissionsBtn").addEventListener("click", () => {
  if (!confirm("Clear all admission inquiries?")) return;
  localStorage.removeItem(ADMISSIONS_KEY);
  renderAdmissions();
  renderOverview();
  showToast("Cleared");
});

function buildCalendarHtml(records, year, month, joinedDateStr = "") {
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const dows = ["S", "M", "T", "W", "T", "F", "S"];
  const statusByDate = {};
  records.forEach((r) => {
    if (r.date) statusByDate[r.date] = r.status;
  });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  let cells = dows.map((d) => `<div class="attend-cal-dow">${d}</div>`).join("");
  for (let i = 0; i < firstDay; i++) {
    cells += `<div class="attend-cal-day empty"></div>`;
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const st = statusByDate[dateStr];
    const isJoined = dateStr === joinedDateStr;
    const stClass = st === "Present" ? "present" : st === "Absent" ? "absent" : st === "Leave" ? "leave" : "";
    const todayClass = dateStr === todayStr ? "today" : "";
    const joinedClass = isJoined ? "joined" : "";
    const shortLabel = isJoined ? "★" : st === "Present" ? "P" : st === "Absent" ? "A" : st === "Leave" ? "L" : "";
    const tip = [isJoined ? "Joined Date" : "", st ? st : ""].filter(Boolean).join(" · ");
    cells += `<div class="attend-cal-day ${stClass} ${todayClass} ${joinedClass}" title="${tip ? `${dateStr}: ${tip}` : dateStr}"><span>${day}</span>${shortLabel ? `<small style="font-size:0.62rem;line-height:1;">${shortLabel}</small>` : ""}</div>`;
  }

  return `
    <div class="attend-cal-head">
      <span class="attend-cal-month">${monthNames[month]} ${year}</span>
      <div class="attend-cal-nav">
        <button type="button" data-cal-nav="-1">‹ Prev</button>
        <button type="button" data-cal-nav="1">Next ›</button>
      </div>
    </div>
    <div class="attend-cal-grid">${cells}</div>
    <div class="attend-cal-legend">
      <span><i class="legend-dot present"></i> Present (P)</span>
      <span><i class="legend-dot absent"></i> Absent (A)</span>
      <span><i class="legend-dot leave"></i> Leave (L)</span>
      ${joinedDateStr ? `<span><i class="legend-dot joined"></i> Joined (${joinedDateStr})</span>` : ""}
    </div>
  `;
}

// Attendance Report (grouped separately per student with search)
function renderAttendance() {
  const container = document.getElementById("attendanceGroups");
  const empty = document.getElementById("attendanceEmpty");
  if (!container) return;

  let list = [];
  try { list = JSON.parse(localStorage.getItem("tuba_attendance") || "[]"); } catch {}

  const filterDate = document.getElementById("adminAttendDate")?.value || "";
  const query = (document.getElementById("adminAttendSearch")?.value || "").trim().toLowerCase();

  if (filterDate) list = list.filter((a) => a.date === filterDate);
  if (query) {
    list = list.filter((a) => {
      const name = (a.studentName || "").toLowerCase();
      const code = (a.studentCode || "").toLowerCase();
      const tutor = (a.tutorName || "").toLowerCase();
      return name.includes(query) || code.includes(query) || tutor.includes(query);
    });
  }

  // Group records by studentCode
  const groupsMap = new Map();
  list.forEach((a) => {
    const key = (a.studentCode || a.studentName || "UNKNOWN").toUpperCase();
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        studentCode: a.studentCode || "-",
        studentName: a.studentName || "-",
        tutorName: a.tutorName || "-",
        records: []
      });
    }
    const g = groupsMap.get(key);
    if (a.tutorName && g.tutorName === "-") g.tutorName = a.tutorName;
    g.records.push(a);
  });

  const groups = Array.from(groupsMap.values()).sort((a, b) =>
    a.studentName.localeCompare(b.studentName)
  );

  const admissions = getAdmissions();
  container.innerHTML = "";
  empty.hidden = groups.length > 0;

  groups.forEach((g) => {
    g.records.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const total = g.records.length;
    const present = g.records.filter((r) => r.status === "Present").length;
    const absent = g.records.filter((r) => r.status === "Absent").length;
    const leave = g.records.filter((r) => r.status === "Leave").length;
    const pct = total ? Math.round((present / total) * 100) : 0;

    const stu = admissions.find((s) => (s.studentCode || "").toUpperCase() === (g.studentCode || "").toUpperCase());
    const waPhone = stu && stu.phone ? stu.phone.replace(/\D/g, "") : "";

    const rowsHtml = g.records
      .map((a) => {
        let alertHtml = "-";
        if (a.status === "Absent" && waPhone) {
          const msg = encodeURIComponent(
            `Assalamu Alaikum,\n\nReminder from TUBA Global Quranic Institute.\nStudent: ${a.studentName || "-"} (${a.studentCode || "-"})\nDate: ${a.date}\nStatus: Absent\n\nPlease contact us if you need to reschedule. JazakAllahu Khair.`
          );
          alertHtml = `<a href="https://wa.me/${waPhone}?text=${msg}" target="_blank" rel="noopener" class="btn btn-danger btn-sm">Absent WA</a>`;
        }
        const color = a.status === "Present" ? "#0c7e7e" : a.status === "Absent" ? "#d64545" : "#9b701d";
        return `
          <tr>
            <td>${a.date || "-"}</td>
            <td>${a.tutorName || "-"}</td>
            <td style="font-weight:700;color:${color};">${a.status || "-"}</td>
            <td>${alertHtml}</td>
          </tr>
        `;
      })
      .join("");

    const nowDate = g.records[0]?.date ? new Date(`${g.records[0].date}T00:00:00`) : new Date();
    let calYear = nowDate.getFullYear();
    let calMonth = nowDate.getMonth();

    const card = document.createElement("div");
    card.className = "student-attend-card";
    card.innerHTML = `
      <button type="button" class="student-attend-head" aria-expanded="false">
        <div class="student-attend-title">
          <strong>${g.studentName}</strong>
          <div class="student-attend-meta">Code: ${g.studentCode} · Usthadh: ${g.tutorName}</div>
        </div>
        <div class="attend-summary-pills">
          <span class="attend-pill pct">${pct}%</span>
          <span class="attend-pill present">P: ${present}</span>
          <span class="attend-pill absent">A: ${absent}</span>
          <span class="attend-pill leave">L: ${leave}</span>
          <span class="attend-pill">Total: ${total}</span>
          <span class="attend-chevron">▾</span>
        </div>
      </button>
      <div class="student-attend-body">
        <div class="attend-cal-wrap"></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Usthadh</th>
                <th>Status</th>
                <th>Alert</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    const calWrap = card.querySelector(".attend-cal-wrap");
    let joinedDateStr = "";
    if (stu && stu.submittedAt) {
      const jd = new Date(stu.submittedAt);
      if (!isNaN(jd.getTime())) {
        joinedDateStr = `${jd.getFullYear()}-${String(jd.getMonth() + 1).padStart(2, "0")}-${String(jd.getDate()).padStart(2, "0")}`;
      }
    }
    function renderCal() {
      calWrap.innerHTML = buildCalendarHtml(g.records, calYear, calMonth, joinedDateStr);
      calWrap.querySelectorAll("[data-cal-nav]").forEach((navBtn) => {
        navBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const delta = Number(navBtn.dataset.calNav);
          calMonth += delta;
          if (calMonth < 0) { calMonth = 11; calYear -= 1; }
          if (calMonth > 11) { calMonth = 0; calYear += 1; }
          renderCal();
        });
      });
    }
    renderCal();

    const headBtn = card.querySelector(".student-attend-head");
    headBtn.addEventListener("click", () => {
      const isOpen = card.classList.toggle("open");
      headBtn.setAttribute("aria-expanded", String(isOpen));
    });
    container.appendChild(card);
  });
}

document.getElementById("adminAttendDate")?.addEventListener("change", renderAttendance);
document.getElementById("adminAttendSearch")?.addEventListener("input", renderAttendance);
document.getElementById("adminAttendClear")?.addEventListener("click", () => {
  const search = document.getElementById("adminAttendSearch");
  const date = document.getElementById("adminAttendDate");
  if (search) search.value = "";
  if (date) date.value = "";
  renderAttendance();
});

const adminSelectedJuzByStudent = {};

function renderAdminStudentSyllabusEditor(container, courseTitle, studentCode, badgeEl) {
  const SYL = window.TUBA_SYLLABUS;
  const cfg = SYL.getSyllabusConfig();
  const prog = SYL.getStudentProgress(studentCode);
  const stats = SYL.computeStudentProgressStats(courseTitle, studentCode);

  if (badgeEl) badgeEl.textContent = `${stats.pct}% · ${stats.label}`;

  if (stats.type === "complete_hifz") {
    let selJuz = adminSelectedJuzByStudent[studentCode] || 1;
    const tiles = [];
    for (let j = 1; j <= 30; j++) {
      const r = SYL.getJuzPageRange(j);
      const arr = Array.isArray(prog.juzPages[String(j)]) ? prog.juzPages[String(j)] : [];
      const cls = arr.length >= r.count ? "completed" : arr.length > 0 ? "in_progress" : "";
      tiles.push(`<button type="button" class="juz-tile ${cls} ${j === selJuz ? "selected" : ""}" data-ajuz="${j}"><span>J${j}</span><small>${arr.length}/${r.count}</small></button>`);
    }
    const range = SYL.getJuzPageRange(selJuz);
    const doneSet = new Set(Array.isArray(prog.juzPages[String(selJuz)]) ? prog.juzPages[String(selJuz)] : []);
    const pageBtns = [];
    for (let p = range.start; p <= range.end; p++) {
      pageBtns.push(`<button type="button" class="page-btn ${doneSet.has(p) ? "done" : ""}" data-apage="${p}">${p}</button>`);
    }
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="font-size:0.86rem;">30 Juz / 604 Pages Tracker (Admin Edit)</strong>
        <span class="attend-pill present">${stats.label} (${stats.pct}%)</span>
      </div>
      <div class="juz-grid">${tiles.join("")}</div>
      <div style="padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--line);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong style="font-size:0.84rem;">Juz ${selJuz} (Pages ${range.start}–${range.end})</strong>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-primary btn-sm" data-amark-full="${selJuz}">Mark Full Juz</button>
            <button type="button" class="btn btn-outline btn-sm" data-aclear-juz="${selJuz}">Clear</button>
          </div>
        </div>
        <div class="pages-grid">${pageBtns.join("")}</div>
      </div>
    `;
    container.querySelectorAll("[data-ajuz]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        adminSelectedJuzByStudent[studentCode] = Number(b.dataset.ajuz);
        renderAdminStudentSyllabusEditor(container, courseTitle, studentCode, badgeEl);
      });
    });
    container.querySelectorAll("[data-apage]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const p = Number(b.dataset.apage);
        const cur = SYL.getStudentProgress(studentCode);
        const key = String(selJuz);
        const set = new Set(Array.isArray(cur.juzPages[key]) ? cur.juzPages[key] : []);
        if (set.has(p)) set.delete(p); else set.add(p);
        cur.juzPages[key] = Array.from(set).sort((a, x) => a - x);
        SYL.saveStudentProgress(studentCode, cur);
        showToast("Page updated");
        renderAdminStudentSyllabusEditor(container, courseTitle, studentCode, badgeEl);
      });
    });
    container.querySelector("[data-amark-full]")?.addEventListener("click", (e) => {
      e.stopPropagation();
      const cur = SYL.getStudentProgress(studentCode);
      const arr = [];
      for (let p = range.start; p <= range.end; p++) arr.push(p);
      cur.juzPages[String(selJuz)] = arr;
      SYL.saveStudentProgress(studentCode, cur);
      showToast(`Juz ${selJuz} completed`);
      renderAdminStudentSyllabusEditor(container, courseTitle, studentCode, badgeEl);
    });
    container.querySelector("[data-aclear-juz]")?.addEventListener("click", (e) => {
      e.stopPropagation();
      const cur = SYL.getStudentProgress(studentCode);
      cur.juzPages[String(selJuz)] = [];
      SYL.saveStudentProgress(studentCode, cur);
      showToast(`Juz ${selJuz} cleared`);
      renderAdminStudentSyllabusEditor(container, courseTitle, studentCode, badgeEl);
    });
  } else if (stats.type === "key_surah") {
    const rows = cfg.keySurahs.map((s) => {
      const maxA = Number(s.ayahs) || 1;
      const doneA = Math.min(maxA, Math.max(0, Number(prog.keySurahAyahs[String(s.id)] || 0)));
      const sPct = Math.round((doneA / maxA) * 100);
      const cls = doneA >= maxA ? "done" : doneA > 0 ? "partial" : "";
      return `
        <div class="surah-edit-row ${cls}">
          <div>
            <strong>${s.id}. ${SYL.escapeHtml(s.name)}</strong>
            <span style="margin-left:6px;color:var(--teal-dark);font-size:0.95rem;" dir="rtl">${SYL.escapeHtml(s.arabic)}</span>
            <div class="muted" style="font-size:0.74rem;">${doneA} / ${maxA} Ayahs (${sPct}%)</div>
            <div class="surah-mini-bar"><div class="surah-mini-fill" style="width:${sPct}%;"></div></div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <input type="number" min="0" max="${maxA}" value="${doneA}" data-aayah-id="${s.id}" style="width:68px;padding:5px 7px;font-size:0.82rem;text-align:center;" />
            <button type="button" class="btn btn-primary btn-sm" data-aayah-save="${s.id}">Save</button>
            <button type="button" class="btn btn-outline btn-sm" data-aayah-full="${s.id}" data-aayah-max="${maxA}">✓</button>
          </div>
        </div>
      `;
    }).join("");
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="font-size:0.86rem;">Key Surahs Ayah Tracker (Admin Edit)</strong>
        <span class="attend-pill present">${stats.label} (${stats.pct}%)</span>
      </div>
      <div class="surah-edit-list">${rows}</div>
    `;
    container.querySelectorAll("[data-aayah-save]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = b.dataset.aayahSave;
        const inp = container.querySelector(`[data-aayah-id="${id}"]`);
        const maxVal = Number(inp.max) || 0;
        const val = Math.min(maxVal, Math.max(0, Number(inp.value) || 0));
        const cur = SYL.getStudentProgress(studentCode);
        cur.keySurahAyahs[id] = val;
        SYL.saveStudentProgress(studentCode, cur);
        showToast("Ayah progress saved");
        renderAdminStudentSyllabusEditor(container, courseTitle, studentCode, badgeEl);
      });
    });
    container.querySelectorAll("[data-aayah-full]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = b.dataset.aayahFull;
        const maxVal = Number(b.dataset.aayahMax) || 0;
        const cur = SYL.getStudentProgress(studentCode);
        cur.keySurahAyahs[id] = maxVal;
        SYL.saveStudentProgress(studentCode, cur);
        showToast("Surah marked complete");
        renderAdminStudentSyllabusEditor(container, courseTitle, studentCode, badgeEl);
      });
    });
  } else {
    const list = stats.type === "tajweed" ? cfg.tajweedTopics : cfg.readingLessons;
    const rows = list.map((title, idx) => {
      const st = prog.lessonStatus[String(idx)] || "not_started";
      return `
        <div class="admin-syl-row ${st}">
          <strong style="flex:1;">${SYL.escapeHtml(title)}</strong>
          <select data-alesson-idx="${idx}" style="width:auto;padding:5px 8px;font-size:0.8rem;font-weight:700;">
            <option value="not_started" ${st === "not_started" ? "selected" : ""}>Upcoming</option>
            <option value="in_progress" ${st === "in_progress" ? "selected" : ""}>In Progress</option>
            <option value="completed" ${st === "completed" ? "selected" : ""}>✓ Completed</option>
          </select>
        </div>
      `;
    }).join("");
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="font-size:0.86rem;">Syllabus Checklist (Admin Edit)</strong>
        <span class="attend-pill present">${stats.label} (${stats.pct}%)</span>
      </div>
      <div style="display:grid;gap:6px;">${rows}</div>
    `;
    container.querySelectorAll("[data-alesson-idx]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        e.stopPropagation();
        const cur = SYL.getStudentProgress(studentCode);
        cur.lessonStatus[sel.dataset.alessonIdx] = sel.value;
        SYL.saveStudentProgress(studentCode, cur);
        showToast("Lesson status updated");
        renderAdminStudentSyllabusEditor(container, courseTitle, studentCode, badgeEl);
      });
    });
  }
}

// Students Progress (Course -> Registered Students -> What they studied + Admin Edit)
function renderHifzProgress() {
  const container = document.getElementById("hifzGroups");
  const empty = document.getElementById("hifzEmpty");
  if (!container) return;

  const cfg = getConfig();
  const admissions = getAdmissions();
  let hifzLogs = [];
  let attendLogs = [];
  try { hifzLogs = JSON.parse(localStorage.getItem("tuba_hifz_logs") || "[]"); } catch {}
  try { attendLogs = JSON.parse(localStorage.getItem("tuba_attendance") || "[]"); } catch {}

  const query = (document.getElementById("adminHifzSearch")?.value || "").trim().toLowerCase();
  const courseList = Array.isArray(cfg.courses) && cfg.courses.length ? cfg.courses : DEFAULT_CONFIG.courses;

  container.innerHTML = "";
  let renderedCourses = 0;

  courseList.forEach((course) => {
    const courseTitle = (course.title || "").trim();
    const enrolled = admissions.filter(
      (s) => (s.course || "").trim().toLowerCase() === courseTitle.toLowerCase()
    );

    const filteredStudents = query
      ? enrolled.filter((s) =>
          (s.studentName || "").toLowerCase().includes(query) ||
          (s.studentCode || "").toLowerCase().includes(query) ||
          (s.assignedTutor || "").toLowerCase().includes(query)
        )
      : enrolled;

    if (query && filteredStudents.length === 0) return;
    renderedCourses += 1;

    const courseCard = document.createElement("div");
    courseCard.className = `progress-course-card${query ? " open" : ""}`;
    courseCard.innerHTML = `
      <button type="button" class="progress-course-head" aria-expanded="${Boolean(query)}">
        <div>
          <strong style="font-size:1.05rem;color:var(--ink);">${courseTitle}</strong>
          <div class="student-attend-meta">${course.duration || "Course"} · ${course.tag || ""}</div>
        </div>
        <div class="attend-summary-pills">
          <span class="attend-pill present">${filteredStudents.length} Student${filteredStudents.length === 1 ? "" : "s"}</span>
          <span class="attend-chevron">▾</span>
        </div>
      </button>
      <div class="progress-course-body"></div>
    `;

    const bodyEl = courseCard.querySelector(".progress-course-body");
    if (filteredStudents.length === 0) {
      bodyEl.innerHTML = `<p class="empty-state" style="padding:14px 0;">No students registered in this course yet.</p>`;
    } else {
      filteredStudents
        .slice()
        .sort((a, b) => (a.studentName || "").localeCompare(b.studentName || ""))
        .forEach((s) => {
          const code = (s.studentCode || "").toUpperCase();
          const stuHifz = hifzLogs
            .filter((h) => (h.studentCode || "").toUpperCase() === code)
            .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
          const stuAttend = attendLogs.filter((a) => (a.studentCode || "").toUpperCase() === code);
          const present = stuAttend.filter((a) => a.status === "Present").length;
          const pct = stuAttend.length ? Math.round((present / stuAttend.length) * 100) : 0;

          const latestSummary = stuHifz[0]?.surah
            ? stuHifz[0].surah
            : stuHifz.length
              ? `${stuHifz.length} Logs`
              : `${present}/${stuAttend.length} Classes`;

          const isMemCourse = /memorization|hifz|key surah/i.test(courseTitle);
          const hifzTableHtml = stuHifz.length
            ? isMemCourse
              ? `
                <div class="table-wrap" style="background:var(--surface);border:1px solid var(--line);border-radius:10px;">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Surah</th>
                        <th>Sabaq</th>
                        <th>Thakrar</th>
                        <th>Muraja'ah</th>
                        <th>Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${stuHifz
                        .map(
                          (r) => `
                            <tr>
                              <td>${r.date || "-"}</td>
                              <td>${r.surah || "-"}</td>
                              <td>${r.sabaq || "-"}</td>
                              <td>${r.thakrar || "-"}</td>
                              <td>${r.murajaah || "-"}</td>
                              <td><strong>${r.grade || "-"}</strong></td>
                            </tr>
                          `
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>
              `
              : `
                <div class="table-wrap" style="background:var(--surface);border:1px solid var(--line);border-radius:10px;">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Lesson / Topic</th>
                        <th>Note</th>
                        <th>Status / Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${stuHifz
                        .map(
                          (r) => `
                            <tr>
                              <td>${r.date || "-"}</td>
                              <td>${r.surah || "-"}</td>
                              <td>${r.sabaq || "-"}</td>
                              <td><strong>${r.grade || "-"}</strong></td>
                            </tr>
                          `
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>
              `
            : `<p class="muted" style="font-size:0.84rem;">No daily lesson logs recorded by Usthadh yet.</p>`;

          const pStats = window.TUBA_SYLLABUS
            ? window.TUBA_SYLLABUS.computeStudentProgressStats(courseTitle, s.studentCode)
            : { pct: 0, label: `${stuHifz.length} Logs` };

          const stuCard = document.createElement("div");
          stuCard.className = "student-attend-card";
          stuCard.innerHTML = `
            <button type="button" class="student-attend-head" aria-expanded="false">
              <div class="student-attend-title">
                <strong>${s.studentName || "-"}</strong>
                <div class="student-attend-meta">Code: ${s.studentCode || "-"} · Usthadh: ${s.assignedTutor || "Unassigned"} · Status: ${s.status || "Pending"}</div>
              </div>
              <div class="attend-summary-pills">
                <span class="attend-pill pct">${pct}% Hajar</span>
                <span class="attend-pill present" data-stu-prog-badge>${pStats.pct}% · ${pStats.label}</span>
                <span class="attend-chevron">▾</span>
              </div>
            </button>
            <div class="student-attend-body progress-student-detail">
              <div class="admin-syl-box" data-admin-syl-box></div>
              <div class="admin-syl-box" data-admin-report-box></div>
              <div class="progress-note-box">
                <span>Usthadh Progress / Timing Note</span>
                ${s.tutorNote ? s.tutorNote : "<em style='color:var(--muted);'>No note added by Usthadh yet.</em>"}
              </div>
              ${hifzTableHtml}
            </div>
          `;

          const stuHead = stuCard.querySelector(".student-attend-head");
          const sylBox = stuCard.querySelector("[data-admin-syl-box]");
          const repBox = stuCard.querySelector("[data-admin-report-box]");
          const badgeEl = stuCard.querySelector("[data-stu-prog-badge]");
          stuHead.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = stuCard.classList.toggle("open");
            stuHead.setAttribute("aria-expanded", String(isOpen));
            if (isOpen && window.TUBA_SYLLABUS && !sylBox.dataset.loaded) {
              sylBox.dataset.loaded = "1";
              renderAdminStudentSyllabusEditor(sylBox, courseTitle, s.studentCode, badgeEl);
            }
            if (isOpen && window.TUBA_REPORTS && !repBox.dataset.loaded) {
              repBox.dataset.loaded = "1";
              renderAdminMonthlyReportEditor(repBox, s);
            }
          });
          bodyEl.appendChild(stuCard);
        });
    }

    const courseHead = courseCard.querySelector(".progress-course-head");
    courseHead.addEventListener("click", () => {
      const isOpen = courseCard.classList.toggle("open");
      courseHead.setAttribute("aria-expanded", String(isOpen));
    });

    container.appendChild(courseCard);
  });

  empty.hidden = renderedCourses > 0;
}

document.getElementById("adminHifzSearch")?.addEventListener("input", renderHifzProgress);

function renderAdminMonthlyReportEditor(container, student) {
  const REP = window.TUBA_REPORTS;
  if (!REP) return;
  let selMonth = REP.getCurrentMonth();
  const waPhone = (student.phone || "").replace(/\D/g, "");

  function draw() {
    const stats = REP.buildMonthlyStats(student, selMonth);
    const saved = REP.getReport(student.studentCode, selMonth) || {};
    const acc = saved.accuracy || "Good";
    const waText = encodeURIComponent(REP.buildWhatsAppReportText(student, stats, saved));
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="font-size:0.86rem;color:var(--teal-dark);">Monthly Parent Report</strong>
        <input type="month" value="${selMonth}" data-arep-month style="width:auto;padding:5px 8px;font-size:0.8rem;" />
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;font-size:0.76rem;">
        <div style="background:var(--bg);padding:8px;border-radius:8px;border:1px solid var(--line);">
          <span style="color:var(--muted);">Attendance</span><strong style="display:block;font-size:0.9rem;">${stats.attendance.pct}% (${stats.attendance.present}/${stats.attendance.total})</strong>
        </div>
        <div style="background:var(--bg);padding:8px;border-radius:8px;border:1px solid var(--line);">
          <span style="color:var(--muted);">Progress</span><strong style="display:block;font-size:0.9rem;">${stats.syllabus.pct}%</strong>
        </div>
        <div style="background:var(--bg);padding:8px;border-radius:8px;border:1px solid var(--line);">
          <span style="color:var(--muted);">Quiz Avg</span><strong style="display:block;font-size:0.9rem;">${stats.quiz.count ? `${stats.quiz.avgPct}%` : "—"}</strong>
        </div>
      </div>
      <div class="form-grid">
        <label style="font-size:0.78rem;font-weight:700;display:grid;gap:4px;">Tajweed Accuracy
          <select data-arep-acc>
            <option value="Excellent" ${acc === "Excellent" ? "selected" : ""}>Excellent</option>
            <option value="Good" ${acc === "Good" ? "selected" : ""}>Good</option>
            <option value="Needs Practice" ${acc === "Needs Practice" ? "selected" : ""}>Needs Practice</option>
          </select>
        </label>
        <label style="font-size:0.78rem;font-weight:700;display:grid;gap:4px;">Next Month's Goal
          <input type="text" data-arep-goal value="${(saved.nextGoal || "").replace(/"/g, "&quot;")}" placeholder="e.g., Complete Surah Al-Mulk" />
        </label>
      </div>
      <label style="font-size:0.78rem;font-weight:700;display:grid;gap:4px;">Remark for Parent
        <textarea rows="2" data-arep-remark placeholder="Short remark for parents...">${saved.remark || ""}</textarea>
      </label>
      <div class="form-actions">
        <button type="button" class="btn btn-primary btn-sm" data-arep-save>Save Report</button>
        <button type="button" class="btn btn-outline btn-sm" data-arep-png>Download PNG</button>
        ${waPhone ? `<a href="https://wa.me/${waPhone}?text=${waText}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Send to Parent (WA)</a>` : ""}
      </div>
    `;
    container.querySelector("[data-arep-month]").addEventListener("change", (ev) => {
      ev.stopPropagation();
      selMonth = ev.target.value || REP.getCurrentMonth();
      draw();
    });
    container.querySelector("[data-arep-save]").addEventListener("click", (ev) => {
      ev.stopPropagation();
      REP.saveReport({
        studentCode: student.studentCode,
        studentName: student.studentName || "",
        month: selMonth,
        accuracy: container.querySelector("[data-arep-acc]").value,
        nextGoal: container.querySelector("[data-arep-goal]").value,
        remark: container.querySelector("[data-arep-remark]").value,
        updatedBy: "Admin"
      });
      showToast("Monthly report saved!");
      draw();
    });
    container.querySelector("[data-arep-png]").addEventListener("click", (ev) => {
      ev.stopPropagation();
      REP.downloadReportCardPng(student, stats, {
        accuracy: container.querySelector("[data-arep-acc]").value,
        nextGoal: container.querySelector("[data-arep-goal]").value,
        remark: container.querySelector("[data-arep-remark]").value
      });
    });
  }
  draw();
}

// External Usthadhs Editor
function renderTutorsEditor() {
  const tutors = getTutors();
  const container = document.getElementById("tutorsEditor");
  if (!container) return;
  container.innerHTML = "";

  if (tutors.length === 0) {
    container.innerHTML = `<p class="empty-state">No external Usthadhs added yet. Click "+ Add Usthadh" to begin.</p>`;
    return;
  }

  tutors.forEach((t, idx) => {
    const div = document.createElement("div");
    div.className = "course-editor-item";
    div.innerHTML = `
      <div class="form-grid">
        <label>Usthadh Name <input type="text" data-tfield="name" data-tidx="${idx}" value="${t.name || ""}" placeholder="e.g., Ustadh Ameen" /></label>
        <label>WhatsApp / Phone <input type="text" data-tfield="phone" data-tidx="${idx}" value="${t.phone || ""}" placeholder="+91 ..." /></label>
      </div>
      <div class="form-grid">
        <label>Specialization <input type="text" data-tfield="specialization" data-tidx="${idx}" value="${t.specialization || ""}" placeholder="Tajweed, Hifz, Basic Reading" /></label>
        <label>Languages <input type="text" data-tfield="languages" data-tidx="${idx}" value="${t.languages || ""}" placeholder="Malayalam, English, Arabic" /></label>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <span class="badge-live">Code: ${t.code}</span>
        ${window.TUBA_AUTH && window.TUBA_AUTH.hasPassword(t)
          ? `<span class="status-chip enrolled">PW Set</span><button type="button" class="btn btn-outline btn-sm" data-reset-tutor-pw="${idx}">Reset PW</button>`
          : `<span class="status-chip pending">No PW Yet</span>`}
        <button type="button" class="btn btn-outline btn-sm" data-copy-tutor="${t.code}">Copy App Link</button>
        <button type="button" class="btn btn-danger btn-sm" data-remove-tutor="${idx}">Remove Usthadh</button>
      </div>
    `;
    container.appendChild(div);
  });

  container.querySelectorAll("[data-reset-tutor-pw]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("Reset this Usthadh's password? They will create a new password on next login.")) return;
      const updated = getTutors();
      const idx = Number(btn.dataset.resetTutorPw);
      delete updated[idx].passwordHash;
      delete updated[idx].passwordSalt;
      delete updated[idx].passwordSetAt;
      localStorage.setItem(TUTORS_KEY, JSON.stringify(updated));
      if (window.TUBA_DB && typeof window.TUBA_DB.pushTutors === "function") {
        await window.TUBA_DB.pushTutors(updated);
      }
      renderTutorsEditor();
      showToast("Usthadh password reset!");
    });
  });

  container.querySelectorAll("[data-copy-tutor]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const url = getTutorPortalUrl(btn.dataset.copyTutor);
      navigator.clipboard?.writeText(url).catch(() => {});
      showToast("Portal link copied!");
    });
  });

  container.querySelectorAll("[data-remove-tutor]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const updated = getTutors();
      const idx = Number(btn.dataset.removeTutor);
      const removed = updated[idx];
      updated.splice(idx, 1);
      localStorage.setItem(TUTORS_KEY, JSON.stringify(updated));
      if (removed && removed.code && window.TUBA_DB && typeof window.TUBA_DB.deleteTutor === "function") {
        await window.TUBA_DB.deleteTutor(removed.code);
      }
      renderTutorsEditor();
      renderAdmissions();
      showToast("Usthadh removed");
    });
  });
}

document.getElementById("addTutorBtn").addEventListener("click", () => {
  const tutors = getTutors();
  tutors.push({
    code: generateTutorCode(tutors),
    name: "",
    phone: "",
    specialization: "Basic Reading & Tajweed",
    languages: "Malayalam, English"
  });
  localStorage.setItem(TUTORS_KEY, JSON.stringify(tutors));
  renderTutorsEditor();
});

document.getElementById("saveTutorsBtn").addEventListener("click", async () => {
  const tutors = getTutors();
  document.querySelectorAll("#tutorsEditor [data-tfield]").forEach((el) => {
    const idx = Number(el.dataset.tidx);
    tutors[idx][el.dataset.tfield] = el.value.trim();
  });
  localStorage.setItem(TUTORS_KEY, JSON.stringify(tutors));
  if (window.TUBA_DB && typeof window.TUBA_DB.pushTutors === "function") {
    await window.TUBA_DB.pushTutors(tutors);
  }
  renderAdmissions();
  showToast("External Usthadhs saved!");
});

// Courses Editor
function renderCoursesEditor() {
  const config = getConfig();
  const container = document.getElementById("coursesEditor");
  container.innerHTML = "";

  config.courses.forEach((course, idx) => {
    const div = document.createElement("div");
    div.className = "course-editor-item";
    div.innerHTML = `
      <div class="form-grid">
        <label>Course Title <input type="text" data-field="title" data-idx="${idx}" value="${course.title}" /></label>
        <label>Badge / Tag <input type="text" data-field="tag" data-idx="${idx}" value="${course.tag}" /></label>
      </div>
      <div class="form-grid">
        <label>Duration / Level <input type="text" data-field="duration" data-idx="${idx}" value="${course.duration}" /></label>
        <div style="display:flex;align-items:flex-end;">
          <button type="button" class="btn btn-danger btn-sm" data-remove-course="${idx}">Remove Course</button>
        </div>
      </div>
      <label>Description <textarea rows="2" data-field="description" data-idx="${idx}">${course.description}</textarea></label>
    `;
    container.appendChild(div);
  });

  container.querySelectorAll("[data-remove-course]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cfg = getConfig();
      cfg.courses.splice(Number(btn.dataset.removeCourse), 1);
      localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
      if (window.TUBA_DB && typeof window.TUBA_DB.pushSiteConfig === "function") {
        window.TUBA_DB.pushSiteConfig(cfg);
      }
      renderCoursesEditor();
      renderOverview();
      showToast("Course removed");
    });
  });
}

document.getElementById("addCourseBtn").addEventListener("click", () => {
  const cfg = getConfig();
  cfg.courses.push({
    title: "New Course",
    tag: "Course",
    duration: "Flexible",
    description: "Short course description."
  });
  localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  if (window.TUBA_DB && typeof window.TUBA_DB.pushSiteConfig === "function") {
    window.TUBA_DB.pushSiteConfig(cfg);
  }
  renderCoursesEditor();
  renderOverview();
});

document.getElementById("saveCoursesBtn").addEventListener("click", () => {
  const cfg = getConfig();
  document.querySelectorAll("#coursesEditor [data-field]").forEach((el) => {
    const idx = Number(el.dataset.idx);
    cfg.courses[idx][el.dataset.field] = el.value.trim();
  });
  localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  if (window.TUBA_DB && typeof window.TUBA_DB.pushSiteConfig === "function") {
    window.TUBA_DB.pushSiteConfig(cfg);
  }
  renderOverview();
  showToast("Courses saved!");
});

// Syllabus Master Editor (Reading, Tajweed, Key Surahs)
function renderSyllabusEditors() {
  const SYL = window.TUBA_SYLLABUS;
  if (!SYL) return;
  const rEl = document.getElementById("readingSyllabusEditor");
  const tEl = document.getElementById("tajweedSyllabusEditor");
  const sEl = document.getElementById("keySurahsSyllabusEditor");
  if (!rEl || !tEl || !sEl) return;

  const cfg = SYL.getSyllabusConfig();

  rEl.innerHTML = cfg.readingLessons.map((title, i) => `
    <div class="syl-editor-row">
      <input type="text" data-r-idx="${i}" value="${SYL.escapeHtml(title)}" />
      <button type="button" class="btn btn-danger btn-sm" data-r-del="${i}">×</button>
    </div>
  `).join("");
  rEl.querySelectorAll("[data-r-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = SYL.getSyllabusConfig();
      c.readingLessons.splice(Number(btn.dataset.rDel), 1);
      SYL.saveSyllabusConfig(c);
      renderSyllabusEditors();
    });
  });

  tEl.innerHTML = cfg.tajweedTopics.map((title, i) => `
    <div class="syl-editor-row">
      <input type="text" data-t-idx="${i}" value="${SYL.escapeHtml(title)}" />
      <button type="button" class="btn btn-danger btn-sm" data-t-del="${i}">×</button>
    </div>
  `).join("");
  tEl.querySelectorAll("[data-t-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = SYL.getSyllabusConfig();
      c.tajweedTopics.splice(Number(btn.dataset.tDel), 1);
      SYL.saveSyllabusConfig(c);
      renderSyllabusEditors();
    });
  });

  sEl.innerHTML = cfg.keySurahs.map((s, i) => `
    <div class="syl-surah-editor-row">
      <input type="text" data-s-name="${i}" value="${SYL.escapeHtml(s.name)}" placeholder="Surah name" />
      <input type="text" data-s-ar="${i}" value="${SYL.escapeHtml(s.arabic)}" placeholder="Arabic" dir="rtl" />
      <input type="number" min="1" data-s-ayahs="${i}" value="${Number(s.ayahs) || 1}" title="Total Ayahs" />
      <button type="button" class="btn btn-danger btn-sm" data-s-del="${i}">×</button>
    </div>
  `).join("");
  sEl.querySelectorAll("[data-s-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = SYL.getSyllabusConfig();
      c.keySurahs.splice(Number(btn.dataset.sDel), 1);
      SYL.saveSyllabusConfig(c);
      renderSyllabusEditors();
    });
  });
}

document.getElementById("addReadingLessonBtn")?.addEventListener("click", () => {
  const c = window.TUBA_SYLLABUS.getSyllabusConfig();
  c.readingLessons.push(`${c.readingLessons.length + 1}. New Lesson`);
  window.TUBA_SYLLABUS.saveSyllabusConfig(c);
  renderSyllabusEditors();
});

document.getElementById("addTajweedTopicBtn")?.addEventListener("click", () => {
  const c = window.TUBA_SYLLABUS.getSyllabusConfig();
  c.tajweedTopics.push(`${c.tajweedTopics.length + 1}. New Tajweed Topic`);
  window.TUBA_SYLLABUS.saveSyllabusConfig(c);
  renderSyllabusEditors();
});

document.getElementById("addKeySurahBtn")?.addEventListener("click", () => {
  const c = window.TUBA_SYLLABUS.getSyllabusConfig();
  const nextId = c.keySurahs.reduce((m, s) => Math.max(m, Number(s.id) || 0), 0) + 1;
  c.keySurahs.push({ id: nextId, name: "New Surah", arabic: "", ayahs: 10 });
  window.TUBA_SYLLABUS.saveSyllabusConfig(c);
  renderSyllabusEditors();
});

document.getElementById("saveSyllabusBtn")?.addEventListener("click", () => {
  const SYL = window.TUBA_SYLLABUS;
  const c = SYL.getSyllabusConfig();
  c.readingLessons = Array.from(document.querySelectorAll("#readingSyllabusEditor [data-r-idx]"))
    .map((el) => el.value.trim()).filter(Boolean);
  c.tajweedTopics = Array.from(document.querySelectorAll("#tajweedSyllabusEditor [data-t-idx]"))
    .map((el) => el.value.trim()).filter(Boolean);
  c.keySurahs = Array.from(document.querySelectorAll("#keySurahsSyllabusEditor [data-s-name]"))
    .map((el, i) => ({
      id: (c.keySurahs[i] && c.keySurahs[i].id) || i + 1,
      name: el.value.trim(),
      arabic: document.querySelector(`#keySurahsSyllabusEditor [data-s-ar="${i}"]`)?.value.trim() || "",
      ayahs: Math.max(1, Number(document.querySelector(`#keySurahsSyllabusEditor [data-s-ayahs="${i}"]`)?.value) || 1)
    })).filter((s) => s.name);
  SYL.saveSyllabusConfig(c);
  renderHifzProgress();
  showToast("Syllabus saved!");
});

document.getElementById("resetSyllabusBtn")?.addEventListener("click", () => {
  if (!confirm("Reset Reading, Tajweed & Key Surahs syllabus to defaults?")) return;
  window.TUBA_SYLLABUS.resetSyllabusConfig();
  renderSyllabusEditors();
  renderHifzProgress();
  showToast("Syllabus reset to defaults");
});

// Site Settings
function renderSettings() {
  const cfg = getConfig();
  document.getElementById("phone1").value = cfg.phone1;
  document.getElementById("phone2").value = cfg.phone2;
  document.getElementById("emailInput").value = cfg.email;
  document.getElementById("availabilityInput").value = cfg.availability;
  document.getElementById("heroSubtitleInput").value = cfg.heroSubtitle;
}

document.getElementById("settingsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const cfg = getConfig();
  cfg.phone1 = document.getElementById("phone1").value.trim();
  cfg.phone2 = document.getElementById("phone2").value.trim();
  cfg.email = document.getElementById("emailInput").value.trim();
  cfg.availability = document.getElementById("availabilityInput").value.trim();
  cfg.heroSubtitle = document.getElementById("heroSubtitleInput").value.trim();
  localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  if (window.TUBA_DB && typeof window.TUBA_DB.pushSiteConfig === "function") {
    window.TUBA_DB.pushSiteConfig(cfg);
  }
  showToast("Settings saved!");
});

document.getElementById("resetDefaultsBtn").addEventListener("click", () => {
  if (!confirm("Reset all website settings and courses to defaults?")) return;
  localStorage.removeItem(CONFIG_KEY);
  if (window.TUBA_DB && typeof window.TUBA_DB.pushSiteConfig === "function") {
    window.TUBA_DB.pushSiteConfig(DEFAULT_CONFIG);
  }
  renderSettings();
  renderCoursesEditor();
  renderOverview();
  showToast("Reset to defaults");
});

document.getElementById("adminChangePwForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const cur = document.getElementById("adminCurPw").value;
  const nw = document.getElementById("adminNewPw").value;
  const cf = document.getElementById("adminConfirmPw").value;
  const msgEl = document.getElementById("adminPwMsg");
  const res = await window.TUBA_AUTH.updateAdminPassword(cur, nw, cf);
  if (!res.ok) {
    msgEl.style.color = "#d64545";
    msgEl.textContent = res.error;
    msgEl.hidden = false;
    return;
  }
  document.getElementById("adminChangePwForm").reset();
  msgEl.style.color = "#0c7e7e";
  msgEl.textContent = "Admin password updated successfully!";
  msgEl.hidden = false;
  showToast("Admin password updated!");
});

// Restore auth state now that all variables, functions & listeners are ready
setLoggedIn(localStorage.getItem(AUTH_KEY) === "true");

// PWA Install & Service Worker for Admin App
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

let adminDeferredPrompt = null;
const adminInstallBtns = [
  document.getElementById("loginInstallBtn"),
  document.getElementById("topInstallBtn"),
  document.getElementById("sidebarInstallBtn")
].filter(Boolean);
const loginInstallWrap = document.getElementById("loginInstallWrap");
const loginInstallHint = document.getElementById("loginInstallHint");

function hideAdminInstallUI() {
  adminInstallBtns.forEach((b) => { b.hidden = true; });
  if (loginInstallWrap) loginInstallWrap.hidden = true;
  if (loginInstallHint) loginInstallHint.hidden = true;
}

const isAdminStandalone =
  (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
  window.navigator?.standalone === true;
if (isAdminStandalone) hideAdminInstallUI();

window.addEventListener?.("beforeinstallprompt", (e) => {
  e.preventDefault();
  adminDeferredPrompt = e;
});

window.addEventListener?.("appinstalled", () => {
  adminDeferredPrompt = null;
  hideAdminInstallUI();
  showToast("Admin App installed!");
});

async function handleAdminInstallClick() {
  if (adminDeferredPrompt) {
    adminDeferredPrompt.prompt();
    const choice = await adminDeferredPrompt.userChoice;
    if (choice && choice.outcome === "accepted") {
      hideAdminInstallUI();
    }
    adminDeferredPrompt = null;
  } else if (loginInstallWrap && !document.getElementById("loginScreen").hidden && loginInstallHint) {
    loginInstallHint.hidden = false;
  } else {
    alert("On iPhone: tap Share → Add to Home Screen. On Android: tap browser menu → Install App.");
  }
}

adminInstallBtns.forEach((btn) => {
  btn.addEventListener("click", handleAdminInstallClick);
});
