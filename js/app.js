/* ============================================================================
   PPDI PK Kecamatan Cihaurbeuti — App Shell, Login Resmi & Autentikasi
   - Hanya 1 akun Super Admin; akun Ketua, Sekretaris, Bendahara, Pengurus Desa,
     Anggota, dan Auditor dibuat oleh Super Admin di Pengaturan -> Akun Pengguna.
   - Setiap pengguna dapat mengubah profil & kata sandi sendiri.
   ============================================================================ */
(function (global) {
  "use strict";

  const S = global.PPDIStore;
  const UI = global.PPDIUI;
  const P = global.PPDIPages;

  let currentPage = "dashboard";
  const THEME_KEY = "ppdi_theme_mode";
  const DIM_KEY = "ppdi_dim_level";

  function getTheme() {
    const t = localStorage.getItem(THEME_KEY) || "light";
    return ["light", "dim", "dark"].includes(t) ? t : "light";
  }

  function getDimLevel() {
    const d = parseInt(localStorage.getItem(DIM_KEY) || "22", 10);
    return isNaN(d) ? 22 : Math.max(0, Math.min(50, d));
  }

  function applyThemeUI() {
    const t = getTheme();
    const d = getDimLevel();
    document.documentElement.setAttribute("data-theme", t);
    document.documentElement.style.setProperty("--dim-level", (d / 100).toFixed(2));
    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      const active = btn.dataset.setTheme === t;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    const lbl = document.getElementById("dim-level-label");
    if (lbl) lbl.textContent = d + "%";
    const sld = document.getElementById("dim-slider");
    if (sld && String(sld.value) !== String(d)) sld.value = d;
    const sLbl = document.getElementById("settings-dim-label");
    if (sLbl) sLbl.textContent = d + "%";
    const sSld = document.getElementById("settings-dim-slider");
    if (sSld && String(sSld.value) !== String(d)) sSld.value = d;
  }

  function setTheme(mode, showPopoverIfDim) {
    if (!["light", "dim", "dark"].includes(mode)) return;
    localStorage.setItem(THEME_KEY, mode);
    applyThemeUI();
    const pop = document.getElementById("dim-popover");
    if (pop) {
      if (mode === "dim" && showPopoverIfDim) pop.classList.remove("hidden");
      else pop.classList.add("hidden");
    }
  }

  function setDimLevel(val) {
    const d = Math.max(0, Math.min(50, parseInt(val, 10) || 0));
    localStorage.setItem(DIM_KEY, String(d));
    applyThemeUI();
  }

  const NAV_ITEMS = [
    { id: "dashboard",    group: "Utama",      label: "Dashboard",    subtitle: "Ringkasan organisasi",                         icon: S.icon("home") },
    { id: "anggota",      group: "Utama",      label: "Anggota",      subtitle: "Data anggota per desa & KTA QR",               icon: S.icon("users") },
    { id: "kepengurusan", group: "Organisasi", label: "Kepengurusan", subtitle: "Pengurus PK, desa, SK & mutasi",               icon: S.icon("layers") },
    { id: "surat",        group: "Organisasi", label: "Surat",        subtitle: "Persuratan & arsip dokumen",                   icon: S.icon("file") },
    { id: "agenda",       group: "Organisasi", label: "Agenda",       subtitle: "Jadwal kegiatan, absensi QR & notulen",        icon: S.icon("calendar") },
    { id: "advokasi",     group: "Layanan",    label: "Advokasi",     subtitle: "Pengaduan & konsultasi anggota",               icon: S.icon("shield") },
    { id: "keuangan",     group: "Layanan",    label: "Keuangan",     subtitle: "Iuran, kas & laporan keuangan",                icon: S.icon("wallet") },
    { id: "pelatihan",    group: "Layanan",    label: "Pelatihan",    subtitle: "Materi regulasi & evaluasi kompetensi",        icon: S.icon("award") },
    { id: "laporan",      group: "Sistem",     label: "Laporan",      subtitle: "Rekapitulasi & ekspor data",                   icon: S.icon("trendUp") },
    { id: "pengaturan",   group: "Sistem",     label: "Pengaturan",   subtitle: "Profil, akun pengguna, regulasi & backup",     icon: S.icon("gear") }
  ];

  // ---- LAYAR MASUK RESMI (BERSIH, TANPA TOMBOL DEMO / AKUN CONTOH) ----
  function renderLogin() {
    const loginView = document.getElementById("login-view");
    const appShell = document.getElementById("app-shell");
    loginView.classList.remove("hidden");
    appShell.classList.add("hidden");

    const org = S.getState().organization;
    loginView.innerHTML = `
      <div class="auth-page">
        <div class="auth-topbar">
          <div class="theme-switcher" role="group" aria-label="Pilih mode tampilan">
            <button type="button" class="theme-btn" data-set-theme="light">Siang</button>
            <button type="button" class="theme-btn" data-set-theme="dim">Redup</button>
            <button type="button" class="theme-btn" data-set-theme="dark">Malam</button>
          </div>
        </div>

        <div class="auth-card">
          <div class="auth-accent-bar"></div>
          <div class="auth-card-body">
            <div class="auth-brand">
              <img src="assets/logo-ppdi.png" alt="Logo Resmi PPDI" class="auth-logo" />
              <h1>PERSATUAN PERANGKAT DESA INDONESIA (PPDI)<br />PENGURUS KECAMATAN (PK) CIHAURBEUTI</h1>
              <p>${S.esc(org.regency)}, ${S.esc(org.province)}</p>
            </div>

            <div id="login-error" class="callout danger hidden mb-12" style="font-size:12.5px"></div>

            <form id="login-form" autocomplete="on">
              <div class="form-group mb-12">
                <label class="form-label" for="login-identifier">Username, Email, atau No. HP</label>
                <input id="login-identifier" name="identifier" type="text" class="form-control" placeholder="Masukkan username, email, atau no. HP" autocomplete="username" required />
              </div>
              <div class="form-group mb-16">
                <label class="form-label" for="login-pass">Kata Sandi</label>
                <div class="password-field">
                  <input id="login-pass" name="password" type="password" class="form-control" placeholder="Masukkan kata sandi" autocomplete="current-password" required />
                  <button type="button" id="toggle-pw-btn" class="pw-eye-btn" aria-label="Tampilkan kata sandi">${S.icon("eye", 17)}</button>
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-block btn-lg">Masuk</button>
            </form>

            <div class="auth-help-note">
              Masuk dengan <strong>Username</strong>, <strong>Email</strong>, atau <strong>No. HP</strong>. Lupa sandi? Hubungi Admin PK.
            </div>

            <div class="auth-links">
              <button type="button" class="auth-link-btn" onclick="PPDIApp.openVerifyModal()">
                ${S.icon("qr", 15)} <span>Verifikasi KTA</span>
              </button>
              <span class="auth-dot">•</span>
              <button type="button" class="auth-link-btn" onclick="PPDIApp.triggerInstall()">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                <span>Pasang Aplikasi</span>
              </button>
            </div>
          </div>
        </div>

        <footer class="auth-footer">
          <div>PPDI — Organisasi profesi perangkat desa, bukan lembaga pemerintahan desa.</div>
          <div>&copy; 2026 Wawan Fauzi Kurniawan, S.H.</div>
        </footer>
      </div>
    `;

    document.getElementById("toggle-pw-btn").addEventListener("click", () => {
      const pw = document.getElementById("login-pass");
      pw.type = pw.type === "password" ? "text" : "password";
    });

    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("login-error");
      const submitBtn = e.target.querySelector("button[type='submit']");
      const id = document.getElementById("login-identifier").value.trim();
      const pw = document.getElementById("login-pass").value;
      errBox.classList.add("hidden");
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Memverifikasi..."; }

      const res = await global.PPDICloud.loginWithPassword(id, pw);
      if (!res.ok) {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Masuk"; }
        errBox.textContent = res.message;
        errBox.classList.remove("hidden");
        return;
      }

      if (submitBtn) submitBtn.textContent = "Memuat data organisasi...";
      S.setSessionUser(res.user);
      await global.PPDICloud.pullAll(S, { force: true });
      currentPage = "dashboard";
      renderShell();
      if (res.user.mustChangePassword) {
        setTimeout(() => openOwnProfileModal(true), 240);
      }
    });

    loginView.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => setTheme(btn.dataset.setTheme, false));
    });
    applyThemeUI();
  }

  async function logout() {
    if (global.PPDICloud) await global.PPDICloud.signOut();
    S.logout();
    const dd = document.getElementById("user-dropdown");
    if (dd) dd.classList.add("hidden");
    renderLogin();
  }

  function renderShell() {
    const u = S.getCurrentUser();
    if (!u) return renderLogin();
    document.getElementById("login-view").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");

    document.getElementById("user-avatar").textContent = S.initials(u.name);
    document.getElementById("user-name").textContent = u.name;
    document.getElementById("user-role").textContent = S.ROLE_LABELS[u.role] + (u.villageId && u.role === "pengurus_desa" ? ` (${S.villageName(u.villageId)})` : "");

    const dateEl = document.getElementById("topbar-date");
    if (dateEl) {
      dateEl.textContent = new Date().toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
    }

    renderSidebar();
    renderMobileBottomNav();
    updateNotifBadge();
    applyThemeUI();
    navigate(currentPage);
  }

  function renderSidebar() {
    const nav = document.getElementById("sidebar-nav");
    const u = S.getCurrentUser();
    const pendingMem = S.getVisibleMembers().filter((m) => m.status === "submitted_desa").length;
    const openCmp = S.getVisibleComplaints().filter((c) => c.status === "open").length;
    const allowedItems = NAV_ITEMS.filter((it) => S.can(it.id, "view"));

    let lastGroup = "";
    nav.innerHTML = allowedItems.map((it) => {
      const header = it.group !== lastGroup ? `<div class="nav-section-label">${it.group}</div>` : "";
      lastGroup = it.group;
      const lbl = (it.id === "anggota" && u && u.role === "anggota") ? "Profil & KTA" : it.label;
      const badge = it.id === "anggota" && u && u.role !== "anggota" && pendingMem > 0 ? pendingMem
        : it.id === "advokasi" && openCmp > 0 ? openCmp : 0;
      return `${header}<button type="button" class="nav-item ${currentPage === it.id ? "active" : ""}" data-nav="${it.id}">
        ${it.icon}
        <span>${lbl}</span>
        ${badge ? `<span class="nav-pill">${badge}</span>` : ""}
      </button>`;
    }).join("") + `
      <div class="nav-section-label mobile-only-nav">Akun &amp; Tampilan</div>
      <button type="button" class="nav-item mobile-only-nav" id="drawer-verify-btn">${S.icon("qr")}<span>Verifikasi KTA</span></button>
      <button type="button" class="nav-item mobile-only-nav" id="drawer-install-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>Pasang Aplikasi</span></button>
      <button type="button" class="nav-item mobile-only-nav" id="drawer-profile-btn">${S.icon("user")}<span>Profil &amp; Sandi</span></button>
    `;

    nav.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => { closeMobileSidebar(); navigate(btn.dataset.nav); });
    });
    const vb = document.getElementById("drawer-verify-btn");
    if (vb) vb.addEventListener("click", () => { closeMobileSidebar(); openVerifyModal(); });
    const ib = document.getElementById("drawer-install-btn");
    if (ib) ib.addEventListener("click", () => { closeMobileSidebar(); triggerInstall(); });
    const pb = document.getElementById("drawer-profile-btn");
    if (pb) pb.addEventListener("click", () => { closeMobileSidebar(); openOwnProfileModal(false); });
  }

  function renderMobileBottomNav() {
    const box = document.getElementById("mobile-bottom-nav");
    if (!box) return;
    const u = S.getCurrentUser();
    const items = [
      { id: "dashboard", label: "Beranda",  icon: S.icon("home") },
      { id: "anggota",   label: u && u.role === "anggota" ? "KTA Saya" : "Anggota",  icon: S.icon("users") },
      { id: "agenda",    label: "Agenda",   icon: S.icon("calendar") },
      { id: "advokasi",  label: "Advokasi", icon: S.icon("shield") }
    ];
    box.innerHTML = items.map((it) => `
      <button type="button" class="mbn-item ${currentPage === it.id ? "active" : ""}" data-mbn="${it.id}">
        ${it.icon}<span>${it.label}</span>
      </button>`).join("") +
      `<button type="button" class="mbn-item" id="mbn-more-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        <span>Lainnya</span>
      </button>`;
    box.querySelectorAll("[data-mbn]").forEach((b) => b.addEventListener("click", () => navigate(b.dataset.mbn)));
    document.getElementById("mbn-more-btn").addEventListener("click", openMobileSidebar);
  }

  function navigate(pageId) {
    if (!S.can(pageId, "view")) pageId = "dashboard";
    currentPage = pageId;
    const meta = NAV_ITEMS.find((x) => x.id === pageId) || NAV_ITEMS[0];
    const u = S.getCurrentUser();
    const isAnggotaProfil = pageId === "anggota" && u && u.role === "anggota";
    document.getElementById("page-title").textContent = isAnggotaProfil ? "Profil & KTA Saya" : meta.label;
    document.getElementById("page-subtitle").textContent = isAnggotaProfil ? "Profil pribadi, masa jabatan 60 thn & KTA Digital QR" : meta.subtitle;

    renderSidebar();
    renderMobileBottomNav();
    updateNotifBadge();

    const content = document.getElementById("page-content");
    try {
      switch (pageId) {
        case "dashboard":    P.renderDashboard(content); break;
        case "anggota":      P.renderAnggota(content); break;
        case "kepengurusan": P.renderKepengurusan(content); break;
        case "surat":        P.renderSurat(content); break;
        case "agenda":       P.renderAgenda(content); break;
        case "advokasi":     P.renderAdvokasi(content); break;
        case "keuangan":     P.renderKeuangan(content); break;
        case "pelatihan":    P.renderPelatihan(content); break;
        case "laporan":      P.renderLaporan(content); break;
        case "pengaturan":   P.renderPengaturan(content); break;
        default:             P.renderDashboard(content);
      }
    } catch (err) {
      content.innerHTML = `<div class="card"><div class="card-body">
        <div class="callout danger mb-12"><strong>Gagal memuat halaman ${S.esc(meta.label)}.</strong><br/><span class="mono" style="font-size:12px">${S.esc(err && err.message ? err.message : String(err))}</span></div>
        <div class="flex flex-wrap gap-8">
          <button type="button" class="btn btn-primary btn-sm" onclick="PPDIApp.rerender()">Coba Lagi</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="PPDIApp.hardRefresh()">Segarkan Cache Aplikasi</button>
        </div>
      </div></div>`;
    }
    try { window.scrollTo(0, 0); } catch (e) { /* abaikan */ }
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }

  function hardRefresh() {
    const done = () => location.reload();
    if ("caches" in window) {
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => {
        if ("serviceWorker" in navigator) {
          navigator.serviceWorker.getRegistrations().then((regs) => Promise.all(regs.map((r) => r.unregister()))).then(done, done);
        } else done();
      }, done);
    } else done();
  }

  function rerender() { navigate(currentPage); }

  function updateNotifBadge() {
    const count = S.getUnreadCount();
    const badge = document.getElementById("notif-badge");
    if (count > 0) { badge.textContent = count > 9 ? "9+" : count; badge.classList.remove("hidden"); }
    else badge.classList.add("hidden");
  }

  function toggleNotifDropdown() {
    const dd = document.getElementById("notif-dropdown");
    document.getElementById("user-dropdown").classList.add("hidden");
    if (!dd.classList.contains("hidden")) { dd.classList.add("hidden"); return; }

    const u = S.getCurrentUser();
    const list = S.getMyNotifications().slice(0, 12);
    dd.innerHTML = `
      <div class="dropdown-head">
        <span>Notifikasi (${list.length})</span>
        <button class="btn btn-ghost btn-xs" type="button" onclick="PPDIApp.markRead()">Tandai dibaca</button>
      </div>
      <div class="notif-list">
        ${list.map((n) => {
          const unread = !S.isNotifRead(n.id);
          return `<div class="notif-item ${unread ? "unread" : ""}" onclick="PPDIApp.openNotif('${n.link}')">
            <strong>${S.esc(n.title)}</strong>
            <p>${S.esc(n.message)}</p>
            <small>${S.formatDateTime(n.createdAt)}</small>
          </div>`;
        }).join("") || `<div class="empty-state" style="padding:20px">Belum ada notifikasi.</div>`}
      </div>`;
    dd.classList.remove("hidden");
  }

  function markRead() {
    S.markAllNotifsRead(); updateNotifBadge();
    document.getElementById("notif-dropdown").classList.add("hidden");
    UI.toast("Semua notifikasi ditandai sudah dibaca.", "info");
  }

  function openNotif(link) { document.getElementById("notif-dropdown").classList.add("hidden"); if (link) navigate(link); }

  // Menu Akun (tanpa ganti peran bebas — akun terikat sesuai RBAC!)
  function toggleUserDropdown() {
    const dd = document.getElementById("user-dropdown");
    document.getElementById("notif-dropdown").classList.add("hidden");
    if (!dd.classList.contains("hidden")) { dd.classList.add("hidden"); return; }
    const u = S.getCurrentUser();
    const curT = getTheme();
    dd.innerHTML = `
      <div class="dropdown-head" style="flex-direction:column;align-items:flex-start;gap:3px">
        <span>${S.esc(u.name)}</span>
        <small style="font-weight:600;color:var(--gold-700)">${S.esc(S.ROLE_LABELS[u.role])}${u.villageId && u.role === "pengurus_desa" ? ` • Desa ${S.esc(S.villageName(u.villageId))}` : ""}</small>
        <small style="font-weight:500;color:var(--muted)">@${S.esc(u.username || u.email)}</small>
      </div>
      <div style="padding:9px 14px;border-bottom:1px solid var(--border)">
        <div style="font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase;margin-bottom:6px">Mode Tampilan</div>
        <div class="theme-switcher" style="width:100%;justify-content:space-between">
          <button type="button" class="theme-btn ${curT === "light" ? "active" : ""}" style="flex:1;justify-content:center" onclick="PPDIApp.setTheme('light',false); document.getElementById('user-dropdown').classList.add('hidden')">Siang</button>
          <button type="button" class="theme-btn ${curT === "dim" ? "active" : ""}" style="flex:1;justify-content:center" onclick="PPDIApp.setTheme('dim',true); document.getElementById('user-dropdown').classList.add('hidden')">Redup</button>
          <button type="button" class="theme-btn ${curT === "dark" ? "active" : ""}" style="flex:1;justify-content:center" onclick="PPDIApp.setTheme('dark',false); document.getElementById('user-dropdown').classList.add('hidden')">Malam</button>
        </div>
      </div>
      <button type="button" class="dropdown-item" onclick="document.getElementById('user-dropdown').classList.add('hidden'); PPDIApp.openOwnProfileModal(false)">
        ${S.icon("user", 16)} <span>Profil &amp; Ganti Kata Sandi</span>
      </button>
      <button type="button" class="dropdown-item" onclick="document.getElementById('user-dropdown').classList.add('hidden'); PPDIApp.openVerifyModal()">
        ${S.icon("qr", 16)} <span>Verifikasi KTA QR</span>
      </button>
      <button type="button" class="dropdown-item" onclick="document.getElementById('user-dropdown').classList.add('hidden'); PPDIApp.triggerInstall()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        <span>Pasang Aplikasi</span>
      </button>
      <div class="dropdown-divider"></div>
      <button type="button" class="dropdown-item text-danger" onclick="PPDIApp.logout()">Keluar</button>`;
    dd.classList.remove("hidden");
  }

  // Modal Ubah Profil & Kata Sandi Sendiri (berlaku untuk semua role)
  function openOwnProfileModal(isFirstTimeReminder) {
    const u = S.getCurrentUser();
    if (!u) return;
    UI.openModal({
      title: "Profil & Ganti Kata Sandi Saya",
      size: "sm",
      body: `
        ${isFirstTimeReminder ? `<div class="callout warn mb-12" style="font-size:12.3px"><strong>Demi keamanan akun:</strong> Anda masih memakai kata sandi awal. Silakan ganti dengan kata sandi pribadi Anda sekarang.</div>` : ""}
        <div id="profile-err" class="callout danger hidden mb-12" style="font-size:12.3px"></div>
        <form id="own-profile-form">
          <div class="callout mb-12" style="font-size:11.8px">
            Perubahan di sini <strong>hanya berlaku untuk akun Anda sendiri</strong> (<span class="mono">@${S.esc(u.username || "-")}</span>) — tidak mengubah akun anggota lain maupun data resmi SK/KTA.
          </div>
          <div class="grid-2" style="gap:10px;margin-bottom:12px">
            <div class="form-group">
              <label class="form-label">Peran</label>
              <input class="form-control" value="${S.esc(S.ROLE_LABELS[u.role])}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Username Login (Tetap)</label>
              <input class="form-control mono" value="@${S.esc(u.username || "-")}" readonly />
            </div>
          </div>
          <div class="form-group mb-12">
            <label class="form-label">Nama Lengkap</label>
            <input name="name" class="form-control" required value="${S.esc(u.name)}" />
          </div>
          <div class="form-group mb-12">
            <label class="form-label">Email</label>
            <input name="email" type="email" class="form-control" value="${S.esc(u.email || "")}" />
          </div>
          <div class="form-group mb-12">
            <label class="form-label">No. WhatsApp / Telepon</label>
            <input name="phone" class="form-control" value="${S.esc(u.phone || "")}" placeholder="08xxxxxxxxxx" />
          </div>
          <div style="border-top:1px solid var(--border);padding-top:12px;margin-top:8px">
            <div class="fw-700 mb-8" style="font-size:12.5px;color:var(--navy-900)">Ubah Kata Sandi (Opsional)</div>
            <div class="form-group mb-12">
              <label class="form-label">Kata Sandi Saat Ini</label>
              <input name="currentPassword" type="password" class="form-control" autocomplete="current-password" />
            </div>
            <div class="form-group">
              <label class="form-label">Kata Sandi Baru (min. 6 karakter)</label>
              <input name="newPassword" type="password" class="form-control" autocomplete="new-password" minlength="6" />
            </div>
          </div>
        </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button id="save-profile-btn" class="btn btn-primary" onclick="PPDIApp.saveOwnProfile()">Simpan Perubahan</button>`
    });
  }

  async function saveOwnProfile() {
    const form = document.getElementById("own-profile-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const err = document.getElementById("profile-err");
    const btn = document.getElementById("save-profile-btn");
    err.classList.add("hidden");
    if (btn) { btn.disabled = true; btn.textContent = "Menyimpan..."; }
    const res = await global.PPDICloud.updateSelf({
      name: fd.get("name"),
      email: fd.get("email"),
      phone: fd.get("phone"),
      currentPassword: fd.get("currentPassword"),
      newPassword: fd.get("newPassword")
    });
    if (!res.ok) {
      if (btn) { btn.disabled = false; btn.textContent = "Simpan Perubahan"; }
      err.textContent = res.message;
      err.classList.remove("hidden");
      return;
    }
    S.setSessionUser(res.user);
    const sess = global.PPDICloud.getSession();
    if (sess) { sess.user = res.user; localStorage.setItem("ppdi_supabase_session_v1", JSON.stringify(sess)); }
    UI.closeModal();
    UI.toast("Profil & kata sandi berhasil disimpan di server cloud.", "success");
    document.getElementById("user-avatar").textContent = S.initials(res.user.name);
    document.getElementById("user-name").textContent = res.user.name;
    rerender();
  }

  function openVerifyModal(prefill) {
    UI.openModal({
      title: "Verifikasi KTA Digital QR",
      size: "sm",
      body: `
        <div class="flex items-center gap-12 mb-12" style="background:var(--navy-50);padding:10px 12px;border-radius:10px">
          <img src="assets/logo-ppdi.png" alt="PPDI" width="40" height="40" style="object-fit:contain" />
          <div style="font-size:12.2px;color:var(--ink-2)">Masukkan <strong>Nomor Anggota</strong>, <strong>Kode Token</strong>, atau tempel tautan hasil pindai QR Code.</div>
        </div>
        <div class="flex gap-8 mb-12">
          <input id="verify-input" class="form-control mono" placeholder="Nomor anggota / kode QR..." value="${S.esc(prefill || "")}" />
          <button type="button" class="btn btn-primary" onclick="PPDIApp.runVerifyKTA()">Cek</button>
        </div>
        <div id="verify-result"></div>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Tutup</button>`,
      onOpen: () => { if (prefill) runVerifyKTA(); }
    });
  }

  function runVerifyKTA() {
    const raw = (document.getElementById("verify-input").value || "").trim();
    const out = document.getElementById("verify-result");
    if (!raw) { out.innerHTML = `<div class="callout warn">Masukkan nomor anggota atau kode QR.</div>`; return; }
    const decoded = (() => { try { return decodeURIComponent(raw); } catch (e) { return raw; } })();
    const m = S.getState().members.find((x) =>
      (x.memberNumber && (decoded.includes(x.memberNumber) || raw.includes(x.memberNumber))) ||
      (x.qrToken && (decoded.includes(x.qrToken) || raw.includes(x.qrToken)))
    );
    if (!m || m.status !== "active") {
      out.innerHTML = `<div class="callout danger"><strong>TIDAK VALID / TIDAK AKTIF</strong><br/>Nomor anggota atau token QR tidak ditemukan pada data anggota aktif.</div>`;
      return;
    }
    const age = S.calculateAge(m.birthDate);
    const ret = S.calculateRetirement60(m.birthDate);
    out.innerHTML = `<div class="callout success">
      <strong>✓ KTA TERVERIFIKASI ASLI &amp; AKTIF</strong>
      <div style="margin-top:8px;font-size:12.5px">
        <div><strong>Nama:</strong> ${S.esc(m.fullName)}</div>
        <div><strong>No. Anggota:</strong> <span class="mono">${S.esc(m.memberNumber)}</span></div>
        <div><strong>Jabatan:</strong> ${S.esc(m.position)}</div>
        <div><strong>Asal Desa:</strong> Desa ${S.esc(S.villageName(m.villageId))}</div>
        ${age ? `<div><strong>Umur:</strong> ${S.esc(age.label)}</div>` : ""}
        <div><strong>Batas Usia 60 Thn:</strong> ${ret ? `${S.esc(ret.dateStr)} (${S.esc(ret.remainingLabel)})` : S.formatDate(m.validUntil || "2029-12-31")}</div>
      </div>
    </div>`;
  }

  function handleIncomingDeepLink() {
    const hash = (location.hash || "").replace(/^#/, "");
    const search = (location.search || "").replace(/^\?/, "");
    const params = new URLSearchParams(hash || search);
    const ktaNum = params.get("kta");
    const ktaTok = params.get("t");
    const absenId = params.get("absen");
    const pageParam = params.get("page");

    if (pageParam && S.getCurrentUser()) { navigate(pageParam); return; }

    if (ktaNum || ktaTok) {
      const m = S.getState().members.find((x) =>
        (ktaNum && x.memberNumber === ktaNum) && (!ktaTok || x.qrToken === ktaTok)
      ) || S.getState().members.find((x) => ktaTok && x.qrToken === ktaTok);

      if (m && m.status === "active") {
        const age = S.calculateAge(m.birthDate);
        const ret = S.calculateRetirement60(m.birthDate);
        const photoHtml = m.photoDataUrl ? `<img src="${m.photoDataUrl}" alt="${S.esc(m.fullName)}" />` : S.esc(S.initials(m.fullName));
        UI.openModal({
          title: "Verifikasi KTA Digital PPDI",
          size: "sm",
          body: `
            <div class="text-center mb-12">
              <img src="assets/logo-ppdi.png" alt="Logo PPDI" width="56" height="56" style="object-fit:contain" />
              <div class="mt-8"><span class="badge badge-success">✓ KTA ASLI &amp; ANGGOTA AKTIF</span></div>
            </div>
            <div class="flex items-center gap-12 mb-12" style="background:var(--navy-50);padding:12px;border-radius:10px;border:1px solid var(--border)">
              <div class="avatar-circle avatar-lg">${photoHtml}</div>
              <div>
                <div class="fw-700" style="font-size:15px;color:var(--navy-900)">${S.esc(m.fullName)}</div>
                <div class="mono" style="font-size:11.5px;color:var(--gold-700);font-weight:700">${S.esc(m.memberNumber)}</div>
                <div class="text-muted" style="font-size:12px">${S.esc(m.position)} • Desa ${S.esc(S.villageName(m.villageId))}</div>
              </div>
            </div>
            <div class="grid-2" style="gap:8px;font-size:12.5px">
              <div style="background:var(--navy-50);padding:9px;border-radius:9px"><span class="text-muted" style="font-size:11px;display:block">Umur Saat Ini</span><strong>${age ? S.esc(age.label) : "—"}</strong></div>
              <div style="background:var(--navy-50);padding:9px;border-radius:9px"><span class="text-muted" style="font-size:11px;display:block">Batas Usia 60 Thn</span><strong>${ret ? S.esc(ret.dateStr) : "—"}</strong></div>
            </div>
            ${ret ? `<div class="mt-8 text-center">${ret.badgeHtml}</div>` : ""}`,
          footer: `<button class="btn btn-primary btn-block" onclick="PPDIUI.closeModal()">Tutup</button>`
        });
      } else if (global.PPDICloud && global.PPDICloud.isConfigured()) {
        UI.openModal({
          title: "Verifikasi KTA Digital PPDI",
          size: "sm",
          body: `<div class="callout">Memeriksa keaslian KTA di server PPDI...</div>`,
          footer: `<button class="btn btn-primary btn-block" onclick="PPDIUI.closeModal()">Tutup</button>`
        });
        global.PPDICloud.verifyKtaPublic(ktaNum, ktaTok).then((res) => {
          if (res && res.found) {
            const age = S.calculateAge(res.birthDate);
            const ret = S.calculateRetirement60(res.birthDate);
            document.getElementById("modal-body").innerHTML = `
              <div class="text-center mb-12">
                <img src="assets/logo-ppdi.png" alt="Logo PPDI" width="56" height="56" style="object-fit:contain" />
                <div class="mt-8"><span class="badge badge-success">✓ KTA ASLI &amp; ANGGOTA AKTIF</span></div>
              </div>
              <div style="background:var(--navy-50);padding:12px;border-radius:10px;border:1px solid var(--border);margin-bottom:10px">
                <div class="fw-700" style="font-size:15px;color:var(--navy-900)">${S.esc(res.fullName)}</div>
                <div class="mono" style="font-size:11.5px;color:var(--gold-700);font-weight:700">${S.esc(res.memberNumber)}</div>
                <div class="text-muted" style="font-size:12px">${S.esc(res.position)} • Desa ${S.esc(res.villageName)}</div>
              </div>
              <div class="grid-2" style="gap:8px;font-size:12.5px">
                <div style="background:var(--navy-50);padding:9px;border-radius:9px"><span class="text-muted" style="font-size:11px;display:block">Umur Saat Ini</span><strong>${age ? S.esc(age.label) : "—"}</strong></div>
                <div style="background:var(--navy-50);padding:9px;border-radius:9px"><span class="text-muted" style="font-size:11px;display:block">Batas Usia 60 Thn</span><strong>${ret ? S.esc(ret.dateStr) : "—"}</strong></div>
              </div>
              ${ret ? `<div class="mt-8 text-center">${ret.badgeHtml}</div>` : ""}`;
          } else {
            document.getElementById("modal-body").innerHTML = `<div class="callout danger"><strong>KTA TIDAK DITEMUKAN</strong><br/>Kode QR (<span class="mono">${S.esc(ktaNum || ktaTok)}</span>) tidak terdaftar pada server PPDI.</div>`;
          }
        });
      } else {
        UI.openModal({
          title: "Verifikasi KTA Digital PPDI",
          size: "sm",
          body: `<div class="callout danger"><strong>KTA TIDAK DITEMUKAN</strong><br/>Kode QR (<span class="mono">${S.esc(ktaNum || ktaTok)}</span>) tidak terdaftar pada data anggota aktif perangkat ini.</div>`,
          footer: `<button class="btn btn-primary btn-block" onclick="PPDIUI.closeModal()">Tutup</button>`
        });
      }
      return;
    }
    if (absenId && S.getCurrentUser()) {
      navigate("agenda");
      setTimeout(() => P.openAbsensiQR(absenId), 60);
    }
  }

  function handleGlobalSearch(q) {
    const box = document.getElementById("global-search-results");
    const term = q.trim().toLowerCase();
    if (term.length < 2) { box.classList.add("hidden"); return; }

    const results = [];
    S.getVisibleMembers().filter((m) =>
      m.fullName.toLowerCase().includes(term) ||
      (m.memberNumber || "").toLowerCase().includes(term) ||
      (m.position || "").toLowerCase().includes(term) ||
      S.villageName(m.villageId).toLowerCase().includes(term)
    ).slice(0, 5).forEach((m) => results.push({
      title: m.fullName, sub: `Anggota • Desa ${S.villageName(m.villageId)} • ${m.position}`,
      action: () => { navigate("anggota"); P.showMemberDetail(m.id); }
    }));
    const curU = S.getCurrentUser();
    S.getState().letters.filter((l) =>
      (!curU || curU.role !== "anggota" || l.type === "edaran" || l.type === "undangan") &&
      (l.subject.toLowerCase().includes(term) || l.number.toLowerCase().includes(term))
    ).slice(0, 3).forEach((l) => results.push({
      title: l.subject, sub: `Surat • ${l.number}`,
      action: () => { navigate("surat"); P.previewLetter(l.id); }
    }));
    S.getVisibleComplaints().filter((c) =>
      c.title.toLowerCase().includes(term) || c.ticketNumber.toLowerCase().includes(term)
    ).slice(0, 3).forEach((c) => results.push({
      title: c.title, sub: `Advokasi • ${c.ticketNumber}`,
      action: () => { navigate("advokasi"); P.showComplaintDetail(c.id); }
    }));

    box.innerHTML = results.length
      ? results.map((r, i) => `<button type="button" class="search-result-item" data-idx="${i}"><strong>${S.esc(r.title)}</strong><span>${S.esc(r.sub)}</span></button>`).join("")
      : `<div style="padding:12px;font-size:12px;color:var(--muted)">Tidak ditemukan hasil untuk "${S.esc(q)}".</div>`;
    box.classList.remove("hidden");
    box.querySelectorAll("[data-idx]").forEach((btn) => {
      btn.addEventListener("click", () => { box.classList.add("hidden"); results[Number(btn.dataset.idx)].action(); });
    });
  }

  function openMobileSidebar() {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-backdrop").classList.add("open");
  }
  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").classList.remove("open");
  }

  let deferredInstallPrompt = null;

  function triggerInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then((res) => {
        if (res && res.outcome === "accepted") UI.toast("Aplikasi berhasil dipasang.", "success");
        deferredInstallPrompt = null;
      });
      return;
    }
    const isStandalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    if (isStandalone) return UI.toast("Aplikasi sudah terpasang di perangkat ini.", "success");
    UI.openModal({
      title: "Pasang Aplikasi di HP & Laptop",
      size: "sm",
      body: `
        <div class="callout gold mb-12" style="font-size:12.5px">
          <strong>Android (Chrome):</strong> Ketuk menu <strong>⋮</strong> → <strong>Install aplikasi / Tambahkan ke layar utama</strong>.
        </div>
        <div class="callout mb-12" style="font-size:12.5px">
          <strong>iPhone / iPad (Safari):</strong> Ketuk tombol <strong>Bagikan</strong> → <strong>Tambah ke Layar Utama</strong>.
        </div>
        <div class="callout success mb-0" style="font-size:12.5px">
          <strong>Laptop (Chrome / Edge):</strong> Klik ikon <strong>Install</strong> di ujung kanan kolom alamat browser.
        </div>`,
      footer: `<button class="btn btn-primary btn-block" onclick="PPDIUI.closeModal()">Tutup</button>`
    });
  }

  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstallPrompt = e; });
  window.addEventListener("appinstalled", () => { deferredInstallPrompt = null; UI.toast("Aplikasi berhasil terpasang.", "success"); });

  function renderSyncPill(st) {
    const pill = document.getElementById("sync-status-pill");
    if (!pill || !st) return;
    pill.className = `sync-pill ${st.state || "idle"}`;
    const txt = pill.querySelector(".sync-text");
    if (txt) txt.textContent = st.message || "Sinkron";
    pill.title = `Status Cloud: ${st.message || "Siap"} (ketuk untuk sinkron ulang)`;
  }

  async function retrySync() {
    if (!global.PPDICloud || !global.PPDICloud.getSession()) return;
    await global.PPDICloud.flushSync(S);
    const r = await global.PPDICloud.pullAll(S, { force: true });
    if (r && r.ok) {
      UI.toast("Data sudah sinkron dengan server cloud.", "success");
      if (document.getElementById("modal-root").classList.contains("hidden")) rerender();
    } else if (r && r.offline) {
      UI.toast("Sedang offline — perubahan disimpan lokal sementara.", "warn");
    }
  }

  function init() {
    if (global.PPDICloud && global.PPDICloud.onSyncStatus) {
      global.PPDICloud.onSyncStatus(renderSyncPill);
    }
    window.addEventListener("pagehide", () => {
      if (global.PPDICloud && global.PPDICloud.flushSync && global.PPDICloud.getSession()) {
        global.PPDICloud.flushSync(S);
      }
    });
    document.getElementById("menu-toggle-btn").addEventListener("click", openMobileSidebar);
    document.getElementById("sidebar-close-btn").addEventListener("click", closeMobileSidebar);
    document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);
    document.getElementById("modal-close-btn").addEventListener("click", UI.closeModal);
    document.getElementById("modal-backdrop").addEventListener("click", UI.closeModal);
    document.getElementById("btn-notif").addEventListener("click", (e) => { e.stopPropagation(); toggleNotifDropdown(); });
    document.getElementById("btn-user-menu").addEventListener("click", (e) => { e.stopPropagation(); toggleUserDropdown(); });
    document.getElementById("btn-verify-kta").addEventListener("click", () => openVerifyModal());
    document.getElementById("global-search").addEventListener("input", (e) => handleGlobalSearch(e.target.value));

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".notif-wrap")) document.getElementById("notif-dropdown").classList.add("hidden");
      if (!e.target.closest(".user-menu-wrap")) document.getElementById("user-dropdown").classList.add("hidden");
      if (!e.target.closest(".search-wrap")) document.getElementById("global-search-results").classList.add("hidden");
      if (!e.target.closest(".theme-wrap")) {
        const dp = document.getElementById("dim-popover");
        if (dp) dp.classList.add("hidden");
      }
    });

    document.querySelectorAll("#theme-wrap [data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const mode = btn.dataset.setTheme;
        if (mode === "dim" && getTheme() === "dim") {
          const pop = document.getElementById("dim-popover");
          if (pop) pop.classList.toggle("hidden");
          return;
        }
        setTheme(mode, mode === "dim");
      });
    });
    const dimSlider = document.getElementById("dim-slider");
    if (dimSlider) dimSlider.addEventListener("input", (e) => setDimLevel(e.target.value));
    applyThemeUI();

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        UI.closeModal();
        closeMobileSidebar();
        document.getElementById("notif-dropdown").classList.add("hidden");
        document.getElementById("user-dropdown").classList.add("hidden");
        document.getElementById("global-search-results").classList.add("hidden");
        const dp = document.getElementById("dim-popover");
        if (dp) dp.classList.add("hidden");
      } else if (e.key === "/" && !["INPUT","TEXTAREA","SELECT"].includes((document.activeElement || {}).tagName)) {
        const gs = document.getElementById("global-search");
        if (gs && !document.getElementById("app-shell").classList.contains("hidden")) {
          e.preventDefault();
          gs.focus();
        }
      }
    });

    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").then((reg) => { if (reg && reg.update) reg.update().catch(() => {}); }).catch(() => {});
    }

    window.addEventListener("hashchange", handleIncomingDeepLink);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && global.PPDICloud && global.PPDICloud.getSession()) {
        global.PPDICloud.pullAll(S).then((r) => {
          if (r && r.authFailed) { S.logout(); renderLogin(); }
          else if (r && r.ok && !r.skipped && document.getElementById("modal-root").classList.contains("hidden")) rerender();
        });
      }
    });

    const cloudSess = global.PPDICloud && global.PPDICloud.getSession ? global.PPDICloud.getSession() : null;
    if (cloudSess && cloudSess.user) {
      S.setSessionUser(cloudSess.user, true);
      renderShell();
      global.PPDICloud.pullAll(S, { force: true }).then((r) => {
        if (r && r.authFailed) {
          S.logout();
          renderLogin();
          UI.toast("Sesi berakhir. Silakan masuk kembali.", "warn");
        } else if (r && r.ok) {
          document.getElementById("user-avatar").textContent = S.initials(r.user.name);
          document.getElementById("user-name").textContent = r.user.name;
          rerender();
        }
      });
    } else {
      renderLogin();
    }

    handleIncomingDeepLink();
  }

  global.PPDIApp = {
    init, logout, navigate, rerender, hardRefresh, retrySync,
    markRead, openNotif, openVerifyModal, runVerifyKTA, handleIncomingDeepLink,
    openOwnProfileModal, saveOwnProfile, triggerInstall,
    getTheme, getDimLevel, setTheme, setDimLevel, applyThemeUI
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
