(function () {
  const cfg = window.SEMPRO_CONFIG || {};
  const ev = cfg.EVENT_INFO || {};
  const gf = cfg.GOOGLE_FORM || {};

  // Populate event metadata from config.js
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  };
  setText("ev-badge", ev.badge);
  setText("ev-title", ev.title);
  setText("ev-subtitle", ev.subtitle);
  setText("ev-presenter", ev.presenter);
  setText("ev-nim", ev.nim ? `NIM ${ev.nim}` : "");
  setText("ev-prodi", ev.prodi);
  setText("ev-faculty", ev.faculty);
  setText("ev-date", ev.dateText);
  setText("ev-location", ev.locationText);

  // Live WIB Clock
  const clockEl = document.getElementById("live-clock");
  function updateClock() {
    const now = new Date();
    const t = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    if (clockEl) clockEl.textContent = `${t} WIB`;
  }
  updateClock();
  setInterval(updateClock, 1000);

  // Show setup notice when Google Form backend is not connected yet
  const isBackendReady = Boolean(gf.enabled && gf.formActionUrl && gf.formActionUrl.includes("formResponse"));
  const demoBanner = document.getElementById("demo-banner");
  if (demoBanner && !isBackendReady) {
    demoBanner.hidden = false;
  }

  const form = document.getElementById("attendance-form");
  const submitBtn = document.getElementById("submit-btn");
  const formSection = document.getElementById("form-section");
  const receiptSection = document.getElementById("receipt-section");
  let lastReceipt = null;

  function validateField(inputId, errId, msg) {
    const el = document.getElementById(inputId);
    const err = document.getElementById(errId);
    const val = (el.value || "").trim();
    if (!val) {
      err.textContent = msg;
      el.style.borderColor = "#b91c1c";
      return false;
    }
    err.textContent = "";
    el.style.borderColor = "";
    return true;
  }

  function submitToGoogleFormHidden(data) {
    return new Promise((resolve) => {
      const hiddenForm = document.createElement("form");
      hiddenForm.method = "POST";
      hiddenForm.action = gf.formActionUrl;
      hiddenForm.target = "hidden_gform_iframe";
      hiddenForm.style.display = "none";

      const map = gf.entries || {};
      const pairs = [
        [map.nama, data.nama],
        [map.nim, data.nim],
        [map.status, data.status],
        [map.instansi, data.instansi],
        [map.mode, data.mode],
        [map.catatan, data.catatan],
      ];

      pairs.forEach(([entryKey, value]) => {
        if (!entryKey) return;
        const inp = document.createElement("input");
        inp.type = "hidden";
        inp.name = entryKey;
        inp.value = value || "";
        hiddenForm.appendChild(inp);
      });

      document.body.appendChild(hiddenForm);
      hiddenForm.submit();
      setTimeout(() => {
        hiddenForm.remove();
        resolve();
      }, 750);
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const okNama = validateField("f-nama", "err-nama", "Mohon isi nama lengkap Anda.");
    const okNim = validateField("f-nim", "err-nim", "Mohon isi NIM / NIP / identitas Anda.");
    const okInst = validateField("f-instansi", "err-instansi", "Mohon isi program studi atau instansi.");
    if (!okNama || !okNim || !okInst) return;

    const data = {
      nama: document.getElementById("f-nama").value.trim(),
      nim: document.getElementById("f-nim").value.trim(),
      instansi: document.getElementById("f-instansi").value.trim(),
      status: form.querySelector('input[name="status"]:checked')?.value || "Mahasiswa / Audiens",
      mode: form.querySelector('input[name="mode"]:checked')?.value || "Hadir di Ruang Seminar",
      catatan: document.getElementById("f-catatan").value.trim(),
    };

    submitBtn.disabled = true;
    submitBtn.classList.add("loading");
    submitBtn.querySelector(".btn-label").textContent = "Mencatat Presensi...";

    try {
      if (isBackendReady) {
        await submitToGoogleFormHidden(data);
      } else {
        await new Promise((r) => setTimeout(r, 550));
      }

      const now = new Date();
      const timeStr = now.toLocaleString("id-ID", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      }) + " WIB";
      const code = `#SEMPRO-${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;

      lastReceipt = { ...data, timeStr, code };
      setText("pass-code", code);
      setText("pass-nama", data.nama);
      setText("pass-nim", data.nim);
      setText("pass-status", `${data.status} (${data.mode})`);
      setText("pass-instansi", data.instansi);
      setText("pass-time", timeStr);

      formSection.hidden = true;
      receiptSection.hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove("loading");
      submitBtn.querySelector(".btn-label").textContent = "Kirim Presensi Kehadiran";
    }
  });

  // Reset form for another attendee
  document.getElementById("fill-another-btn")?.addEventListener("click", () => {
    form.reset();
    document.getElementById("f-instansi").value = "Pendidikan Sejarah UNY";
    receiptSection.hidden = true;
    formSection.hidden = false;
  });

  // Export clean PNG attendance card directly from browser canvas!
  document.getElementById("download-pass-btn")?.addEventListener("click", () => {
    if (!lastReceipt) return;
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 600;
    const ctx = c.getContext("2d");

    // Background parchment card
    ctx.fillStyle = "#faf5e9";
    ctx.fillRect(0, 0, c.width, c.height);
    // Top deep emerald header
    ctx.fillStyle = "#12332c";
    ctx.fillRect(0, 0, c.width, 165);
    // Gold accent stripe
    ctx.fillStyle = "#b8892c";
    ctx.fillRect(0, 165, c.width, 8);
    // Inner border
    ctx.strokeStyle = "#d9c496";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 195, c.width - 48, c.height - 220);

    ctx.fillStyle = "#f6e2ae";
    ctx.font = "bold 20px 'Segoe UI', sans-serif";
    ctx.fillText("BUKTI KEHADIRAN SEMINAR PROPOSAL • PENDIDIKAN SEJARAH UNY", 48, 56);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px Georgia, serif";
    ctx.fillText("Realitas Kesadaran Sejarah Lokal Kebumen (Gen Z)", 48, 108);

    ctx.fillStyle = "#d8e6e0";
    ctx.font = "600 19px 'Segoe UI', sans-serif";
    ctx.fillText(`Penyaji: ${ev.presenter || "C. Taufik Kurrohman"} (NIM ${ev.nim || "23040330079"})`, 48, 144);

    const rows = [
      ["Kode Presensi", lastReceipt.code],
      ["Nama Peserta", lastReceipt.nama],
      ["NIM / NIP", lastReceipt.nim],
      ["Status & Mode", `${lastReceipt.status} • ${lastReceipt.mode}`],
      ["Instansi / Prodi", lastReceipt.instansi],
      ["Waktu Tercatat", lastReceipt.timeStr],
    ];
    let y = 250;
    rows.forEach(([k, v]) => {
      ctx.fillStyle = "#5a6e67";
      ctx.font = "600 21px 'Segoe UI', sans-serif";
      ctx.fillText(k, 56, y);
      ctx.fillStyle = "#142824";
      ctx.font = "bold 22px 'Segoe UI', sans-serif";
      ctx.fillText(String(v).slice(0, 48), 280, y);
      y += 52;
    });

    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `Bukti_Presensi_Sempro_${lastReceipt.nama.replace(/\s+/g, "_")}.png`;
    a.click();
  });
})();
