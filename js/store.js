/* ============================================================================
   State Store, Persistence (localStorage), RBAC Matrix, Icons & Utilities
   PPDI PK Kecamatan Cihaurbeuti (Logo Resmi PPDI 2006)
   ============================================================================ */
(function (global) {
  "use strict";

  const STORAGE_KEY = "ppdi_chb_prod_v3";
  const LEGACY_STORAGE_KEYS = ["ppdi_chb_state_v1", "ppdi_chb_clean_v2"];
  const SESSION_KEY = "ppdi_chb_session_user_id";

  // Pure-JS FIPS 180-4 SHA-256 (sinkron, bekerja di HTTPS maupun file://)
  function sha256(str) {
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    const bytes = Array.from(new TextEncoder().encode(String(str)));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 0x100000000), lo = bitLen >>> 0;
    for (let i = 3; i >= 0; i--) bytes.push((hi >>> (i * 8)) & 0xff);
    for (let i = 3; i >= 0; i--) bytes.push((lo >>> (i * 8)) & 0xff);
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < bytes.length; o += 64) {
      const W = new Array(64);
      for (let i = 0; i < 16; i++) {
        W[i] = ((bytes[o+i*4]<<24)|(bytes[o+i*4+1]<<16)|(bytes[o+i*4+2]<<8)|bytes[o+i*4+3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(7,W[i-15]) ^ rotr(18,W[i-15]) ^ (W[i-15]>>>3);
        const s1 = rotr(17,W[i-2]) ^ rotr(19,W[i-2]) ^ (W[i-2]>>>10);
        W[i] = (W[i-16] + s0 + W[i-7] + s1) >>> 0;
      }
      let [a,b,c,d,e,f,g,h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(6,e) ^ rotr(11,e) ^ rotr(25,e);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rotr(2,a) ^ rotr(13,a) ^ rotr(22,a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H = [(H[0]+a)>>>0,(H[1]+b)>>>0,(H[2]+c)>>>0,(H[3]+d)>>>0,(H[4]+e)>>>0,(H[5]+f)>>>0,(H[6]+g)>>>0,(H[7]+h)>>>0];
    }
    return H.map((v) => v.toString(16).padStart(8, "0")).join("");
  }

  function hashPassword(password, salt) {
    return sha256(`${salt}:${password}`);
  }

  const ROLE_LABELS = {
    super_admin:   "Super Admin",
    ketua_pk:      "Ketua PPDI PK",
    sekretaris:    "Sekretaris",
    bendahara:     "Bendahara",
    pengurus_desa: "Pengurus Desa",
    anggota:       "Anggota PPDI",
    auditor:       "Auditor / Reviewer"
  };

  // Crisp inline SVG icon set (consistent executive UI across all modules)
  const ICONS = {
    users:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    card:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
    building: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>`,
    shield:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    wallet:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M16 13h2"/><path d="M2 9l10-5 8 3"/></svg>`,
    trendUp:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
    trendDown:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`,
    check:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    clock:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    file:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
    edit:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    award:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>`,
    inbox:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`,
    qr:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v3M14 20h6"/></svg>`,
    lock:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    eye:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    crown:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 18l2-12 5 5 3-6 3 6 5-5 2 12H2z"/></svg>`,
    gear:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    user:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    home:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    layers:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
    returnIcon:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>`,
    ticket:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/></svg>`
  };

  function icon(name, size) {
    const svg = ICONS[name] || ICONS.file;
    if (!size) return svg;
    return svg.replace("<svg ", `<svg width="${size}" height="${size}" `);
  }

  // Matriks RBAC: module -> action -> allowed roles
  const PERMISSIONS = {
    dashboard:     { view: ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota","auditor"] },
    anggota:       {
      view:        ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota","auditor"],
      create:      ["super_admin","sekretaris","pengurus_desa"],
      edit:        ["super_admin","sekretaris","pengurus_desa"],
      delete:      ["super_admin"],
      validateDesa:["super_admin","pengurus_desa","sekretaris"],
      verifyPk:    ["super_admin","ketua_pk","sekretaris"],
      viewNikFull: ["super_admin","ketua_pk","sekretaris"]
    },
    kepengurusan:  {
      view:        ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota","auditor"],
      manage:      ["super_admin","ketua_pk","sekretaris"]
    },
    surat:         {
      view:        ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota","auditor"],
      manage:      ["super_admin","sekretaris"],
      approve:     ["super_admin","ketua_pk"]
    },
    agenda:        {
      view:        ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota","auditor"],
      manage:      ["super_admin","ketua_pk","sekretaris"],
      checkin:     ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota"]
    },
    advokasi:      {
      view:        ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota","auditor"],
      create:      ["super_admin","ketua_pk","sekretaris","pengurus_desa","anggota"],
      manage:      ["super_admin","ketua_pk","sekretaris"]
    },
    keuangan:      {
      view:        ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota","auditor"],
      manage:      ["super_admin","bendahara"],
      approve:     ["super_admin","ketua_pk","bendahara"]
    },
    pelatihan:     {
      view:        ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota","auditor"],
      manage:      ["super_admin","ketua_pk","sekretaris"],
      quiz:        ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","anggota"]
    },
    laporan:       {
      view:        ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","auditor"],
      export:      ["super_admin","ketua_pk","sekretaris","bendahara","pengurus_desa","auditor"]
    },
    pengaturan:    {
      view:        ["super_admin","ketua_pk","auditor"],
      manage:      ["super_admin"]
    },
    informasi:     {
      manage:      ["super_admin","ketua_pk","sekretaris"]
    }
  };

  let state = loadState();
  let currentUserId = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || null;

  function normalizeState(parsed, fallback) {
    const out = Object.assign({}, fallback, parsed);
    out.organization = Object.assign({}, fallback.organization, parsed.organization || {});
    out.settings = Object.assign({}, fallback.settings, parsed.settings || {});
    ["villages","users","members","organizationPeriods","boardMembers","letters","documents",
     "events","attendance","complaints","dues","transactions","announcements","notifications",
     "trainingModules","auditLogs"].forEach((k) => {
      if (!Array.isArray(out[k])) out[k] = fallback[k];
    });
    if (!out.quizProgress || typeof out.quizProgress !== "object") out.quizProgress = {};
    if (!out.users.length) out.users = fallback.users;
    if (!out.villages.length) out.villages = fallback.villages;
    return out;
  }

  function loadState() {
    // Hapus cache data demo lama agar aplikasi langsung mulai dari 0
    LEGACY_STORAGE_KEYS.forEach((k) => {
      try { localStorage.removeItem(k); } catch (e) { /* abaikan */ }
    });
    const seed = global.PPDISeed.buildSeed();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && Array.isArray(parsed.villages) && Array.isArray(parsed.members)) {
          return normalizeState(parsed, seed);
        }
      }
    } catch (e) { /* fallback ke seed kosong */ }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(seed)); } catch (e) { /* abaikan */ }
    return seed;
  }

  function saveLocalOnly() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast("Penyimpanan browser penuh. Kurangi ukuran foto/lampiran atau unduh backup.", "error");
    }
  }

  function saveState() {
    saveLocalOnly();
    if (global.PPDICloud && global.PPDICloud.scheduleSync) {
      global.PPDICloud.scheduleSync(global.PPDIStore);
    }
  }

  function getState() { return state; }

  function setSessionUser(user, skipSave) {
    if (!user || !user.id) {
      currentUserId = null;
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    currentUserId = user.id;
    localStorage.setItem(SESSION_KEY, user.id);
    const idx = state.users.findIndex((x) => x.id === user.id);
    if (idx >= 0) state.users[idx] = Object.assign({}, state.users[idx], user);
    else state.users.push(user);
    if (!skipSave) saveLocalOnly();
  }

  function getCurrentUser() {
    if (currentUserId) {
      const found = state.users.find((u) => u.id === currentUserId);
      if (found) return found;
    }
    const cloudSess = global.PPDICloud && global.PPDICloud.getSession ? global.PPDICloud.getSession() : null;
    if (cloudSess && cloudSess.user) return cloudSess.user;
    return null;
  }

  function authenticate(identifier, password) {
    const id = String(identifier || "").trim().toLowerCase();
    const pw = String(password || "");
    if (!id || !pw) return { ok: false, message: "Masukkan email/username dan kata sandi." };
    const u = state.users.find((x) =>
      (x.email && x.email.toLowerCase() === id) ||
      (x.username && x.username.toLowerCase() === id)
    );
    if (!u) return { ok: false, message: "Akun tidak ditemukan. Hubungi Super Admin untuk pembuatan akun." };
    if (u.active === false) return { ok: false, message: "Akun ini sedang dinonaktifkan oleh Super Admin." };
    const checkHash = hashPassword(pw, u.passwordSalt || "");
    if (checkHash !== u.passwordHash) return { ok: false, message: "Kata sandi salah." };
    currentUserId = u.id;
    localStorage.setItem(SESSION_KEY, u.id);
    logAudit("LOGIN", "auth", `${u.name} (${ROLE_LABELS[u.role]}) masuk ke aplikasi.`);
    saveState();
    return { ok: true, user: u };
  }

  function createAccount(data) {
    if (!can("pengaturan", "manage")) return { ok: false, message: "Hanya Super Admin yang dapat membuat akun." };
    if (data.role === "super_admin") return { ok: false, message: "Super Admin hanya boleh satu akun." };
    const username = String(data.username || "").trim().toLowerCase();
    const email = String(data.email || "").trim().toLowerCase();
    const name = String(data.name || "").trim();
    const password = String(data.password || "");
    if (!name || (!username && !email) || password.length < 6) {
      return { ok: false, message: "Lengkapi nama, username/email, dan kata sandi minimal 6 karakter." };
    }
    const dup = state.users.some((x) =>
      (username && x.username && x.username.toLowerCase() === username) ||
      (email && x.email && x.email.toLowerCase() === email)
    );
    if (dup) return { ok: false, message: "Username atau email sudah digunakan akun lain." };
    const salt = uid("slt");
    const newUser = {
      id: uid("u"),
      name,
      username: username || email.split("@")[0],
      email: email || "",
      role: data.role,
      villageId: data.role === "pengurus_desa" ? data.villageId : (data.villageId || null),
      memberId: data.memberId || null,
      phone: String(data.phone || "").trim(),
      active: true,
      mustChangePassword: true,
      passwordSalt: salt,
      passwordHash: hashPassword(password, salt),
      createdAt: new Date().toISOString()
    };
    state.users.push(newUser);
    logAudit("CREATE_ACCOUNT", "users", `Membuat akun ${newUser.name} (${ROLE_LABELS[newUser.role]}) — @${newUser.username}.`);
    saveState();
    return { ok: true, user: newUser };
  }

  function updateOwnProfile(data) {
    const u = getCurrentUser();
    if (!u) return { ok: false, message: "Sesi tidak valid." };
    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim().toLowerCase();
    const phone = String(data.phone || "").trim();
    if (!name) return { ok: false, message: "Nama tidak boleh kosong." };
    if (email && state.users.some((x) => x.id !== u.id && x.email && x.email.toLowerCase() === email)) {
      return { ok: false, message: "Email sudah digunakan akun lain." };
    }
    if (data.newPassword) {
      if (String(data.newPassword).length < 6) return { ok: false, message: "Kata sandi baru minimal 6 karakter." };
      if (!data.currentPassword || hashPassword(data.currentPassword, u.passwordSalt || "") !== u.passwordHash) {
        return { ok: false, message: "Kata sandi saat ini tidak sesuai." };
      }
      const newSalt = uid("slt");
      u.passwordSalt = newSalt;
      u.passwordHash = hashPassword(data.newPassword, newSalt);
      u.mustChangePassword = false;
    }
    u.name = name;
    u.email = email;
    u.phone = phone;
    logAudit("UPDATE_PROFILE", "users", `${u.name} memperbarui profil${data.newPassword ? " & kata sandi" : ""}.`);
    saveState();
    return { ok: true, user: u };
  }

  function resetAccountPassword(userId, newPassword) {
    if (!can("pengaturan", "manage")) return { ok: false, message: "Akses ditolak." };
    const u = userById(userId);
    if (!u) return { ok: false, message: "Akun tidak ditemukan." };
    if (String(newPassword || "").length < 6) return { ok: false, message: "Kata sandi baru minimal 6 karakter." };
    const salt = uid("slt");
    u.passwordSalt = salt;
    u.passwordHash = hashPassword(newPassword, salt);
    u.mustChangePassword = true;
    logAudit("RESET_PASSWORD", "users", `Super Admin mereset kata sandi akun ${u.name}.`);
    saveState();
    return { ok: true };
  }

  function toggleAccountActive(userId) {
    if (!can("pengaturan", "manage")) return { ok: false, message: "Akses ditolak." };
    const u = userById(userId);
    if (!u) return { ok: false, message: "Akun tidak ditemukan." };
    if (u.role === "super_admin") return { ok: false, message: "Akun Super Admin utama tidak dapat dinonaktifkan." };
    u.active = u.active === false ? true : false;
    logAudit("UPDATE_ACCOUNT", "users", `${u.active ? "Mengaktifkan" : "Menonaktifkan"} akun ${u.name}.`);
    saveState();
    return { ok: true, active: u.active };
  }

  function deleteAccount(userId) {
    if (!can("pengaturan", "manage")) return { ok: false, message: "Akses ditolak." };
    const u = userById(userId);
    if (!u) return { ok: false, message: "Akun tidak ditemukan." };
    if (u.role === "super_admin") return { ok: false, message: "Akun Super Admin utama tidak dapat dihapus." };
    state.users = state.users.filter((x) => x.id !== userId);
    logAudit("DELETE_ACCOUNT", "users", `Menghapus akun ${u.name} (${ROLE_LABELS[u.role]}).`);
    saveState();
    return { ok: true };
  }

  function loginByUserId(userId) {
    const u = state.users.find((x) => x.id === userId);
    if (!u) return false;
    currentUserId = u.id;
    localStorage.setItem(SESSION_KEY, u.id);
    logAudit("LOGIN", "auth", `Masuk sebagai ${u.name} (${ROLE_LABELS[u.role]}).`);
    saveState();
    return true;
  }

  function logout() {
    currentUserId = null;
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    // Kosongkan cache data sensitif saat keluar agar aman di perangkat bersama (UU PDP)
    const fresh = global.PPDISeed.buildSeed();
    state = fresh;
    saveLocalOnly();
  }

  function can(module, action) {
    const u = getCurrentUser();
    if (!u) return false;
    const mod = PERMISSIONS[module];
    if (!mod || !mod[action]) return false;
    return mod[action].includes(u.role);
  }

  function getVisibleMembers() {
    const u = getCurrentUser();
    if (!u) return [];
    if (u.role === "pengurus_desa") return state.members.filter((m) => m.villageId === u.villageId);
    if (u.role === "anggota") return state.members.filter((m) => m.id === u.memberId);
    return state.members;
  }

  function getVisibleComplaints() {
    const u = getCurrentUser();
    if (!u) return [];
    if (u.role === "anggota") return state.complaints.filter((c) => c.memberId === u.memberId);
    if (u.role === "pengurus_desa") return state.complaints.filter((c) => c.villageId === u.villageId || c.memberId === u.memberId);
    return state.complaints;
  }

  function villageName(id) {
    const v = state.villages.find((x) => x.id === id);
    return v ? v.name : "—";
  }

  function memberById(id) { return state.members.find((m) => m.id === id) || null; }
  function userById(id) { return state.users.find((u) => u.id === id) || null; }

  function logAudit(action, entity, summary) {
    const u = getCurrentUser();
    state.auditLogs.unshift({
      id: "au" + Date.now() + Math.floor(Math.random() * 100),
      at: new Date().toISOString(),
      actor: u ? u.name : "Sistem",
      role: u ? u.role : "system",
      action, entity, summary
    });
    if (state.auditLogs.length > 250) state.auditLogs.length = 250;
  }

  function pushNotification(roles, title, message, type, link) {
    state.notifications.unshift({
      id: "n" + Date.now() + Math.floor(Math.random() * 100),
      roles: Array.isArray(roles) ? roles : [roles],
      title, message,
      type: type || "info", link: link || "dashboard",
      createdAt: new Date().toISOString(), readBy: []
    });
    if (state.notifications.length > 80) state.notifications.length = 80;
  }

  function getReadNotifSet(uidStr) {
    if (!uidStr) return new Set();
    try { return new Set(JSON.parse(localStorage.getItem("ppdi_notif_read_" + uidStr) || "[]")); }
    catch (e) { return new Set(); }
  }

  function isNotifRead(notifId) {
    const u = getCurrentUser();
    if (!u) return true;
    return getReadNotifSet(u.id).has(notifId);
  }

  function getMyNotifications() {
    const u = getCurrentUser();
    if (!u) return [];
    return state.notifications.filter((n) => Array.isArray(n.roles) && (n.roles.includes("all") || n.roles.includes(u.role)));
  }

  function getUnreadCount() {
    const u = getCurrentUser();
    if (!u) return 0;
    const readSet = getReadNotifSet(u.id);
    return getMyNotifications().filter((n) => !readSet.has(n.id)).length;
  }

  function markAllNotifsRead() {
    const u = getCurrentUser();
    if (!u) return;
    const readSet = getReadNotifSet(u.id);
    getMyNotifications().forEach((n) => readSet.add(n.id));
    try { localStorage.setItem("ppdi_notif_read_" + u.id, JSON.stringify(Array.from(readSet).slice(-120))); }
    catch (e) { /* abaikan */ }
  }

  function uid(prefix) { return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`; }

  function generateMemberNumber(villageId) {
    const v = state.villages.find((x) => x.id === villageId);
    const code = v ? v.code : "00";
    const year = new Date().getFullYear();
    const existing = state.members.filter((m) => m.memberNumber && m.memberNumber.includes(`-${code}-${year}-`)).length;
    let bump = existing + 1;
    let num = `${state.settings.autoNumberPrefix || "PPDI-CHB"}-${code}-${year}-${String(bump).padStart(4, "0")}`;
    while (state.members.some((m) => m.memberNumber === num)) {
      bump++;
      num = `${state.settings.autoNumberPrefix || "PPDI-CHB"}-${code}-${year}-${String(bump).padStart(4, "0")}`;
    }
    return num;
  }

  function generateQrToken() { return "KTA" + Math.random().toString(36).slice(2, 10).toUpperCase(); }

  const ROMAN_MONTH = ["","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];
  function todayISO() {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  }

  function maxSeqFrom(items, getter, regex) {
    let max = 0;
    (items || []).forEach((it) => {
      const m = String(getter(it) || "").match(regex);
      if (m) {
        const n = parseInt(m[1], 10);
        if (!isNaN(n) && n > max) max = n;
      }
    });
    return max + 1;
  }

  function generateLetterNumber(type) {
    const now = new Date();
    const yr = now.getFullYear();
    const codeMap = { masuk: "SM", keluar: "SKL", edaran: "SE", undangan: "UND" };
    const next = maxSeqFrom(
      state.letters.filter((l) => l.type === type && String(l.number || "").endsWith(`/${yr}`)),
      (l) => l.number,
      /^(\d+)\//
    );
    return `${String(next).padStart(3, "0")}/${state.organization.code}/${codeMap[type] || "SRT"}/${ROMAN_MONTH[now.getMonth() + 1]}/${yr}`;
  }

  function generateTicketNumber() {
    const yr = new Date().getFullYear();
    const next = maxSeqFrom(
      state.complaints.filter((c) => String(c.ticketNumber || "").includes(`/${yr}/`)),
      (c) => c.ticketNumber,
      /\/(\d+)$/
    );
    return `ADV/CHB/${yr}/${String(next).padStart(3, "0")}`;
  }

  function generateTxCode() {
    const yr = new Date().getFullYear();
    const next = maxSeqFrom(
      state.transactions.filter((t) => String(t.code || "").includes(`-${yr}-`)),
      (t) => t.code,
      /-(\d+)$/
    );
    return `TRX-CHB-${yr}-${String(next).padStart(4, "0")}`;
  }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  function formatRupiah(n) { return "Rp " + (Number(n) || 0).toLocaleString("id-ID"); }

  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  // ---- Perhitungan Umur, Lama Menjabat & Batas Usia 60 Tahun ----
  function diffYMD(fromDate, toDate) {
    let years = toDate.getFullYear() - fromDate.getFullYear();
    let months = toDate.getMonth() - fromDate.getMonth();
    let days = toDate.getDate() - fromDate.getDate();
    if (days < 0) {
      months -= 1;
      const prevMonthEnd = new Date(toDate.getFullYear(), toDate.getMonth(), 0);
      days += prevMonthEnd.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    return { years, months, days };
  }

  function calculateAge(birthDateStr) {
    if (!birthDateStr) return null;
    const clean = String(birthDateStr).slice(0, 10);
    const dob = new Date(clean + "T00:00:00");
    if (isNaN(dob.getTime())) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (dob > today) return null;
    const d = diffYMD(dob, today);
    return {
      years: d.years,
      months: d.months,
      days: d.days,
      label: `${d.years} thn ${d.months} bln`,
      shortLabel: `${d.years} thn`
    };
  }

  function calculateTenure(joinDateStr) {
    if (!joinDateStr) return null;
    const clean = String(joinDateStr).slice(0, 10);
    const start = new Date(clean + "T00:00:00");
    if (isNaN(start.getTime())) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (start > today) return { years: 0, months: 0, days: 0, label: "Belum mulai" };
    const d = diffYMD(start, today);
    return {
      years: d.years,
      months: d.months,
      days: d.days,
      label: `${d.years} thn ${d.months} bln`
    };
  }

  function calculateRetirement60(birthDateStr) {
    if (!birthDateStr) return null;
    const clean = String(birthDateStr).slice(0, 10);
    const dob = new Date(clean + "T00:00:00");
    if (isNaN(dob.getTime())) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const retireDate = new Date(dob.getFullYear() + 60, dob.getMonth(), dob.getDate());
    const iso = `${retireDate.getFullYear()}-${String(retireDate.getMonth() + 1).padStart(2, "0")}-${String(retireDate.getDate()).padStart(2, "0")}`;
    const totalDays = Math.floor((retireDate.getTime() - today.getTime()) / 86400000);
    const totalSpan = Math.max(1, retireDate.getTime() - dob.getTime());
    const pct = Math.max(0, Math.min(100, Math.round(((today.getTime() - dob.getTime()) / totalSpan) * 100)));

    if (totalDays < 0) {
      const over = diffYMD(retireDate, today);
      return {
        iso, dateStr: formatDate(iso), totalDays, isRetired: true, isNear: true, isSoon: true, pct: 100,
        remainingLabel: `Lewat ${over.years} thn ${over.months} bln`,
        badgeHtml: `<span class="badge badge-danger">Purnatugas (≥60 thn)</span>`
      };
    }
    if (totalDays === 0) {
      return {
        iso, dateStr: formatDate(iso), totalDays: 0, isRetired: true, isNear: true, isSoon: true, pct: 100,
        remainingLabel: "Hari ini tepat 60 thn",
        badgeHtml: `<span class="badge badge-danger">Tepat 60 Thn Hari Ini</span>`
      };
    }
    const rem = diffYMD(today, retireDate);
    const isSoon = totalDays <= 365;
    const isNear = totalDays <= 730;
    const remStr = rem.years > 0 ? `${rem.years} thn ${rem.months} bln` : `${rem.months} bln ${rem.days} hr`;
    return {
      iso, dateStr: formatDate(iso), totalDays, isRetired: false, isNear, isSoon, pct,
      years: rem.years, months: rem.months, days: rem.days,
      remainingLabel: `Sisa ${remStr}`,
      badgeHtml: isSoon
        ? `<span class="badge badge-danger">Sisa ${esc(remStr)}</span>`
        : isNear
          ? `<span class="badge badge-warn">Sisa ${esc(remStr)}</span>`
          : `<span class="badge badge-success">Sisa ${esc(remStr)}</span>`
    };
  }

  // ---- URL Aplikasi & Deep-Link QR Code ----
  function getAppBaseUrl() {
    const custom = ((state.settings && state.settings.appBaseUrl) || "").trim();
    if (custom) {
      return custom.replace(/#.*$/, "");
    }
    const href = (typeof location !== "undefined" ? location.href : "").split("#")[0].split("?")[0];
    return href || "index.html";
  }

  function isLocalAppUrl(url) {
    const u = String(url || getAppBaseUrl()).toLowerCase();
    return u.startsWith("file:") || u.includes("://localhost") || u.includes("://127.0.0.1");
  }

  function buildKtaUrl(member) {
    const base = getAppBaseUrl();
    const num = encodeURIComponent(member.memberNumber || "");
    const tok = encodeURIComponent(member.qrToken || "");
    return `${base}#kta=${num}&t=${tok}`;
  }

  function buildEventCheckinUrl(ev) {
    const base = getAppBaseUrl();
    return `${base}#absen=${encodeURIComponent(ev.id)}&t=${encodeURIComponent(ev.qrToken)}`;
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => toast(successMsg || "Tautan berhasil disalin.", "success"),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast(successMsg || "Tautan berhasil disalin.", "success"); }
    catch (e) { toast("Gagal menyalin tautan.", "error"); }
    ta.remove();
  }

  function maskNik(nik, forceUnmask) {
    if (!nik) return "—";
    const clean = String(nik);
    if (forceUnmask && can("anggota", "viewNikFull")) return clean;
    if (!state.settings.maskNikByDefault && can("anggota", "viewNikFull")) return clean;
    if (clean.length < 8) return "****";
    return clean.slice(0, 6) + "******" + clean.slice(-4);
  }

  function initials(name) {
    return String(name || "?").replace(/,.*$/, "").trim().split(/\s+/).slice(0, 2).map((p) => p[0] || "").join("").toUpperCase();
  }

  function statusBadge(status) {
    const map = {
      active:       ["badge-success", "Aktif"],
      aktif:        ["badge-success", "Aktif"],
      submitted_desa:["badge-info",   "Menunggu Verifikasi PK"],
      verified_pk:  ["badge-info",    "Terverifikasi PK"],
      revision:     ["badge-warn",    "Perlu Revisi"],
      draft:        ["badge-muted",   "Draft"],
      inactive:     ["badge-danger",  "Nonaktif"],
      demisioner:   ["badge-muted",   "Demisioner"],
      mutasi:       ["badge-warn",    "Mutasi"],
      open:         ["badge-warn",    "Tiket Dibuka"],
      verified:     ["badge-info",    "Diverifikasi"],
      assigned:     ["badge-info",    "Ditugaskan"],
      in_progress:  ["badge-gold",    "Ditindaklanjuti"],
      closed:       ["badge-success", "Selesai / Ditutup"],
      rejected:     ["badge-danger",  "Ditolak"],
      terkirim:     ["badge-success", "Terkirim"],
      diarsipkan:   ["badge-muted",   "Diarsipkan"],
      menunggu_ttd: ["badge-warn",    "Menunggu TTD"],
      terjadwal:    ["badge-info",    "Terjadwal"],
      selesai:      ["badge-success", "Selesai"],
      lunas:        ["badge-success", "Lunas"],
      belum:        ["badge-danger",  "Belum Lunas"],
      pemasukan:    ["badge-success", "Pemasukan"],
      pengeluaran:  ["badge-danger",  "Pengeluaran"]
    };
    const pair = map[status] || ["badge-muted", status || "—"];
    return `<span class="badge ${pair[0]}">${esc(pair[1])}</span>`;
  }

  function getFinanceSummary() {
    let income = 0, expense = 0;
    state.transactions.forEach((t) => {
      if (t.type === "pemasukan") income += Number(t.amount) || 0;
      else expense += Number(t.amount) || 0;
    });
    return { income, expense, balance: income - expense };
  }

  function exportCSV(filename, headers, rows) {
    const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.map(csvEscape).join(",")];
    rows.forEach((r) => lines.push(r.map(csvEscape).join(",")));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    logAudit("EXPORT", "reports", `Mengunduh laporan CSV/Excel: ${filename} (${rows.length} baris).`);
    saveState();
    toast(`File ${filename} berhasil diunduh.`, "success");
  }

  function resetDemoData() {
    state = global.PPDISeed.buildSeed();
    saveState();
    toast("Semua data telah dikosongkan menjadi 0 (siap digunakan).", "info");
  }
  function replaceState(newState) { state = newState; state.settings.lastBackupAt = new Date().toISOString(); saveState(); }

  function resizeImageToDataUrl(file, maxSize, callback) {
    if (!file) return callback(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => callback(null);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function toast(msg, type) {
    const box = document.getElementById("toast-container");
    if (!box) return;
    const el = document.createElement("div");
    el.className = `toast ${type || "info"}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity 0.25s"; setTimeout(() => el.remove(), 260); }, 3400);
  }

  function openModal(opts) {
    const root = document.getElementById("modal-root");
    const dlg = document.getElementById("modal-dialog");
    document.getElementById("modal-title").textContent = opts.title || "";
    document.getElementById("modal-body").innerHTML = opts.body || "";
    document.getElementById("modal-footer").innerHTML = opts.footer || `<button class="btn btn-outline" type="button" onclick="PPDIUI.closeModal()">Tutup</button>`;
    dlg.className = "modal-dialog" + (opts.size ? " modal-" + opts.size : "");
    root.classList.remove("hidden");
    if (typeof opts.onOpen === "function") opts.onOpen(dlg);
  }

  function closeModal() {
    document.getElementById("modal-root").classList.add("hidden");
    document.getElementById("modal-body").innerHTML = "";
    document.getElementById("modal-footer").innerHTML = "";
  }

  function printHtml(html) {
    document.getElementById("print-area").innerHTML = html;
    setTimeout(() => window.print(), 140);
  }

  // KTA Digital QR — Barcode/QR mengarah langsung ke URL aplikasi (#kta=...&t=...)
  function getChairpersonName() {
    const manual = ((state.organization && state.organization.chairperson) || "").trim();
    if (manual) return manual;
    const bm = (state.boardMembers || []).find((b) =>
      b.level === "kecamatan" && b.status === "aktif" &&
      /ketua/i.test(b.position || "") && !/wakil/i.test(b.position || "")
    );
    const m = bm ? memberById(bm.memberId) : null;
    return m ? m.fullName : "";
  }

  function getSecretaryName() {
    const manual = ((state.organization && state.organization.secretary) || "").trim();
    if (manual) return manual;
    const bm = (state.boardMembers || []).find((b) =>
      b.level === "kecamatan" && b.status === "aktif" &&
      /sekretaris/i.test(b.position || "") && !/wakil/i.test(b.position || "")
    );
    const m = bm ? memberById(bm.memberId) : null;
    return m ? m.fullName : "";
  }

  function renderKTACardPair(member) {
    const vName = villageName(member.villageId);
    const ktaUrl = buildKtaUrl(member);
    const qrSvg = global.PPDIQR.toSVG(ktaUrl, { dark: "#071636", label: `QR KTA ${member.memberNumber}` });
    const org = state.organization;
    const ret = calculateRetirement60(member.birthDate);
    const age = calculateAge(member.birthDate);
    const validLabel = ret ? `s.d. ${ret.dateStr} (60 thn)` : `s.d. ${formatDate(member.validUntil || "2029-12-31")}`;
    const photoHtml = member.photoDataUrl
      ? `<img src="${member.photoDataUrl}" alt="${esc(member.fullName)}" />`
      : esc(initials(member.fullName));

    return `<div class="kta-preview-grid">
      <div class="kta-card">
        <img src="assets/logo-ppdi.png" alt="" class="kta-watermark" />
        <div class="kta-card-header">
          <img src="assets/logo-ppdi.png" alt="Logo Resmi PPDI" />
          <div>
            <div class="kta-org-name">${esc(org.name.toUpperCase())}</div>
            <div class="kta-org-sub">Persatuan Perangkat Desa Indonesia • ${esc(org.regency)}</div>
          </div>
          <span class="kta-label-pill">KTA DIGITAL</span>
        </div>
        <div class="kta-body">
          <div class="kta-photo">${photoHtml}</div>
          <div class="kta-info">
            <div class="kta-member-name">${esc(member.fullName)}</div>
            <div class="kta-member-num mono">${esc(member.memberNumber || "BELUM AKTIF")}</div>
            <div class="kta-meta-row"><span>Jabatan</span><strong>${esc(member.position)}</strong></div>
            <div class="kta-meta-row"><span>Asal Desa</span><strong>Desa ${esc(vName)}</strong></div>
            ${age ? `<div class="kta-meta-row"><span>Usia</span><span>${esc(age.shortLabel)}</span></div>` : ""}
            <div class="kta-meta-row"><span>Berlaku</span><span>${esc(validLabel)}</span></div>
          </div>
          <div class="kta-qr-box" title="Pindai untuk membuka aplikasi PPDI">${qrSvg}</div>
        </div>
        <div class="kta-footer">
          <span>Scan QR → Buka Aplikasi • Token: <strong class="mono">${esc(member.qrToken || "—")}</strong></span>
          <span><strong style="color:#F2CB50">${esc((member.membershipStatus || "AKTIF").toUpperCase())}</strong></span>
        </div>
      </div>

      <div class="kta-card kta-back">
        <img src="assets/logo-ppdi.png" alt="" class="kta-watermark" style="opacity:0.06" />
        <div style="position:relative;z-index:1">
          <div class="kta-back-head">
            <img src="assets/logo-ppdi.png" alt="PPDI" />
            <span>KARTU TANDA ANGGOTA ORGANISASI PROFESI</span>
          </div>
          <ol class="kta-rules">
            <li>Kartu ini adalah identitas resmi anggota <strong>${esc(org.name)}</strong> (organisasi profesi perangkat desa, bukan kartu dinas pemerintahan desa).</li>
            <li>Digunakan untuk administrasi internal, absensi kegiatan, dan verifikasi keanggotaan melalui QR Code.</li>
            <li>Pemegang kartu wajib mematuhi AD/ART PPDI serta menjaga nama baik profesi perangkat desa.</li>
            <li>Apabila kartu ditemukan, mohon dikembalikan ke ${esc(org.address)}.</li>
          </ol>
        </div>
        <div class="kta-sign-row" style="position:relative;z-index:1">
          <div>
            <div style="font-size:8.5px;color:#64748B">Diterbitkan secara digital</div>
            <strong>${esc(org.name)}</strong>
          </div>
          <div style="text-align:right">
            <div style="font-size:8.5px;color:#64748B">Ketua PK</div>
            <strong style="border-bottom:1px solid #071636">${esc(getChairpersonName() || "........................")}</strong>
          </div>
        </div>
      </div>
    </div>`;
  }

  global.PPDIStore = {
    ROLE_LABELS, PERMISSIONS, icon,
    getState, saveState, saveLocalOnly, setSessionUser, getCurrentUser, authenticate, loginByUserId, logout,
    createAccount, updateOwnProfile, resetAccountPassword, toggleAccountActive, deleteAccount, hashPassword,
    can, getVisibleMembers, getVisibleComplaints,
    villageName, memberById, userById,
    logAudit, pushNotification, getMyNotifications, getUnreadCount, markAllNotifsRead, isNotifRead,
    uid, todayISO, generateMemberNumber, generateQrToken, generateLetterNumber, generateTicketNumber, generateTxCode,
    esc, formatRupiah, formatDate, formatDateTime, maskNik, initials, statusBadge,
    calculateAge, calculateTenure, calculateRetirement60,
    getAppBaseUrl, isLocalAppUrl, buildKtaUrl, buildEventCheckinUrl, copyText,
    getFinanceSummary, exportCSV, resetDemoData, replaceState, resizeImageToDataUrl,
    getChairpersonName, getSecretaryName, renderKTACardPair
  };
  global.PPDIUI = { toast, openModal, closeModal, printHtml };
})(window);
