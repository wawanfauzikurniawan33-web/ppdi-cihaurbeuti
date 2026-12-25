/* ============================================================================
   Bootstrap Aplikasi, Autentikasi 7 Peran RBAC, Grouped Sidebar,
   Mobile Bottom Nav Bar & Keyboard Shortcuts — PPDI PK Kec. Cihaurbeuti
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
    const labels = {
      light: "Mode Siang aktif (terang & jernih).",
      dim: "Mode Redup aktif (pelindung mata — cahaya biru & silau dikurangi).",
      dark: "Mode Malam aktif (gelap & nyaman untuk mata)."
    };
    UI.toast(labels[mode], "info");
  }

  function setDimLevel(val) {
    const d = Math.max(0, Math.min(50, parseInt(val, 10) || 0));
    localStorage.setItem(DIM_KEY, String(d));
    applyThemeUI();
  }

  // Sidebar menu tepat sesuai spesifikasi (Bagian 12), dikelompokkan rapi untuk UX
  const NAV_ITEMS = [
    { id: "dashboard",    group: "Utama",       label: "Dashboard",     subtitle: "Ringkasan statistik & notifikasi penting",      icon: S.icon("home") },
    { id: "anggota",      group: "Utama",       label: "Anggota",       subtitle: "Database anggota & KTA Digital QR Code",      icon: S.icon("users") },
    { id: "kepengurusan", group: "Organisasi",  label: "Kepengurusan",  subtitle: "Struktur pengurus PK, desa, SK & mutasi",     icon: S.icon("layers") },
    { id: "surat",        group: "Organisasi",  label: "Surat",         subtitle: "Administrasi surat, edaran & arsip digital",  icon: S.icon("file") },
    { id: "agenda",       group: "Organisasi",  label: "Agenda",        subtitle: "Kalender kegiatan, absensi QR & notulen",     icon: S.icon("calendar") },
    { id: "advokasi",     group: "Layanan",     label: "Advokasi",      subtitle: "Pengaduan, konsultasi hukum & tindak lanjut", icon: S.icon("shield") },
    { id: "keuangan",     group: "Layanan",     label: "Keuangan",      subtitle: "Iuran, kas, bukti transaksi & transparansi",  icon: S.icon("wallet") },
    { id: "pelatihan",    group: "Layanan",     label: "Pelatihan",     subtitle: "Materi regulasi desa, webinar & evaluasi SDM",icon: S.icon("award") },
    { id: "laporan",      group: "Sistem",      label: "Laporan",       subtitle: "Rekapitulasi & export Excel/CSV atau PDF",    icon: S.icon("trendUp") },
    { id: "pengaturan",   group: "Sistem",      label: "Pengaturan",    subtitle: "Regulasi, 11 desa, RBAC, audit & backup",     icon: S.icon("gear") }
  ];

  const ROLE_ICON = {
    super_admin:   "gear",
    ketua_pk:      "crown",
    sekretaris:    "file",
    bendahara:     "wallet",
    pengurus_desa: "building",
    anggota:       "user",
    auditor:       "eye"
  };

  function renderLogin() {
    const loginView = document.getElementById("login-view");
    const appShell = document.getElementById("app-shell");
    loginView.classList.remove("hidden");
    appShell.classList.add("hidden");

    const st = S.getState();
    loginView.innerHTML = `
      <section class="login-hero">
        <img src="assets/logo-ppdi.png" alt="" class="login-hero-watermark" />
        <div>
          <div class="login-brand">
            <div class="logo-seal logo-seal-lg">
              <img src="assets/logo-ppdi.png" alt="Logo Resmi PPDI" />
            </div>
            <div>
              <div class="hero-eyebrow">Sistem Informasi Digital • Est. 2006</div>
              <h1>PPDI PK Kecamatan Cihaurbeuti</h1>
              <div class="hero-org-full">Persatuan Perangkat Desa Indonesia — Kabupaten Ciamis, Jawa Barat</div>
            </div>
          </div>

          <div class="login-hero-copy">
            <p>Platform terpadu untuk pengelolaan keanggotaan, KTA Digital QR, kepengurusan, administrasi surat organisasi, agenda & absensi, layanan advokasi, transparansi keuangan, dan pengembangan kapasitas perangkat desa di <strong>11 desa</strong>.</p>
            <div class="hero-pillars">
              <div class="hero-pillar">
                <div class="hero-pillar-icon">${S.icon("building", 18)}</div>
                <div><strong>11 Desa Terintegrasi</strong><span>Cihaurbeuti s.d. Sumberjaya dalam satu basis data</span></div>
              </div>
              <div class="hero-pillar">
                <div class="hero-pillar-icon">${S.icon("qr", 18)}</div>
                <div><strong>KTA Digital QR Resmi</strong><span>Verifikasi keaslian & absensi kegiatan cepat</span></div>
              </div>
              <div class="hero-pillar">
                <div class="hero-pillar-icon">${S.icon("shield", 18)}</div>
                <div><strong>7 Peran RBAC Ketat</strong><span>Hak akses terkendali sesuai kewenangan AD/ART</span></div>
              </div>
              <div class="hero-pillar">
                <div class="hero-pillar-icon">${S.icon("lock", 18)}</div>
                <div><strong>Kepatuhan UU PDP</strong><span>Masking NIK, minimasi data & jejak audit</span></div>
              </div>
            </div>
          </div>
        </div>

        <div class="hero-footnote">
          <strong>Catatan Kelembagaan:</strong> PPDI merupakan organisasi profesi/kemasyarakatan perangkat desa, bukan lembaga pemerintahan desa. Administrasi internal organisasi dipisahkan dari administrasi resmi pemerintahan desa.<br/>
          Referensi regulasi: UU No. 6/2014 • UU No. 3/2024 • PP No. 16/2026 (diverifikasi saat implementasi) • AD/ART PPDI • UU No. 27/2022 (PDP).<br/>
          <span class="hero-copyright">&copy; 2026 Hak Cipta <strong>Wawan Fauzi Kurniawan, S.H.</strong> — Seluruh hak dilindungi.</span>
        </div>
      </section>

      <section class="login-panel">
        <div class="login-card">
          <div class="tricolor-rule"></div>
          <div class="login-card-inner">
            <div class="login-card-head">
              <div>
                <h2>Masuk ke Portal</h2>
                <p class="lead">Gunakan email atau pilih peran akses RBAC di bawah.</p>
              </div>
              <button type="button" class="btn btn-gold-outline btn-xs" onclick="PPDIApp.openVerifyModal()">
                ${S.icon("qr", 13)} <span>Cek KTA</span>
              </button>
            </div>
            <div class="login-theme-row">
              <span class="text-muted" style="font-size:11.5px;font-weight:600">Mode Tampilan:</span>
              <div class="theme-switcher" role="group" aria-label="Pilih mode tampilan">
                <button type="button" class="theme-btn" data-set-theme="light"><span>Siang</span></button>
                <button type="button" class="theme-btn" data-set-theme="dim"><span>Redup</span></button>
                <button type="button" class="theme-btn" data-set-theme="dark"><span>Malam</span></button>
              </div>
            </div>

            <form id="login-form" class="mb-16">
              <div class="form-group mb-12">
                <label class="form-label">Email Akun</label>
                <input id="login-email" type="email" class="form-control" value="admin@ppdi-cihaurbeuti.org" required />
              </div>
              <div class="form-group mb-12">
                <label class="form-label">Kata Sandi</label>
                <input id="login-pass" type="password" class="form-control" value="ppdi2026" required />
              </div>
              <button type="submit" class="btn btn-primary btn-block">Masuk ke Dashboard</button>
            </form>

            <div style="border-top:1px solid var(--border);padding-top:14px">
              <div class="flex justify-between items-center">
                <strong style="font-size:11px;letter-spacing:.06em;color:var(--navy-800);text-transform:uppercase">Akses Cepat (7 Peran RBAC)</strong>
                <span class="badge badge-gold">Siap Pakai</span>
              </div>
              <div class="demo-roles-grid">
                ${st.users.map((u) => `
                  <button type="button" class="demo-role-btn" onclick="PPDIApp.quickLogin('${u.id}')">
                    <span class="demo-role-icon">${S.icon(ROLE_ICON[u.role] || "user", 15)}</span>
                    <div style="min-width:0">
                      <strong>${S.esc(S.ROLE_LABELS[u.role])}</strong>
                      <span>${S.esc(u.name)}${u.villageId && u.role === "pengurus_desa" ? ` • ${S.esc(S.villageName(u.villageId))}` : ""}</span>
                    </div>
                  </button>`).join("")}
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    document.getElementById("login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value.trim().toLowerCase();
      const found = st.users.find((u) => u.email.toLowerCase() === email);
      if (!found) return UI.toast("Email tidak ditemukan pada akun demo.", "error");
      quickLogin(found.id);
    });
    loginView.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => setTheme(btn.dataset.setTheme, false));
    });
    applyThemeUI();
  }

  function quickLogin(userId) {
    if (!S.loginByUserId(userId)) return;
    currentPage = "dashboard";
    renderShell();
  }

  function logout() { S.logout(); renderLogin(); }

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
    navigate(currentPage);
  }

  function renderSidebar() {
    const nav = document.getElementById("sidebar-nav");
    const pendingMem = S.getVisibleMembers().filter((m) => m.status === "submitted_desa").length;
    const openCmp = S.getVisibleComplaints().filter((c) => c.status === "open").length;
    const allowedItems = NAV_ITEMS.filter((it) => S.can(it.id, "view"));

    let lastGroup = "";
    nav.innerHTML = allowedItems.map((it) => {
      const header = it.group !== lastGroup ? `<div class="nav-section-label">${it.group}</div>` : "";
      lastGroup = it.group;
      const badge = it.id === "anggota" && pendingMem > 0 ? pendingMem
        : it.id === "advokasi" && openCmp > 0 ? openCmp : 0;
      return `${header}<button type="button" class="nav-item ${currentPage === it.id ? "active" : ""}" data-nav="${it.id}">
        ${it.icon}
        <span>${it.label}</span>
        ${badge ? `<span class="nav-pill">${badge}</span>` : ""}
      </button>`;
    }).join("");

    nav.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => { closeMobileSidebar(); navigate(btn.dataset.nav); });
    });
  }

  function renderMobileBottomNav() {
    const box = document.getElementById("mobile-bottom-nav");
    if (!box) return;
    const items = [
      { id: "dashboard", label: "Home",     icon: S.icon("home") },
      { id: "anggota",   label: "Anggota",  icon: S.icon("users") },
      { id: "agenda",    label: "Agenda",   icon: S.icon("calendar") },
      { id: "advokasi",  label: "Advokasi", icon: S.icon("shield") }
    ];
    box.innerHTML = items.map((it) => `
      <button type="button" class="mbn-item ${currentPage === it.id ? "active" : ""}" data-mbn="${it.id}">
        ${it.icon}<span>${it.label}</span>
      </button>`).join("") +
      `<button type="button" class="mbn-item" id="mbn-more-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        <span>Menu</span>
      </button>`;
    box.querySelectorAll("[data-mbn]").forEach((b) => b.addEventListener("click", () => navigate(b.dataset.mbn)));
    document.getElementById("mbn-more-btn").addEventListener("click", openMobileSidebar);
  }

  function navigate(pageId) {
    if (!S.can(pageId, "view")) pageId = "dashboard";
    currentPage = pageId;
    const meta = NAV_ITEMS.find((x) => x.id === pageId) || NAV_ITEMS[0];
    document.getElementById("page-title").textContent = meta.label;
    document.getElementById("page-subtitle").textContent = meta.subtitle;

    renderSidebar();
    renderMobileBottomNav();
    updateNotifBadge();

    const content = document.getElementById("page-content");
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
    window.scrollTo({ top: 0, behavior: "instant" });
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
          const unread = !(n.readBy || []).includes(u.id);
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

  function toggleUserDropdown() {
    const dd = document.getElementById("user-dropdown");
    document.getElementById("notif-dropdown").classList.add("hidden");
    if (!dd.classList.contains("hidden")) { dd.classList.add("hidden"); return; }
    const u = S.getCurrentUser();
    const st = S.getState();
    dd.innerHTML = `
      <div class="dropdown-head" style="flex-direction:column;align-items:flex-start;gap:2px">
        <span>${S.esc(u.name)}</span>
        <small style="font-weight:500;color:var(--muted)">${S.esc(u.email)}</small>
      </div>
      <div style="padding:8px 15px 4px;font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em">Ganti Peran Akses (RBAC)</div>
      ${st.users.map((usr) => `<button type="button" class="dropdown-item" onclick="PPDIApp.switchRole('${usr.id}')">
        <span style="width:16px;color:var(--gold-600);font-weight:800">${usr.id === u.id ? "✓" : ""}</span>
        <span>${S.esc(S.ROLE_LABELS[usr.role])}</span>
      </button>`).join("")}
      <div class="dropdown-divider"></div>
      <button type="button" class="dropdown-item text-danger" onclick="PPDIApp.logout()">Keluar dari Akun</button>`;
    dd.classList.remove("hidden");
  }

  function switchRole(userId) {
    document.getElementById("user-dropdown").classList.add("hidden");
    quickLogin(userId);
    UI.toast(`Beralih ke peran ${S.ROLE_LABELS[S.getCurrentUser().role]}.`, "info");
  }

  function openVerifyModal(prefill) {
    const sample = S.getState().members.find((m) => m.status === "active");
    UI.openModal({
      title: "Verifikasi Keaslian KTA Digital QR",
      size: "sm",
      body: `
        <div class="flex items-center gap-12 mb-12" style="background:var(--navy-50);padding:10px 12px;border-radius:10px">
          <img src="assets/logo-ppdi.png" alt="PPDI" width="42" height="42" style="object-fit:contain" />
          <div style="font-size:12px;color:var(--ink-2)">Masukkan <strong>Nomor Anggota</strong>, <strong>Kode Token</strong>, atau tempel hasil pindai QR (contoh: <span class="mono fw-700">${S.esc(sample ? sample.memberNumber : "PPDI-CHB-01-2026-0001")}</span>).</div>
        </div>
        <div class="flex gap-8 mb-12">
          <input id="verify-input" class="form-control mono" placeholder="Nomor anggota atau payload QR..." value="${S.esc(prefill || "")}" />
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
      out.innerHTML = `<div class="callout danger"><strong>TIDAK VALID / TIDAK AKTIF</strong><br/>Nomor anggota atau token QR tidak ditemukan pada data anggota aktif PPDI PK Kecamatan Cihaurbeuti.</div>`;
      return;
    }
    const age = S.calculateAge(m.birthDate);
    const ret = S.calculateRetirement60(m.birthDate);
    out.innerHTML = `<div class="callout success">
      <strong>✓ KTA TERVERIFIKASI ASLI & AKTIF</strong>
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

  // Deep-link otomatis saat Barcode / QR Code dipindai kamera HP
  function handleIncomingDeepLink() {
    const hash = (location.hash || "").replace(/^#/, "");
    const search = (location.search || "").replace(/^\?/, "");
    const params = new URLSearchParams(hash || search);
    const ktaNum = params.get("kta");
    const ktaTok = params.get("t");
    const absenId = params.get("absen");
    const pageParam = params.get("page");

    if (pageParam && S.getCurrentUser()) {
      navigate(pageParam);
      return;
    }

    if (ktaNum || ktaTok) {
      const m = S.getState().members.find((x) =>
        (ktaNum && x.memberNumber === ktaNum) && (!ktaTok || x.qrToken === ktaTok)
      ) || S.getState().members.find((x) => ktaTok && x.qrToken === ktaTok);

      if (m && m.status === "active") {
        const age = S.calculateAge(m.birthDate);
        const ret = S.calculateRetirement60(m.birthDate);
        const photoHtml = m.photoDataUrl
          ? `<img src="${m.photoDataUrl}" alt="${S.esc(m.fullName)}" />`
          : S.esc(S.initials(m.fullName));
        UI.openModal({
          title: "Verifikasi Resmi KTA Digital PPDI",
          size: "sm",
          body: `
            <div class="text-center mb-12">
              <img src="assets/logo-ppdi.png" alt="Logo Resmi PPDI" width="60" height="60" style="object-fit:contain" />
              <div class="mt-8"><span class="badge badge-success" style="font-size:12px">✓ KTA ASLI &amp; ANGGOTA AKTIF</span></div>
            </div>
            <div class="flex items-center gap-12 mb-12" style="background:var(--navy-50);padding:12px;border-radius:12px;border:1px solid var(--border)">
              <div class="avatar-circle avatar-lg">${photoHtml}</div>
              <div>
                <div class="fw-700" style="font-size:15px;color:var(--navy-900)">${S.esc(m.fullName)}</div>
                <div class="mono" style="font-size:11.5px;color:var(--gold-700);font-weight:700">${S.esc(m.memberNumber)}</div>
                <div class="text-muted" style="font-size:12px">${S.esc(m.position)} • Desa ${S.esc(S.villageName(m.villageId))}</div>
              </div>
            </div>
            <div class="grid-2" style="gap:8px;font-size:12.5px">
              <div style="background:var(--navy-50);padding:9px;border-radius:9px"><span class="text-muted" style="font-size:11px;display:block">Umur Saat Ini</span><strong>${age ? S.esc(age.label) : "—"}</strong></div>
              <div style="background:var(--navy-50);padding:9px;border-radius:9px"><span class="text-muted" style="font-size:11px;display:block">Masa Jabatan s.d. 60 Thn</span><strong>${ret ? S.esc(ret.dateStr) : "—"}</strong></div>
            </div>
            ${ret ? `<div class="mt-8 text-center">${ret.badgeHtml}</div>` : ""}
            <p class="form-help text-center mt-12 mb-0">Data pribadi sensitif (NIK, HP, alamat) disembunyikan sesuai UU PDP No. 27/2022.</p>`,
          footer: `<button class="btn btn-primary btn-block" onclick="PPDIUI.closeModal()">Buka Aplikasi PPDI</button>`
        });
      } else {
        UI.openModal({
          title: "Verifikasi KTA Digital PPDI",
          size: "sm",
          body: `<div class="callout danger"><strong>KTA TIDAK DITEMUKAN / TIDAK AKTIF</strong><br/>Kode QR (<span class="mono">${S.esc(ktaNum || ktaTok)}</span>) tidak terdaftar pada data anggota aktif perangkat ini. Jika QR diterbitkan di perangkat lain, pastikan aplikasi sudah terhubung pada URL server/hosting bersama.</div>`,
          footer: `<button class="btn btn-primary btn-block" onclick="PPDIUI.closeModal()">Lanjut ke Aplikasi</button>`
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
      m.fullName.toLowerCase().includes(term) || (m.memberNumber || "").toLowerCase().includes(term)
    ).slice(0, 4).forEach((m) => results.push({
      title: m.fullName, sub: `Anggota • Desa ${S.villageName(m.villageId)} • ${m.position}`,
      action: () => { navigate("anggota"); P.showMemberDetail(m.id); }
    }));
    S.getState().letters.filter((l) =>
      l.subject.toLowerCase().includes(term) || l.number.toLowerCase().includes(term)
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
        if (res && res.outcome === "accepted") {
          UI.toast("Aplikasi PPDI PK Cihaurbeuti berhasil dipasang!", "success");
        }
        deferredInstallPrompt = null;
      });
      return;
    }
    const isStandalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    if (isStandalone) {
      return UI.toast("Aplikasi sudah terpasang dan sedang berjalan dalam mode aplikasi.", "success");
    }
    UI.openModal({
      title: "Pasang Seperti Aplikasi Android & Laptop",
      size: "sm",
      body: `
        <div class="text-center mb-12">
          <img src="assets/logo-ppdi.png" alt="Logo Resmi PPDI" width="60" height="60" style="object-fit:contain" />
          <div class="fw-700 mt-8" style="color:var(--navy-900)">PPDI PK Kecamatan Cihaurbeuti</div>
          <div class="form-help">Tanpa Android Studio &amp; bisa dipakai layar penuh</div>
        </div>
        <div class="callout gold mb-12" style="font-size:12.3px">
          <strong>Android (Chrome):</strong> Buka URL Cloudflare aplikasi → ketuk menu <strong>⋮</strong> → pilih <strong>Install aplikasi / Tambahkan ke layar utama</strong>.
        </div>
        <div class="callout mb-12" style="font-size:12.3px">
          <strong>iPhone / iPad (Safari):</strong> Ketuk ikon <strong>Bagikan</strong> → pilih <strong>Tambah ke Layar Utama</strong>.
        </div>
        <div class="callout success mb-12" style="font-size:12.3px">
          <strong>Laptop Windows:</strong> Buka URL Cloudflare di Chrome/Edge lalu klik ikon <strong>Install</strong> di ujung kanan address bar — atau jalankan file <code>Pasang di Laptop.bat</code> di folder aplikasi untuk ikon Desktop &amp; Start Menu.
        </div>
        <p class="form-help mb-0">Ingin file installer <strong>.APK Android</strong> tanpa Android Studio? Setelah online di Cloudflare, masukkan URL Anda ke <strong>pwabuilder.com</strong> (gratis) untuk mengunduh APK siap pasang.</p>`,
      footer: `<button class="btn btn-primary btn-block" onclick="PPDIUI.closeModal()">Mengerti</button>`
    });
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = document.getElementById("btn-install-app");
    if (btn) btn.classList.remove("hidden");
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    const btn = document.getElementById("btn-install-app");
    if (btn) btn.classList.add("hidden");
    UI.toast("Aplikasi berhasil terpasang di perangkat ini!", "success");
  });

  function init() {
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

    // Theme Switcher (Siang / Redup / Malam) + Slider Pelindung Mata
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

    // Keyboard shortcuts: Escape menutup modal/dropdown, '/' fokus ke pencarian cepat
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
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    window.addEventListener("hashchange", handleIncomingDeepLink);

    if (S.getCurrentUser()) renderShell();
    else renderLogin();

    handleIncomingDeepLink();
  }

  global.PPDIApp = {
    init, quickLogin, switchRole, logout, navigate, rerender,
    markRead, openNotif, openVerifyModal, runVerifyKTA, handleIncomingDeepLink, triggerInstall,
    getTheme, getDimLevel, setTheme, setDimLevel, applyThemeUI
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
