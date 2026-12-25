/* ============================================================================
   Klien Cloud Supabase (Pure JS fetch, tanpa dependensi npm/CDN)
   Menghubungkan aplikasi ke Supabase Free Tier untuk sinkronisasi real-time
   lintas HP, Tablet, dan Laptop menggunakan Supabase Auth + RLS PostgreSQL.
   Catatan keamanan: HANYA gunakan Publishable / Anon Public Key (JANGAN service_role).
   ============================================================================ */
(function (global) {
  "use strict";

  const CFG_KEY = "ppdi_supabase_config_v1";
  const TOK_KEY = "ppdi_supabase_session_v1";

  // Opsional: isi default setelah proyek Supabase aktif agar semua perangkat
  // otomatis terhubung tanpa menempelkan konfigurasi manual satu per satu.
  const DEFAULT_CONFIG = { url: "", anonKey: "" };

  function getConfig() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.url && parsed.anonKey) return parsed;
      }
    } catch (e) { /* abaikan */ }
    return DEFAULT_CONFIG;
  }

  function saveConfig(url, anonKey) {
    const cleanUrl = String(url || "").trim().replace(/\/+$/, "");
    const cleanKey = String(anonKey || "").trim();
    if (!cleanUrl || !cleanKey) {
      localStorage.removeItem(CFG_KEY);
      return { ok: true, connected: false };
    }
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cleanUrl)) {
      return { ok: false, message: "Format URL harus seperti https://xxxxxxxx.supabase.co" };
    }
    if (cleanKey.toLowerCase().includes("service_role")) {
      return { ok: false, message: "Dilarang memakai service_role key di frontend! Gunakan Publishable / Anon Key." };
    }
    localStorage.setItem(CFG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
    return { ok: true, connected: true };
  }

  function isConfigured() {
    const c = getConfig();
    return Boolean(c.url && c.anonKey);
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(TOK_KEY) || "null"); }
    catch (e) { return null; }
  }

  function setSession(s) {
    if (!s) localStorage.removeItem(TOK_KEY);
    else localStorage.setItem(TOK_KEY, JSON.stringify(s));
  }

  function headers(useJwt) {
    const c = getConfig();
    const s = getSession();
    const token = useJwt && s && s.access_token ? s.access_token : c.anonKey;
    return {
      "apikey": c.anonKey,
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    };
  }

  async function testConnection() {
    const c = getConfig();
    if (!c.url || !c.anonKey) return { ok: false, message: "URL dan Anon Key belum diisi." };
    try {
      const resp = await fetch(`${c.url}/rest/v1/villages?select=id,name&limit=3`, {
        method: "GET",
        headers: headers(false)
      });
      if (!resp.ok) {
        const txt = await resp.text();
        return { ok: false, message: `Gagal terhubung (HTTP ${resp.status}). Pastikan schema supabase_setup.sql sudah dijalankan. ${txt.slice(0, 120)}` };
      }
      const rows = await resp.json();
      return { ok: true, message: `Terhubung ke Supabase! (${rows.length > 0 ? "Tabel villages terbaca" : "Tabel siap diisi"})` };
    } catch (e) {
      return { ok: false, message: "Tidak dapat menghubungi server Supabase. Periksa koneksi internet dan URL." };
    }
  }

  async function signIn(email, password) {
    const c = getConfig();
    if (!c.url || !c.anonKey) return { ok: false, message: "Supabase belum dikonfigurasi." };
    try {
      const resp = await fetch(`${c.url}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { "apikey": c.anonKey, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await resp.json();
      if (!resp.ok || !data.access_token) {
        return { ok: false, message: data.error_description || data.msg || "Login Supabase gagal." };
      }
      setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        user: data.user
      });
      return { ok: true, session: getSession() };
    } catch (e) {
      return { ok: false, message: "Gagal terhubung ke server autentikasi Supabase." };
    }
  }

  async function signOut() {
    const c = getConfig();
    const s = getSession();
    if (c.url && s && s.access_token) {
      try {
        await fetch(`${c.url}/auth/v1/logout`, { method: "POST", headers: headers(true) });
      } catch (e) { /* abaikan */ }
    }
    setSession(null);
  }

  // Verifikasi KTA publik lewat RPC verify_kta() — aman UU PDP (tanpa NIK/HP/alamat)
  async function verifyKtaPublic(memberNumber, qrToken) {
    const c = getConfig();
    if (!c.url || !c.anonKey) return null;
    try {
      const resp = await fetch(`${c.url}/rest/v1/rpc/verify_kta`, {
        method: "POST",
        headers: headers(false),
        body: JSON.stringify({
          p_member_number: memberNumber || null,
          p_qr_token: qrToken || null
        })
      });
      if (!resp.ok) return null;
      return await resp.json();
    } catch (e) {
      return null;
    }
  }

  async function pushLocalMembers(store) {
    const c = getConfig();
    const s = getSession();
    if (!c.url || !s || !s.access_token) {
      return { ok: false, message: "Silakan masuk ke akun Supabase terlebih dahulu di menu Sinkronisasi Cloud." };
    }
    const members = store.getState().members || [];
    if (!members.length) return { ok: true, count: 0, message: "Tidak ada data anggota untuk dikirim." };
    const rows = members.map((m) => ({
      id: m.id,
      village_id: m.villageId,
      member_number: m.memberNumber || null,
      qr_token: m.qrToken || null,
      full_name: m.fullName,
      gender: m.gender || "L",
      birth_place: m.birthPlace || "",
      birth_date: m.birthDate || null,
      position: m.position || "",
      position_group: m.positionGroup || "staf",
      join_date: m.joinDate || null,
      sk_number: m.skNumber || "",
      education: m.education || "",
      phone: m.phone || "",
      email: m.email || "",
      address: m.address || "",
      nik: m.nik || "",
      photo_data_url: m.photoDataUrl || null,
      supporting_doc: m.supportingDocName || "",
      valid_until: m.validUntil || null,
      status: m.status || "draft",
      revision_note: m.revisionNote || "",
      data_json: { positionHistory: m.positionHistory || [], pdpConsentAt: m.pdpConsentAt || null, membershipStatus: m.membershipStatus || "proses" }
    }));
    const resp = await fetch(`${c.url}/rest/v1/members?on_conflict=id`, {
      method: "POST",
      headers: Object.assign({}, headers(true), { "Prefer": "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify(rows)
    });
    if (!resp.ok) {
      const txt = await resp.text();
      return { ok: false, message: `Gagal mengirim data anggota (HTTP ${resp.status}): ${txt.slice(0, 140)}` };
    }
    return { ok: true, count: rows.length, message: `${rows.length} data anggota berhasil disinkronkan ke cloud.` };
  }

  async function pullMembersToLocal(store) {
    const c = getConfig();
    const s = getSession();
    if (!c.url || !s || !s.access_token) {
      return { ok: false, message: "Silakan masuk ke akun Supabase terlebih dahulu." };
    }
    const resp = await fetch(`${c.url}/rest/v1/members?select=*`, { method: "GET", headers: headers(true) });
    if (!resp.ok) return { ok: false, message: `Gagal menarik data anggota (HTTP ${resp.status}).` };
    const rows = await resp.json();
    const st = store.getState();
    st.members = rows.map((r) => ({
      id: r.id,
      villageId: r.village_id,
      memberNumber: r.member_number,
      qrToken: r.qr_token,
      fullName: r.full_name,
      gender: r.gender,
      birthPlace: r.birth_place || "",
      birthDate: r.birth_date || "",
      position: r.position,
      positionGroup: r.position_group || "staf",
      joinDate: r.join_date || "",
      skNumber: r.sk_number || "",
      education: r.education || "",
      phone: r.phone || "",
      email: r.email || "",
      address: r.address || "",
      nik: r.nik || "",
      photoDataUrl: r.photo_data_url || null,
      supportingDocName: r.supporting_doc || "",
      validUntil: r.valid_until || null,
      status: r.status || "draft",
      revisionNote: r.revision_note || "",
      positionHistory: (r.data_json && r.data_json.positionHistory) || [],
      pdpConsentAt: (r.data_json && r.data_json.pdpConsentAt) || null,
      membershipStatus: (r.data_json && r.data_json.membershipStatus) || (r.status === "active" ? "aktif" : "proses"),
      createdAt: r.created_at
    }));
    store.saveState();
    return { ok: true, count: rows.length, message: `${rows.length} data anggota berhasil diambil dari cloud.` };
  }

  global.PPDICloud = {
    getConfig, saveConfig, isConfigured, getSession,
    testConnection, signIn, signOut, verifyKtaPublic,
    pushLocalMembers, pullMembersToLocal
  };
})(window);
