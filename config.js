/**
 * KONFIGURASI PRESENSI SEMINAR PROPOSAL
 * ------------------------------------------------------------
 * 1. Ubah info jadwal/ruang sempro di bagian EVENT_INFO.
 * 2. Sambungkan ke Google Form kamu dengan mengisi GOOGLE_FORM:
 *    - Jalankan `setup_google_form.gs` di https://script.new (otomatis buat Form + Sheet + cetak config ini!), ATAU
 *    - Paste Pre-filled Link dari Google Form lewat `python extract_from_prefilled_url.py "<link>"`.
 */
window.SEMPRO_CONFIG = {
  EVENT_INFO: {
    badge: "SEMINAR PROPOSAL SKRIPSI • FISIP UNY",
    title: "Realitas Kesadaran Sejarah Lokal Kebumen di Kalangan Generasi Z",
    subtitle: "Studi Kasus Siswa SMA Negeri 1 Kebumen",
    presenter: "C. Taufik Kurrohman",
    nim: "23040330079",
    prodi: "Program Studi Pendidikan Sejarah",
    faculty: "Fakultas Ilmu Sosial dan Ilmu Politik — Universitas Negeri Yogyakarta",
    dateText: "Jadwal Seminar Proposal • 2026",
    locationText: "Daring via Zoom Meeting — Pendidikan Sejarah UNY",
  },

  GOOGLE_FORM: {
    enabled: true,
    formActionUrl: "https://docs.google.com/forms/d/e/1FAIpQLSc1GRCEB3KY2NtsGwzbuHDXPGuJdvNAdkSJAYzn34sY3q4h9A/formResponse",
    entries: {
      nama: "entry.2053568492",
      nim: "entry.1654269548",
      status: "entry.1685592292",
      instansi: "entry.1873725791",
      mode: "entry.610419936",
      catatan: "entry.1875676532",
    },
  },
};
