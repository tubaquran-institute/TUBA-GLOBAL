// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Mobile nav toggle
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

// Course filter tabs
const filterBtns = document.querySelectorAll(".filter-btn");
const courseCards = document.querySelectorAll(".course-card");

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const filter = btn.dataset.filter;
    filterBtns.forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");

    courseCards.forEach((card) => {
      const categories = (card.dataset.category || "").split(" ");
      const show = filter === "all" || categories.includes(filter);
      card.classList.toggle("hidden", !show);
    });
  });
});

// Admission Modal
const modal = document.getElementById("trialModal");
const closeModalBtn = document.getElementById("closeModal");
const doneModalBtn = document.getElementById("doneModal");
const modalFormView = document.getElementById("modalFormView");
const modalSuccessView = document.getElementById("modalSuccessView");
const trialForm = document.getElementById("trialForm");
const courseSelect = document.getElementById("courseSelect");
const planSelect = document.getElementById("planSelect");
const ageGroupSelect = document.getElementById("ageGroupSelect");
const submissionSummary = document.getElementById("submissionSummary");
const formStep1 = document.getElementById("formStep1");
const formStep2 = document.getElementById("formStep2");
const step1Error = document.getElementById("step1Error");
const modalStepper = document.getElementById("modalStepper");
const modalHeroText = document.getElementById("modalHeroText");
const step1Ind = document.querySelector('[data-step-indicator="1"]');
const step2Ind = document.querySelector('[data-step-indicator="2"]');
const stepLine = document.getElementById("stepLine");
const modalBody = document.querySelector(".modal-body");

function syncChoiceUI() {
  document.querySelectorAll("[data-age-value]").forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.ageValue === ageGroupSelect.value);
  });
  document.querySelectorAll("[data-course-value]").forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.courseValue === courseSelect.value);
  });
  document.querySelectorAll("[data-plan-value]").forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.planValue === planSelect.value);
  });
}

function goToFormStep(stepNum) {
  const isStep2 = stepNum === 2;
  formStep1.hidden = isStep2;
  formStep2.hidden = !isStep2;
  step1Error.hidden = true;

  step1Ind.classList.toggle("active", !isStep2);
  step1Ind.classList.toggle("done", isStep2);
  step2Ind.classList.toggle("active", isStep2);
  stepLine.classList.toggle("done", isStep2);

  if (isStep2) {
    const stuName = document.getElementById("studentNameInput").value.trim() || "Student";
    document.getElementById("recapStudent").textContent = `${stuName} (${ageGroupSelect.value})`;
    document.getElementById("recapMeta").textContent = `${courseSelect.value} · ${planSelect.value}`;
  }
  if (modalBody) modalBody.scrollTop = 0;
}

document.querySelectorAll("[data-age-value]").forEach((btn) => {
  btn.addEventListener("click", () => {
    ageGroupSelect.value = btn.dataset.ageValue;
    step1Error.hidden = true;
    syncChoiceUI();
  });
});

document.querySelectorAll("[data-course-value]").forEach((btn) => {
  btn.addEventListener("click", () => {
    courseSelect.value = btn.dataset.courseValue;
    syncChoiceUI();
  });
});

document.querySelectorAll("[data-plan-value]").forEach((btn) => {
  btn.addEventListener("click", () => {
    planSelect.value = btn.dataset.planValue;
    syncChoiceUI();
  });
});

document.getElementById("nextStepBtn")?.addEventListener("click", () => {
  const stuName = document.getElementById("studentNameInput").value.trim();
  if (!stuName) {
    step1Error.textContent = "Please enter the student's name.";
    step1Error.hidden = false;
    document.getElementById("studentNameInput").focus();
    return;
  }
  if (!ageGroupSelect.value) {
    step1Error.textContent = "Please choose an age group (Kids or Teens).";
    step1Error.hidden = false;
    return;
  }
  goToFormStep(2);
});

document.getElementById("backStepBtn")?.addEventListener("click", () => goToFormStep(1));
document.getElementById("backStepBtnTop")?.addEventListener("click", () => goToFormStep(1));

function openTrialModal(presetCourse, presetPlan) {
  modalFormView.hidden = false;
  modalSuccessView.hidden = true;
  if (modalStepper) modalStepper.hidden = false;
  if (modalHeroText) {
    document.getElementById("modalTitle").textContent = "Enroll Your Child";
    document.getElementById("modalSubtitle").textContent = "Takes less than 1 minute to get your Student Code.";
  }
  if (presetCourse) courseSelect.value = presetCourse;
  if (presetPlan) planSelect.value = presetPlan;
  syncChoiceUI();
  goToFormStep(1);
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeTrialModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
}

document.querySelectorAll("[data-open-modal='trial']").forEach((btn) => {
  btn.addEventListener("click", () => openTrialModal());
});

