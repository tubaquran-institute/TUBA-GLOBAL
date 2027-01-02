/* Shared Monthly Parent Progress Report engine for TUBA Global Quranic Institute */
(function (global) {
  const REPORTS_KEY = "tuba_monthly_reports";

  function getCurrentMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  function formatMonthLabel(ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || "-";
    const [y, m] = ym.split("-").map(Number);
    const names = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    return `${names[m - 1] || m} ${y}`;
  }

  function getReports() {
    try {
      const arr = JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function getReport(studentCode, month) {
    const code = (studentCode || "").trim().toUpperCase();
    return getReports().find(
      (r) => (r.studentCode || "").toUpperCase() === code && r.month === month
    ) || null;
  }

  function getStudentReports(studentCode) {
    const code = (studentCode || "").trim().toUpperCase();
    return getReports()
      .filter((r) => (r.studentCode || "").toUpperCase() === code)
      .sort((a, b) => (b.month || "").localeCompare(a.month || ""));
  }

  function saveReport(entry) {
    const code = (entry.studentCode || "").trim().toUpperCase();
    if (!code || !entry.month) return null;
    const list = getReports();
    const record = {
      studentCode: code,
      studentName: entry.studentName || "",
      month: entry.month,
      accuracy: entry.accuracy || "Good",
      nextGoal: (entry.nextGoal || "").trim(),
      remark: (entry.remark || "").trim(),
      updatedBy: entry.updatedBy || "Usthadh",
      updatedAt: new Date().toISOString()
    };
    const idx = list.findIndex(
      (r) => (r.studentCode || "").toUpperCase() === code && r.month === entry.month
    );
    if (idx >= 0) list[idx] = record;
    else list.push(record);
    localStorage.setItem(REPORTS_KEY, JSON.stringify(list));
    if (global.TUBA_DB && typeof global.TUBA_DB.pushMonthlyReport === "function") {
      global.TUBA_DB.pushMonthlyReport(record);
    }
    return record;
  }

  function buildMonthlyStats(student, month) {
    const code = ((student && student.studentCode) || "").trim().toUpperCase();
    const course = (student && student.course) || "";

    let attend = [];
    let quizzes = [];
    let logs = [];
    try { attend = JSON.parse(localStorage.getItem("tuba_attendance") || "[]"); } catch {}
    try { quizzes = JSON.parse(localStorage.getItem("tuba_quiz_results") || "[]"); } catch {}
    try { logs = JSON.parse(localStorage.getItem("tuba_hifz_logs") || "[]"); } catch {}

    const mAttend = attend.filter(
      (a) => (a.studentCode || "").toUpperCase() === code && (a.date || "").startsWith(month)
    );
    const present = mAttend.filter((a) => a.status === "Present").length;
    const absent = mAttend.filter((a) => a.status === "Absent").length;
    const leave = mAttend.filter((a) => a.status === "Leave").length;
    const attendPct = mAttend.length ? Math.round((present / mAttend.length) * 100) : 0;

    const mQuizzes = quizzes.filter(
      (q) => (q.studentCode || "").toUpperCase() === code && (q.date || "").startsWith(month)
    );
    const totalScore = mQuizzes.reduce((s, q) => s + (Number(q.score) || 0), 0);
    const totalPossible = mQuizzes.reduce((s, q) => s + (Number(q.total) || 0), 0);
    const quizAvg = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;

    const mLogs = logs
      .filter((l) => (l.studentCode || "").toUpperCase() === code && (l.date || "").startsWith(month))
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    const syllabus = global.TUBA_SYLLABUS
      ? global.TUBA_SYLLABUS.computeStudentProgressStats(course, code)
      : { pct: 0, label: `${mLogs.length} Logs` };

    return {
      month,
      monthLabel: formatMonthLabel(month),
      attendance: { total: mAttend.length, present, absent, leave, pct: attendPct },
      quiz: { count: mQuizzes.length, totalScore, totalPossible, avgPct: quizAvg },
      logs: { count: mLogs.length, latest: mLogs[0] || null },
      syllabus
    };
  }

  function buildWhatsAppReportText(student, stats, report) {
    const r = report || {};
    const lines = [
      "Assalamu Alaikum,",
      "",
      `*TUBA Global Quranic Institute*`,
      `*Monthly Progress Report — ${stats.monthLabel}*`,
      "",
      `• Student: ${student.studentName || "-"} (${student.studentCode || "-"})`,
      `• Course: ${student.course || "-"}`,
      student.assignedTutor ? `• Usthadh: ${student.assignedTutor}` : null,
      "",
      `*Attendance:* ${stats.attendance.present}/${stats.attendance.total} classes (${stats.attendance.pct}%)`,
      `  (Present: ${stats.attendance.present}, Absent: ${stats.attendance.absent}, Leave: ${stats.attendance.leave})`,
      `*Overall Progress:* ${stats.syllabus.pct}% — ${stats.syllabus.label}`,
      stats.quiz.count > 0
        ? `*Quizzes:* ${stats.quiz.count} completed (Avg: ${stats.quiz.avgPct}%)`
        : `*Quizzes:* No quizzes this month`,
      `*Tajweed / Recitation Accuracy:* ${r.accuracy || "Good"}`,
      r.nextGoal ? `*Next Month Goal:* ${r.nextGoal}` : null,
      r.remark ? `*Usthadh Remark:* ${r.remark}` : null,
      "",
      "JazakAllahu Khair for your continued support."
    ].filter((l) => l !== null);
    return lines.join("\n");
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text || "-").split(/\s+/);
    let line = "";
    let drawn = 0;
    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, y + drawn * lineHeight);
        drawn += 1;
        line = words[i];
        if (drawn >= maxLines - 1) {
          // Last allowed line
          const rest = [line, ...words.slice(i + 1)].join(" ");
          let trimmed = rest;
          while (trimmed.length > 3 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
            trimmed = trimmed.slice(0, -1);
          }
          ctx.fillText(trimmed === rest ? rest : `${trimmed}...`, x, y + drawn * lineHeight);
          return;
        }
      } else {
        line = testLine;
      }
    }
    if (line) ctx.fillText(line, x, y + drawn * lineHeight);
  }

  function downloadReportCardPng(student, stats, report) {
    const r = report || {};
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 860;
    const ctx = canvas.getContext("2d");

    // Soft background
    ctx.fillStyle = "#eef6f6";
    ctx.fillRect(0, 0, 1200, 860);

    // Outer card
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#12a5a5";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(36, 36, 1128, 788, 28);
    ctx.fill();
    ctx.stroke();

    // Header band
    ctx.fillStyle = "#0b1620";
    ctx.beginPath();
    ctx.roundRect(36, 36, 1128, 150, [28, 28, 0, 0]);
    ctx.fill();

    // Accent strip
    ctx.fillStyle = "#12a5a5";
    ctx.fillRect(36, 180, 1128, 8);

    // Header right text
    ctx.fillStyle = "#7ee8e8";
    ctx.font = "700 18px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("MONTHLY PROGRESS REPORT", 1114, 102);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(stats.monthLabel, 1114, 144);
    ctx.textAlign = "left";

    // Student meta strip
    ctx.fillStyle = "#52606d";
    ctx.font = "700 15px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("STUDENT", 86, 238);
    ctx.fillStyle = "#0f1720";
    ctx.font = "800 34px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(student.studentName || "-", 86, 280);

    ctx.fillStyle = "#52606d";
    ctx.font = "600 18px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(
      `Code: ${student.studentCode || "-"}   ·   Course: ${student.course || "-"}   ·   Usthadh: ${student.assignedTutor || "-"}`,
      86,
      314
    );

    // 3 KPI Boxes
    const kpis = [
      {
        label: "ATTENDANCE",
        value: `${stats.attendance.pct}%`,
        sub: `${stats.attendance.present}/${stats.attendance.total} Present  ·  A:${stats.attendance.absent}  L:${stats.attendance.leave}`,
        bg: "#e6f7f7",
        border: "#9be0e0",
        color: "#0c7e7e"
      },
      {
        label: "COURSE PROGRESS",
        value: `${stats.syllabus.pct}%`,
        sub: stats.syllabus.label,
        bg: "#f4f8f8",
        border: "#d0e1e4",
        color: "#0f1720"
      },
      {
        label: "QUIZ AVERAGE",
        value: stats.quiz.count > 0 ? `${stats.quiz.avgPct}%` : "—",
        sub: stats.quiz.count > 0 ? `${stats.quiz.count} Quiz${stats.quiz.count === 1 ? "" : "zes"} (${stats.quiz.totalScore}/${stats.quiz.totalPossible})` : "No quizzes this month",
        bg: "#fdf6e4",
        border: "#ecd8ad",
        color: "#8a5c00"
      }
    ];

    kpis.forEach((k, i) => {
      const x = 86 + i * 350;
      const y = 348;
      ctx.fillStyle = k.bg;
      ctx.strokeStyle = k.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 326, 134, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#52606d";
      ctx.font = "700 14px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(k.label, x + 22, y + 34);

      ctx.fillStyle = k.color;
      ctx.font = "800 44px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(k.value, x + 22, y + 86);

      ctx.fillStyle = "#52606d";
      ctx.font = "600 14px 'Plus Jakarta Sans', sans-serif";
      wrapCanvasText(ctx, k.sub, x + 22, y + 114, 282, 18, 1);
    });

    // Tajweed Accuracy badge row
    ctx.fillStyle = "#f7fbfb";
    ctx.strokeStyle = "#d5e4e6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(86, 512, 1028, 72, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#52606d";
    ctx.font = "700 15px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TAJWEED & RECITATION ACCURACY", 112, 554);

    const acc = r.accuracy || "Good";
    const accColor = acc === "Excellent" ? "#0e7a4d" : acc === "Needs Practice" ? "#c93b3b" : "#0c7e7e";
    const accBg = acc === "Excellent" ? "#e6f7ef" : acc === "Needs Practice" ? "#fdecec" : "#e6f7f7";
    ctx.fillStyle = accBg;
    ctx.beginPath();
    ctx.roundRect(860, 528, 224, 40, 20);
    ctx.fill();
    ctx.fillStyle = accColor;
    ctx.font = "800 18px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(acc, 972, 554);
    ctx.textAlign = "left";

    // Next Month Goal & Usthadh Remark
    const boxes = [
      { title: "NEXT MONTH'S GOAL", body: r.nextGoal || "Continue consistent daily revision and recitation practice." },
      { title: "USTHADH REMARK", body: r.remark || "Keep up the steady effort. May Allah bless your child's Qur'anic journey." }
    ];
    boxes.forEach((b, i) => {
      const x = 86 + i * 524;
      const y = 608;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dce6e8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 504, 142, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#0c7e7e";
      ctx.font = "800 14px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(b.title, x + 22, y + 32);

      ctx.fillStyle = "#0f1720";
      ctx.font = "600 19px 'Plus Jakarta Sans', sans-serif";
      wrapCanvasText(ctx, b.body, x + 22, y + 66, 460, 26, 3);
    });

    // Footer
    ctx.fillStyle = "#52606d";
    ctx.font = "600 15px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(
      `Generated on ${new Date().toLocaleDateString("en-IN")}  ·  TUBA Global Quranic Institute`,
      86,
      790
    );

    function finish() {
      const link = document.createElement("a");
      link.download = `${student.studentCode || "student"}-${stats.month}-progress-report.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    }

    const logo = new Image();
    logo.onload = () => {
      const maxW = 280;
      const maxH = 78;
      const scale = Math.min(maxW / logo.naturalWidth, maxH / logo.naturalHeight);
      const w = logo.naturalWidth * scale;
      const h = logo.naturalHeight * scale;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(84, 68, w + 28, h + 18, 16);
      ctx.fill();
      ctx.drawImage(logo, 98, 77, w, h);
      finish();
    };
    logo.onerror = () => {
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 42px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("TUBA", 86, 118);
      ctx.fillStyle = "#7ee8e8";
      ctx.font = "600 18px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("GLOBAL QURANIC INSTITUTE", 86, 148);
      finish();
    };
    logo.src = "assets/logo.png";
  }

  global.TUBA_REPORTS = {
    REPORTS_KEY,
    getCurrentMonth,
    formatMonthLabel,
    getReports,
    getReport,
    getStudentReports,
    saveReport,
    buildMonthlyStats,
    buildWhatsAppReportText,
    downloadReportCardPng
  };
})(window);
