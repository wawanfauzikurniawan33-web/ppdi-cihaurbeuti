/* ============================================================================
   Data Awal Bersih (Produksi) — PPDI PK Kecamatan Cihaurbeuti
   - HANYA 1 akun Super Admin awal (peran Ketua, Sekretaris, Bendahara,
     Pengurus Desa, Anggota, dan Auditor dibuat oleh Super Admin di menu
     Pengaturan -> Akun Pengguna).
   - Seluruh data operasional dimulai dari 0.
   ============================================================================ */
(function (global) {
  "use strict";

  // SHA-256 hash untuk kata sandi awal Super Admin (segera ganti setelah login pertama)
  const DEFAULT_ADMIN_SALT = "ppdi-chb-2026";
  const DEFAULT_ADMIN_HASH = "c79dd66af77006105eb0c3a3b6aebf21b488a03c2abd8fd6c0dba509a9562dc8";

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

    // Hanya SATU akun Super Admin (tidak dapat digandakan atau dihapus)
    const users = [
      {
        id: "u_superadmin",
        name: "Super Admin",
        username: "admin",
        email: "admin@ppdi-cihaurbeuti.org",
        role: "super_admin",
        villageId: null,
        memberId: null,
        phone: "",
        active: true,
        mustChangePassword: true,
        passwordSalt: DEFAULT_ADMIN_SALT,
        passwordHash: DEFAULT_ADMIN_HASH,
        createdAt: new Date().toISOString()
      }
    ];

    return {
      version: 3,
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
      users,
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

  global.PPDISeed = { buildSeed, DEFAULT_ADMIN_SALT };
})(window);