document.querySelectorAll("[data-enroll]").forEach((btn) => {
  btn.addEventListener("click", () => openTrialModal(btn.dataset.enroll));
});

document.querySelectorAll("[data-plan]").forEach((btn) => {
  btn.addEventListener("click", () => openTrialModal(null, btn.dataset.plan));
});

closeModalBtn.addEventListener("click", closeTrialModal);
doneModalBtn.addEventListener("click", closeTrialModal);

modal.addEventListener("click", (e) => {
  if (e.target === modal) closeTrialModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.hidden) closeTrialModal();
});

let lastEnrollment = null;

function generateStudentCode(existing) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const used = new Set(existing.map((e) => e.studentCode));
  do {
    let rand = "";
    for (let i = 0; i < 4; i++) {
      rand += chars[Math.floor(Math.random() * chars.length)];
    }
    code = `TUBA-${rand}`;
  } while (used.has(code));
  return code;
}

function downloadEnrollmentCard(data) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = "#f6fafa";
  ctx.fillRect(0, 0, 1200, 720);

  // Outer card
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#12a5a5";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(40, 40, 1120, 640, 28);
  ctx.fill();
  ctx.stroke();

  // Top header band
  ctx.fillStyle = "#0f1720";
  ctx.beginPath();
  ctx.roundRect(40, 40, 1120, 150, [28, 28, 0, 0]);
  ctx.fill();

  // Accent bar
  ctx.fillStyle = "#12a5a5";
  ctx.fillRect(40, 184, 1120, 8);

  // Student Code Badge
  ctx.fillStyle = "#e6f7f7";
  ctx.strokeStyle = "#12a5a5";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(800, 232, 310, 120, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#0c7e7e";
  ctx.font = "700 18px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("STUDENT CODE", 955, 272);
  ctx.fillStyle = "#0f1720";
  ctx.font = "800 40px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(data.studentCode, 955, 326);
  ctx.textAlign = "left";

  // Main details
  ctx.fillStyle = "#52606d";
  ctx.font = "600 18px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("STUDENT NAME", 92, 266);
  ctx.fillStyle = "#0f1720";
  ctx.font = "800 38px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(data.studentName || "-", 92, 314);

  const fields = [
    ["COURSE", data.course || "-"],
    ["AGE GROUP", data.ageGroup || "-"],
    ["WEEKLY PLAN", data.plan || "-"],
    ["COUNTRY", data.country || data.timezone || "-"],
    ["PHONE / WHATSAPP", data.phone || "-"],
    ["ENROLLED DATE", new Date(data.submittedAt || Date.now()).toLocaleDateString("en-IN")]
  ];

  fields.forEach(([label, val], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 92 + col * 520;
    const y = 408 + row * 78;
    ctx.fillStyle = "#52606d";
    ctx.font = "700 15px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(label, x, y);
    ctx.fillStyle = "#0f1720";
    ctx.font = "700 24px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(String(val), x, y + 32);
  });

  // Footer note
  ctx.fillStyle = "#52606d";
  ctx.font = "500 17px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("Keep this card safe. Use your Student Code to log in to the TUBA Student Portal.", 92, 646);

  function finishDownload() {
    const link = document.createElement("a");
    link.download = `${data.studentCode}-enrollment-card.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function drawHeaderText() {
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TUBA", 92, 112);
    ctx.fillStyle = "#7ee8e8";
    ctx.font = "600 20px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("GLOBAL QURANIC INSTITUTE  ·  ENROLLMENT CARD", 92, 150);
  }

  const logo = new Image();
  logo.onload = () => {
    // White pill badge for logo on dark header
    const maxW = 300;
    const maxH = 82;
    const scale = Math.min(maxW / logo.naturalWidth, maxH / logo.naturalHeight);
    const w = logo.naturalWidth * scale;
    const h = logo.naturalHeight * scale;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(88, 72, w + 28, h + 18, 16);
    ctx.fill();
    ctx.drawImage(logo, 102, 81, w, h);

    ctx.fillStyle = "#7ee8e8";
    ctx.font = "700 22px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("ENROLLMENT CARD", 1110, 126);
    ctx.textAlign = "left";
    finishDownload();
  };
  logo.onerror = () => {
    drawHeaderText();
    finishDownload();
  };
  logo.src = "assets/logo.png";
}

// Form submission (saves to Supabase + localStorage fallback)
trialForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(trialForm).entries());
  data.submittedAt = new Date().toISOString();
  data.status = "Pending";

  const existing = JSON.parse(localStorage.getItem("tuba_trial_requests") || "[]");
  data.studentCode = generateStudentCode(existing);
  existing.push(data);
  localStorage.setItem("tuba_trial_requests", JSON.stringify(existing));
  lastEnrollment = data;

  if (window.TUBA_DB && window.TUBA_DB.isConfigured) {
    await window.TUBA_DB.upsertRow(
      "admissions",
      {
        student_code: data.studentCode,
        student_name: data.studentName || "",
        age_group: data.ageGroup || "",
        course: data.course || "",
        plan: data.plan || "",
        country: data.country || "",
        phone: data.phone || "",
        notes: data.notes || "",
        status: data.status,
        submitted_at: data.submittedAt
      },
      "student_code"
    );
  }

  const codeEl = document.getElementById("generatedCode");
  if (codeEl) codeEl.textContent = data.studentCode;

  submissionSummary.innerHTML = `
    <div><strong>Student:</strong> ${data.studentName} (${data.ageGroup})</div>
    <div><strong>Course:</strong> ${data.course}</div>
    <div><strong>Plan:</strong> ${data.plan}</div>
    <div><strong>Country:</strong> ${data.country || data.timezone || "-"}</div>
    <div><strong>Phone / WhatsApp:</strong> ${data.phone}</div>
  `;

  modalFormView.hidden = true;
  modalSuccessView.hidden = false;
  if (modalStepper) modalStepper.hidden = true;
  document.getElementById("modalTitle").textContent = "You're Almost In!";
  document.getElementById("modalSubtitle").textContent = "Download your card & keep your code safe.";
  const copyBtn = document.getElementById("copyCodeBtn");
  if (copyBtn) copyBtn.textContent = "Copy Code";
  if (modalBody) modalBody.scrollTop = 0;
  trialForm.reset();
  syncChoiceUI();
});

document.getElementById("copyCodeBtn")?.addEventListener("click", () => {
  const code = document.getElementById("generatedCode")?.textContent || "";
  if (!code) return;
  navigator.clipboard?.writeText(code).catch(() => {});
  const btn = document.getElementById("copyCodeBtn");
  if (btn) {
    btn.textContent = "Copied ✓";
    setTimeout(() => { btn.textContent = "Copy Code"; }, 1800);
  }
});

const downloadCardBtn = document.getElementById("downloadCardBtn");
if (downloadCardBtn) {
  downloadCardBtn.addEventListener("click", () => {
    if (lastEnrollment) downloadEnrollmentCard(lastEnrollment);
  });
}

// Apply saved Admin config (localStorage) if present
(function applySavedConfig() {
  try {
    const cfg = JSON.parse(localStorage.getItem("tuba_site_config"));
    if (!cfg) return;
    const heroSub = document.querySelector(".hero-subtitle");
    if (heroSub && cfg.heroSubtitle) heroSub.textContent = cfg.heroSubtitle;

    const contactItems = document.querySelectorAll(".contact-details > div");
    if (contactItems.length >= 4) {
      if (cfg.phone1) {
        const clean1 = cfg.phone1.replace(/\D/g, "");
        contactItems[0].querySelector("strong").innerHTML =
          `<a href="tel:+${clean1}">${cfg.phone1}</a> · <a href="https://wa.me/${clean1}" target="_blank" rel="noopener">WhatsApp</a>`;
        const mobileCall = document.querySelector('.mobile-action-bar a[href^="tel:"]');
        const mobileWa = document.querySelector('.mobile-action-bar a[href^="https://wa.me/"]');
        if (mobileCall) mobileCall.href = `tel:+${clean1}`;
        if (mobileWa) mobileWa.href = `https://wa.me/${clean1}`;
      }
      if (cfg.phone2) {
        const clean2 = cfg.phone2.replace(/\D/g, "");
        contactItems[1].querySelector("strong").innerHTML =
          `<a href="tel:+${clean2}">${cfg.phone2}</a> · <a href="https://wa.me/${clean2}" target="_blank" rel="noopener">WhatsApp</a>`;
      }
      if (cfg.email) {
        contactItems[2].querySelector("strong").innerHTML =
          `<a href="mailto:${cfg.email}">${cfg.email}</a>`;
      }
      if (cfg.availability) contactItems[3].querySelector("strong").textContent = cfg.availability;
    }

    if (Array.isArray(cfg.courses) && cfg.courses.length > 0) {
      const courseCards = document.querySelectorAll(".course-card");
      cfg.courses.forEach((c, idx) => {
        if (!courseCards[idx]) return;
        const h3 = courseCards[idx].querySelector("h3");
        const p = courseCards[idx].querySelector("p");
        const tag = courseCards[idx].querySelector(".course-tag");
        const dur = courseCards[idx].querySelector(".course-duration");
        if (h3 && c.title) {
          h3.textContent = c.title;
          const enrollBtn = courseCards[idx].querySelector("[data-enroll]");
          if (enrollBtn) enrollBtn.dataset.enroll = c.title;
        }
        if (p && c.description) p.textContent = c.description;
        if (tag && c.tag) tag.textContent = c.tag;
        if (dur && c.duration) dur.textContent = c.duration;
      });
    }
  } catch {}
})();

// Register service worker for adaptive PWA / offline support
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
