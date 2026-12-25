/* ============================================================================
   Data Awal Kosong (Siap Pakai / Produksi) — PPDI PK Kecamatan Cihaurbeuti
   Seluruh data transaksi, anggota, pengurus, surat, agenda, advokasi, iuran,
   keuangan, pengumuman, notifikasi, modul pelatihan, dan audit log dimulai dari 0.
   Hanya menyertakan struktur dasar 11 desa resmi Kecamatan Cihaurbeuti &
   akun akses 7 peran RBAC agar aplikasi dapat langsung digunakan.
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

    const users = [
      { id: "u1", name: "Super Admin",              email: "admin@ppdi-cihaurbeuti.org",      role: "super_admin",   villageId: null,  memberId: null, phone: "" },
      { id: "u2", name: "Ketua PPDI PK",            email: "ketua@ppdi-cihaurbeuti.org",      role: "ketua_pk",      villageId: null,  memberId: null, phone: "" },
      { id: "u3", name: "Sekretaris PK",            email: "sekretaris@ppdi-cihaurbeuti.org", role: "sekretaris",    villageId: null,  memberId: null, phone: "" },
      { id: "u4", name: "Bendahara PK",             email: "bendahara@ppdi-cihaurbeuti.org",  role: "bendahara",     villageId: null,  memberId: null, phone: "" },
      { id: "u5", name: "Pengurus Desa",            email: "desa.chb@ppdi-cihaurbeuti.org",   role: "pengurus_desa", villageId: "v01", memberId: null, phone: "" },
      { id: "u6", name: "Anggota PPDI",             email: "anggota@ppdi-cihaurbeuti.org",    role: "anggota",       villageId: "v01", memberId: null, phone: "" },
      { id: "u7", name: "Auditor / Reviewer",       email: "auditor@ppdi-cihaurbeuti.org",    role: "auditor",       villageId: null,  memberId: null, phone: "" }
    ];

    return {
      version: 2,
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

  global.PPDISeed = { buildSeed };
})(window);
