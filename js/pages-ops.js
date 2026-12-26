/* ============================================================================
   Modul Operasional: Administrasi & Persuratan, Agenda & Absensi QR,
   Advokasi & Pengaduan Anggota
   ============================================================================ */
(function (global) {
  "use strict";

  const S = global.PPDIStore;
  const UI = global.PPDIUI;

  let letterTab = "all";
  let agendaView = "list";
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth(); // 0-11
  let complaintFilter = "";
  const MONTH_NAMES_ID = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

  // --------------------------------------------------------------------------
  // 4. ADMINISTRASI & PERSURATAN
  // --------------------------------------------------------------------------
  function renderSurat(el) {
    const st = S.getState();
    const u = S.getCurrentUser();
    let list = st.letters;
    if (u.role === "anggota") list = list.filter((l) => l.type === "edaran" || l.type === "undangan");
    if (letterTab !== "all" && letterTab !== "arsip") list = list.filter((l) => l.type === letterTab);

    const typeLabel = { masuk: "Surat Masuk", keluar: "Surat Keluar", edaran: "Surat Edaran", undangan: "Undangan" };

    el.innerHTML = `
      <div class="callout mb-16">
        <strong>Pemisahan Administrasi:</strong> Seluruh penomoran otomatis dan kop surat pada modul ini adalah <strong>naskah internal organisasi PPDI PK Kec. Cihaurbeuti</strong>, terpisah dari tata naskah dinas resmi pemerintah desa.
      </div>
      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Administrasi Persuratan & Arsip Digital</h3><p class="card-subtitle">Surat masuk/keluar, surat edaran, undangan, penomoran otomatis, dan cetak PDF</p></div>
          <div class="flex gap-8 flex-wrap">
            ${S.can("surat", "manage") ? `<button class="btn btn-primary btn-sm" onclick="PPDIPages.openLetterForm()">+ Buat Surat Baru</button>
            <button class="btn btn-gold-outline btn-sm" onclick="PPDIPages.openDocForm()">+ Arsip Dokumen</button>` : ""}
          </div>
        </div>
        <div class="card-body">
          <div class="tabs">
            ${[["all","Semua Surat"],["edaran","Surat Edaran"],["undangan","Undangan"],["keluar","Surat Keluar"],["masuk","Surat Masuk"],["arsip","Arsip Dokumen"]].map(([k, lbl]) => `
              <button class="tab-btn ${letterTab === k ? "active" : ""}" onclick="PPDIPages.setLetterTab('${k}')">${lbl}</button>`).join("")}
          </div>

          ${letterTab === "arsip" ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Judul Dokumen</th><th>Kategori</th><th>Nomor Referensi</th><th>Ukuran</th><th>Akses</th><th>Tgl Unggah</th></tr></thead>
                <tbody>
                  ${st.documents.map((d) => `<tr>
                    <td><strong>${S.esc(d.title)}</strong></td>
                    <td><span class="badge badge-gold">${S.esc(d.category.toUpperCase())}</span></td>
                    <td class="mono" style="font-size:12px">${S.esc(d.docNumber)}</td>
                    <td>${S.esc(d.size)}</td>
                    <td><span class="badge badge-info">${S.esc(d.visibility)}</span></td>
                    <td>${S.formatDate(d.uploadedAt)}</td>
                  </tr>`).join("") || `<tr><td colspan="6"><div class="empty-state"><strong>Belum ada dokumen arsip.</strong>Klik "+ Arsip Dokumen" untuk menambahkan.</div></td></tr>`}
                </tbody>
              </table>
            </div>` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Nomor Surat</th><th>Jenis</th><th>Perihal</th><th>Tanggal</th><th>Prioritas</th><th>Status</th><th>Aksi</th></tr></thead>
                <tbody>
                  ${list.map((l) => `<tr>
                    <td class="mono" style="font-size:12px"><strong>${S.esc(l.number)}</strong></td>
                    <td><span class="badge badge-navy">${S.esc(typeLabel[l.type] || l.type)}</span></td>
                    <td><strong>${S.esc(l.subject)}</strong><div class="text-muted" style="font-size:11.5px">Dari: ${S.esc(l.sender)} → ${S.esc(l.recipient)}</div></td>
                    <td>${S.formatDate(l.date)}</td>
                    <td><span class="badge ${l.priority === "segera" ? "badge-danger" : l.priority === "penting" ? "badge-warn" : "badge-muted"}">${S.esc(l.priority)}</span></td>
                    <td>${S.statusBadge(l.status)}</td>
                    <td><div class="actions-cell">
                      <button class="btn btn-outline btn-xs" onclick="PPDIPages.previewLetter('${l.id}')">Pratinjau / PDF</button>
                      ${S.can("surat", "approve") && l.status === "menunggu_ttd" ? `<button class="btn btn-success btn-xs" onclick="PPDIPages.approveLetter('${l.id}')">Setujui</button>` : ""}
                    </div></td>
                  </tr>`).join("") || `<tr><td colspan="7"><div class="empty-state">Tidak ada surat pada kategori ini.</div></td></tr>`}
                </tbody>
              </table>
            </div>`}
        </div>
      </div>
    `;
  }

  function setLetterTab(tab) { letterTab = tab; PPDIApp.rerender(); }

  function renderLetterSheetHtml(l) {
    const org = S.getState().organization;
    return `<div class="letter-sheet">
      <div class="kop-surat">
        <img src="assets/logo-ppdi.png" alt="Logo Resmi PPDI" />
        <div class="kop-text">
          <div class="kop-l1">PERSATUAN PERANGKAT DESA INDONESIA (PPDI)</div>
          <div class="kop-l2">PENGURUS KECAMATAN CIHAURBEUTI</div>
          <div class="kop-l3">${S.esc(org.address)} • Email: ${S.esc(org.email)}</div>
          <div class="kop-note">Administrasi Internal Organisasi Profesi — Bukan Kop Dinas Pemerintahan Desa</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:18px;gap:16px">
        <div>
          <div>Nomor : <strong class="mono">${S.esc(l.number)}</strong></div>
          <div>Sifat : ${S.esc(l.priority)}</div>
          <div>Perihal : <strong>${S.esc(l.subject)}</strong></div>
        </div>
        <div style="text-align:right">Cihaurbeuti, ${S.formatDate(l.date)}</div>
      </div>
      <div style="font-size:13px;margin-bottom:14px">
        Kepada Yth.<br/><strong>${S.esc(l.recipient)}</strong><br/>di Tempat
      </div>
      <div style="font-size:13.5px;line-height:1.75;white-space:pre-line;text-align:justify">${S.esc(l.body || l.summary)}</div>
      <div style="display:flex;justify-content:space-between;margin-top:42px;font-size:13px;text-align:center">
        <div>Mengetahui,<br/>Ketua PPDI PK<br/><br/><br/><strong style="border-bottom:1px solid #111">${S.esc(S.getChairpersonName() || "........................")}</strong></div>
        <div>Sekretaris,<br/><br/><br/><br/><strong style="border-bottom:1px solid #111">${S.esc(S.getSecretaryName() || "........................")}</strong></div>
      </div>
    </div>`;
  }

  function previewLetter(id) {
    const l = S.getState().letters.find((x) => x.id === id);
    if (!l) return;
    UI.openModal({
      title: `Pratinjau Dokumen — ${l.number}`,
      size: "lg",
      body: renderLetterSheetHtml(l),
      footer: `
        <button class="btn btn-gold" onclick="PPDIPages.printLetter('${l.id}')">Cetak / Simpan PDF</button>
        <button class="btn btn-primary" onclick="PPDIUI.closeModal()">Tutup</button>`
    });
  }

  function printLetter(id) {
    const l = S.getState().letters.find((x) => x.id === id);
    if (!l) return;
    UI.printHtml(renderLetterSheetHtml(l));
  }

  function approveLetter(id) {
    const l = S.getState().letters.find((x) => x.id === id);
    if (!l) return;
    l.status = "terkirim";
    S.logAudit("APPROVE_LETTER", "letters", `Menyetujui & mengirim surat ${l.number}.`);
    S.pushNotification(["all"], "Surat Baru Diterbitkan", `${l.subject} (${l.number}) telah disetujui.`, "info", "surat");
    S.saveState();
    UI.toast(`Surat ${l.number} disetujui dan berstatus Terkirim.`, "success");
    PPDIApp.rerender();
  }

  function openLetterForm() {
    UI.openModal({
      title: "Buat Surat / Edaran Baru (Penomoran Otomatis)",
      size: "lg",
      body: `
        <form id="letter-form" class="form-grid">
          <div class="form-group">
            <label class="form-label">Jenis Surat</label>
            <select id="lf-type" name="type" class="form-control">
              <option value="edaran">Surat Edaran (SE)</option>
              <option value="undangan">Undangan (UND)</option>
              <option value="keluar">Surat Keluar (SKL)</option>
              <option value="masuk">Surat Masuk (SM)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Nomor Surat Otomatis</label>
            <input id="lf-num" name="number" class="form-control mono" value="${S.generateLetterNumber("edaran")}" />
          </div>
          <div class="form-group span-2">
            <label class="form-label">Perihal <span class="req">*</span></label>
            <input name="subject" class="form-control" required placeholder="Contoh: Edaran Jadwal Musyawarah Kecamatan" />
          </div>
          <div class="form-group">
            <label class="form-label">Pengirim</label>
            <input name="sender" class="form-control" value="PPDI PK Kecamatan Cihaurbeuti" />
          </div>
          <div class="form-group">
            <label class="form-label">Penerima <span class="req">*</span></label>
            <input name="recipient" class="form-control" required value="Seluruh Pengurus Desa se-Kec. Cihaurbeuti" />
          </div>
          <div class="form-group">
            <label class="form-label">Tanggal Surat</label>
            <input name="date" type="date" class="form-control" value="${S.todayISO()}" />
          </div>
          <div class="form-group">
            <label class="form-label">Prioritas</label>
            <select name="priority" class="form-control">
              <option value="biasa">Biasa</option>
              <option value="penting">Penting</option>
              <option value="segera">Segera</option>
            </select>
          </div>
          <div class="form-group span-2">
            <label class="form-label">Isi Surat <span class="req">*</span></label>
            <textarea name="body" class="form-control" required style="min-height:130px" placeholder="Tuliskan isi surat resmi organisasi..."></textarea>
          </div>
        </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.saveLetter()">Simpan & Arsipkan</button>`,
      onOpen: () => {
        document.getElementById("lf-type").addEventListener("change", (e) => {
          document.getElementById("lf-num").value = S.generateLetterNumber(e.target.value);
        });
      }
    });
  }

  function saveLetter() {
    const form = document.getElementById("letter-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const l = {
      id: S.uid("l"),
      type: fd.get("type"),
      number: fd.get("number").trim(),
      date: fd.get("date"),
      subject: fd.get("subject").trim(),
      sender: fd.get("sender").trim(),
      recipient: fd.get("recipient").trim(),
      priority: fd.get("priority"),
      status: fd.get("type") === "masuk" ? "diarsipkan" : "menunggu_ttd",
      summary: fd.get("body").trim().slice(0, 140),
      body: fd.get("body").trim()
    };
    S.getState().letters.unshift(l);
    S.logAudit("CREATE_LETTER", "letters", `Membuat surat ${l.number} — ${l.subject}.`);
    S.pushNotification(["super_admin","ketua_pk"], "Surat Menunggu Persetujuan", `${l.number}: ${l.subject}`, "task", "surat");
    S.saveState();
    UI.closeModal();
    UI.toast(`Surat ${l.number} berhasil dibuat.`, "success");
    PPDIApp.rerender();
  }

  function openDocForm() {
    UI.openModal({
      title: "Tambah Arsip Dokumen Organisasi",
      body: `
        <form id="doc-form" class="form-grid">
          <div class="form-group span-2"><label class="form-label">Judul Dokumen <span class="req">*</span></label><input name="title" class="form-control" required /></div>
          <div class="form-group"><label class="form-label">Kategori</label><select name="category" class="form-control"><option value="sk">SK</option><option value="regulasi">Regulasi</option><option value="ad_art">AD/ART</option><option value="notulen">Notulen</option><option value="laporan">Laporan</option></select></div>
          <div class="form-group"><label class="form-label">Nomor Dokumen</label><input name="docNumber" class="form-control mono" /></div>
          <div class="form-group"><label class="form-label">Hak Akses</label><select name="visibility" class="form-control"><option value="anggota">Anggota</option><option value="pengurus">Pengurus</option><option value="publik">Publik</option><option value="terbatas">Terbatas</option></select></div>
          <div class="form-group"><label class="form-label">File Lampiran</label><input id="doc-file" type="file" class="form-control" /></div>
        </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.saveDoc()">Simpan Arsip</button>`
    });
  }

  function saveDoc() {
    const form = document.getElementById("doc-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const fi = document.getElementById("doc-file");
    const sizeKB = fi && fi.files[0] ? Math.max(1, Math.round(fi.files[0].size / 1024)) + " KB" : "250 KB";
    S.getState().documents.unshift({
      id: S.uid("d"),
      category: fd.get("category"),
      title: fd.get("title").trim(),
      docNumber: fd.get("docNumber").trim() || "ARS-" + Date.now().toString().slice(-4),
      size: sizeKB,
      visibility: fd.get("visibility"),
      uploadedAt: S.todayISO()
    });
    S.logAudit("UPLOAD_DOC", "documents", `Mengarsipkan dokumen ${fd.get("title")}.`);
    S.saveState();
    letterTab = "arsip";
    UI.closeModal();
    UI.toast("Dokumen berhasil ditambahkan ke arsip.", "success");
    PPDIApp.rerender();
  }

  // --------------------------------------------------------------------------
  // 5. AGENDA, KEGIATAN & ABSENSI QR
  // --------------------------------------------------------------------------
  function renderAgenda(el) {
    const st = S.getState();
    const events = [...st.events].sort((a, b) => b.date.localeCompare(a.date));

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Agenda, Kegiatan & Absensi QR</h3><p class="card-subtitle">Kalender organisasi, rapat, musyawarah, pelatihan, notulen, dan dokumentasi</p></div>
          <div class="flex gap-8 flex-wrap">
            <button class="btn ${agendaView === "list" ? "btn-primary" : "btn-outline"} btn-sm" onclick="PPDIPages.setAgendaView('list')">Daftar</button>
            <button class="btn ${agendaView === "calendar" ? "btn-primary" : "btn-outline"} btn-sm" onclick="PPDIPages.setAgendaView('calendar')">Kalender</button>
            ${S.can("agenda", "manage") ? `<button class="btn btn-gold btn-sm" onclick="PPDIPages.openEventForm()">+ Buat Agenda</button>` : ""}
          </div>
        </div>
        <div class="card-body">
          ${agendaView === "calendar" ? renderCalendar(events) : (events.length ? `
            <div class="grid-2">
              ${events.map((ev) => {
                const attCount = st.attendance.filter((a) => a.eventId === ev.id).length;
                return `<div class="card" style="box-shadow:none">
                  <div class="card-body">
                    <div class="flex justify-between items-center gap-8 mb-8">
                      <span class="badge badge-navy">${S.esc(ev.category.toUpperCase())}</span>
                      ${S.statusBadge(ev.status)}
                    </div>
                    <h4 style="margin:0 0 6px;font-size:15.5px;color:var(--navy-900)">${S.esc(ev.title)}</h4>
                    <div class="text-muted" style="font-size:12.5px">📅 ${S.formatDate(ev.date)} • ${S.esc(ev.time)}–${S.esc(ev.endTime)} WIB</div>
                    <div class="text-muted mb-8" style="font-size:12.5px">📍 ${S.esc(ev.location)}</div>
                    <p style="font-size:12.5px;color:var(--ink-2);margin:6px 0 12px">${S.esc(ev.description)}</p>
                    <div class="flex justify-between items-center flex-wrap gap-8" style="border-top:1px solid var(--border);padding-top:10px">
                      <span class="badge badge-gold">${attCount} Hadir</span>
                      <div class="flex gap-8">
                        <button class="btn btn-outline btn-xs" onclick="PPDIPages.showEventDetail('${ev.id}')">Notulen & Detail</button>
                        ${S.can("agenda", "checkin") ? `<button class="btn btn-primary btn-xs" onclick="PPDIPages.openAbsensiQR('${ev.id}')">Absensi QR</button>` : ""}
                      </div>
                    </div>
                  </div>
                </div>`;
              }).join("")}
            </div>` : `<div class="empty-state"><strong>Belum ada agenda kegiatan.</strong>Klik "+ Buat Agenda" untuk menjadwalkan rapat, musyawarah, atau pelatihan.</div>`)}
        </div>
      </div>
    `;
  }

  function shiftCalendarMonth(delta) {
    calMonth += delta;
    if (calMonth < 0) { calMonth = 11; calYear -= 1; }
    if (calMonth > 11) { calMonth = 0; calYear += 1; }
    PPDIApp.rerender();
  }

  function renderCalendar(events) {
    const days = ["Sen","Sel","Rab","Kam","Jum","Sab","Min"];
    const first = new Date(calYear, calMonth, 1);
    const startOffset = (first.getDay() + 6) % 7; // Senin=0 .. Minggu=6
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const todayStr = S.todayISO();
    const ym = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;

    let html = `
      <div class="flex justify-between items-center mb-12">
        <button type="button" class="btn btn-outline btn-xs" onclick="PPDIPages.shiftCalendarMonth(-1)">‹ Bulan Lalu</button>
        <strong style="font-size:14px;color:var(--navy-900)">${MONTH_NAMES_ID[calMonth]} ${calYear}</strong>
        <button type="button" class="btn btn-outline btn-xs" onclick="PPDIPages.shiftCalendarMonth(1)">Bulan Berikut ›</button>
      </div>
      <div class="calendar-grid">${days.map((d) => `<div class="cal-head">${d}</div>`).join("")}`;
    for (let i = 0; i < startOffset; i++) html += `<div class="cal-cell empty"></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${ym}-${String(d).padStart(2, "0")}`;
      const dayEvents = events.filter((e) => e.date === dateStr);
      html += `<div class="cal-cell ${dateStr === todayStr ? "today" : ""}">
        <span class="cal-day">${d}</span>
        ${dayEvents.map((e) => `<button class="cal-event-dot" title="${S.esc(e.title)}" onclick="PPDIPages.showEventDetail('${e.id}')">${S.esc(e.title)}</button>`).join("")}
      </div>`;
    }
    html += `</div>`;
    return html;
  }

  function setAgendaView(v) { agendaView = v; PPDIApp.rerender(); }

  function openAbsensiQR(eventId) {
    const st = S.getState();
    const ev = st.events.find((x) => x.id === eventId);
    if (!ev) return;
    const u = S.getCurrentUser();
    const absenUrl = S.buildEventCheckinUrl(ev);
    const qrSvg = global.PPDIQR.toSVG(absenUrl, { label: `QR Absensi ${ev.title}` });
    const attendees = st.attendance.filter((a) => a.eventId === ev.id);
    const activeMembers = st.members.filter((m) => m.status === "active");

    UI.openModal({
      title: `Absensi QR — ${ev.title}`,
      size: "lg",
      body: `
        <div class="grid-1-2">
          <div class="text-center" style="background:var(--navy-50);padding:16px;border-radius:12px;border:1px solid var(--border)">
            <div style="width:170px;height:170px;margin:0 auto;background:#fff;padding:8px;border-radius:10px;border:2px solid var(--gold-500)">${qrSvg}</div>
            <div class="mono fw-700 mt-8" style="font-size:12px;color:var(--navy-900)">${S.esc(ev.qrToken)}</div>
            <p class="text-muted" style="font-size:11.2px;margin:4px 0 8px">Pindai QR untuk membuka halaman absensi di aplikasi</p>
            <button type="button" class="btn btn-outline btn-xs" data-url="${S.esc(absenUrl)}" onclick="PPDIStore.copyText(this.dataset.url, 'Tautan absensi QR disalin!')">Salin Link Absensi</button>
          </div>
          <div>
            <h4 class="mt-0" style="color:var(--navy-900)">Check-in Kehadiran</h4>
            <div class="flex gap-8 flex-wrap mb-12">
              <select id="absen-member" class="form-control" style="flex:1;min-width:190px">
                ${u.role === "anggota" && u.memberId && S.memberById(u.memberId)
                  ? `<option value="${u.memberId}">${S.esc(S.memberById(u.memberId).fullName)}</option>`
                  : (activeMembers.length ? activeMembers.map((m) => `<option value="${m.id}">${S.esc(m.fullName)} — ${S.esc(S.villageName(m.villageId))}</option>`).join("") : `<option value="">(Belum ada anggota aktif)</option>`)}
              </select>
              <button class="btn btn-gold" onclick="PPDIPages.recordAttendance('${ev.id}','qr')" ${activeMembers.length ? "" : "disabled"}>Catat Hadir (QR)</button>
            </div>
            <div class="table-wrap" style="max-height:220px;overflow-y:auto">
              <table class="data-table">
                <thead><tr><th>Nama</th><th>Desa</th><th>Metode</th><th>Waktu</th></tr></thead>
                <tbody>
                  ${attendees.map((a) => {
                    const m = S.memberById(a.memberId);
                    return `<tr><td><strong>${S.esc(m ? m.fullName : "—")}</strong></td><td>${S.esc(m ? S.villageName(m.villageId) : "—")}</td><td><span class="badge badge-info">${a.method.toUpperCase()}</span></td><td style="font-size:11.5px">${S.formatDateTime(a.checkedInAt)}</td></tr>`;
                  }).join("") || `<tr><td colspan="4" class="text-center text-muted">Belum ada peserta tercatat.</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        </div>`,
      footer: `<button class="btn btn-primary" onclick="PPDIUI.closeModal()">Selesai</button>`
    });
  }

  function recordAttendance(eventId, method) {
    const st = S.getState();
    const sel = document.getElementById("absen-member");
    const memberId = sel ? sel.value : null;
    if (!memberId) return;
    if (st.attendance.some((a) => a.eventId === eventId && a.memberId === memberId)) {
      return UI.toast("Anggota tersebut sudah tercatat hadir pada kegiatan ini.", "warn");
    }
    st.attendance.unshift({ id: S.uid("att"), eventId, memberId, checkedInAt: new Date().toISOString(), method: method || "qr", status: "hadir" });
    const m = S.memberById(memberId);
    S.logAudit("ATTENDANCE", "events", `Absensi ${m ? m.fullName : ""} berhasil dicatat (${method}).`);
    S.saveState();
    UI.toast(`Kehadiran ${m ? m.fullName : ""} berhasil dicatat!`, "success");
    openAbsensiQR(eventId);
    PPDIApp.rerender();
  }

  function showEventDetail(eventId) {
    const st = S.getState();
    const ev = st.events.find((x) => x.id === eventId);
    if (!ev) return;
    const editable = S.can("agenda", "manage");
    UI.openModal({
      title: ev.title,
      size: "lg",
      body: `
        <div class="flex gap-8 flex-wrap mb-12">
          <span class="badge badge-navy">${S.esc(ev.category.toUpperCase())}</span>
          ${S.statusBadge(ev.status)}
          <span class="text-muted" style="font-size:12.5px">📅 ${S.formatDate(ev.date)} • ${S.esc(ev.time)}–${S.esc(ev.endTime)} WIB • 📍 ${S.esc(ev.location)}</span>
        </div>
        <p style="font-size:13px">${S.esc(ev.description)}</p>
        <div class="form-group mt-12">
          <label class="form-label">Notulen Rapat / Kegiatan</label>
          <textarea id="ev-minutes" class="form-control" ${editable ? "" : "readonly"}>${S.esc(ev.minutes || "")}</textarea>
        </div>
        <div class="form-group mt-12">
          <label class="form-label">Ringkasan Laporan Kegiatan</label>
          <textarea id="ev-report" class="form-control" ${editable ? "" : "readonly"}>${S.esc(ev.reportSummary || "")}</textarea>
        </div>
        <div class="mt-12" style="font-size:12.5px">
          <strong>Dokumentasi:</strong> ${(ev.documentation || []).length ? ev.documentation.map((f) => `<span class="badge badge-gold" style="margin-right:5px">📷 ${S.esc(f)}</span>`).join("") : `<span class="text-muted">Belum ada dokumentasi terunggah.</span>`}
        </div>`,
      footer: `
        <button class="btn btn-gold-outline" onclick="PPDIPages.openAbsensiQR('${ev.id}')">Buka Absensi QR</button>
        ${editable ? `<button class="btn btn-primary" onclick="PPDIPages.saveEventNotes('${ev.id}')">Simpan Notulen & Laporan</button>` : ""}
        <button class="btn btn-outline" onclick="PPDIUI.closeModal()">Tutup</button>`
    });
  }

  function saveEventNotes(id) {
    const ev = S.getState().events.find((x) => x.id === id);
    if (!ev) return;
    ev.minutes = document.getElementById("ev-minutes").value.trim();
    ev.reportSummary = document.getElementById("ev-report").value.trim();
    if (ev.minutes && ev.status === "terjadwal") ev.status = "selesai";
    S.logAudit("UPDATE", "events", `Memperbarui notulen & laporan kegiatan: ${ev.title}.`);
    S.saveState();
    UI.closeModal();
    UI.toast("Notulen dan laporan kegiatan tersimpan.", "success");
    PPDIApp.rerender();
  }

  function openEventForm() {
    UI.openModal({
      title: "Buat Agenda / Kegiatan Baru",
      body: `
        <form id="event-form" class="form-grid">
          <div class="form-group span-2"><label class="form-label">Nama Kegiatan <span class="req">*</span></label><input name="title" class="form-control" required placeholder="Rapat Koordinasi Triwulan I 2027" /></div>
          <div class="form-group"><label class="form-label">Kategori</label><select name="category" class="form-control"><option value="rapat">Rapat</option><option value="musyawarah">Musyawarah</option><option value="pelatihan">Pelatihan</option><option value="webinar">Webinar</option><option value="sosial">Sosial</option><option value="koordinasi">Koordinasi</option></select></div>
          <div class="form-group"><label class="form-label">Tanggal <span class="req">*</span></label><input name="date" type="date" class="form-control" required value="${S.todayISO()}" /></div>
          <div class="form-group"><label class="form-label">Jam Mulai</label><input name="time" type="time" class="form-control" value="09:00" /></div>
          <div class="form-group"><label class="form-label">Jam Selesai</label><input name="endTime" type="time" class="form-control" value="12:00" /></div>
          <div class="form-group span-2"><label class="form-label">Lokasi / Tautan <span class="req">*</span></label><input name="location" class="form-control" required placeholder="Aula Sekretariat / Zoom" /></div>
          <div class="form-group span-2"><label class="form-label">Deskripsi</label><textarea name="description" class="form-control"></textarea></div>
        </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.saveEvent()">Simpan Agenda</button>`
    });
  }

  function saveEvent() {
    const form = document.getElementById("event-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const ev = {
      id: S.uid("e"),
      title: fd.get("title").trim(),
      category: fd.get("category"),
      date: fd.get("date"),
      time: fd.get("time"),
      endTime: fd.get("endTime"),
      location: fd.get("location").trim(),
      description: fd.get("description").trim(),
      qrToken: "EVT-CHB-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      status: "terjadwal",
      minutes: "", reportSummary: "", documentation: []
    };
    S.getState().events.unshift(ev);
    S.logAudit("CREATE", "events", `Membuat agenda baru: ${ev.title} (${ev.date}).`);
    S.pushNotification(["all"], "Agenda Kegiatan Baru", `${ev.title} — ${S.formatDate(ev.date)} di ${ev.location}.`, "info", "agenda");
    S.saveState();
    UI.closeModal();
    UI.toast("Agenda baru ditambahkan beserta QR absensi.", "success");
    PPDIApp.rerender();
  }

  // --------------------------------------------------------------------------
  // 6. ADVOKASI & PENGADUAN
  // --------------------------------------------------------------------------
  function renderAdvokasi(el) {
    const u = S.getCurrentUser();
    let list = S.getVisibleComplaints();
    if (complaintFilter) list = list.filter((c) => c.status === complaintFilter);
    const catLabel = {
      administrasi: "Administrasi", siltap: "Penghasilan Tetap (Siltap)",
      status_kepegawaian: "Status Kepegawaian", perlindungan_profesi: "Perlindungan Profesi",
      konsultasi_hukum: "Konsultasi Hukum", lainnya: "Lainnya"
    };

    el.innerHTML = `
      <div class="grid-4 mb-16">
        <div class="stat-card"><div><div class="stat-label">Total Tiket</div><div class="stat-value">${S.getVisibleComplaints().length}</div></div><div class="stat-icon">${S.icon("ticket")}</div></div>
        <div class="stat-card danger"><div><div class="stat-label">Tiket Baru</div><div class="stat-value">${S.getVisibleComplaints().filter((c) => c.status === "open").length}</div></div><div class="stat-icon">${S.icon("inbox")}</div></div>
        <div class="stat-card gold"><div><div class="stat-label">Sedang Diproses</div><div class="stat-value">${S.getVisibleComplaints().filter((c) => ["verified","assigned","in_progress"].includes(c.status)).length}</div></div><div class="stat-icon">${S.icon("shield")}</div></div>
        <div class="stat-card success"><div><div class="stat-label">Selesai / Ditutup</div><div class="stat-value">${S.getVisibleComplaints().filter((c) => c.status === "closed").length}</div></div><div class="stat-icon">${S.icon("check")}</div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Layanan Advokasi, Konsultasi & Pengaduan Anggota</h3><p class="card-subtitle">Kerahasiaan pelapor dijaga sesuai kebijakan privasi organisasi</p></div>
          <div class="flex gap-8 flex-wrap">
            <select id="cmp-filter" class="form-control-inline">
              <option value="">Semua Status</option>
              <option value="open" ${complaintFilter === "open" ? "selected" : ""}>Tiket Dibuka</option>
              <option value="verified" ${complaintFilter === "verified" ? "selected" : ""}>Diverifikasi</option>
              <option value="assigned" ${complaintFilter === "assigned" ? "selected" : ""}>Ditugaskan</option>
              <option value="in_progress" ${complaintFilter === "in_progress" ? "selected" : ""}>Ditindaklanjuti</option>
              <option value="closed" ${complaintFilter === "closed" ? "selected" : ""}>Ditutup</option>
            </select>
            ${S.can("advokasi", "create") ? `<button class="btn btn-primary btn-sm" onclick="PPDIPages.openComplaintForm()">+ Ajukan Pengaduan</button>` : ""}
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>No. Tiket</th><th>Pelapor</th><th>Kategori</th><th>Judul Pengaduan</th><th>Urgensi</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              ${list.map((c) => {
                const m = S.memberById(c.memberId);
                const hideIdentity = u.role === "auditor" && c.isConfidential;
                return `<tr>
                  <td class="mono" style="font-size:12px"><strong>${S.esc(c.ticketNumber)}</strong></td>
                  <td>${hideIdentity ? `<span class="badge badge-muted">Dirahasiakan</span>` : `<strong>${S.esc(m ? m.fullName : (c.reporterName || "—"))}</strong><div class="text-muted" style="font-size:11.5px">Desa ${S.esc(S.villageName(c.villageId))}</div>`}</td>
                  <td>${S.esc(catLabel[c.category] || c.category)}</td>
                  <td><strong>${S.esc(c.title)}</strong><div class="text-muted" style="font-size:11.5px">${S.formatDate(c.createdAt)}</div></td>
                  <td><span class="badge ${c.urgency === "tinggi" ? "badge-danger" : c.urgency === "sedang" ? "badge-warn" : "badge-muted"}">${S.esc(c.urgency)}</span></td>
                  <td>${S.statusBadge(c.status)}</td>
                  <td><button class="btn btn-outline btn-xs" onclick="PPDIPages.showComplaintDetail('${c.id}')">Lihat & Proses</button></td>
                </tr>`;
              }).join("") || `<tr><td colspan="7"><div class="empty-state">Belum ada tiket pengaduan.</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
    const f = document.getElementById("cmp-filter");
    if (f) f.addEventListener("change", (e) => { complaintFilter = e.target.value; renderAdvokasi(el); });
  }

  function openComplaintForm() {
    const st = S.getState();
    const u = S.getCurrentUser();
    const myMember = u.memberId ? S.memberById(u.memberId) : null;
    const availMembers = st.members.filter((m) => u.role !== "pengurus_desa" || m.villageId === u.villageId);
    UI.openModal({
      title: "Ajukan Pengaduan / Konsultasi Advokasi",
      body: `
        <form id="complaint-form" class="form-grid">
          ${u.role !== "anggota" ? `<div class="form-group span-2">
            <label class="form-label">Pelapor</label>
            ${availMembers.length
              ? `<select name="memberId" class="form-control">${availMembers.map((m) => `<option value="${m.id}" ${myMember && myMember.id === m.id ? "selected" : ""}>${S.esc(m.fullName)} — Desa ${S.esc(S.villageName(m.villageId))}</option>`).join("")}</select>`
              : `<input name="reporterName" class="form-control" placeholder="Nama pelapor (opsional jika belum ada data anggota)" value="${S.esc(u.name)}" />`}
          </div>` : ""}
          <div class="form-group">
            <label class="form-label">Kategori</label>
            <select name="category" class="form-control">
              <option value="administrasi">Administrasi</option>
              <option value="siltap">Penghasilan Tetap (Siltap)</option>
              <option value="status_kepegawaian">Status Kepegawaian</option>
              <option value="perlindungan_profesi">Perlindungan Profesi</option>
              <option value="konsultasi_hukum">Konsultasi Hukum</option>
              <option value="lainnya">Lainnya</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Tingkat Urgensi</label>
            <select name="urgency" class="form-control"><option value="rendah">Rendah</option><option value="sedang" selected>Sedang</option><option value="tinggi">Tinggi</option></select>
          </div>
          <div class="form-group span-2"><label class="form-label">Judul Pengaduan <span class="req">*</span></label><input name="title" class="form-control" required placeholder="Ringkasan pokok permasalahan" /></div>
          <div class="form-group span-2"><label class="form-label">Uraian / Kronologi <span class="req">*</span></label><textarea name="description" class="form-control" required style="min-height:110px"></textarea></div>
          <div class="form-group"><label class="form-label">Dokumen Pendukung</label><input id="cmp-file" type="file" class="form-control" /></div>
          <div class="form-group" style="justify-content:center">
            <label class="flex items-center gap-8" style="font-size:12.5px"><input name="isConfidential" type="checkbox" checked /> Tandai sebagai laporan <strong>Rahasia</strong></label>
          </div>
        </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.saveComplaint()">Kirim Tiket Pengaduan</button>`
    });
  }

  function saveComplaint() {
    const form = document.getElementById("complaint-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const u = S.getCurrentUser();
    const memberId = u.role === "anggota" ? u.memberId : (fd.get("memberId") || null);
    const m = memberId ? S.memberById(memberId) : null;
    const fi = document.getElementById("cmp-file");
    const c = {
      id: S.uid("c"),
      ticketNumber: S.generateTicketNumber(),
      memberId,
      reporterName: m ? m.fullName : (fd.get("reporterName") || u.name),
      villageId: m ? m.villageId : (u.villageId || "v01"),
      category: fd.get("category"),
      urgency: fd.get("urgency"),
      title: fd.get("title").trim(),
      description: fd.get("description").trim(),
      attachmentName: fi && fi.files[0] ? fi.files[0].name : "",
      isConfidential: fd.get("isConfidential") === "on",
      status: "open",
      assignedTo: null,
      resolutionSummary: "",
      createdAt: new Date().toISOString(),
      logs: [{ at: new Date().toISOString(), actor: u.name, from: null, to: "open", note: "Tiket pengaduan berhasil dibuat dan menunggu verifikasi pengurus." }]
    };
    S.getState().complaints.unshift(c);
    S.logAudit("CREATE_TICKET", "complaints", `Membuat tiket pengaduan ${c.ticketNumber} (${c.category}).`);
    S.pushNotification(["super_admin","ketua_pk","sekretaris"], "Tiket Advokasi Baru", `${c.ticketNumber}: ${c.title}`, c.urgency === "tinggi" ? "warning" : "info", "advokasi");
    S.saveState();
    UI.closeModal();
    UI.toast(`Tiket ${c.ticketNumber} berhasil dikirim.`, "success");
    PPDIApp.rerender();
  }

  function showComplaintDetail(id) {
    const st = S.getState();
    const c = st.complaints.find((x) => x.id === id);
    if (!c) return;
    const u = S.getCurrentUser();
    const m = S.memberById(c.memberId);
    const assigned = c.assignedTo ? S.userById(c.assignedTo) : null;
    const canManage = S.can("advokasi", "manage") && c.status !== "closed";
    const hideIdentity = u.role === "auditor" && c.isConfidential;

    UI.openModal({
      title: `Tiket ${c.ticketNumber} — ${c.title}`,
      size: "lg",
      body: `
        <div class="flex flex-wrap gap-8 items-center mb-12">
          ${S.statusBadge(c.status)}
          <span class="badge ${c.urgency === "tinggi" ? "badge-danger" : "badge-warn"}">Urgensi: ${S.esc(c.urgency)}</span>
          ${c.isConfidential ? `<span class="badge badge-navy">🔒 Rahasia</span>` : ""}
          <span class="text-muted" style="font-size:12px">Ditangani oleh: <strong>${S.esc(assigned ? assigned.name : "Belum ditugaskan")}</strong></span>
        </div>
        <div style="background:var(--navy-50);padding:13px;border-radius:10px;font-size:13px" class="mb-16">
          <div><strong>Pelapor:</strong> ${hideIdentity ? "Dirahasiakan (UU PDP)" : `${S.esc(m ? m.fullName : (c.reporterName || "—"))} (Desa ${S.esc(S.villageName(c.villageId))})`}</div>
          <p style="margin:8px 0 4px">${S.esc(c.description)}</p>
          ${c.attachmentName ? `<div class="text-muted" style="font-size:12px">📎 Lampiran: ${S.esc(c.attachmentName)}</div>` : ""}
        </div>
        ${c.resolutionSummary ? `<div class="callout success mb-16"><strong>Hasil Penanganan:</strong> ${S.esc(c.resolutionSummary)}</div>` : ""}
        <h4 class="mt-0 mb-8" style="color:var(--navy-900)">Riwayat Penanganan (Timeline)</h4>
        <div class="timeline mb-16">
          ${c.logs.map((lg) => `<div class="timeline-item">
            <strong>${S.esc(lg.actor)}</strong> → ${S.statusBadge(lg.to)}
            <p>${S.esc(lg.note)}</p>
            <small>${S.formatDateTime(lg.at)}</small>
          </div>`).join("")}
        </div>
        ${canManage ? `
          <div style="border-top:1px solid var(--border);padding-top:14px">
            <h4 class="mt-0 mb-8" style="color:var(--navy-900)">Tindak Lanjut Pengurus / Tim Advokasi</h4>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Ubah Status</label>
                <select id="cmp-next-status" class="form-control">
                  <option value="verified" ${c.status === "open" ? "selected" : ""}>Verifikasi & Klasifikasi</option>
                  <option value="assigned" ${c.status === "verified" ? "selected" : ""}>Tugaskan ke Tim Advokasi</option>
                  <option value="in_progress" ${c.status === "assigned" ? "selected" : ""}>Konsultasi & Tindak Lanjut</option>
                  <option value="closed">Tutup Tiket (Selesai)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Penanggung Jawab</label>
                <select id="cmp-assignee" class="form-control">
                  ${st.users.filter((x) => ["super_admin","ketua_pk","sekretaris"].includes(x.role)).map((x) => `<option value="${x.id}" ${(c.assignedTo || u.id) === x.id ? "selected" : ""}>${S.esc(x.name)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group span-2">
                <label class="form-label">Catatan Tindak Lanjut / Ringkasan Hasil</label>
                <textarea id="cmp-note" class="form-control" placeholder="Catat hasil verifikasi, konsultasi, atau penyelesaian..."></textarea>
              </div>
            </div>
          </div>` : ""}`,
      footer: `
        ${canManage ? `<button class="btn btn-primary" onclick="PPDIPages.updateComplaint('${c.id}')">Simpan Tindak Lanjut</button>` : ""}
        <button class="btn btn-outline" onclick="PPDIUI.closeModal()">Tutup</button>`
    });
  }

  function updateComplaint(id) {
    const c = S.getState().complaints.find((x) => x.id === id);
    if (!c) return;
    const u = S.getCurrentUser();
    const toStatus = document.getElementById("cmp-next-status").value;
    const assignee = document.getElementById("cmp-assignee").value;
    const note = document.getElementById("cmp-note").value.trim() || "Pembaruan status penanganan pengaduan.";
    const prev = c.status;
    c.status = toStatus;
    c.assignedTo = assignee;
    if (toStatus === "closed") c.resolutionSummary = note;
    c.logs.push({ at: new Date().toISOString(), actor: u.name, from: prev, to: toStatus, note });
    S.logAudit("UPDATE_TICKET", "complaints", `Tiket ${c.ticketNumber} diubah ${prev} → ${toStatus}.`);
    S.pushNotification(["anggota","pengurus_desa"], `Update Tiket ${c.ticketNumber}`, `Status berubah menjadi "${toStatus}": ${note}`, "info", "advokasi");
    S.saveState();
    UI.closeModal();
    UI.toast(`Tiket ${c.ticketNumber} diperbarui.`, "success");
    PPDIApp.rerender();
  }

  global.PPDIPages = Object.assign(global.PPDIPages || {}, {
    renderSurat, setLetterTab, previewLetter, printLetter, approveLetter, openLetterForm, saveLetter, openDocForm, saveDoc,
    renderAgenda, setAgendaView, shiftCalendarMonth, openAbsensiQR, recordAttendance, showEventDetail, saveEventNotes, openEventForm, saveEvent,
    renderAdvokasi, openComplaintForm, saveComplaint, showComplaintDetail, updateComplaint
  });
})(window);
