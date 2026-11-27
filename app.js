(function () {
  const cfg = window.SEMPRO_CONFIG || {};
  const ev = cfg.EVENT_INFO || {};
  const gf = cfg.GOOGLE_FORM || {};

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  };

  setText("ev-register", ev.registerCode);
  setText("ev-title", ev.title);
  setText("ev-subtitle", ev.subtitle);
  setText("ev-presenter", ev.presenter);
  setText("ev-nim", ev.nim ? `NIM ${ev.nim}` : "");
  setText("ev-prodi", ev.prodi);
  setText("ev-faculty", ev.faculty);
  setText("ev-date", ev.dateText);
  setText("ev-location", ev.locationText);

  // Static page-open timestamp (avoids perpetual >5s motion per R-39)
  const openedEl = document.getElementById("opened-at");
  if (openedEl) {
    const now = new Date();
    const t = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    openedEl.textContent = `Dibuka ${t} WIB`;
  }

  // Light / Dark Theme Toggle (R-21, R-34)
  const rootEl = document.documentElement;
  const themeBtn = document.getElementById("theme-toggle");
  function applyTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    rootEl.setAttribute("data-theme", next);
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(next === "dark"));
      themeBtn.textContent = next === "dark" ? "Mode Terang" : "Mode Gelap";
    }
    try {
      localStorage.setItem("sempro_theme", next);
    } catch (_) {}
  }

  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("sempro_theme");
  } catch (_) {}
  if (savedTheme === "dark" || savedTheme === "light") {
    applyTheme(savedTheme);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("dark");
  } else {
    applyTheme("light");
  }

  themeBtn?.addEventListener("click", () => {
    const current = rootEl.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  // Backend readiness notice
  const isBackendReady = Boolean(gf.enabled && gf.formActionUrl && gf.formActionUrl.includes("formResponse"));
  const demoBanner = document.getElementById("demo-banner");
  if (demoBanner && !isBackendReady) {
    demoBanner.hidden = false;
  }

  const form = document.getElementById("attendance-form");
  const submitBtn = document.getElementById("submit-btn");
  const formSection = document.getElementById("form-section");
  const receiptSection = document.getElementById("receipt-section");
  const errorBanner = document.getElementById("submit-error-banner");
  const errorText = document.getElementById("submit-error-text");
  const retryBtn = document.getElementById("retry-submit-btn");
  const zoomCheckbox = document.getElementById("f-mode-zoom");
  const zoomLabel = zoomCheckbox?.closest(".zoom-confirm");
  const zoomHint = document.getElementById("zoom-state-hint");
  const zoomTag = document.getElementById("zoom-status-tag");
  const progressCounter = document.getElementById("progress-counter");
  const progressFill = document.getElementById("progress-bar-fill");
  let lastReceipt = null;
  let lastPayload = null;

  function updateProgress() {
    let done = 0;
    if ((document.getElementById("f-nama")?.value || "").trim()) done++;
    if ((document.getElementById("f-nim")?.value || "").trim()) done++;
    if ((document.getElementById("f-instansi")?.value || "").trim()) done++;
    if (form?.querySelector('input[name="status"]:checked')) done++;
    if (zoomCheckbox?.checked) done++;

    if (progressCounter) progressCounter.textContent = `${done}/5 terisi`;
    if (progressFill) progressFill.style.width = `${(done / 5) * 100}%`;
  }

  function syncZoomHint() {
    if (!zoomCheckbox || !zoomHint) return;
    if (zoomCheckbox.checked) {
      zoomHint.textContent = "Terkonfirmasi: Anda hadir secara daring melalui Zoom Meeting.";
      if (zoomTag) zoomTag.textContent = "Terkonfirmasi";
      zoomLabel?.classList.remove("is-invalid");
      const errMode = document.getElementById("err-mode");
      if (errMode) errMode.textContent = "";
      zoomCheckbox.removeAttribute("aria-invalid");
    } else {
      zoomHint.textContent = "Klik kotak ini untuk mengonfirmasi kehadiran Anda pada ruang Zoom seminar proposal.";
      if (zoomTag) zoomTag.textContent = "Wajib diklik";
    }
    updateProgress();
  }

  zoomCheckbox?.addEventListener("change", syncZoomHint);

  ["f-nama", "f-nim", "f-instansi"].forEach((id) => {
    const el = document.getElementById(id);
    const errId = id.replace("f-", "err-");
    el?.addEventListener("input", () => {
      if (el.value.trim()) {
        el.removeAttribute("aria-invalid");
        const errEl = document.getElementById(errId);
        if (errEl) errEl.textContent = "";
      }
      updateProgress();
    });
  });

  form?.querySelectorAll('input[name="status"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const errEl = document.getElementById("err-status");
      if (errEl) errEl.textContent = "";
      updateProgress();
    });
  });

  syncZoomHint();

  function validateTextField(inputId, errId, msg) {
    const el = document.getElementById(inputId);
    const err = document.getElementById(errId);
    const val = (el?.value || "").trim();
    if (!val) {
      if (err) err.textContent = msg;
      el?.setAttribute("aria-invalid", "true");
      return false;
    }
    if (err) err.textContent = "";
    el?.removeAttribute("aria-invalid");
    return true;
  }

  function validateForm() {
    const okNama = validateTextField("f-nama", "err-nama", "Mohon isi nama lengkap Anda.");
    const okNim = validateTextField("f-nim", "err-nim", "Mohon isi NIM, NIP, atau identitas Anda.");
    const okInst = validateTextField("f-instansi", "err-instansi", "Mohon isi program studi atau instansi.");

    const statusChecked = form.querySelector('input[name="status"]:checked');
    const errStatus = document.getElementById("err-status");
    let okStatus = true;
    if (!statusChecked) {
      okStatus = false;
      if (errStatus) errStatus.textContent = "Mohon pilih status kehadiran Anda.";
    } else if (errStatus) {
      errStatus.textContent = "";
    }

    const errMode = document.getElementById("err-mode");
    let okMode = true;
    if (!zoomCheckbox || !zoomCheckbox.checked) {
      okMode = false;
      if (errMode) errMode.textContent = "Mohon klik kotak 'Hadir di Zoom' untuk mengonfirmasi kehadiran.";
      zoomLabel?.classList.add("is-invalid");
      zoomCheckbox?.setAttribute("aria-invalid", "true");
    } else {
      if (errMode) errMode.textContent = "";
      zoomLabel?.classList.remove("is-invalid");
      zoomCheckbox.removeAttribute("aria-invalid");
    }

    if (!okNama) document.getElementById("f-nama")?.focus();
    else if (!okNim) document.getElementById("f-nim")?.focus();
    else if (!okInst) document.getElementById("f-instansi")?.focus();
    else if (!okStatus) form.querySelector('input[name="status"]')?.focus();
    else if (!okMode) zoomCheckbox?.focus();

    return okNama && okNim && okInst && okStatus && okMode;
  }

  async function submitToGoogleForm(data) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      throw new Error("Perangkat sedang offline. Sambungkan ke internet lalu coba lagi.");
    }
    const map = gf.entries || {};
    const params = new URLSearchParams();
    const pairs = [
      [map.nama, data.nama],
      [map.nim, data.nim],
      [map.status, data.status],
      [map.instansi, data.instansi],
      [map.mode, data.mode],
      [map.catatan, data.catatan],
    ];
    pairs.forEach(([entryKey, value]) => {
      if (entryKey) params.append(entryKey, value || "");
    });

    await fetch(gf.formActionUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: params.toString(),
    });
  }

  async function performSubmit(data) {
    if (errorBanner) errorBanner.hidden = true;
    submitBtn.disabled = true;
    submitBtn.classList.add("loading");
    submitBtn.querySelector(".btn-label").textContent = "Mencatat Presensi...";

    try {
      if (isBackendReady) {
        await submitToGoogleForm(data);
      } else {
        await new Promise((r) => setTimeout(r, 400));
      }

      const now = new Date();
      const timeStr =
        now.toLocaleString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }) + " WIB";
      const code = `#SEMPRO-${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;

      lastReceipt = { ...data, timeStr, code };
      setText("pass-code", code);
      setText("pass-nama", data.nama);
      setText("pass-nim", data.nim);
      setText("pass-status", data.status);
      setText("pass-mode", data.mode);
      setText("pass-instansi", data.instansi);
      setText("pass-time", timeStr);

      formSection.hidden = true;
      receiptSection.hidden = false;
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (err) {
      if (errorText) {
        errorText.textContent =
          err && err.message
            ? err.message
            : "Gagal mengirim presensi ke Google Form. Periksa koneksi Anda lalu coba lagi.";
      }
      if (errorBanner) errorBanner.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove("loading");
      submitBtn.querySelector(".btn-label").textContent = "Catat Kehadiran Sekarang";
    }
  }

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const data = {
      nama: document.getElementById("f-nama").value.trim(),
      nim: document.getElementById("f-nim").value.trim(),
      instansi: document.getElementById("f-instansi").value.trim(),
      status: form.querySelector('input[name="status"]:checked').value,
      mode: zoomCheckbox.value,
      catatan: document.getElementById("f-catatan").value.trim(),
    };
    lastPayload = data;
    await performSubmit(data);
  });

  retryBtn?.addEventListener("click", async () => {
    if (lastPayload) {
      await performSubmit(lastPayload);
    } else if (validateForm()) {
      form.requestSubmit();
    }
  });

  document.getElementById("fill-another-btn")?.addEventListener("click", () => {
    form.reset();
    document.getElementById("f-instansi").value = "Pendidikan Sejarah UNY";
    if (zoomCheckbox) zoomCheckbox.checked = false;
    syncZoomHint();
    if (errorBanner) errorBanner.hidden = true;
    receiptSection.hidden = true;
    formSection.hidden = false;
    document.getElementById("f-nama")?.focus();
  });

  // Export Digital Receipt PNG with Official UNY Emblem
  document.getElementById("download-pass-btn")?.addEventListener("click", () => {
    if (!lastReceipt) return;
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 610;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#efe9dc";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#142340";
    ctx.fillRect(0, 0, c.width, 168);
    ctx.fillStyle = "#f0c96b";
    ctx.fillRect(0, 168, c.width, 6);
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(28, 196, c.width - 56, c.height - 224);
    ctx.strokeStyle = "#d5cbb8";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 196, c.width - 56, c.height - 224);

    // Draw official UNY emblem if already loaded on page (same origin -> zero canvas taint)
    const emblemImg = document.querySelector(".uny-emblem");
    let textX = 48;
    if (emblemImg && emblemImg.complete && emblemImg.naturalWidth > 0) {
      try {
        ctx.drawImage(emblemImg, 44, 34, 96, 98);
        textX = 160;
      } catch (_) {}
    }

    ctx.fillStyle = "#f0c96b";
    ctx.font = "bold 18px 'Segoe UI', sans-serif";
    ctx.fillText("UNIVERSITAS NEGERI YOGYAKARTA · PENDIDIKAN SEJARAH FISIP", textX, 58);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 29px Georgia, serif";
    ctx.fillText("Realitas Kesadaran Sejarah Lokal Kebumen (Gen Z)", textX, 102);

    ctx.fillStyle = "#ced8ec";
    ctx.font = "600 18px 'Segoe UI', sans-serif";
    ctx.fillText(`Penyaji: ${ev.presenter || "C. Taufik Kurrohman"} (NIM ${ev.nim || "23040330079"})`, textX, 138);

    const rows = [
      ["Kode Presensi", lastReceipt.code],
      ["Nama Peserta", lastReceipt.nama],
      ["NIM / NIP", lastReceipt.nim],
      ["Status", lastReceipt.status],
      ["Mode Kehadiran", lastReceipt.mode],
      ["Instansi / Prodi", lastReceipt.instansi],
      ["Waktu Tercatat", lastReceipt.timeStr],
    ];
    let y = 248;
    rows.forEach(([k, v]) => {
      ctx.fillStyle = "#424f68";
      ctx.font = "600 19px 'Segoe UI', sans-serif";
      ctx.fillText(k, 58, y);
      ctx.fillStyle = "#141e33";
      ctx.font = "bold 20px 'Segoe UI', sans-serif";
      ctx.fillText(String(v).slice(0, 48), 275, y);
      y += 46;
    });

    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `Bukti_Presensi_Sempro_${lastReceipt.nama.replace(/\s+/g, "_")}.png`;
    a.click();
  });
})();
