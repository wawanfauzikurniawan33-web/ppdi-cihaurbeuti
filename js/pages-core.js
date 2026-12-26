/* ============================================================================
   Modul Inti: Dashboard Pengurus, Database Anggota & KTA QR, Kepengurusan
   ============================================================================ */
(function (global) {
  "use strict";

  const S = global.PPDIStore;
  const UI = global.PPDIUI;
  const C = global.PPDICharts;

  const memberFilter = { search: "", villageId: "", status: "", unmaskNik: false };
  let memberView = "desa"; // "desa" (11 folder terpisah) | "semua"
  let selectedVillageId = null;
  let boardTab = "kecamatan";

  // --------------------------------------------------------------------------
  // 1. DASHBOARD
  // --------------------------------------------------------------------------
  function renderDashboard(el) {
    const st = S.getState();
    const u = S.getCurrentUser();
    const visibleMembers = S.getVisibleMembers();
    const activeMembers = visibleMembers.filter((m) => m.status === "active");
    const pendingVerify = visibleMembers.filter((m) => m.status === "submitted_desa" || m.status === "verified_pk").length;
    const revisionCount = visibleMembers.filter((m) => m.status === "revision").length;
    const visComplaints = S.getVisibleComplaints();
    const openComplaints = visComplaints.filter((c) => c.status !== "closed" && c.status !== "rejected").length;
    const fin = S.getFinanceSummary();
    const upcomingEvents = st.events.filter((e) => e.status === "terjadwal").sort((a, b) => a.date.localeCompare(b.date));
    const myMember = u.memberId ? S.memberById(u.memberId) : null;

    // Personal view for Anggota PPDI (UU PDP — hanya data pribadi, KTA, edaran/undangan, agenda, pengaduan sendiri)
    if (u.role === "anggota") {
      const myAge = myMember ? S.calculateAge(myMember.birthDate) : null;
      const myRet = myMember ? S.calculateRetirement60(myMember.birthDate) : null;
      const myLetters = st.letters
        .filter((l) => l.type === "edaran" || l.type === "undangan")
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
        .slice(0, 4);
      const myKtaUrl = myMember && myMember.status === "active" ? S.buildKtaUrl(myMember) : "";

      el.innerHTML = `
        <div class="hero-banner">
          <div class="hero-banner-main">
            <div class="logo-seal logo-seal-hero"><img src="assets/logo-ppdi.png" alt="Logo Resmi PPDI" /></div>
            <div>
              <div style="font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--gold-400);text-transform:uppercase;margin-bottom:2px">Portal Mandiri Anggota PPDI</div>
              <h2>Selamat Datang, ${S.esc(u.name)}</h2>
              <p>${myMember ? `${S.esc(myMember.position)} • Desa ${S.esc(S.villageName(myMember.villageId))}${myAge ? ` • Umur ${S.esc(myAge.label)}` : ""}` : `Anggota ${S.esc(st.organization.name)} — akses profil, KTA QR, edaran, agenda, dan pengaduan pribadi.`}</p>
            </div>
          </div>
          <div class="hero-banner-actions">
            ${myMember && myMember.status === "active" ? `<button class="btn btn-gold" onclick="PPDIPages.showKTA('${myMember.id}')">Lihat KTA Digital</button>` : ""}
            <button class="btn btn-glass" onclick="PPDIApp.navigate('advokasi')">Ajukan Pengaduan</button>
          </div>
        </div>
        <div class="callout mb-16" style="font-size:12.4px">
          <strong>Hak Akses Anggota (UU PDP No. 27/2022 &amp; AD/ART PPDI):</strong> Anda hanya dapat melihat profil, KTA, status iuran, dan pengaduan milik Anda sendiri, serta surat edaran/undangan, agenda, dan informasi publik organisasi.
        </div>
        <div class="grid-4 mb-16">
          <div class="stat-card gold">
            <div>
              <div class="stat-label">Status Keanggotaan</div>
              <div class="stat-value" style="font-size:18px">${myMember ? S.statusBadge(myMember.status) : "—"}</div>
              <div class="stat-meta mono">${myMember && myMember.memberNumber ? S.esc(myMember.memberNumber) : "Belum terbit"}</div>
            </div>
            <div class="stat-icon">${S.icon("card")}</div>
          </div>
          <div class="stat-card ${myRet && myRet.isNear ? "danger" : "success"}">
            <div>
              <div class="stat-label">Masa Jabatan (60 Thn)</div>
              <div class="stat-value" style="font-size:18px">${myRet ? S.esc(myRet.remainingLabel) : "—"}</div>
              <div class="stat-meta">${myRet ? `Batas: ${S.esc(myRet.dateStr)}` : "Isi tanggal lahir"}</div>
            </div>
            <div class="stat-icon">${S.icon("clock")}</div>
          </div>
          <div class="stat-card">
            <div>
              <div class="stat-label">Pengaduan Saya</div>
              <div class="stat-value">${visComplaints.length}</div>
              <div class="stat-meta">${openComplaints} sedang diproses</div>
            </div>
            <div class="stat-icon">${S.icon("shield")}</div>
          </div>
          <div class="stat-card success">
            <div>
              <div class="stat-label">Agenda Mendatang</div>
              <div class="stat-value">${upcomingEvents.length}</div>
              <div class="stat-meta">${upcomingEvents[0] ? S.formatDate(upcomingEvents[0].date) : "Tidak ada jadwal"}</div>
            </div>
            <div class="stat-icon">${S.icon("calendar")}</div>
          </div>
        </div>
        ${myMember && myMember.status === "active" ? `
          <div class="card mb-16">
            <div class="card-header">
              <div><h3 class="card-title">KTA Digital QR Saya</h3><p class="card-subtitle">Tunjukkan QR Code untuk absensi kegiatan &amp; verifikasi keanggotaan resmi.</p></div>
              <div class="flex gap-8 flex-wrap">
                <button class="btn btn-outline btn-sm" data-url="${S.esc(myKtaUrl)}" onclick="PPDIStore.copyText(this.dataset.url, 'Link QR KTA disalin!')">Salin Link QR</button>
                <button class="btn btn-primary btn-sm" onclick="PPDIPages.printKTA('${myMember.id}')">Cetak / Simpan PDF</button>
              </div>
            </div>
            <div class="card-body">${S.renderKTACardPair(myMember)}</div>
          </div>` : ""}
        <div class="grid-2 mb-16">
          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">Surat Edaran &amp; Undangan Terbaru</h3><p class="card-subtitle">Surat resmi organisasi untuk seluruh anggota</p></div>
              <button class="btn btn-ghost btn-sm" onclick="PPDIApp.navigate('surat')">Lihat Semua</button>
            </div>
            <div class="card-body">
              ${myLetters.length ? myLetters.map((l) => `
                <div class="flex justify-between items-center gap-8" style="padding:9px 0;border-bottom:1px solid var(--border)">
                  <div>
                    <span class="badge ${l.type === "edaran" ? "badge-gold" : "badge-info"}">${l.type === "edaran" ? "Edaran" : "Undangan"}</span>
                    <strong style="display:block;margin-top:3px;font-size:13px">${S.esc(l.subject)}</strong>
                    <div class="text-muted mono" style="font-size:11px">${S.esc(l.number)} • ${S.formatDate(l.date)}</div>
                  </div>
                  <button class="btn btn-outline btn-xs" onclick="PPDIPages.previewLetter('${l.id}')">Buka</button>
                </div>`).join("") : `<div class="empty-state" style="padding:18px">Belum ada surat edaran atau undangan.</div>`}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3 class="card-title">Agenda Kegiatan Terdekat</h3><button class="btn btn-ghost btn-sm" onclick="PPDIApp.navigate('agenda')">Lihat Semua</button></div>
            <div class="card-body">
              ${upcomingEvents.length ? upcomingEvents.map((e) => `
                <div class="flex justify-between items-center gap-8" style="padding:9px 0;border-bottom:1px solid var(--border)">
                  <div><strong>${S.esc(e.title)}</strong><div class="text-muted" style="font-size:12px">${S.formatDate(e.date)} • ${S.esc(e.time)} WIB • ${S.esc(e.location)}</div></div>
                  <button class="btn btn-gold-outline btn-xs" onclick="PPDIApp.navigate('agenda')">Detail</button>
                </div>`).join("") : `<div class="empty-state" style="padding:18px">Tidak ada agenda mendatang.</div>`}
            </div>
          </div>
        </div>
        ${renderAnnouncementCard(st.announcements.slice(0, 4))}`;
      return;
    }

    // Executive / Management Dashboard
    const byVillage = st.villages.map((v, idx) => ({
      label: v.name,
      value: st.members.filter((m) => m.villageId === v.id && m.status === "active").length,
      colorPair: C.VILLAGE_COLORS[idx % C.VILLAGE_COLORS.length]
    }));
    const scopedVillages = u.role === "pengurus_desa"
      ? byVillage.filter((_, idx) => st.villages[idx].id === u.villageId)
      : byVillage;

    const groupColors = ["#0B2354", "#C99714", "#0E7444", "#A61C24"];
    const groupCounts = {
      "Sekretariat": activeMembers.filter((m) => m.positionGroup === "sekretariat").length,
      "Pelaksana Teknis": activeMembers.filter((m) => m.positionGroup === "pelaksana_teknis").length,
      "Kewilayahan (Kadus)": activeMembers.filter((m) => m.positionGroup === "kewilayahan").length,
      "Staf / Lainnya": activeMembers.filter((m) => !["sekretariat","pelaksana_teknis","kewilayahan"].includes(m.positionGroup)).length
    };
    const donutData = Object.entries(groupCounts)
      .filter(([, v]) => v > 0)
      .map(([label, value], i) => ({ label, value, color: groupColors[i % groupColors.length] }));

    const myNotifs = S.getMyNotifications().slice(0, 4);
    const lettersPendingSign = st.letters.filter((l) => l.status === "menunggu_ttd").length;
    const roleEyebrow = u.role === "ketua_pk" ? "Panel Pimpinan — Ketua PPDI PK"
      : u.role === "sekretaris" ? "Panel Administrasi — Sekretaris PK"
      : u.role === "pengurus_desa" ? `Panel Pengurus Desa ${S.esc(S.villageName(u.villageId))}`
      : u.role === "bendahara" ? "Panel Keuangan — Bendahara PK"
      : u.role === "auditor" ? "Panel Pengawasan — Auditor / Reviewer"
      : "Panel Super Admin";
    const heroHeading = u.role === "ketua_pk" ? `Selamat Datang, ${S.esc(u.name)}`
      : u.role === "sekretaris" ? `Sekretariat ${S.esc(st.organization.name)}`
      : u.role === "pengurus_desa" ? `PPDI Desa ${S.esc(S.villageName(u.villageId))}`
      : "PPDI PK Kecamatan Cihaurbeuti";
    const heroDesc = u.role === "ketua_pk"
      ? "Pengawasan keanggotaan, persetujuan surat organisasi, arahan advokasi, dan laporan pertanggungjawaban."
      : u.role === "sekretaris"
      ? "Administrasi anggota & verifikasi KTA QR, tata naskah persuratan, agenda kegiatan, dan pengarsipan dokumen."
      : "Ringkasan keanggotaan, administrasi surat, kegiatan, pengaduan, dan keuangan organisasi.";

    el.innerHTML = `
      <div class="hero-banner">
        <div class="hero-banner-main">
          <div class="logo-seal logo-seal-hero"><img src="assets/logo-ppdi.png" alt="Logo Resmi PPDI" /></div>
          <div>
            <div style="font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--gold-400);text-transform:uppercase;margin-bottom:2px">${roleEyebrow}</div>
            <h2>${heroHeading}</h2>
            <p>${heroDesc}</p>
          </div>
        </div>
        <div class="hero-banner-actions">
          ${u.role === "ketua_pk" ? `<button class="btn btn-gold" onclick="PPDIApp.navigate('surat')">Tinjau Surat (${lettersPendingSign})</button>` : ""}
          ${u.role === "sekretaris" ? `<button class="btn btn-gold" onclick="PPDIApp.navigate('anggota'); setTimeout(()=>PPDIPages.openMemberForm(),40)">+ Registrasi Anggota</button><button class="btn btn-glass" onclick="PPDIApp.navigate('surat'); setTimeout(()=>PPDIPages.openLetterForm(),40)">+ Buat Surat</button>` : ""}
          ${u.role !== "ketua_pk" && u.role !== "sekretaris" && S.can("anggota", "create") ? `<button class="btn btn-gold" onclick="PPDIApp.navigate('anggota'); setTimeout(()=>PPDIPages.openMemberForm(),40)">+ Registrasi Anggota</button>` : ""}
          ${S.can("laporan", "view") ? `<button class="btn btn-glass" onclick="PPDIApp.navigate('laporan')">Pusat Laporan</button>` : ""}
        </div>
      </div>

      ${u.role === "ketua_pk" ? `
        <div class="card mb-16" style="border-left:4px solid var(--gold-500)">
          <div class="card-header">
            <div><h3 class="card-title">Ringkasan Kewenangan &amp; Persetujuan Ketua PK</h3><p class="card-subtitle">Tindak lanjut keputusan organisasi sesuai AD/ART PPDI</p></div>
            <span class="badge badge-gold">Ketua PPDI PK</span>
          </div>
          <div class="card-body">
            <div class="grid-3" style="gap:12px">
              <div style="background:var(--navy-50);padding:12px;border-radius:10px;border:1px solid var(--border)">
                <div class="text-muted" style="font-size:11.5px;font-weight:700">SURAT MENUNGGU TTD</div>
                <div class="fw-700" style="font-size:22px;color:var(--navy-900);margin:3px 0">${lettersPendingSign}</div>
                <button class="btn btn-outline btn-xs" onclick="PPDIApp.navigate('surat')">Setujui Surat →</button>
              </div>
              <div style="background:var(--navy-50);padding:12px;border-radius:10px;border:1px solid var(--border)">
                <div class="text-muted" style="font-size:11.5px;font-weight:700">VERIFIKASI ANGGOTA PK</div>
                <div class="fw-700" style="font-size:22px;color:var(--navy-900);margin:3px 0">${pendingVerify}</div>
                <button class="btn btn-outline btn-xs" onclick="PPDIApp.navigate('anggota')">Tinjau Berkas →</button>
              </div>
              <div style="background:var(--navy-50);padding:12px;border-radius:10px;border:1px solid var(--border)">
                <div class="text-muted" style="font-size:11.5px;font-weight:700">PENGADUAN AKTIF</div>
                <div class="fw-700" style="font-size:22px;color:var(--navy-900);margin:3px 0">${openComplaints}</div>
                <button class="btn btn-outline btn-xs" onclick="PPDIApp.navigate('advokasi')">Pantau Advokasi →</button>
              </div>
            </div>
          </div>
        </div>` : ""}

      ${u.role === "sekretaris" ? `
        <div class="card mb-16" style="border-left:4px solid var(--navy-700)">
          <div class="card-header">
            <div><h3 class="card-title">Tugas Administrasi Sekretaris PK</h3><p class="card-subtitle">Fokus pengelolaan anggota, persuratan, agenda, dan arsip (keuangan bersifat baca-saja)</p></div>
            <span class="badge badge-navy">Sekretaris</span>
          </div>
          <div class="card-body">
            <div class="grid-3" style="gap:12px">
              <div style="background:var(--navy-50);padding:12px;border-radius:10px;border:1px solid var(--border)">
                <div class="text-muted" style="font-size:11.5px;font-weight:700">BERKAS VERIFIKASI / REVISI</div>
                <div class="fw-700" style="font-size:22px;color:var(--navy-900);margin:3px 0">${pendingVerify + revisionCount}</div>
                <button class="btn btn-outline btn-xs" onclick="PPDIApp.navigate('anggota')">Proses Berkas →</button>
              </div>
              <div style="background:var(--navy-50);padding:12px;border-radius:10px;border:1px solid var(--border)">
                <div class="text-muted" style="font-size:11.5px;font-weight:700">SURAT TUNGGU TTD KETUA</div>
                <div class="fw-700" style="font-size:22px;color:var(--navy-900);margin:3px 0">${lettersPendingSign}</div>
                <button class="btn btn-outline btn-xs" onclick="PPDIApp.navigate('surat')">Kelola Surat →</button>
              </div>
              <div style="background:var(--navy-50);padding:12px;border-radius:10px;border:1px solid var(--border)">
                <div class="text-muted" style="font-size:11.5px;font-weight:700">AGENDA TERJADWAL</div>
                <div class="fw-700" style="font-size:22px;color:var(--navy-900);margin:3px 0">${upcomingEvents.length}</div>
                <button class="btn btn-outline btn-xs" onclick="PPDIApp.navigate('agenda')">Atur Agenda →</button>
              </div>
            </div>
          </div>
        </div>` : ""}

      ${u.role === "auditor" ? `<div class="callout warn mb-16"><strong>Mode Auditor / Reviewer (Baca Saja):</strong> Anda dapat meninjau laporan, dokumen arsip, kepengurusan, keuangan, serta jejak audit tanpa hak mengubah data.</div>` : ""}

      ${(() => {
        const nearing = activeMembers
          .map((m) => ({ m, r: S.calculateRetirement60(m.birthDate) }))
          .filter((x) => x.r && x.r.isNear);
        return nearing.length
          ? `<div class="callout warn mb-16"><strong>Peringatan Batas Masa Jabatan (60 Tahun):</strong> Ada <strong>${nearing.length} anggota aktif</strong> mendekati atau telah mencapai usia 60 tahun (${nearing.slice(0, 3).map((x) => `${S.esc(x.m.fullName)} — ${S.esc(x.r.remainingLabel)}`).join(", ")}). <button class="btn btn-gold-outline btn-xs" style="margin-left:8px" onclick="PPDIApp.navigate('anggota')">Lihat Daftar</button></div>`
          : "";
      })()}

      <div class="grid-4 mb-16">
        <div class="stat-card">
          <div>
            <div class="stat-label">${u.role === "pengurus_desa" ? "Anggota Aktif Desa" : "Anggota Aktif"}</div>
            <div class="stat-value">${activeMembers.length}</div>
            <div class="stat-meta">dari ${visibleMembers.length} total data terdaftar</div>
          </div>
          <div class="stat-icon">${S.icon("users")}</div>
        </div>
        <div class="stat-card gold">
          <div>
            <div class="stat-label">${u.role === "pengurus_desa" ? "Perlu Tindak Lanjut" : "Cakupan Desa"}</div>
            <div class="stat-value">${u.role === "pengurus_desa" ? (pendingVerify + revisionCount) : st.villages.length}</div>
            <div class="stat-meta">${u.role === "pengurus_desa" ? `${pendingVerify} tunggu PK • ${revisionCount} revisi` : `${pendingVerify} berkas tunggu verifikasi PK`}</div>
          </div>
          <div class="stat-icon">${S.icon("building")}</div>
        </div>
        <div class="stat-card danger">
          <div>
            <div class="stat-label">Advokasi / Pengaduan Aktif</div>
            <div class="stat-value">${openComplaints}</div>
            <div class="stat-meta">${visComplaints.length} total tiket tercatat</div>
          </div>
          <div class="stat-icon">${S.icon("shield")}</div>
        </div>
        <div class="stat-card success">
          <div>
            <div class="stat-label">Saldo Kas Organisasi</div>
            <div class="stat-value" style="font-size:21px">${S.formatRupiah(fin.balance)}</div>
            <div class="stat-meta">Masuk ${S.formatRupiah(fin.income)} • Keluar ${S.formatRupiah(fin.expense)}</div>
          </div>
          <div class="stat-icon">${S.icon("wallet")}</div>
        </div>
      </div>

      <div class="grid-2-1 mb-16">
        <div class="card chart-card">
          <div class="card-header">
            <div class="card-head-with-icon">
              <span class="card-head-icon">${S.icon("building", 18)}</span>
              <div><h3 class="card-title">Distribusi Anggota Aktif per Desa</h3><p class="card-subtitle">Kecamatan Cihaurbeuti, Kabupaten Ciamis</p></div>
            </div>
            <span class="badge badge-gold">${u.role === "pengurus_desa" ? S.esc(S.villageName(u.villageId)) : `${st.villages.length} Desa`}</span>
          </div>
          <div class="card-body chart-card-body">
            <div class="chart-box chart-foreground">${C.renderBarChart(scopedVillages, { unit: " anggota", showChips: u.role !== "pengurus_desa" })}</div>
          </div>
        </div>
        <div class="card chart-card">
          <div class="card-header">
            <div class="card-head-with-icon">
              <span class="card-head-icon gold">${S.icon("award", 18)}</span>
              <div><h3 class="card-title">Statistik Unsur Jabatan</h3><p class="card-subtitle">Berdasarkan data anggota aktif</p></div>
            </div>
            <span class="badge badge-navy">${activeMembers.length} Aktif</span>
          </div>
          <div class="card-body chart-card-body">
            <div class="chart-box chart-foreground">${C.renderDonutChart(donutData, { centerLabel: "Aktif" })}</div>
          </div>
        </div>
      </div>

      <div class="grid-2 mb-16">
        ${renderAnnouncementCard(st.announcements.slice(0, 4))}
        <div class="card">
          <div class="card-header">
            <div><h3 class="card-title">Notifikasi Penting & Agenda</h3><p class="card-subtitle">Tindak lanjut terbaru yang memerlukan perhatian</p></div>
            <button class="btn btn-ghost btn-sm" onclick="PPDIApp.navigate('agenda')">Agenda →</button>
          </div>
          <div class="card-body">
            ${myNotifs.length ? myNotifs.map((n) => `
              <div style="padding:8px 0;border-bottom:1px solid var(--border)">
                <div class="flex justify-between gap-8"><strong>${S.esc(n.title)}</strong><small class="text-muted">${S.formatDate(n.createdAt)}</small></div>
                <div style="font-size:12.5px;color:var(--ink-2)">${S.esc(n.message)}</div>
              </div>`).join("") : `<div class="text-muted">Tidak ada notifikasi baru.</div>`}
            <div class="mt-12">
              <div class="fw-700" style="font-size:12px;color:var(--navy-900);margin-bottom:6px">Agenda Mendatang:</div>
              ${upcomingEvents.slice(0, 2).map((e) => `
                <div class="flex justify-between items-center gap-8" style="background:var(--navy-50);padding:8px 10px;border-radius:8px;margin-bottom:6px">
                  <div style="font-size:12.5px"><strong>${S.esc(e.title)}</strong><div class="text-muted" style="font-size:11.5px">${S.formatDate(e.date)} • ${S.esc(e.time)} WIB</div></div>
                  <span class="badge badge-navy">${S.esc(e.category)}</span>
                </div>`).join("") || `<div class="text-muted" style="font-size:12px">Belum ada agenda terjadwal.</div>`}
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Antrian Validasi & Rekap Aktivitas Terbaru</h3><p class="card-subtitle">Alur verifikasi registrasi anggota dan status surat terakhir</p></div>
          <button class="btn btn-primary btn-sm" onclick="PPDIApp.navigate('anggota')">Kelola Anggota</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Nama Anggota</th><th>Asal Desa</th><th>Jabatan</th><th>Status</th><th>Aksi Cepat</th></tr></thead>
            <tbody>
              ${visibleMembers.filter((m) => m.status !== "active").slice(0, 5).map((m) => `
                <tr>
                  <td><strong>${S.esc(m.fullName)}</strong></td>
                  <td>Desa ${S.esc(S.villageName(m.villageId))}</td>
                  <td>${S.esc(m.position)}</td>
                  <td>${S.statusBadge(m.status)}</td>
                  <td><button class="btn btn-outline btn-xs" onclick="PPDIPages.showMemberDetail('${m.id}')">Tinjau</button></td>
                </tr>`).join("") || `<tr><td colspan="5" class="text-center text-muted" style="padding:18px">${visibleMembers.length === 0 ? "Belum ada data anggota terdaftar." : "Semua berkas anggota sudah aktif & terverifikasi."}</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAnnouncementCard(list) {
    return `<div class="card">
      <div class="card-header">
        <div><h3 class="card-title">Informasi & Pengumuman</h3><p class="card-subtitle">Berita PPDI, edaran, dan informasi regulasi desa</p></div>
        ${S.can("informasi", "manage") ? `<button class="btn btn-gold-outline btn-xs" onclick="PPDIPages.openAnnouncementForm()">+ Pengumuman</button>` : ""}
      </div>
      <div class="card-body">
        ${list.length ? list.map((a) => `
          <div style="padding:9px 0;border-bottom:1px solid var(--border)">
            <div class="flex items-center gap-8 mb-8" style="margin-bottom:4px">
              <span class="badge ${a.category === "regulasi" ? "badge-gold" : a.category === "rapat" ? "badge-info" : "badge-navy"}">${S.esc(a.category.toUpperCase())}</span>
              ${a.pinned ? `<span class="badge badge-warn">Disematkan</span>` : ""}
              <small class="text-muted" style="margin-left:auto">${S.formatDate(a.date)}</small>
            </div>
            <strong style="font-size:13px;color:var(--navy-900)">${S.esc(a.title)}</strong>
            <p style="margin:3px 0 0;font-size:12.2px;color:var(--ink-2)">${S.esc(a.content)}</p>
          </div>`).join("") : `<div class="empty-state" style="padding:22px 12px"><strong>Belum ada pengumuman.</strong>Pengumuman, berita PPDI, dan info regulasi akan tampil di sini.</div>`}
      </div>
    </div>`;
  }

  // --------------------------------------------------------------------------
  // 2. DATABASE ANGGOTA & KTA DIGITAL (TERPISAH PER DESA + UMUR & MASA 60 THN)
  // --------------------------------------------------------------------------
  function setMemberView(view, vId) {
    memberView = view;
    selectedVillageId = vId || null;
    memberFilter.villageId = vId || "";
    memberFilter.search = "";
    memberFilter.status = "";
    PPDIApp.rerender();
  }

  function renderAnggota(el) {
    const st = S.getState();
    const u = S.getCurrentUser();
    const allVis = S.getVisibleMembers();
    const isScopedDesa = u.role === "pengurus_desa";
    const isSingleAnggota = u.role === "anggota";

    // Tampilan khusus Anggota PPDI: hanya Profil Pribadi, Masa Jabatan 60 Thn & KTA Digital (patuh UU PDP)
    if (isSingleAnggota) {
      const m = allVis[0] || null;
      if (!m) {
        el.innerHTML = `<div class="card"><div class="card-body"><div class="empty-state"><strong>Profil anggota belum tertaut.</strong>Hubungi Super Admin atau Sekretaris PK untuk menautkan akun Anda dengan data keanggotaan PPDI.</div></div></div>`;
        return;
      }
      const age = S.calculateAge(m.birthDate);
      const ret = S.calculateRetirement60(m.birthDate);
      const ten = S.calculateTenure(m.joinDate);
      const ktaUrl = m.status === "active" ? S.buildKtaUrl(m) : "";
      el.innerHTML = `
        <div class="card mb-16">
          <div class="card-header">
            <div class="flex items-center gap-12">
              <span class="avatar-circle avatar-lg">${m.photoDataUrl ? `<img src="${m.photoDataUrl}" alt=""/>` : S.esc(S.initials(m.fullName))}</span>
              <div>
                <h3 class="card-title">${S.esc(m.fullName)}</h3>
                <p class="card-subtitle">${S.esc(m.position)} • Desa ${S.esc(S.villageName(m.villageId))}</p>
                <div class="flex flex-wrap gap-8 mt-8">${S.statusBadge(m.status)}${m.memberNumber ? `<span class="badge badge-navy mono">${S.esc(m.memberNumber)}</span>` : ""}</div>
              </div>
            </div>
            ${m.status === "active" ? `<div class="flex gap-8 flex-wrap">
              <button class="btn btn-outline btn-sm" data-url="${S.esc(ktaUrl)}" onclick="PPDIStore.copyText(this.dataset.url, 'Link QR KTA disalin!')">Salin Link QR</button>
              <button class="btn btn-primary btn-sm" onclick="PPDIPages.printKTA('${m.id}')">Cetak KTA PDF</button>
            </div>` : ""}
          </div>
          <div class="card-body">
            <div class="tenure-summary-card mb-16">
              <div class="grid-4" style="gap:10px">
                <div><div class="ts-label">Umur Saat Ini</div><div class="ts-val">${age ? S.esc(age.label) : "—"}</div></div>
                <div><div class="ts-label">Lama Menjabat</div><div class="ts-val">${ten ? S.esc(ten.label) : "—"}</div></div>
                <div><div class="ts-label">Batas Usia 60 Thn</div><div class="ts-val">${ret ? S.esc(ret.dateStr) : "—"}</div></div>
                <div><div class="ts-label">Sisa Masa Jabatan</div><div class="ts-val">${ret ? ret.badgeHtml : "—"}</div></div>
              </div>
              ${ret ? `<div class="progress-track mt-12"><div class="progress-fill" style="width:${ret.pct}%"></div></div>` : ""}
            </div>
            <div class="grid-2" style="font-size:13px">
              <div>
                <p><strong>NIK (Termasking UU PDP):</strong> <span class="mono">${S.esc(S.maskNik(m.nik, false))}</span></p>
                <p><strong>Tempat, Tgl Lahir:</strong> ${S.esc(m.birthPlace || "—")}, ${S.formatDate(m.birthDate)}</p>
                <p><strong>Pendidikan:</strong> ${S.esc(m.education || "—")}</p>
              </div>
              <div>
                <p><strong>SK Pengangkatan:</strong> ${S.esc(m.skNumber || "—")}</p>
                <p><strong>Mulai Menjabat:</strong> ${S.formatDate(m.joinDate)}</p>
                <p><strong>No. HP / WA:</strong> ${S.esc(m.phone || "—")}</p>
              </div>
            </div>
            <div class="callout mt-12" style="font-size:12px">Jika ada kesalahan data keanggotaan (jabatan/SK/pas foto), silakan hubungi <strong>Sekretaris PK</strong> atau ajukan permohonan koreksi melalui menu <strong>Advokasi</strong>.</div>
          </div>
        </div>
        ${m.status === "active" ? `<div class="card"><div class="card-header"><h3 class="card-title">KTA Digital QR Saya</h3></div><div class="card-body">${S.renderKTACardPair(m)}</div></div>` : ""}`;
      return;
    }

    const counts = {
      total: allVis.length,
      active: allVis.filter((m) => m.status === "active").length,
      pending: allVis.filter((m) => m.status === "submitted_desa" || m.status === "verified_pk").length,
      near60: allVis.filter((m) => { const r = S.calculateRetirement60(m.birthDate); return r && r.isNear; }).length
    };

    const stepperAndStats = `
      <div class="stepper" aria-label="Alur registrasi anggota">
        <div class="step-item"><span class="step-num">1</span><span>Input & Dokumen</span></div>
        <span class="step-arrow">›</span>
        <div class="step-item"><span class="step-num">2</span><span>Validasi Pengurus Desa</span></div>
        <span class="step-arrow">›</span>
        <div class="step-item"><span class="step-num gold">3</span><span>Verifikasi Sekretaris PK</span></div>
        <span class="step-arrow">›</span>
        <div class="step-item"><span class="step-num green">4</span><span>Aktif + KTA QR & Masa 60 Thn</span></div>
      </div>

      <div class="grid-4 mb-16">
        <div class="stat-card"><div><div class="stat-label">Total Terdaftar</div><div class="stat-value">${counts.total}</div></div><div class="stat-icon">${S.icon("users")}</div></div>
        <div class="stat-card success"><div><div class="stat-label">Anggota Aktif (Ber-KTA)</div><div class="stat-value">${counts.active}</div></div><div class="stat-icon">${S.icon("check")}</div></div>
        <div class="stat-card gold"><div><div class="stat-label">Menunggu Verifikasi PK</div><div class="stat-value">${counts.pending}</div></div><div class="stat-icon">${S.icon("clock")}</div></div>
        <div class="stat-card danger"><div><div class="stat-label">Mendekati Usia 60 Thn</div><div class="stat-value">${counts.near60}</div><div class="stat-meta">≤ 2 tahun / purnatugas</div></div><div class="stat-icon">${S.icon("calendar")}</div></div>
      </div>`;

    const viewSwitchHtml = (!isScopedDesa && !isSingleAnggota)
      ? `<div class="tabs mb-16">
           <button class="tab-btn ${memberView === "desa" ? "active" : ""}" onclick="PPDIPages.setMemberView('desa', null)">Per Desa (11 Terpisah)</button>
           <button class="tab-btn ${memberView === "semua" ? "active" : ""}" onclick="PPDIPages.setMemberView('semua', null)">Semua Anggota</button>
         </div>`
      : "";

    // MODE 1: Tampilan 11 Desa Terpisah (Grid Folder Desa)
    if (!isScopedDesa && !isSingleAnggota && memberView === "desa" && !selectedVillageId) {
      const linkedSet = new Set(st.users.map((usr) => usr.memberId).filter(Boolean));
      const missingAccCount = st.members.filter((m) => m.status === "active" && !linkedSet.has(m.id)).length;
      el.innerHTML = `
        ${stepperAndStats}
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Keanggotaan Terpisah per Desa (11 Desa Kecamatan Cihaurbeuti)</h3>
              <p class="card-subtitle">Pilih salah satu desa untuk melihat dan mengelola daftar anggota, umur, dan sisa masa jabatan s.d. 60 tahun khusus desa tersebut.</p>
            </div>
            <div class="flex gap-8 flex-wrap">
              ${S.can("pengaturan", "manage") && missingAccCount > 0 ? `<button class="btn btn-gold btn-sm" onclick="PPDIPages.openBulkAccountModal()">Buat Akun Semua (${missingAccCount})</button>` : ""}
              ${S.can("laporan", "export") ? `<button class="btn btn-outline btn-sm" onclick="PPDIPages.exportMembersCSV()">Export Semua CSV</button>` : ""}
              ${S.can("anggota", "create") ? `<button class="btn btn-primary btn-sm" onclick="PPDIPages.openMemberForm()">+ Registrasi Anggota</button>` : ""}
            </div>
          </div>
          <div class="card-body">
            ${viewSwitchHtml}
            <div class="village-folder-grid">
              ${st.villages.map((v, idx) => {
                const col = C.VILLAGE_COLORS[idx % C.VILLAGE_COLORS.length];
                const vm = st.members.filter((m) => m.villageId === v.id);
                const vActive = vm.filter((m) => m.status === "active").length;
                const vPending = vm.filter((m) => m.status === "submitted_desa" || m.status === "revision").length;
                const vNear = vm.filter((m) => { const r = S.calculateRetirement60(m.birthDate); return r && r.isNear; }).length;
                return `<button type="button" class="village-folder-card" style="--vc:${col.start};--vc2:${col.end};--vc-soft:${col.soft}" onclick="PPDIPages.setMemberView('desa','${v.id}')">
                  <div class="vf-top">
                    <span class="vf-code mono">${S.esc(v.code)}</span>
                    <span class="vf-name">Desa ${S.esc(v.name)}</span>
                  </div>
                  <div class="vf-stats">
                    <div><strong>${vm.length}</strong><span>Total</span></div>
                    <div><strong style="color:var(--success-fg)">${vActive}</strong><span>Aktif</span></div>
                    <div><strong style="color:var(--warn-fg)">${vPending}</strong><span>Proses</span></div>
                    <div><strong style="color:var(--danger-fg)">${vNear}</strong><span>≥58 Thn</span></div>
                  </div>
                  <div class="vf-action">Buka Data Desa ${S.esc(v.name)} →</div>
                </button>`;
              }).join("")}
            </div>
          </div>
        </div>`;
      return;
    }

    // MODE 2: Daftar Anggota (Terisolasi pada 1 Desa atau Semua Anggota)
    const activeVillageId = isScopedDesa ? u.villageId : (memberView === "desa" ? selectedVillageId : memberFilter.villageId);
    const activeVillageObj = activeVillageId ? st.villages.find((v) => v.id === activeVillageId) : null;
    const activeVillageIdx = activeVillageId ? st.villages.findIndex((v) => v.id === activeVillageId) : -1;
    const vColor = activeVillageIdx >= 0 ? C.VILLAGE_COLORS[activeVillageIdx % C.VILLAGE_COLORS.length] : null;

    let list = activeVillageId ? allVis.filter((m) => m.villageId === activeVillageId) : allVis;
    const villageBaseCount = list.length;

    if (memberFilter.search) {
      const q = memberFilter.search.toLowerCase();
      list = list.filter((m) =>
        m.fullName.toLowerCase().includes(q) ||
        (m.memberNumber || "").toLowerCase().includes(q) ||
        m.position.toLowerCase().includes(q) ||
        S.villageName(m.villageId).toLowerCase().includes(q)
      );
    }
    if (memberFilter.status) list = list.filter((m) => m.status === memberFilter.status);

    el.innerHTML = `
      ${stepperAndStats}
      ${activeVillageObj && vColor ? (() => {
        const linkedSetV = new Set(st.users.map((usr) => usr.memberId).filter(Boolean));
        const vMissingCount = st.members.filter((m) => m.villageId === activeVillageObj.id && m.status === "active" && !linkedSetV.has(m.id)).length;
        return `
        <div class="village-active-banner" style="--vc:${vColor.start};--vc2:${vColor.end}">
          <div class="flex items-center gap-12 flex-wrap">
            ${!isScopedDesa && !isSingleAnggota ? `<button class="btn btn-glass btn-sm" onclick="PPDIPages.setMemberView('desa', null)">← Semua 11 Desa</button>` : ""}
            <div>
              <div class="mono" style="font-size:11px;color:rgba(255,255,255,.78)">KODE DESA ${S.esc(activeVillageObj.code)} • KEANGGOTAAN TERPISAH</div>
              <h3 style="margin:0;color:#FFFFFF;font-size:19px">Desa ${S.esc(activeVillageObj.name)}</h3>
            </div>
          </div>
          <div class="flex gap-8 flex-wrap">
            ${S.can("pengaturan", "manage") && vMissingCount > 0 ? `<button class="btn btn-glass btn-sm" onclick="PPDIPages.openBulkAccountModal('${activeVillageObj.id}')">Buat Akun Desa (${vMissingCount})</button>` : ""}
            ${S.can("laporan", "export") ? `<button class="btn btn-glass btn-sm" onclick="PPDIPages.exportMembersCSV('${activeVillageObj.id}')">Export CSV Desa</button>` : ""}
            ${S.can("anggota", "create") ? `<button class="btn btn-gold btn-sm" onclick="PPDIPages.openMemberForm(null, '${activeVillageObj.id}')">+ Tambah Anggota ${S.esc(activeVillageObj.name)}</button>` : ""}
          </div>
        </div>`;
      })() : ""}

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${activeVillageObj ? `Daftar Anggota Desa ${S.esc(activeVillageObj.name)}` : (isSingleAnggota ? "Profil & KTA Digital Saya" : "Database Seluruh Anggota (11 Desa)")}</h3>
            <p class="card-subtitle">Dilengkapi perhitungan otomatis <strong>Umur</strong>, <strong>Lama Menjabat</strong>, dan <strong>Sisa Masa Jabatan s.d. Usia 60 Tahun</strong>.</p>
          </div>
          <div class="flex gap-8 flex-wrap">
            ${S.can("anggota", "viewNikFull") ? `<button class="btn btn-outline btn-sm" onclick="PPDIPages.toggleMaskNik()">${memberFilter.unmaskNik ? "Sembunyikan NIK" : "Tampilkan NIK"}</button>` : ""}
            ${!activeVillageObj && S.can("laporan", "export") ? `<button class="btn btn-outline btn-sm" onclick="PPDIPages.exportMembersCSV()">Export Excel/CSV</button>` : ""}
            ${!activeVillageObj && S.can("anggota", "create") ? `<button class="btn btn-primary btn-sm" onclick="PPDIPages.openMemberForm()">+ Registrasi Anggota</button>` : ""}
          </div>
        </div>
        <div class="card-body" style="padding-bottom:10px">
          ${!activeVillageObj ? viewSwitchHtml : ""}
          <div class="toolbar-filters">
            <input id="mem-search" class="form-control-inline" style="min-width:220px" placeholder="Cari nama, nomor KTA, jabatan..." value="${S.esc(memberFilter.search)}" />
            ${!isScopedDesa && !isSingleAnggota && memberView === "semua" ? `
              <select id="mem-village" class="form-control-inline">
                <option value="">Semua Desa (11)</option>
                ${st.villages.map((v) => `<option value="${v.id}" ${memberFilter.villageId === v.id ? "selected" : ""}>Desa ${S.esc(v.name)}</option>`).join("")}
              </select>` : ""}
            <select id="mem-status" class="form-control-inline">
              <option value="">Semua Status</option>
              <option value="active" ${memberFilter.status === "active" ? "selected" : ""}>Aktif</option>
              <option value="submitted_desa" ${memberFilter.status === "submitted_desa" ? "selected" : ""}>Menunggu Verifikasi PK</option>
              <option value="revision" ${memberFilter.status === "revision" ? "selected" : ""}>Perlu Revisi</option>
              <option value="draft" ${memberFilter.status === "draft" ? "selected" : ""}>Draft</option>
              <option value="inactive" ${memberFilter.status === "inactive" ? "selected" : ""}>Nonaktif</option>
            </select>
            <button class="btn btn-ghost btn-sm" onclick="PPDIPages.resetMemberFilter()">Reset</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Anggota</th>
                <th>Desa & Jabatan</th>
                <th>Umur</th>
                <th>Masa Jabatan s.d. 60 Thn</th>
                <th>No. Anggota</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((m) => {
                const age = S.calculateAge(m.birthDate);
                const ret = S.calculateRetirement60(m.birthDate);
                const ten = S.calculateTenure(m.joinDate);
                return `
                <tr>
                  <td>
                    <div class="flex items-center gap-8">
                      <span class="avatar-circle">${m.photoDataUrl ? `<img src="${m.photoDataUrl}" alt=""/>` : S.esc(S.initials(m.fullName))}</span>
                      <div>
                        <strong>${S.esc(m.fullName)}</strong>
                        <div class="text-muted mono" style="font-size:11px">NIK: ${S.esc(S.maskNik(m.nik, memberFilter.unmaskNik))}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong>${S.esc(m.position)}</strong>
                    <div class="text-muted" style="font-size:11.5px">Desa ${S.esc(S.villageName(m.villageId))}${ten ? ` • Kerja ${S.esc(ten.label)}` : ""}</div>
                  </td>
                  <td>
                    ${age ? `<strong>${S.esc(age.label)}</strong><div class="text-muted" style="font-size:11px">${S.formatDate(m.birthDate)}</div>` : `<span class="text-muted">Belum diisi</span>`}
                  </td>
                  <td>
                    ${ret ? `${ret.badgeHtml}<div class="text-muted" style="font-size:11px;margin-top:3px">Batas: ${S.esc(ret.dateStr)}</div>` : `<span class="badge badge-muted">Isi Tgl Lahir</span>`}
                  </td>
                  <td class="mono" style="font-size:11.8px">${m.memberNumber ? S.esc(m.memberNumber) : `<span class="text-muted">Belum terbit</span>`}</td>
                  <td>${S.statusBadge(m.status)}</td>
                  <td>
                    <div class="actions-cell">
                      <button class="btn btn-outline btn-xs" onclick="PPDIPages.showMemberDetail('${m.id}')">Detail</button>
                      ${m.status === "active" ? `<button class="btn btn-gold-outline btn-xs" onclick="PPDIPages.showKTA('${m.id}')">KTA QR</button>` : ""}
                      ${S.can("anggota", "edit") && (u.role !== "pengurus_desa" || m.villageId === u.villageId) ? `<button class="btn btn-ghost btn-xs" onclick="PPDIPages.openMemberForm('${m.id}')">Edit</button>` : ""}
                    </div>
                  </td>
                </tr>`;
              }).join("") || `<tr><td colspan="7"><div class="empty-state"><strong>${villageBaseCount === 0 ? (activeVillageObj ? `Belum ada data anggota di Desa ${S.esc(activeVillageObj.name)}.` : "Belum ada data anggota.") : "Tidak ada data anggota sesuai filter."}</strong>${villageBaseCount === 0 ? 'Klik tombol "+ Tambah Anggota" untuk mulai mendaftarkan perangkat desa.' : "Coba ubah kata kunci pencarian."}</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const sEl = document.getElementById("mem-search");
    if (sEl) sEl.addEventListener("input", (e) => { memberFilter.search = e.target.value; renderAnggota(el); const x = document.getElementById("mem-search"); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } });
    const vEl = document.getElementById("mem-village");
    if (vEl) vEl.addEventListener("change", (e) => { memberFilter.villageId = e.target.value; renderAnggota(el); });
    const stEl = document.getElementById("mem-status");
    if (stEl) stEl.addEventListener("change", (e) => { memberFilter.status = e.target.value; renderAnggota(el); });
  }

  function resetMemberFilter() {
    memberFilter.search = "";
    memberFilter.status = "";
    if (memberView === "semua") memberFilter.villageId = "";
    PPDIApp.rerender();
  }

  function toggleMaskNik() {
    memberFilter.unmaskNik = !memberFilter.unmaskNik;
    S.logAudit("VIEW_PII", "members", memberFilter.unmaskNik ? "Membuka masking NIK sementara." : "Mengaktifkan kembali masking NIK.");
    S.saveState();
    PPDIApp.rerender();
  }

  function showMemberDetail(id) {
    const m = S.memberById(id);
    if (!m) return;
    const u = S.getCurrentUser();
    const canDesaSubmit = S.can("anggota", "validateDesa") && (m.status === "draft" || m.status === "revision");
    const canPkVerify = S.can("anggota", "verifyPk") && (m.status === "submitted_desa" || m.status === "verified_pk");

    const workflowBtns = [];
    if (canDesaSubmit) workflowBtns.push(`<button class="btn btn-primary btn-sm" onclick="PPDIPages.submitMemberDesa('${m.id}')">Validasi Desa & Kirim ke PK</button>`);
    if (canPkVerify) {
      workflowBtns.push(`<button class="btn btn-danger btn-sm" onclick="PPDIPages.returnMemberRevision('${m.id}')">Kembalikan untuk Revisi</button>`);
      workflowBtns.push(`<button class="btn btn-success btn-sm" onclick="PPDIPages.approveMemberPK('${m.id}')">Verifikasi & Aktifkan + Terbit KTA</button>`);
    }
    if (m.status === "active") workflowBtns.push(`<button class="btn btn-gold btn-sm" onclick="PPDIPages.showKTA('${m.id}')">Lihat KTA Digital QR</button>`);
    if (S.can("pengaturan", "manage") && m.status === "active") {
      const linkedAcc = S.getState().users.find((x) => x.memberId === m.id);
      if (linkedAcc) {
        workflowBtns.push(`<span class="badge badge-info mono" style="padding:7px 10px">Akun: @${S.esc(linkedAcc.username || "-")}</span>`);
      } else {
        workflowBtns.push(`<button class="btn btn-primary btn-sm" onclick="PPDIUI.closeModal(); setTimeout(()=>PPDIPages.openAccountForm('${m.id}'),40)">+ Buat Akun Login</button>`);
      }
    }
    if (S.can("anggota", "delete")) workflowBtns.push(`<button class="btn btn-outline btn-sm text-danger" onclick="PPDIPages.deleteMember('${m.id}')">Hapus</button>`);

    UI.openModal({
      title: `Profil Anggota — ${m.fullName}`,
      size: "lg",
      body: `
        <div class="flex flex-wrap gap-12 items-center mb-16" style="background:var(--navy-50);padding:14px;border-radius:10px">
          <div class="avatar-circle avatar-lg">${m.photoDataUrl ? `<img src="${m.photoDataUrl}" alt=""/>` : S.esc(S.initials(m.fullName))}</div>
          <div style="flex:1;min-width:200px">
            <h3 style="margin:0;color:var(--navy-900)">${S.esc(m.fullName)}</h3>
            <div class="text-muted" style="font-size:12.5px">${S.esc(m.position)} • Desa ${S.esc(S.villageName(m.villageId))}</div>
            <div class="flex flex-wrap gap-8 mt-8">
              ${S.statusBadge(m.status)}
              ${m.memberNumber ? `<span class="badge badge-navy mono">${S.esc(m.memberNumber)}</span>` : ""}
              ${m.qrToken ? `<span class="badge badge-gold mono">Token: ${S.esc(m.qrToken)}</span>` : ""}
            </div>
          </div>
        </div>
        ${m.revisionNote ? `<div class="callout warn mb-16"><strong>Catatan Revisi Sekretaris PK:</strong> ${S.esc(m.revisionNote)}</div>` : ""}
        ${(() => {
          const age = S.calculateAge(m.birthDate);
          const ret = S.calculateRetirement60(m.birthDate);
          const ten = S.calculateTenure(m.joinDate);
          return `<div class="tenure-summary-card mb-16">
            <div class="grid-4" style="gap:10px">
              <div><div class="ts-label">Usia Saat Ini</div><div class="ts-val">${age ? S.esc(age.label) : "—"}</div></div>
              <div><div class="ts-label">Lama Menjabat</div><div class="ts-val">${ten ? S.esc(ten.label) : "—"}</div></div>
              <div><div class="ts-label">Batas Usia 60 Thn</div><div class="ts-val">${ret ? S.esc(ret.dateStr) : "—"}</div></div>
              <div><div class="ts-label">Sisa Masa Jabatan</div><div class="ts-val">${ret ? ret.badgeHtml : `<span class="badge badge-muted">Isi Tgl Lahir</span>`}</div></div>
            </div>
            ${ret ? `<div class="progress-track mt-12"><div class="progress-fill" style="width:${ret.pct}%"></div></div>
            <div class="flex justify-between form-help mt-8"><span>Progres usia menuju purnatugas 60 tahun (${ret.pct}%)</span><span>${S.esc(ret.remainingLabel)}</span></div>` : ""}
          </div>`;
        })()}
        <div class="grid-2" style="font-size:13px">
          <div>
            <p><strong>NIK:</strong> <span class="mono">${S.esc(S.maskNik(m.nik, memberFilter.unmaskNik))}</span></p>
            <p><strong>Tempat, Tgl Lahir:</strong> ${S.esc(m.birthPlace || "—")}, ${S.formatDate(m.birthDate)}</p>
            <p><strong>Jenis Kelamin:</strong> ${m.gender === "P" ? "Perempuan" : "Laki-laki"}</p>
            <p><strong>Pendidikan:</strong> ${S.esc(m.education || "—")}</p>
            <p><strong>No. Telepon / WA:</strong> ${S.esc(m.phone || "—")}</p>
          </div>
          <div>
            <p><strong>Email:</strong> ${S.esc(m.email || "—")}</p>
            <p><strong>Alamat:</strong> ${S.esc(m.address || "—")}</p>
            <p><strong>SK Pengangkatan:</strong> ${S.esc(m.skNumber || "—")}</p>
            <p><strong>Dokumen Pendukung:</strong> ${S.esc(m.supportingDocName || "Belum ada")}</p>
            <p><strong>Mulai Menjabat:</strong> ${S.formatDate(m.joinDate)}</p>
            <p><strong>Persetujuan UU PDP:</strong> ${m.pdpConsentAt ? S.formatDate(m.pdpConsentAt) : "Belum tercatat"}</p>
          </div>
        </div>
        <div class="mt-16">
          <strong style="font-size:12.5px;color:var(--navy-900)">Riwayat Jabatan Perangkat Desa</strong>
          <div class="table-wrap mt-8">
            <table class="data-table">
              <thead><tr><th>Jabatan</th><th>Unsur</th><th>Nomor SK</th><th>Mulai</th><th>Status</th></tr></thead>
              <tbody>
                ${(m.positionHistory || []).map((ph) => `<tr>
                  <td>${S.esc(ph.position)}</td><td>${S.esc(ph.group)}</td><td class="mono">${S.esc(ph.skNumber || "—")}</td>
                  <td>${S.formatDate(ph.startDate)}</td><td>${ph.isCurrent ? `<span class="badge badge-success">Saat Ini</span>` : `<span class="badge badge-muted">Riwayat</span>`}</td>
                </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>`,
      footer: `${workflowBtns.join("")}<button class="btn btn-outline btn-sm" onclick="PPDIUI.closeModal()">Tutup</button>`
    });
  }

  function showKTA(id) {
    const m = S.memberById(id);
    if (!m || m.status !== "active") return UI.toast("KTA hanya tersedia untuk anggota berstatus Aktif.", "warn");
    const ktaUrl = S.buildKtaUrl(m);
    const isLocal = S.isLocalAppUrl(ktaUrl);
    UI.openModal({
      title: `KTA Digital QR — ${m.fullName}`,
      size: "lg",
      body: `
        <p class="text-muted text-center mt-0 mb-12" style="font-size:12.5px">Pindai QR Code dengan kamera HP untuk langsung membuka halaman verifikasi resmi di aplikasi PPDI.</p>
        ${isLocal ? `<div class="callout warn mb-12" style="font-size:12px"><strong>Catatan URL QR:</strong> Aplikasi saat ini dibuka dari file lokal/localhost. Agar QR Code dapat dibuka dari HP lain saat dipindai, unggah aplikasi ke domain online HTTPS lalu isi <strong>Pengaturan → Profil Organisasi → URL Publik Aplikasi</strong>.</div>` : ""}
        ${S.renderKTACardPair(m)}
        <div class="qr-link-box mt-16">
          <div class="mono" style="font-size:11.5px;word-break:break-all;flex:1">${S.esc(ktaUrl)}</div>
          <button type="button" class="btn btn-outline btn-xs" data-url="${S.esc(ktaUrl)}" onclick="PPDIStore.copyText(this.dataset.url, 'Link QR KTA berhasil disalin!')">Salin Link</button>
        </div>`,
      footer: `
        ${S.can("pengaturan", "manage") && !S.getState().users.some((x) => x.memberId === m.id) ? `<button class="btn btn-success" onclick="PPDIUI.closeModal(); setTimeout(()=>PPDIPages.openAccountForm('${m.id}'),40)">+ Buat Akun &amp; WA</button>` : ""}
        <button class="btn btn-outline" onclick="PPDIApp.openVerifyModal('${S.esc(m.memberNumber)}')">Uji Verifikasi QR</button>
        <button class="btn btn-gold" onclick="PPDIPages.printKTA('${m.id}')">Cetak / Simpan PDF</button>
        <button class="btn btn-primary" onclick="PPDIUI.closeModal()">Tutup</button>`
    });
  }

  function printKTA(id) {
    const m = S.memberById(id);
    if (!m) return;
    UI.printHtml(`<div style="padding:26px;font-family:Segoe UI,Arial,sans-serif;text-align:center">
      <img src="assets/logo-ppdi.png" alt="Logo PPDI" width="64" height="64" style="object-fit:contain;margin-bottom:8px" />
      <h2 style="color:#071636;margin:0 0 4px">KARTU TANDA ANGGOTA DIGITAL</h2>
      <p style="color:#64748B;margin:0 0 22px;font-size:12px">PPDI PK Kecamatan Cihaurbeuti • Kabupaten Ciamis</p>
      ${S.renderKTACardPair(m)}
    </div>`);
  }

  function openMemberForm(editId, preselectVillageId) {
    const st = S.getState();
    const u = S.getCurrentUser();
    const m = editId ? S.memberById(editId) : null;
    const defaultVillage = m ? m.villageId : (u.role === "pengurus_desa" ? u.villageId : (preselectVillageId || selectedVillageId || st.villages[0].id));

    UI.openModal({
      title: m ? `Edit Data Anggota — ${m.fullName}` : "Registrasi Anggota Perangkat Desa Baru",
      size: "lg",
      body: `
        <form id="member-form" class="form-grid">
          <div class="form-group">
            <label class="form-label">Nama Lengkap & Gelar <span class="req">*</span></label>
            <input name="fullName" class="form-control" required value="${S.esc(m ? m.fullName : "")}" placeholder="Contoh: Hendra Kusuma, S.IP" />
          </div>
          <div class="form-group">
            <label class="form-label">Asal Desa <span class="req">*</span></label>
            <select name="villageId" class="form-control" ${u.role === "pengurus_desa" ? "disabled" : ""}>
              ${st.villages.map((v) => `<option value="${v.id}" ${defaultVillage === v.id ? "selected" : ""}>Desa ${S.esc(v.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">NIK (16 Digit — Dilindungi UU PDP) <span class="req">*</span></label>
            <input name="nik" class="form-control mono" required maxlength="16" pattern="[0-9]{16}" value="${S.esc(m ? m.nik : "")}" placeholder="320728xxxxxxxxxx" />
          </div>
          <div class="form-group">
            <label class="form-label">Jenis Kelamin</label>
            <select name="gender" class="form-control">
              <option value="L" ${m && m.gender === "L" ? "selected" : ""}>Laki-laki</option>
              <option value="P" ${m && m.gender === "P" ? "selected" : ""}>Perempuan</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Jabatan Perangkat Desa <span class="req">*</span></label>
            <input name="position" class="form-control" required value="${S.esc(m ? m.position : "")}" placeholder="Sekretaris Desa / Kaur / Kasi / Kadus" />
          </div>
          <div class="form-group">
            <label class="form-label">Unsur Jabatan</label>
            <select name="positionGroup" class="form-control">
              <option value="sekretariat" ${m && m.positionGroup === "sekretariat" ? "selected" : ""}>Sekretariat Desa</option>
              <option value="pelaksana_teknis" ${m && m.positionGroup === "pelaksana_teknis" ? "selected" : ""}>Pelaksana Teknis (Kasi)</option>
              <option value="kewilayahan" ${m && m.positionGroup === "kewilayahan" ? "selected" : ""}>Kewilayahan (Kepala Dusun)</option>
              <option value="staf" ${m && m.positionGroup === "staf" ? "selected" : ""}>Staf / Lainnya</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Tempat Lahir</label>
            <input name="birthPlace" class="form-control" value="${S.esc(m ? m.birthPlace : "Ciamis")}" />
          </div>
          <div class="form-group">
            <label class="form-label">Tanggal Lahir (Untuk Umur &amp; Batas 60 Thn) <span class="req">*</span></label>
            <input id="mem-dob-input" name="birthDate" type="date" class="form-control" required value="${S.esc(m ? m.birthDate : "")}" />
            <div id="dob-tenure-preview" class="form-help"></div>
          </div>
          <div class="form-group">
            <label class="form-label">Nomor SK Pengangkatan</label>
            <input name="skNumber" class="form-control mono" value="${S.esc(m ? m.skNumber : "")}" placeholder="SK/141/XX/2026" />
          </div>
          <div class="form-group">
            <label class="form-label">Tanggal Mulai Menjabat</label>
            <input name="joinDate" type="date" class="form-control" value="${S.esc(m ? m.joinDate : "2026-01-01")}" />
          </div>
          <div class="form-group">
            <label class="form-label">No. Telepon / WhatsApp</label>
            <input name="phone" class="form-control" value="${S.esc(m ? m.phone : "")}" placeholder="0812xxxxxxxx" />
          </div>
          <div class="form-group">
            <label class="form-label">Pendidikan Terakhir</label>
            <select name="education" class="form-control">
              ${["SMA","D3","S1","S2"].map((ed) => `<option ${m && m.education === ed ? "selected" : ""}>${ed}</option>`).join("")}
            </select>
          </div>
          <div class="form-group span-2">
            <label class="form-label">Alamat Domisili</label>
            <input name="address" class="form-control" value="${S.esc(m ? m.address : "")}" placeholder="Dusun / RT / RW" />
          </div>
          <div class="form-group">
            <label class="form-label">Upload Pas Foto (otomatis dikompres)</label>
            <input id="mem-photo-file" type="file" accept="image/*" class="form-control" />
          </div>
          <div class="form-group">
            <label class="form-label">Dokumen Pendukung (SK / Surat Tugas)</label>
            <input id="mem-doc-file" type="file" accept=".pdf,image/*" class="form-control" />
            <span class="form-help">Saat ini: ${S.esc(m ? (m.supportingDocName || "—") : "Belum diunggah")}</span>
          </div>
          <div class="form-group span-2">
            <label class="flex items-center gap-8" style="font-size:12.5px;background:var(--navy-50);padding:10px;border-radius:8px">
              <input name="pdpConsent" type="checkbox" ${!m || m.pdpConsentAt ? "checked" : ""} required />
              <span>Anggota menyetujui pemrosesan data pribadi terbatas untuk keperluan administrasi internal PPDI PK Kec. Cihaurbeuti sesuai <strong>UU No. 27 Tahun 2022 (UU PDP)</strong>.</span>
            </label>
          </div>
        </form>`,
      footer: `
        <button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button>
        ${!m ? `<button class="btn btn-primary" onclick="PPDIPages.saveMember(null, 'draft')">Simpan Draft</button>
        <button class="btn btn-gold" onclick="PPDIPages.saveMember(null, 'submitted_desa')">Validasi Desa & Kirim ke PK</button>` : `<button class="btn btn-primary" onclick="PPDIPages.saveMember('${m.id}', null)">Simpan Perubahan</button>`}`,
      onOpen: () => {
        const dobEl = document.getElementById("mem-dob-input");
        const prev = document.getElementById("dob-tenure-preview");
        const updatePrev = () => {
          if (!dobEl || !prev) return;
          const age = S.calculateAge(dobEl.value);
          const ret = S.calculateRetirement60(dobEl.value);
          prev.innerHTML = (age && ret)
            ? `Umur: <strong>${S.esc(age.label)}</strong> • Pensiun (60 thn): <strong>${S.esc(ret.dateStr)}</strong> (${S.esc(ret.remainingLabel)})`
            : "Pilih tanggal lahir untuk menghitung umur & sisa masa jabatan otomatis.";
        };
        if (dobEl) dobEl.addEventListener("input", updatePrev);
        updatePrev();
      }
    });
  }

  function saveMember(editId, targetStatus) {
    const form = document.getElementById("member-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const st = S.getState();
    const u = S.getCurrentUser();
    const photoInput = document.getElementById("mem-photo-file");
    const docInput = document.getElementById("mem-doc-file");
    const villageId = u.role === "pengurus_desa" ? u.villageId : fd.get("villageId");

    const finalize = (photoDataUrl) => {
      const docName = docInput && docInput.files[0] ? docInput.files[0].name : null;
      if (editId) {
        const m = S.memberById(editId);
        if (!m) return;
        Object.assign(m, {
          fullName: fd.get("fullName").trim(),
          villageId,
          nik: fd.get("nik").trim(),
          gender: fd.get("gender"),
          position: fd.get("position").trim(),
          positionGroup: fd.get("positionGroup"),
          birthPlace: fd.get("birthPlace").trim(),
          birthDate: fd.get("birthDate"),
          skNumber: fd.get("skNumber").trim(),
          joinDate: fd.get("joinDate"),
          phone: fd.get("phone").trim(),
          education: fd.get("education"),
          address: fd.get("address").trim(),
          pdpConsentAt: new Date().toISOString()
        });
        if (photoDataUrl) m.photoDataUrl = photoDataUrl;
        if (docName) m.supportingDocName = docName;
        S.logAudit("UPDATE", "members", `Memperbarui data anggota ${m.fullName}.`);
        UI.toast("Data anggota berhasil diperbarui.", "success");
      } else {
        const newM = {
          id: S.uid("m"),
          villageId,
          memberNumber: null,
          qrToken: null,
          fullName: fd.get("fullName").trim(),
          gender: fd.get("gender"),
          position: fd.get("position").trim(),
          positionGroup: fd.get("positionGroup"),
          joinDate: fd.get("joinDate"),
          validUntil: null,
          status: targetStatus || "draft",
          membershipStatus: "proses",
          nik: fd.get("nik").trim(),
          birthPlace: fd.get("birthPlace").trim(),
          birthDate: fd.get("birthDate"),
          education: fd.get("education"),
          phone: fd.get("phone").trim(),
          email: "",
          address: fd.get("address").trim(),
          skNumber: fd.get("skNumber").trim(),
          photoDataUrl: photoDataUrl || null,
          supportingDocName: docName || "SK_Belum_Diunggah.pdf",
          pdpConsentAt: new Date().toISOString(),
          revisionNote: "",
          positionHistory: [{ position: fd.get("position").trim(), group: fd.get("positionGroup"), skNumber: fd.get("skNumber").trim(), startDate: fd.get("joinDate"), endDate: null, isCurrent: true }],
          createdAt: new Date().toISOString()
        };
        st.members.unshift(newM);
        S.logAudit("CREATE", "members", `Mendaftarkan anggota ${newM.fullName} (Desa ${S.villageName(villageId)}) dengan status ${newM.status}.`);
        if (newM.status === "submitted_desa") {
          S.pushNotification(["super_admin","ketua_pk","sekretaris"], "Verifikasi Anggota Baru", `${newM.fullName} (Desa ${S.villageName(villageId)}) menunggu verifikasi Sekretaris PK.`, "task", "anggota");
        }
        UI.toast(newM.status === "submitted_desa" ? "Data dikirim ke Sekretaris PK untuk verifikasi." : "Draft pendaftaran anggota disimpan.", "success");
      }
      S.saveState();
      UI.closeModal();
      PPDIApp.rerender();
    };

    if (photoInput && photoInput.files[0]) {
      S.resizeImageToDataUrl(photoInput.files[0], 260, finalize);
    } else {
      finalize(null);
    }
  }

  function submitMemberDesa(id) {
    const m = S.memberById(id);
    if (!m) return;
    m.status = "submitted_desa";
    m.revisionNote = "";
    S.logAudit("SUBMIT_DESA", "members", `Validasi Pengurus Desa selesai untuk ${m.fullName}; dikirim ke Sekretaris PK.`);
    S.pushNotification(["super_admin","ketua_pk","sekretaris"], "Berkas Anggota Siap Diverifikasi", `${m.fullName} (Desa ${S.villageName(m.villageId)}) telah divalidasi Pengurus Desa.`, "task", "anggota");
    S.saveState();
    UI.closeModal();
    UI.toast("Berkas dikirim ke Sekretaris PK untuk verifikasi.", "success");
    PPDIApp.rerender();
  }

  function returnMemberRevision(id) {
    const m = S.memberById(id);
    if (!m) return;
    const note = prompt("Masukkan catatan perbaikan yang harus dilengkapi Pengurus Desa:", m.revisionNote || "Mohon perjelas scan SK pengangkatan / pas foto.");
    if (note === null) return;
    m.status = "revision";
    m.revisionNote = note.trim() || "Perlu perbaikan kelengkapan dokumen.";
    S.logAudit("REQUEST_REVISION", "members", `Mengembalikan berkas ${m.fullName} untuk revisi: ${m.revisionNote}`);
    S.pushNotification(["pengurus_desa","super_admin"], "Berkas Perlu Perbaikan", `Berkas ${m.fullName} dikembalikan: ${m.revisionNote}`, "warning", "anggota");
    S.saveState();
    UI.closeModal();
    UI.toast("Berkas dikembalikan untuk perbaikan.", "warn");
    PPDIApp.rerender();
  }

  function approveMemberPK(id) {
    const m = S.memberById(id);
    if (!m) return;
    m.status = "active";
    m.membershipStatus = "aktif";
    m.revisionNote = "";
    if (!m.memberNumber) m.memberNumber = S.generateMemberNumber(m.villageId);
    if (!m.qrToken) m.qrToken = S.generateQrToken();
    const ret = S.calculateRetirement60(m.birthDate);
    m.validUntil = ret ? ret.iso : "2029-12-31";
    // Otomatis tambahkan tagihan iuran bulan berjalan bila nominal iuran sudah ditetapkan (> 0)
    const st = S.getState();
    const duesNominal = Number(st.organization.duesAmount) || 0;
    const now = new Date();
    const duesId = `du-${m.id}-${now.getFullYear()}-${now.getMonth() + 1}`;
    if (duesNominal > 0 && !st.dues.some((d) => d.id === duesId)) {
      st.dues.push({ id: duesId, memberId: m.id, villageId: m.villageId, month: now.getMonth() + 1, year: now.getFullYear(), amount: duesNominal, status: "belum", paidAt: null, paymentMethod: null });
    }
    S.logAudit("APPROVE_MEMBER", "members", `Mengaktifkan anggota ${m.fullName} & menerbitkan KTA ${m.memberNumber}.`);
    S.pushNotification(["all"], "Anggota Baru Aktif", `${m.fullName} (Desa ${S.villageName(m.villageId)}) resmi aktif — No. ${m.memberNumber}.`, "success", "anggota");
    S.saveState();
    UI.toast(`Anggota aktif! No. Anggota & KTA QR ${m.memberNumber} diterbitkan.`, "success");
    showKTA(m.id);
    PPDIApp.rerender();
  }

  function deleteMember(id) {
    const m = S.memberById(id);
    if (!m) return;
    if (!confirm(`Hapus data anggota ${m.fullName}?`)) return;
    const st = S.getState();
    st.members = st.members.filter((x) => x.id !== id);
    S.logAudit("DELETE", "members", `Menghapus data anggota ${m.fullName}.`);
    S.saveState();
    UI.closeModal();
    UI.toast("Data anggota dihapus.", "info");
    PPDIApp.rerender();
  }

  function exportMembersCSV(villageIdFilter) {
    const base = S.getVisibleMembers();
    const list = villageIdFilter ? base.filter((m) => m.villageId === villageIdFilter) : base;
    const fname = villageIdFilter
      ? `data_anggota_desa_${S.villageName(villageIdFilter).toLowerCase().replace(/\s+/g, "_")}.csv`
      : "data_anggota_ppdi_cihaurbeuti.csv";
    S.exportCSV(
      fname,
      ["No Anggota", "Nama Lengkap", "NIK (Masked)", "JK", "Asal Desa", "Jabatan", "Unsur", "Tanggal Lahir", "Umur", "Mulai Menjabat", "Lama Menjabat", "Tgl Usia 60 Thn", "Sisa Masa Jabatan", "No SK", "Status", "No HP"],
      list.map((m) => {
        const age = S.calculateAge(m.birthDate);
        const ten = S.calculateTenure(m.joinDate);
        const ret = S.calculateRetirement60(m.birthDate);
        return [
          m.memberNumber || "-", m.fullName, S.maskNik(m.nik, false), m.gender,
          S.villageName(m.villageId), m.position, m.positionGroup, m.birthDate || "-",
          age ? age.label : "-", m.joinDate || "-", ten ? ten.label : "-",
          ret ? ret.dateStr : "-", ret ? ret.remainingLabel : "-",
          m.skNumber || "-", m.status, m.phone || "-"
        ];
      })
    );
  }

  // --------------------------------------------------------------------------
  // 3. MANAJEMEN KEPENGURUSAN (PK & DESA)
  // --------------------------------------------------------------------------
  function renderKepengurusan(el) {
    const st = S.getState();
    const activePeriod = st.organizationPeriods.find((p) => p.id === st.settings.activePeriodId) || st.organizationPeriods[0];
    const shownPeriodId = activePeriod ? activePeriod.id : "";
    const filtered = st.boardMembers.filter((b) =>
      boardTab === "riwayat" ? b.status !== "aktif" : ((!shownPeriodId || b.periodId === shownPeriodId) && b.level === boardTab && b.status === "aktif")
    );

    el.innerHTML = `
      <div class="grid-3 mb-16">
        <div class="stat-card"><div><div class="stat-label">Periode Aktif</div><div class="stat-value" style="font-size:19px">${S.esc(activePeriod ? activePeriod.label : "Belum diatur")}</div><div class="stat-meta mono">${S.esc(activePeriod && activePeriod.skNumber ? activePeriod.skNumber : "—")}</div></div><div class="stat-icon">${S.icon("layers")}</div></div>
        <div class="stat-card gold"><div><div class="stat-label">Pengurus PK Aktif</div><div class="stat-value">${st.boardMembers.filter((b) => b.level === "kecamatan" && b.status === "aktif").length}</div><div class="stat-meta">Tingkat Kecamatan</div></div><div class="stat-icon">${S.icon("crown")}</div></div>
        <div class="stat-card success"><div><div class="stat-label">Koordinator Desa Aktif</div><div class="stat-value">${st.boardMembers.filter((b) => b.level === "desa" && b.status === "aktif").length}</div><div class="stat-meta">dari ${st.villages.length} desa</div></div><div class="stat-icon">${S.icon("building")}</div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Struktur Kepengurusan PPDI PK & Desa</h3><p class="card-subtitle">Kelola periode, SK pengangkatan, mutasi, serta riwayat demisioner</p></div>
          <div class="flex gap-8 flex-wrap">
            ${S.can("kepengurusan", "manage") ? `<button class="btn btn-primary btn-sm" onclick="PPDIPages.openBoardForm()">+ Tambah Pengurus</button>` : ""}
          </div>
        </div>
        <div class="card-body">
          <div class="tabs">
            <button class="tab-btn ${boardTab === "kecamatan" ? "active" : ""}" onclick="PPDIPages.setBoardTab('kecamatan')">Pengurus PK Kecamatan</button>
            <button class="tab-btn ${boardTab === "desa" ? "active" : ""}" onclick="PPDIPages.setBoardTab('desa')">Pengurus Desa (11 Desa)</button>
            <button class="tab-btn ${boardTab === "riwayat" ? "active" : ""}" onclick="PPDIPages.setBoardTab('riwayat')">Riwayat & Mutasi</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Nama Pengurus</th><th>Jabatan Organisasi</th><th>Bidang / Desa</th><th>Nomor SK</th><th>Mulai</th><th>Status</th>${S.can("kepengurusan", "manage") ? "<th>Aksi</th>" : ""}</tr></thead>
              <tbody>
                ${filtered.map((b) => {
                  const m = S.memberById(b.memberId);
                  return `<tr>
                    <td><strong>${S.esc(m ? m.fullName : (b.memberName || "—"))}</strong><div class="text-muted" style="font-size:11.5px">${S.esc(m ? m.position : (b.memberPosition || ""))}</div></td>
                    <td><strong>${S.esc(b.position)}</strong></td>
                    <td>${b.villageId ? `Desa ${S.esc(S.villageName(b.villageId))}` : S.esc(b.division)}</td>
                    <td class="mono" style="font-size:12px">${S.esc(b.skNumber || "—")}</td>
                    <td>${S.formatDate(b.startDate)}</td>
                    <td>${S.statusBadge(b.status)}${b.note ? `<div class="text-muted" style="font-size:11px">${S.esc(b.note)}</div>` : ""}</td>
                    ${S.can("kepengurusan", "manage") ? `<td><div class="actions-cell">
                      ${b.status === "aktif" ? `<button class="btn btn-outline btn-xs" onclick="PPDIPages.mutateBoardMember('${b.id}')">Mutasi</button>` : ""}
                    </div></td>` : ""}
                  </tr>`;
                }).join("") || `<tr><td colspan="7"><div class="empty-state">Belum ada data pada tab ini.</div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function setBoardTab(tab) { boardTab = tab; PPDIApp.rerender(); }

  function openBoardForm() {
    const st = S.getState();
    const activeMembers = st.members.filter((m) => m.status === "active");
    if (!activeMembers.length) {
      return UI.toast("Belum ada anggota aktif. Aktifkan anggota terlebih dahulu di menu Anggota.", "warn");
    }
    UI.openModal({
      title: "Tambah Pengurus Organisasi",
      body: `
        <form id="board-form" class="form-grid">
          <div class="form-group span-2">
            <label class="form-label">Pilih Anggota Aktif <span class="req">*</span></label>
            <select name="memberId" class="form-control">
              ${activeMembers.map((m) => `<option value="${m.id}">${S.esc(m.fullName)} — Desa ${S.esc(S.villageName(m.villageId))}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Tingkat Kepengurusan</label>
            <select name="level" class="form-control" onchange="document.getElementById('board-village-wrap').style.display=this.value==='desa'?'flex':'none'">
              <option value="kecamatan">Pengurus PK (Kecamatan)</option>
              <option value="desa">Pengurus Desa</option>
            </select>
          </div>
          <div class="form-group" id="board-village-wrap" style="display:none">
            <label class="form-label">Desa</label>
            <select name="villageId" class="form-control">${st.villages.map((v) => `<option value="${v.id}">Desa ${S.esc(v.name)}</option>`).join("")}</select>
          </div>
          <div class="form-group">
            <label class="form-label">Jabatan Organisasi <span class="req">*</span></label>
            <input name="position" class="form-control" required placeholder="Koordinator Desa / Wakil Sekretaris" />
          </div>
          <div class="form-group">
            <label class="form-label">Bidang</label>
            <input name="division" class="form-control" value="Pengurus Harian" />
          </div>
          <div class="form-group">
            <label class="form-label">Nomor SK Pengangkatan</label>
            <input name="skNumber" class="form-control mono" placeholder="SK-PK-CHB/PD/2026" />
          </div>
          <div class="form-group">
            <label class="form-label">Tanggal SK / Mulai</label>
            <input name="startDate" type="date" class="form-control" value="${new Date().toISOString().slice(0, 10)}" />
          </div>
        </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.saveBoardMember()">Simpan Pengurus</button>`
    });
  }

  function saveBoardMember() {
    const form = document.getElementById("board-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const st = S.getState();
    const level = fd.get("level");
    const m = S.memberById(fd.get("memberId"));
    const entry = {
      id: S.uid("b"),
      periodId: st.settings.activePeriodId || "",
      level,
      villageId: level === "desa" ? fd.get("villageId") : null,
      memberId: fd.get("memberId"),
      memberName: m ? m.fullName : "",
      memberPosition: m ? m.position : "",
      villageName: m ? S.villageName(m.villageId) : "",
      position: fd.get("position").trim(),
      division: fd.get("division").trim(),
      skNumber: fd.get("skNumber").trim(),
      startDate: fd.get("startDate"),
      status: "aktif",
      note: ""
    };
    st.boardMembers.push(entry);
    S.logAudit("CREATE", "board_members", `Menambahkan ${m ? m.fullName : ""} sebagai ${entry.position}.`);
    S.saveState();
    UI.closeModal();
    UI.toast("Data pengurus berhasil ditambahkan.", "success");
    PPDIApp.rerender();
  }

  function mutateBoardMember(id) {
    const st = S.getState();
    const b = st.boardMembers.find((x) => x.id === id);
    if (!b) return;
    const note = prompt("Masukkan alasan mutasi / pergantian antar waktu:", "Mutasi jabatan internal periode berjalan");
    if (note === null) return;
    b.status = "mutasi";
    b.endDate = new Date().toISOString().slice(0, 10);
    b.note = note.trim();
    const m = S.memberById(b.memberId);
    S.logAudit("MUTATE", "board_members", `Mutasi pengurus ${m ? m.fullName : ""} (${b.position}): ${b.note}`);
    S.saveState();
    UI.toast("Status pengurus diperbarui ke Riwayat & Mutasi.", "info");
    PPDIApp.rerender();
  }

  global.PPDIPages = Object.assign(global.PPDIPages || {}, {
    renderDashboard, renderAnggota, setMemberView, resetMemberFilter, toggleMaskNik,
    showMemberDetail, showKTA, printKTA, openMemberForm, saveMember,
    submitMemberDesa, returnMemberRevision, approveMemberPK, deleteMember, exportMembersCSV,
    renderKepengurusan, setBoardTab, openBoardForm, saveBoardMember, mutateBoardMember
  });
})(window);
