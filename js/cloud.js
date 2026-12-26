/* ============================================================================
   Klien Cloud Supabase — PPDI PK Kecamatan Cihaurbeuti
   - Terhubung otomatis ke Supabase Free Tier (publishable key — AMAN publik)
   - Login lintas HP, Tablet & Laptop via Edge Function /login (username/email)
   - Kelola akun oleh Super Admin via Edge Function /admin-users (maks 1 Super Admin)
   - Sinkronisasi otomatis members, org_records, app_settings, villages, profiles
   - Verifikasi QR KTA publik lewat RPC verify_kta() (tanpa NIK/HP/alamat)
   ============================================================================ */
(function (global) {
  "use strict";

  const CFG_KEY = "ppdi_supabase_config_v1";
  const TOK_KEY = "ppdi_supabase_session_v1";

  // Konfigurasi publik proyek ppdi-cihaurbeuti (BUKAN service_role / secret key)
  const DEFAULT_CONFIG = {
    url: "https://owwwoqtqadrbiamhclbr.supabase.co",
    anonKey: "sb_publishable_C84INmCxcNsJxeftzZ1yTw_Gzd0HDJY"
  };

  const ORG_COLLECTIONS = [
    "organizationPeriods", "boardMembers", "letters", "documents",
    "events", "attendance", "complaints", "dues", "transactions",
    "announcements", "notifications", "trainingModules", "auditLogs"
  ];
  const VALID_VILLAGES = new Set(["v01","v02","v03","v04","v05","v06","v07","v08","v09","v10","v11"]);

  let hasInitialPull = false;
  let lastSnapshot = { members: new Map(), records: new Map(), settings: "", org: "" };
  let syncTimer = null;
  let syncInFlight = false;
  let pendingResync = false;
  let lastPullAt = 0;
  let syncStatus = { state: "idle", message: "Siap" };
  let statusListener = null;

  function setSyncStatus(state, message) {
    syncStatus = { state, message: message || "" };
    if (typeof statusListener === "function") {
      try { statusListener(syncStatus); } catch (e) { /* abaikan */ }
    }
  }
  function onSyncStatus(fn) { statusListener = fn; if (typeof fn === "function") fn(syncStatus); }
  function getSyncStatus() { return syncStatus; }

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
      return { ok: true, connected: true, usingDefault: true };
    }
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cleanUrl)) {
      return { ok: false, message: "Format URL harus seperti https://xxxxxxxx.supabase.co" };
    }
    if (cleanKey.toLowerCase().includes("service_role") || cleanKey.startsWith("sb_secret_")) {
      return { ok: false, message: "Dilarang memakai secret/service_role key di frontend! Gunakan Publishable Key." };
    }
    localStorage.setItem(CFG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
    return { ok: true, connected: true };
  }

  function isConfigured() {
    const c = getConfig();
    return Boolean(c && c.url && c.anonKey);
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(TOK_KEY) || "null"); }
    catch (e) { return null; }
  }

  function setSession(s) {
    if (!s) {
      localStorage.removeItem(TOK_KEY);
      hasInitialPull = false;
      lastSnapshot = { members: new Map(), records: new Map(), settings: "", org: "" };
    } else {
      localStorage.setItem(TOK_KEY, JSON.stringify(s));
    }
  }

  // Kirim apikey saja untuk anon/publishable; tambahkan Bearer hanya bila punya user JWT
  function headers(jwt, extra) {
    const c = getConfig();
    const h = { "apikey": c.anonKey, "Content-Type": "application/json" };
    if (jwt) h["Authorization"] = `Bearer ${jwt}`;
    return extra ? Object.assign(h, extra) : h;
  }

  async function ensureValidSession() {
    const s = getSession();
    const c = getConfig();
    if (!s || !s.access_token || !c.url) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (s.expires_at && s.expires_at - 60 > nowSec) return s;
    if (!s.refresh_token) return s;
    try {
      const resp = await fetch(`${c.url}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: headers(null),
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
      if (!resp.ok) {
        if (resp.status === 400 || resp.status === 401) { setSession(null); return null; }
        return s;
      }
      const data = await resp.json();
      if (!data.access_token) { setSession(null); return null; }
      const updated = {
        access_token: data.access_token,
        refresh_token: data.refresh_token || s.refresh_token,
        expires_in: data.expires_in,
        expires_at: data.expires_at || (nowSec + (data.expires_in || 3600)),
        user: s.user
      };
      setSession(updated);
      return updated;
    } catch (e) {
      return s; // offline: pertahankan sesi lokal terakhir
    }
  }

  async function testConnection() {
    const c = getConfig();
    if (!c.url || !c.anonKey) return { ok: false, message: "URL dan Publishable Key belum diisi." };
    try {
      const resp = await fetch(`${c.url}/rest/v1/villages?select=id,name&limit=3`, {
        method: "GET",
        headers: headers(null)
      });
      if (!resp.ok) {
        const txt = await resp.text();
        return { ok: false, message: `Gagal terhubung (HTTP ${resp.status}): ${txt.slice(0, 120)}` };
      }
      const rows = await resp.json();
      return { ok: true, message: `Terhubung ke Supabase Cloud! (${rows.length} contoh desa terbaca)` };
    } catch (e) {
      return { ok: false, message: "Tidak dapat menghubungi server Supabase. Periksa koneksi internet." };
    }
  }

  async function loginWithPassword(identifier, password) {
    const c = getConfig();
    if (!c.url || !c.anonKey) return { ok: false, message: "Server cloud belum dikonfigurasi." };
    try {
      const resp = await fetch(`${c.url}/functions/v1/login`, {
        method: "POST",
        headers: headers(null),
        body: JSON.stringify({ identifier: String(identifier || "").trim(), password: String(password || "") })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok || !data.session || !data.user) {
        return { ok: false, message: data.message || "Username/email atau kata sandi salah." };
      }
      const sess = Object.assign({}, data.session, { user: data.user });
      setSession(sess);
      return { ok: true, session: sess, user: data.user };
    } catch (e) {
      return { ok: false, message: "Tidak dapat terhubung ke server. Pastikan perangkat terhubung ke internet." };
    }
  }

  // Alias kompatibilitas
  async function signIn(identifier, password) {
    return loginWithPassword(identifier, password);
  }

  async function signOut() {
    const c = getConfig();
    const s = getSession();
    if (c.url && s && s.access_token) {
      try {
        await fetch(`${c.url}/auth/v1/logout`, { method: "POST", headers: headers(s.access_token) });
      } catch (e) { /* abaikan */ }
    }
    setSession(null);
  }

  async function callAdminUsers(payload) {
    const c = getConfig();
    const s = await ensureValidSession();
    if (!s || !s.access_token) return { ok: false, message: "Sesi login telah berakhir. Silakan masuk kembali." };
    try {
      const resp = await fetch(`${c.url}/functions/v1/admin-users`, {
        method: "POST",
        headers: headers(s.access_token),
        body: JSON.stringify(payload)
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || data.ok === false) {
        return { ok: false, message: data.message || `Gagal memproses permintaan (HTTP ${resp.status}).` };
      }
      return data;
    } catch (e) {
      return { ok: false, message: "Tidak dapat menghubungi server akun. Periksa koneksi internet." };
    }
  }

  function fetchMe() { return callAdminUsers({ action: "me" }); }
  function listProfiles() { return callAdminUsers({ action: "list" }); }
  function createProfile(data) { return callAdminUsers(Object.assign({ action: "create" }, data)); }
  function bulkCreateMemberAccounts(items) { return callAdminUsers({ action: "bulk_create", items }); }
  function updateSelf(data) { return callAdminUsers(Object.assign({ action: "update_self" }, data)); }
  function resetPassword(userId, newPassword) { return callAdminUsers({ action: "reset_password", userId, newPassword }); }
  function toggleActive(userId) { return callAdminUsers({ action: "toggle_active", userId }); }
  function deleteProfile(userId) { return callAdminUsers({ action: "delete", userId }); }

  // Verifikasi KTA publik lewat RPC verify_kta() — aman UU PDP (tanpa NIK/HP/alamat)
  async function verifyKtaPublic(memberNumber, qrToken) {
    const c = getConfig();
    if (!c.url || !c.anonKey) return null;
    try {
      const resp = await fetch(`${c.url}/rest/v1/rpc/verify_kta`, {
        method: "POST",
        headers: headers(null),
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

  function memberToRow(m) {
    return {
      id: m.id,
      village_id: VALID_VILLAGES.has(m.villageId) ? m.villageId : "v01",
      member_number: m.memberNumber || null,
      qr_token: m.qrToken || null,
      full_name: m.fullName || "",
      gender: m.gender === "P" ? "P" : "L",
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
      data_json: {
        positionHistory: m.positionHistory || [],
        pdpConsentAt: m.pdpConsentAt || null,
        membershipStatus: m.membershipStatus || (m.status === "active" ? "aktif" : "proses")
      }
    };
  }

  function rowToMember(r) {
    return {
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
    };
  }

  function recordToRow(collection, item, userId) {
    const id = String(item.id || `${collection}_${Date.now()}`);
    const vId = item.villageId && VALID_VILLAGES.has(item.villageId) ? item.villageId : null;
    const owner = (collection === "complaints" || collection === "attendance")
      ? (item.ownerUserId || userId || null)
      : (item.ownerUserId || null);
    const payload = Object.assign({}, item, { id });
    if (collection === "notifications") delete payload.readBy;
    return {
      id,
      collection,
      village_id: vId,
      owner_user_id: owner,
      payload
    };
  }

  function buildSnapshot(st, userId) {
    const members = new Map();
    (st.members || []).forEach((m) => { if (m && m.id) members.set(m.id, JSON.stringify(memberToRow(m))); });
    const records = new Map();
    ORG_COLLECTIONS.forEach((col) => {
      (st[col] || []).forEach((item) => {
        if (item && item.id) {
          const row = recordToRow(col, item, userId);
          records.set(row.id, JSON.stringify(row));
        }
      });
    });
    return {
      members,
      records,
      settings: JSON.stringify(st.settings || {}),
      org: JSON.stringify(st.organization || {})
    };
  }

  async function pullAll(store, opts) {
    const c = getConfig();
    const s = await ensureValidSession();
    if (!c.url || !s || !s.access_token) {
      return { ok: false, message: "Belum login ke server cloud." };
    }
    const force = Boolean(opts && opts.force);
    if (!force && Date.now() - lastPullAt < 5000 && hasInitialPull) {
      return { ok: true, skipped: true };
    }
    try {
      const h = headers(s.access_token);
      const [meRes, setRes, vilRes, memRes, recRes] = await Promise.all([
        fetchMe(),
        fetch(`${c.url}/rest/v1/app_settings?id=eq.1&select=*`, { headers: h }),
        fetch(`${c.url}/rest/v1/villages?select=*&order=code.asc`, { headers: h }),
        fetch(`${c.url}/rest/v1/members?select=*&order=created_at.desc`, { headers: h }),
        fetch(`${c.url}/rest/v1/org_records?select=*&order=created_at.desc`, { headers: h })
      ]);

      if (!meRes.ok) {
        if (meRes.message && meRes.message.includes("berakhir")) setSession(null);
        return { ok: false, authFailed: true, message: meRes.message || "Sesi tidak valid." };
      }

      const meUser = meRes.user;
      const updatedSess = Object.assign({}, s, { user: meUser });
      setSession(updatedSess);

      let profiles = [meUser];
      if (["super_admin", "ketua_pk", "sekretaris", "auditor"].includes(meUser.role)) {
        const listRes = await listProfiles();
        if (listRes.ok && Array.isArray(listRes.users)) profiles = listRes.users;
      }

      const st = store.getState();
      if (setRes.ok) {
        const rows = await setRes.json();
        if (rows && rows[0]) {
          const r = rows[0];
          st.organization = Object.assign({}, st.organization, {
            code: r.org_code || st.organization.code,
            name: r.org_name || st.organization.name,
            regency: r.regency || st.organization.regency,
            province: r.province || st.organization.province,
            address: r.address || st.organization.address,
            email: r.email || "",
            phone: r.phone || "",
            duesAmount: Number(r.dues_amount) || 0,
            chairperson: r.chairperson || "",
            secretary: r.secretary || ""
          });
          st.settings = Object.assign({}, st.settings, {
            appBaseUrl: r.app_base_url || st.settings.appBaseUrl,
            maskNikByDefault: Boolean(r.mask_nik),
            requirePdpConsent: r.require_pdp !== false
          });
        }
      }

      if (vilRes.ok) {
        const rows = await vilRes.json();
        if (Array.isArray(rows) && rows.length) {
          st.villages = rows.map((v) => ({ id: v.id, code: v.code, kemendagri: v.kemendagri || "", name: v.name, address: v.address || "" }));
        }
      }

      if (memRes.ok) {
        const rows = await memRes.json();
        if (Array.isArray(rows)) st.members = rows.map(rowToMember);
      }

      if (recRes.ok) {
        const rows = await recRes.json();
        if (Array.isArray(rows)) {
          const grouped = {};
          ORG_COLLECTIONS.forEach((col) => { grouped[col] = []; });
          rows.forEach((r) => {
            if (grouped[r.collection] && r.payload) {
              const obj = Object.assign({}, r.payload, { id: r.id });
              if (r.owner_user_id) obj.ownerUserId = r.owner_user_id;
              grouped[r.collection].push(obj);
            }
          });
          ORG_COLLECTIONS.forEach((col) => { st[col] = grouped[col]; });
        }
      }

      st.users = profiles;
      store.setSessionUser(meUser, true);
      lastSnapshot = buildSnapshot(st, meUser.id);
      hasInitialPull = true;
      lastPullAt = Date.now();
      setSyncStatus("saved", "Sinkron");
      store.saveLocalOnly();
      return { ok: true, user: meUser };
    } catch (e) {
      setSyncStatus("offline", "Offline");
      return { ok: false, offline: true, message: "Mode offline: menampilkan data terakhir di perangkat." };
    }
  }

  function scheduleSync(store) {
    if (!hasInitialPull || !getSession()) return;
    setSyncStatus("saving", "Menyimpan...");
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncDirty(store); }, 320);
  }

  function flushSync(store) {
    if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; }
    return syncDirty(store);
  }

  async function syncDirty(store) {
    if (!hasInitialPull) return;
    if (syncInFlight) { pendingResync = true; return; }
    const c = getConfig();
    const s = await ensureValidSession();
    if (!c.url || !s || !s.access_token || !s.user) return;

    syncInFlight = true;
    const role = s.user.role;
    const uid = s.user.id;
    const st = store.getState();
    const current = buildSnapshot(st, uid);
    let anyError = false;
    let savedAny = false;

    try {
      const hUpsert = headers(s.access_token, { "Prefer": "resolution=merge-duplicates,return=minimal" });
      const hDel = headers(s.access_token);
      const tasks = [];

      // 1. Settings & Organization (hanya super_admin)
      if (role === "super_admin" && (current.settings !== lastSnapshot.settings || current.org !== lastSnapshot.org)) {
        tasks.push({
          label: "pengaturan",
          promise: fetch(`${c.url}/rest/v1/app_settings?id=eq.1`, {
            method: "PATCH",
            headers: headers(s.access_token, { "Prefer": "return=minimal" }),
            body: JSON.stringify({
              org_code: st.organization.code || "PPDI-PK-CHB",
              org_name: st.organization.name || "PPDI PK Kecamatan Cihaurbeuti",
              regency: st.organization.regency || "Kabupaten Ciamis",
              province: st.organization.province || "Jawa Barat",
              address: st.organization.address || "",
              email: st.organization.email || "",
              phone: st.organization.phone || "",
              dues_amount: Number(st.organization.duesAmount) || 0,
              chairperson: st.organization.chairperson || "",
              secretary: st.organization.secretary || "",
              app_base_url: st.settings.appBaseUrl || "",
              mask_nik: Boolean(st.settings.maskNikByDefault),
              require_pdp: st.settings.requirePdpConsent !== false
            })
          })
        });
      }

      // 2. Members diff
      const upsertMembers = [];
      current.members.forEach((jsonStr, id) => {
        if (lastSnapshot.members.get(id) !== jsonStr) upsertMembers.push(JSON.parse(jsonStr));
      });
      if (upsertMembers.length) {
        tasks.push({
          label: "anggota",
          promise: fetch(`${c.url}/rest/v1/members?on_conflict=id`, {
            method: "POST", headers: hUpsert, body: JSON.stringify(upsertMembers)
          })
        });
      }
      if (role === "super_admin") {
        lastSnapshot.members.forEach((_v, id) => {
          if (!current.members.has(id)) {
            tasks.push({
              label: "hapus anggota",
              promise: fetch(`${c.url}/rest/v1/members?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", headers: hDel })
            });
          }
        });
      }

      // 3. org_records diff
      const upsertRecs = [];
      current.records.forEach((jsonStr, id) => {
        if (lastSnapshot.records.get(id) !== jsonStr) {
          const row = JSON.parse(jsonStr);
          if (row.collection === "auditLogs" && lastSnapshot.records.has(id)) return;
          upsertRecs.push(row);
        }
      });
      if (upsertRecs.length) {
        tasks.push({
          label: "data organisasi",
          promise: fetch(`${c.url}/rest/v1/org_records?on_conflict=id`, {
            method: "POST", headers: hUpsert, body: JSON.stringify(upsertRecs)
          })
        });
      }
      if (role === "super_admin") {
        lastSnapshot.records.forEach((oldJson, id) => {
          if (!current.records.has(id)) {
            const oldRow = JSON.parse(oldJson);
            if (oldRow.collection === "auditLogs") return;
            tasks.push({
              label: "hapus data",
              promise: fetch(`${c.url}/rest/v1/org_records?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", headers: hDel })
            });
          }
        });
      }

      if (tasks.length) {
        savedAny = true;
        setSyncStatus("saving", "Menyimpan...");
        const results = await Promise.all(tasks.map((t) => t.promise));
        const failedIdx = results.findIndex((r) => !r.ok);
        if (failedIdx >= 0) {
          anyError = true;
          const failed = results[failedIdx];
          const errTxt = await failed.text().catch(() => "");
          if (failed.status === 403) {
            setSyncStatus("error", "Dibatasi RBAC");
            if (global.PPDIUI) global.PPDIUI.toast("Perubahan dibatasi hak akses akun (RBAC) di server.", "warn");
          } else {
            setSyncStatus("error", `Gagal (${failed.status})`);
            if (global.PPDIUI) global.PPDIUI.toast(`Gagal menyimpan ${tasks[failedIdx].label} (HTTP ${failed.status}). ${errTxt.slice(0, 80)}`, "error");
          }
        }
      }

      // Hanya perbarui snapshot bila SEMUA permintaan berhasil agar perubahan gagal tetap dicoba ulang
      if (!anyError) {
        lastSnapshot = current;
        setSyncStatus("saved", savedAny ? "Tersimpan" : "Sinkron");
      }
    } catch (e) {
      setSyncStatus("offline", "Offline (tersimpan di perangkat)");
    } finally {
      syncInFlight = false;
      if (pendingResync) {
        pendingResync = false;
        scheduleSync(store);
      }
    }
  }

  async function pushLocalMembers(store) {
    const c = getConfig();
    const s = await ensureValidSession();
    if (!c.url || !s || !s.access_token) return { ok: false, message: "Silakan masuk ke aplikasi terlebih dahulu." };
    const members = store.getState().members || [];
    if (!members.length) return { ok: true, count: 0, message: "Tidak ada data anggota lokal untuk dikirim." };
    const resp = await fetch(`${c.url}/rest/v1/members?on_conflict=id`, {
      method: "POST",
      headers: headers(s.access_token, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify(members.map(memberToRow))
    });
    if (!resp.ok) {
      const txt = await resp.text();
      return { ok: false, message: `Gagal mengirim data anggota (HTTP ${resp.status}): ${txt.slice(0, 140)}` };
    }
    return { ok: true, count: members.length, message: `${members.length} data anggota berhasil dikirim ke cloud.` };
  }

  async function pullMembersToLocal(store) {
    const res = await pullAll(store, { force: true });
    if (!res.ok) return res;
    return { ok: true, count: (store.getState().members || []).length, message: `Data cloud berhasil ditarik (${(store.getState().members || []).length} anggota).` };
  }

  global.PPDICloud = {
    getConfig, saveConfig, isConfigured, getSession, ensureValidSession,
    testConnection, loginWithPassword, signIn, signOut,
    fetchMe, listProfiles, createProfile, bulkCreateMemberAccounts, updateSelf, resetPassword, toggleActive, deleteProfile,
    verifyKtaPublic, pullAll, scheduleSync, flushSync, syncDirty, onSyncStatus, getSyncStatus,
    pushLocalMembers, pullMembersToLocal
  };
})(window);
