/* ============================================================================
   Data Awal Bersih (Produksi) — PPDI PK Kecamatan Cihaurbeuti
   - Autentikasi & manajemen akun berjalan di server cloud Supabase Auth.
   - Tidak ada kata sandi bawaan yang disimpan di kode publik ini.
   - Seluruh data operasional dimulai dari 0.
   ============================================================================ */
(function (global) {
  "use strict";

  function buildSeed() {
    const villages = [
      { id: "v01", code: "01", kemendagri: "", name: "Cihaurbeuti",  address: "" },
      { id: "v02", code: "02", kemendagri: "", name: "Cijulang",     address: "" },
      { id: "v03", code: "03", kemendagri: "", name: "Padamulya",    address: "" },
      { id: "v04", code: "04", kemendagri: "", name: "Pamokolan",    address: "" },
      { id: "v05", code: "05", kemendagri: "", name: "Pasirtamiang", address: "" },
      { id: "v06", code: "06", kemendagri: "", name: "Sukahaji",     address: "" },
      { id: "v07", code: "07", kemendagri: "", name: "Sukahurip",    address: "" },
      { id: "v08", code: "08", kemendagri: "", name: "Sukamaju",     address: "" },
      { id: "v09", code: "09", kemendagri: "", name: "Sukamulya",    address: "" },
      { id: "v10", code: "10", kemendagri: "", name: "Sukasetia",    address: "" },
      { id: "v11", code: "11", kemendagri: "", name: "Sumberjaya",   address: "" }
    ];

    return {
      version: 4,
      organization: {
        code: "PPDI-PK-CHB",
        name: "PPDI PK Kecamatan Cihaurbeuti",
        fullName: "Persatuan Perangkat Desa Indonesia — Pengurus Kecamatan Cihaurbeuti",
        regency: "Kabupaten Ciamis",
        province: "Jawa Barat",
        address: "Kecamatan Cihaurbeuti, Kabupaten Ciamis, Jawa Barat",
        email: "",
        phone: "",
        duesAmount: 0,
        chairperson: "",
        secretary: ""
      },
      settings: {
        maskNikByDefault: true,
        requirePdpConsent: true,
        autoNumberPrefix: "PPDI-CHB",
        activePeriodId: "",
        appBaseUrl: "https://wawanfauzikurniawan33-web.github.io/ppdi-cihaurbeuti/",
        lastBackupAt: null
      },
      villages,
      users: [],
      members: [],
      organizationPeriods: [],
      boardMembers: [],
      letters: [],
      documents: [],
      events: [],
      attendance: [],
      complaints: [],
      dues: [],
      transactions: [],
      announcements: [],
      notifications: [],
      trainingModules: [],
      quizProgress: {},
      auditLogs: []
    };
  }

  global.PPDISeed = { buildSeed };
})(window);
