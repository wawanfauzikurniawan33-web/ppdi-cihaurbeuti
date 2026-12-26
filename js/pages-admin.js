/* ============================================================================
   Modul Administrasi: Keuangan Organisasi, Pendidikan & Pengembangan SDM,
   Laporan & Export, Pengaturan (Desa, RBAC, Audit, Privasi UU PDP, Backup)
   ============================================================================ */
(function (global) {
  "use strict";

  const S = global.PPDIStore;
  const UI = global.PPDIUI;
  const C = global.PPDICharts;

  let financeTab = "kas";
  let settingsTab = "profil";

  // --------------------------------------------------------------------------
  // 7. KEUANGAN ORGANISASI & IURAN
  // --------------------------------------------------------------------------
  function renderKeuangan(el) {
    const st = S.getState();
    const u = S.getCurrentUser();
    const fin = S.getFinanceSummary();
    const visDues = st.dues.filter((d) =>
      u.role === "anggota" ? d.memberId === u.memberId :
      u.role === "pengurus_desa" ? d.villageId === u.villageId : true
    );
    const lunasCount = visDues.filter((d) => d.status === "lunas").length;
    const txAsc = [...st.transactions].sort((a, b) => b.date.localeCompare(a.date));

    // Ringkasan bulanan Agustus–Desember 2026
    const months = [["08","Agu"],["09","Sep"],["10","Okt"],["11","Nov"],["12","Des"]];
    const incSeries = months.map(([mm]) => st.transactions.filter((t) => t.type === "pemasukan" && t.date.startsWith(`2026-${mm}`)).reduce((s, t) => s + Number(t.amount), 0));
    const expSeries = months.map(([mm]) => st.transactions.filter((t) => t.type === "pengeluaran" && t.date.startsWith(`2026-${mm}`)).reduce((s, t) => s + Number(t.amount), 0));

    el.innerHTML = `
      <div class="grid-4 mb-16">
        <div class="stat-card success"><div><div class="stat-label">Saldo Kas Saat Ini</div><div class="stat-value" style="font-size:21px">${S.formatRupiah(fin.balance)}</div><div class="stat-meta">Transparan & dapat diaudit</div></div><div class="stat-icon">${S.icon("wallet")}</div></div>
        <div class="stat-card"><div><div class="stat-label">Total Penerimaan</div><div class="stat-value" style="font-size:21px">${S.formatRupiah(fin.income)}</div><div class="stat-meta">Iuran, donasi & saldo awal</div></div><div class="stat-icon">${S.icon("trendUp")}</div></div>
        <div class="stat-card danger"><div><div class="stat-label">Total Pengeluaran</div><div class="stat-value" style="font-size:21px">${S.formatRupiah(fin.expense)}</div><div class="stat-meta">Operasional, kegiatan & advokasi</div></div><div class="stat-icon">${S.icon("trendDown")}</div></div>
        <div class="stat-card gold"><div><div class="stat-label">Iuran Des 2026 Lunas</div><div class="stat-value">${lunasCount}/${visDues.length}</div><div class="stat-meta">${S.formatRupiah(st.organization.duesAmount)} / anggota</div></div><div class="stat-icon">${S.icon("card")}</div></div>
      </div>

      <div class="card mb-16">
        <div class="card-header">
          <div><h3 class="card-title">Grafik Penerimaan & Pengeluaran Bulanan (2026)</h3><p class="card-subtitle">Ringkasan arus kas PPDI PK Kecamatan Cihaurbeuti</p></div>
          <div class="flex gap-8 flex-wrap">
            ${S.can("keuangan", "manage") ? `<button class="btn btn-primary btn-sm" onclick="PPDIPages.openTxForm()">+ Catat Transaksi</button>` : ""}
            ${S.can("laporan", "export") ? `<button class="btn btn-outline btn-sm" onclick="PPDIPages.exportFinanceCSV()">Export Excel/CSV</button>` : ""}
            <button class="btn btn-gold-outline btn-sm" onclick="PPDIPages.printFinanceReport()">Cetak Laporan PDF</button>
          </div>
        </div>
        <div class="card-body">${C.renderDualBarChart(months.map((m) => m[1]), incSeries, expSeries)}</div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="tabs">
            <button class="tab-btn ${financeTab === "kas" ? "active" : ""}" onclick="PPDIPages.setFinanceTab('kas')">Buku Kas & Transaksi</button>
            <button class="tab-btn ${financeTab === "iuran" ? "active" : ""}" onclick="PPDIPages.setFinanceTab('iuran')">${u.role === "anggota" ? "Status Iuran Saya" : "Iuran Anggota (Des 2026)"}</button>
            <button class="tab-btn ${financeTab === "laporan" ? "active" : ""}" onclick="PPDIPages.setFinanceTab('laporan')">Laporan Bulanan / Tahunan</button>
          </div>

          ${financeTab === "kas" ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Kode</th><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Uraian</th><th>Bukti</th><th class="text-right">Nominal</th></tr></thead>
                <tbody>
                  ${txAsc.map((t) => `<tr>
                    <td class="mono" style="font-size:12px">${S.esc(t.code)}</td>
                    <td>${S.formatDate(t.date)}</td>
                    <td>${S.statusBadge(t.type)}</td>
                    <td>${S.esc(t.category)}</td>
                    <td>${S.esc(t.description)}</td>
                    <td><span class="badge badge-muted">📎 ${S.esc(t.proof || "—")}</span></td>
                    <td class="text-right fw-700 ${t.type === "pemasukan" ? "text-success" : "text-danger"}">${t.type === "pemasukan" ? "+" : "-"} ${S.formatRupiah(t.amount)}</td>
                  </tr>`).join("") || `<tr><td colspan="7"><div class="empty-state"><strong>Belum ada transaksi kas.</strong>Saldo awal Rp 0 — klik "+ Catat Transaksi" untuk mulai mencatat.</div></td></tr>`}
                </tbody>
              </table>
            </div>` : financeTab === "iuran" ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Anggota</th><th>Asal Desa</th><th>Periode</th><th>Nominal</th><th>Status</th><th>Tgl Bayar</th>${S.can("keuangan", "manage") ? "<th>Aksi</th>" : ""}</tr></thead>
                <tbody>
                  ${visDues.map((d) => {
                    const m = S.memberById(d.memberId);
                    return `<tr>
                      <td><strong>${S.esc(m ? m.fullName : "—")}</strong></td>
                      <td>Desa ${S.esc(S.villageName(d.villageId))}</td>
                      <td>${d.month}/${d.year}</td>
                      <td>${S.formatRupiah(d.amount)}</td>
                      <td>${S.statusBadge(d.status)}</td>
                      <td>${d.paidAt ? `${S.formatDate(d.paidAt)} <small class="text-muted">(${S.esc(d.paymentMethod || "")})</small>` : "—"}</td>
                      ${S.can("keuangan", "manage") ? `<td>${d.status !== "lunas" ? `<button class="btn btn-success btn-xs" onclick="PPDIPages.markDuePaid('${d.id}')">Tandai Lunas</button>` : `<span class="text-muted" style="font-size:12px">Tercatat</span>`}</td>` : ""}
                    </tr>`;
                  }).join("") || `<tr><td colspan="7"><div class="empty-state"><strong>Belum ada tagihan iuran.</strong>Tagihan otomatis dibuat saat anggota diaktifkan.</div></td></tr>`}
                </tbody>
              </table>
            </div>` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Periode</th><th class="text-right">Pemasukan</th><th class="text-right">Pengeluaran</th><th class="text-right">Surplus / Defisit</th></tr></thead>
                <tbody>
                  ${months.map(([mm, lbl], idx) => {
                    const diff = incSeries[idx] - expSeries[idx];
                    return `<tr>
                      <td><strong>${lbl} 2026</strong></td>
                      <td class="text-right text-success">${S.formatRupiah(incSeries[idx])}</td>
                      <td class="text-right text-danger">${S.formatRupiah(expSeries[idx])}</td>
                      <td class="text-right fw-700">${S.formatRupiah(diff)}</td>
                    </tr>`;
                  }).join("")}
                  <tr style="background:var(--navy-50)">
                    <td><strong>TOTAL KUMULATIF (Termasuk Saldo Awal)</strong></td>
                    <td class="text-right fw-700 text-success">${S.formatRupiah(fin.income)}</td>
                    <td class="text-right fw-700 text-danger">${S.formatRupiah(fin.expense)}</td>
                    <td class="text-right fw-700" style="color:var(--navy-900)">${S.formatRupiah(fin.balance)}</td>
                  </tr>
                </tbody>
              </table>
            </div>`}
        </div>
      </div>
    `;
  }

  function setFinanceTab(t) { financeTab = t; PPDIApp.rerender(); }

  function openTxForm() {
    UI.openModal({
      title: "Catat Transaksi Kas Organisasi",
      body: `
        <form id="tx-form" class="form-grid">
          <div class="form-group"><label class="form-label">Jenis Transaksi</label><select name="type" class="form-control"><option value="pemasukan">Pemasukan</option><option value="pengeluaran">Pengeluaran</option></select></div>
          <div class="form-group"><label class="form-label">Tanggal</label><input name="date" type="date" class="form-control" required value="${new Date().toISOString().slice(0, 10)}" /></div>
          <div class="form-group"><label class="form-label">Kategori</label><input name="category" class="form-control" required placeholder="Iuran / Donasi / Rapat / Operasional" /></div>
          <div class="form-group"><label class="form-label">Nominal (Rp) <span class="req">*</span></label><input name="amount" type="number" min="1000" step="500" class="form-control" required placeholder="150000" /></div>
          <div class="form-group span-2"><label class="form-label">Uraian Transaksi <span class="req">*</span></label><textarea name="description" class="form-control" required></textarea></div>
          <div class="form-group span-2"><label class="form-label">Bukti Transaksi (Nota / Kwitansi)</label><input id="tx-proof" type="file" class="form-control" /></div>
        </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.saveTx()">Simpan Transaksi</button>`
    });
  }

  function saveTx() {
    const form = document.getElementById("tx-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const fi = document.getElementById("tx-proof");
    const tx = {
      id: S.uid("t"),
      code: S.generateTxCode(),
      type: fd.get("type"),
      date: fd.get("date"),
      category: fd.get("category").trim(),
      amount: Number(fd.get("amount")),
      description: fd.get("description").trim(),
      proof: fi && fi.files[0] ? fi.files[0].name : "Tanpa_Lampiran"
    };
    S.getState().transactions.unshift(tx);
    S.logAudit("CREATE_TX", "transactions", `Mencatat ${tx.type} ${tx.code} (${S.formatRupiah(tx.amount)}) — ${tx.description}.`);
    S.saveState();
    UI.closeModal();
    UI.toast(`Transaksi ${tx.code} tersimpan.`, "success");
    PPDIApp.rerender();
  }

  function markDuePaid(id) {
    const st = S.getState();
    const d = st.dues.find((x) => x.id === id);
    if (!d) return;
    d.status = "lunas";
    d.paidAt = new Date().toISOString().slice(0, 10);
    d.paymentMethod = "Tunai Kolektif";
    const m = S.memberById(d.memberId);
    const tx = {
      id: S.uid("t"), code: S.generateTxCode(), type: "pemasukan", category: "Iuran Anggota",
      date: d.paidAt, amount: d.amount,
      description: `Iuran ${d.month}/${d.year} a.n. ${m ? m.fullName : ""} (Desa ${S.villageName(d.villageId)})`,
      proof: `KW_${d.id}.pdf`
    };
    st.transactions.unshift(tx);
    S.logAudit("PAY_DUES", "dues", `Mencatat pelunasan iuran ${m ? m.fullName : ""} (${S.formatRupiah(d.amount)}).`);
    S.saveState();
    UI.toast("Iuran ditandai Lunas dan otomatis masuk Buku Kas.", "success");
    PPDIApp.rerender();
  }

  function exportFinanceCSV() {
    S.exportCSV(
      "laporan_keuangan_ppdi_cihaurbeuti.csv",
      ["Kode", "Tanggal", "Jenis", "Kategori", "Uraian", "Nominal", "Bukti"],
      S.getState().transactions.map((t) => [t.code, t.date, t.type, t.category, t.description, t.amount, t.proof || ""])
    );
  }

  function printFinanceReport() {
    const org = S.getState().organization;
    const fin = S.getFinanceSummary();
    UI.printHtml(`<div class="letter-sheet">
      <div class="kop-surat">
        <img src="assets/logo-ppdi.png" alt="Logo Resmi PPDI" />
        <div class="kop-text">
          <div class="kop-l1">PERSATUAN PERANGKAT DESA INDONESIA (PPDI)</div>
          <div class="kop-l2">PENGURUS KECAMATAN CIHAURBEUTI</div>
          <div class="kop-l3">LAPORAN KEUANGAN ORGANISASI — TRANSPARANSI KAS</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:14px;font-size:13px">
        <div><strong>Total Penerimaan:</strong> ${S.formatRupiah(fin.income)}</div>
        <div><strong>Total Pengeluaran:</strong> ${S.formatRupiah(fin.expense)}</div>
        <div><strong>Saldo Akhir:</strong> ${S.formatRupiah(fin.balance)}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead><tr style="background:#0A1D37;color:#fff"><th style="padding:7px;text-align:left">Tanggal</th><th style="padding:7px;text-align:left">Kode</th><th style="padding:7px;text-align:left">Uraian</th><th style="padding:7px;text-align:right">Nominal</th></tr></thead>
        <tbody>
          ${S.getState().transactions.map((t) => `<tr>
            <td style="padding:6px;border-bottom:1px solid #e2e8f0">${S.formatDate(t.date)}</td>
            <td style="padding:6px;border-bottom:1px solid #e2e8f0">${S.esc(t.code)}</td>
            <td style="padding:6px;border-bottom:1px solid #e2e8f0">${S.esc(t.description)}</td>
            <td style="padding:6px;border-bottom:1px solid #e2e8f0;text-align:right">${t.type === "pemasukan" ? "+" : "-"} ${S.formatRupiah(t.amount)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
      <div style="margin-top:28px;font-size:12px;text-align:right">Cihaurbeuti, ${S.formatDate(new Date().toISOString())}<br/>Mengetahui Ketua PK: <strong>${S.esc(S.getChairpersonName() || "........................")}</strong></div>
    </div>`);
  }

  // --------------------------------------------------------------------------
  // 8. PENDIDIKAN & PENGEMBANGAN SDM
  // --------------------------------------------------------------------------
  function renderPelatihan(el) {
    const st = S.getState();
    const u = S.getCurrentUser();
    const prog = st.quizProgress[u.id] || {};
    const doneCount = st.trainingModules.filter((m) => prog[m.id] && prog[m.id].passed).length;
    const pct = st.trainingModules.length ? Math.round((doneCount / st.trainingModules.length) * 100) : 0;

    el.innerHTML = `
      <div class="card mb-16">
        <div class="card-body">
          <div class="flex flex-wrap justify-between items-center gap-12">
            <div>
              <h3 class="card-title">Progres Pengembangan Kompetensi Saya</h3>
              <p class="card-subtitle">${doneCount} dari ${st.trainingModules.length} modul selesai dengan evaluasi kuis</p>
            </div>
            <div class="flex gap-8 items-center">
              <span class="badge badge-gold" style="font-size:13px">${pct}% Selesai</span>
              ${S.can("pelatihan", "manage") ? `<button class="btn btn-primary btn-sm" onclick="PPDIPages.openTrainingForm()">+ Tambah Modul</button>` : ""}
            </div>
          </div>
          <div class="progress-track mt-12"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      </div>

      ${st.trainingModules.length ? `<div class="grid-2">
        ${st.trainingModules.map((mod) => {
          const mp = prog[mod.id];
          return `<div class="card">
            <div class="card-body">
              <div class="flex justify-between items-center gap-8 mb-8">
                <span class="badge badge-navy">${S.esc(mod.category.toUpperCase())}</span>
                ${mp && mp.passed ? `<span class="badge badge-success">Lulus (${mp.score}%)</span>` : `<span class="badge badge-muted">⏱ ${mod.durationMin} menit</span>`}
              </div>
              <h3 style="margin:0 0 6px;font-size:16px;color:var(--navy-900)">${S.esc(mod.title)}</h3>
              <div class="text-muted mb-8" style="font-size:12px">Narasumber: ${S.esc(mod.speaker)}</div>
              <p style="font-size:13px;color:var(--ink-2)">${S.esc(mod.summary)}</p>
              <ul style="font-size:12.5px;color:var(--ink-2);padding-left:18px;margin:8px 0 14px">
                ${(mod.keyPoints || []).map((kp) => `<li style="margin-bottom:4px">${S.esc(kp)}</li>`).join("")}
              </ul>
              ${(mod.quiz || []).length ? `<button class="btn ${mp && mp.passed ? "btn-outline" : "btn-gold"} btn-sm" onclick="PPDIPages.openQuiz('${mod.id}')">
                ${mp && mp.passed ? "Ulangi Evaluasi Kompetensi" : "Mulai Evaluasi Kompetensi"}
              </button>` : ""}
            </div>
          </div>`;
        }).join("")}
      </div>` : `<div class="card"><div class="card-body"><div class="empty-state"><strong>Belum ada modul pelatihan.</strong>Klik "+ Tambah Modul" untuk menambahkan materi regulasi desa, sosialisasi, atau webinar.</div></div></div>`}
    `;
  }

  function openQuiz(modId) {
    const mod = S.getState().trainingModules.find((x) => x.id === modId);
    if (!mod) return;
    UI.openModal({
      title: `Evaluasi Kompetensi — ${mod.title}`,
      body: `<form id="quiz-form">
        ${mod.quiz.map((q, qi) => `<div style="margin-bottom:16px;padding:12px;background:var(--navy-50);border-radius:10px">
          <div class="fw-700 mb-8">${qi + 1}. ${S.esc(q.q)}</div>
          ${q.opts.map((opt, oi) => `<label class="flex items-center gap-8" style="padding:5px 0;font-size:13px;cursor:pointer">
            <input type="radio" name="q_${qi}" value="${oi}" required /> <span>${S.esc(opt)}</span>
          </label>`).join("")}
        </div>`).join("")}
      </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.submitQuiz('${mod.id}')">Kirim Jawaban</button>`
    });
  }

  function submitQuiz(modId) {
    const form = document.getElementById("quiz-form");
    if (!form.reportValidity()) return;
    const mod = S.getState().trainingModules.find((x) => x.id === modId);
    const fd = new FormData(form);
    let correct = 0;
    mod.quiz.forEach((q, qi) => { if (Number(fd.get(`q_${qi}`)) === q.ans) correct++; });
    const score = Math.round((correct / mod.quiz.length) * 100);
    const st = S.getState();
    const u = S.getCurrentUser();
    st.quizProgress[u.id] = st.quizProgress[u.id] || {};
    st.quizProgress[u.id][modId] = { score, passed: score >= 70, at: new Date().toISOString() };
    S.logAudit("QUIZ_SUBMIT", "training_modules", `Menyelesaikan evaluasi "${mod.title}" dengan skor ${score}%.`);
    S.saveState();
    UI.closeModal();
    UI.toast(score >= 70 ? `Selamat! Skor Anda ${score}% (Lulus).` : `Skor Anda ${score}%. Silakan ulangi materi.`, score >= 70 ? "success" : "warn");
    PPDIApp.rerender();
  }

  // --------------------------------------------------------------------------
  // 9. LAPORAN & EXPORT CENTER
  // --------------------------------------------------------------------------
  function renderLaporan(el) {
    const st = S.getState();
    const u = S.getCurrentUser();
    const villageRows = st.villages
      .filter((v) => u.role !== "pengurus_desa" || v.id === u.villageId)
      .map((v) => {
        const ms = st.members.filter((m) => m.villageId === v.id);
        const active = ms.filter((m) => m.status === "active").length;
        const paid = st.dues.filter((d) => d.villageId === v.id && d.status === "lunas").length;
        const cmp = st.complaints.filter((c) => c.villageId === v.id).length;
        return { v, total: ms.length, active, paid, cmp };
      });

    el.innerHTML = `
      <div class="grid-3 mb-16">
        <div class="card"><div class="card-body">
          <h4 class="mt-0" style="color:var(--navy-900)">Rekap Data Anggota</h4>
          <p class="text-muted" style="font-size:12.5px">Data terstruktur per desa (NIK otomatis termasking sesuai UU PDP).</p>
          <button class="btn btn-primary btn-sm" onclick="PPDIPages.exportMembersCSV()">Unduh Excel / CSV</button>
        </div></div>
        <div class="card"><div class="card-body">
          <h4 class="mt-0" style="color:var(--navy-900)">Laporan Keuangan</h4>
          <p class="text-muted" style="font-size:12.5px">Buku kas, pemasukan, pengeluaran, dan rekap iuran.</p>
          <div class="flex gap-8"><button class="btn btn-primary btn-sm" onclick="PPDIPages.exportFinanceCSV()">CSV</button><button class="btn btn-gold-outline btn-sm" onclick="PPDIPages.printFinanceReport()">Cetak PDF</button></div>
        </div></div>
        <div class="card"><div class="card-body">
          <h4 class="mt-0" style="color:var(--navy-900)">Rekap Advokasi & Surat</h4>
          <p class="text-muted" style="font-size:12.5px">Statistik penanganan tiket (tanpa membuka data rahasia) & arsip surat.</p>
          <button class="btn btn-primary btn-sm" onclick="PPDIPages.exportVillageRecapCSV()">Unduh Rekap Desa</button>
        </div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Matriks Rekapitulasi per Desa (Kec. Cihaurbeuti)</h3><p class="card-subtitle">Ringkasan keanggotaan, iuran Desember 2026, dan tiket pengaduan</p></div>
          <button class="btn btn-outline btn-sm" onclick="PPDIPages.exportVillageRecapCSV()">Export Tabel CSV</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Kode</th><th>Nama Desa</th><th>Total Terdaftar</th><th>Anggota Aktif</th><th>Iuran Lunas</th><th>Tiket Advokasi</th></tr></thead>
            <tbody>
              ${villageRows.map((r) => `<tr>
                <td class="mono">${S.esc(r.v.code)}</td>
                <td><strong>Desa ${S.esc(r.v.name)}</strong></td>
                <td>${r.total}</td>
                <td><span class="badge badge-success">${r.active}</span></td>
                <td>${r.paid}</td>
                <td>${r.cmp}</td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function exportVillageRecapCSV() {
    const st = S.getState();
    S.exportCSV(
      "rekap_desa_ppdi_cihaurbeuti.csv",
      ["Kode", "Desa", "Total Terdaftar", "Aktif", "Iuran Lunas Des 2026", "Tiket Advokasi"],
      st.villages.map((v) => [
        v.code, v.name,
        st.members.filter((m) => m.villageId === v.id).length,
        st.members.filter((m) => m.villageId === v.id && m.status === "active").length,
        st.dues.filter((d) => d.villageId === v.id && d.status === "lunas").length,
        st.complaints.filter((c) => c.villageId === v.id).length
      ])
    );
  }

  // --------------------------------------------------------------------------
  // 10. PENGATURAN, REGULASI, RBAC, AUDIT LOG & BACKUP
  // --------------------------------------------------------------------------
  function renderPengaturan(el) {
    const st = S.getState();
    const isAdmin = S.can("pengaturan", "manage");

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Pengaturan Sistem, Kepatuhan & Audit</h3><p class="card-subtitle">Konfigurasi organisasi, landasan regulasi, matriks RBAC, UU PDP, dan pencadangan data</p></div>
        </div>
        <div class="card-body">
          <div class="tabs">
            ${[["profil","Profil Organisasi"],["akun","Akun Pengguna"],["cloud","Sinkronisasi Cloud"],["tampilan","Tampilan & Mata"],["regulasi","Regulasi"],["desa","11 Desa"],["rbac","Hak Akses"],["audit","Audit Log"],["privasi","Backup & Privasi"]].map(([k, lbl]) => `
              <button class="tab-btn ${settingsTab === k ? "active" : ""}" onclick="PPDIPages.setSettingsTab('${k}')">${lbl}</button>`).join("")}
          </div>

          ${settingsTab === "cloud" ? (() => {
            const cfg = global.PPDICloud ? global.PPDICloud.getConfig() : { url: "", anonKey: "" };
            const sess = global.PPDICloud ? global.PPDICloud.getSession() : null;
            return `
              <div class="callout ${cfg.url ? "success" : "gold"} mb-16" style="font-size:12.5px">
                <strong>Status Server Cloud:</strong> ${cfg.url ? `Terhubung otomatis ke Supabase (<span class="mono">${S.esc(cfg.url)}</span>)${sess && sess.user ? ` • Aktif sebagai: <strong>${S.esc(sess.user.name)} (${S.esc(S.ROLE_LABELS[sess.user.role] || sess.user.role)})</strong>` : " • Belum login."}` : "Belum terhubung."}
              </div>
              <div class="flex gap-8 flex-wrap mb-16">
                <button type="button" class="btn btn-primary btn-sm" onclick="PPDIPages.syncPullMembers()">Tarik Data Terbaru dari Cloud</button>
                <button type="button" class="btn btn-gold-outline btn-sm" onclick="PPDIPages.syncPushMembers()">Kirim Data Anggota Lokal ke Cloud</button>
                <button type="button" class="btn btn-outline btn-sm" onclick="PPDIPages.testCloudNow()">Uji Koneksi Server</button>
              </div>
              <div id="cloud-status-box" class="mb-16"></div>
              <details style="border:1px solid var(--border);border-radius:10px;padding:12px 14px;background:var(--navy-50)">
                <summary style="cursor:pointer;font-weight:700;font-size:12.5px;color:var(--navy-900)">Pengaturan Server Kustom (Lanjutan)</summary>
                <form id="cloud-cfg-form" class="form-grid mt-12">
                  <div class="form-group span-2">
                    <label class="form-label">Supabase Project URL</label>
                    <input name="url" type="url" class="form-control mono" ${isAdmin ? "" : "readonly"} value="${S.esc(cfg.url || "")}" placeholder="https://xxxxxxxx.supabase.co" />
                  </div>
                  <div class="form-group span-2">
                    <label class="form-label">Publishable Key (JANGAN service_role / sb_secret)</label>
                    <input name="anonKey" type="text" class="form-control mono" ${isAdmin ? "" : "readonly"} value="${S.esc(cfg.anonKey || "")}" placeholder="sb_publishable_..." />
                    <span class="form-help">Kosongkan untuk kembali ke server default PPDI PK Kecamatan Cihaurbeuti.</span>
                  </div>
                  ${isAdmin ? `<div class="form-group span-2">
                    <button type="button" class="btn btn-primary btn-sm" onclick="PPDIPages.saveCloudConfig()">Simpan &amp; Uji Koneksi</button>
                  </div>` : ""}
                </form>
              </details>`;
          })() : settingsTab === "akun" ? (() => {
            const linkedSet = new Set(st.users.map((x) => x.memberId).filter(Boolean));
            const missingCount = st.members.filter((m) => m.status === "active" && !linkedSet.has(m.id)).length;
            return `
            <div class="flex flex-wrap justify-between items-center gap-12 mb-12">
              <div>
                <h4 class="mt-0 mb-0" style="color:var(--navy-900)">Kelola Akun Pengguna (${st.users.length})</h4>
                <p class="form-help mt-0 mb-0"><strong>Super Admin hanya 1 akun.</strong> Anggota cukup masuk pakai <strong>Username, Email, atau No. HP</strong>. Ganti nama &amp; sandi sendiri lewat menu <em>Profil &amp; Sandi</em>.</p>
              </div>
              ${isAdmin ? `<div class="flex gap-8 flex-wrap">
                ${missingCount > 0
                  ? `<button type="button" class="btn btn-gold btn-sm" onclick="PPDIPages.openBulkAccountModal()">Buat Akun Semua Anggota (${missingCount})</button>`
                  : `<button type="button" class="btn btn-outline btn-sm" onclick="PPDIPages.openBulkAccountModal()">Buat Akun Massal</button>`}
                <button type="button" class="btn btn-primary btn-sm" onclick="PPDIPages.openAccountForm()">+ Buat Akun Baru</button>
              </div>` : ""}
            </div>
            <div class="callout ${isAdmin ? "success" : "warn"} mb-12" style="font-size:12px">
              ${isAdmin
                ? `<strong>Cara Termudah (1 Klik):</strong> Tekan <strong>Buat Akun Semua Anggota</strong> untuk membuat akun otomatis bagi seluruh anggota aktif sekaligus, lalu tekan <strong>Kirim WA</strong> pada tiap nama. Akun langsung tersimpan di server <strong>Supabase</strong>.`
                : `<strong>Mode Baca Saja:</strong> Pembuatan akun, reset kata sandi, dan penonaktifan akun hanya dapat dilakukan oleh <strong>Super Admin</strong>.`}
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Nama</th><th>Username / Email</th><th>Peran</th><th>Desa / Status</th>${isAdmin ? "<th>Aksi</th>" : ""}</tr></thead>
                <tbody>
                  ${st.users.map((usr) => `<tr>
                    <td><strong>${S.esc(usr.name)}</strong>${usr.phone ? `<div class="text-muted" style="font-size:11px">${S.esc(usr.phone)}</div>` : ""}</td>
                    <td class="mono" style="font-size:12px">@${S.esc(usr.username || "-")}${usr.email ? `<div class="text-muted" style="font-family:inherit;font-size:11px">${S.esc(usr.email)}</div>` : ""}</td>
                    <td><span class="badge ${usr.role === "super_admin" ? "badge-navy" : "badge-gold"}">${S.esc(S.ROLE_LABELS[usr.role])}</span></td>
                    <td>
                      ${usr.villageId ? `Desa ${S.esc(S.villageName(usr.villageId))} • ` : ""}
                      ${usr.active === false ? `<span class="badge badge-danger">Nonaktif</span>` : `<span class="badge badge-success">Aktif</span>`}
                    </td>
                    ${isAdmin ? `<td><div class="actions-cell">
                      <button class="btn btn-success btn-xs" onclick="PPDIPages.waShareUser('${usr.id}')">Kirim WA</button>
                      <button class="btn btn-outline btn-xs" onclick="PPDIPages.promptResetPassword('${usr.id}')">Reset Sandi</button>
                      ${usr.role !== "super_admin" ? `
                        <button class="btn btn-ghost btn-xs" onclick="PPDIPages.toggleAccount('${usr.id}')">${usr.active === false ? "Aktifkan" : "Nonaktifkan"}</button>
                        <button class="btn btn-ghost btn-xs text-danger" onclick="PPDIPages.removeAccount('${usr.id}')">Hapus</button>` : `<span class="badge badge-muted">Utama</span>`}
                    </div></td>` : ""}
                  </tr>`).join("")}
                </tbody>
              </table>
            </div>`;
          })() : settingsTab === "tampilan" ? (() => {
            const curT = global.PPDIApp.getTheme();
            const curD = global.PPDIApp.getDimLevel();
            return `
              <div class="grid-3 mb-16">
                <button type="button" class="mode-card ${curT === "light" ? "active" : ""}" onclick="PPDIApp.setTheme('light',false); PPDIApp.rerender()">
                  <div class="mode-preview mode-preview-light"></div>
                  <strong>Mode Siang</strong>
                  <span>Terang, bersih, dan kontras tinggi untuk penggunaan siang hari.</span>
                </button>
                <button type="button" class="mode-card ${curT === "dim" ? "active" : ""}" onclick="PPDIApp.setTheme('dim',false); PPDIApp.rerender()">
                  <div class="mode-preview mode-preview-dim"></div>
                  <strong>Mode Redup (Pelindung Mata)</strong>
                  <span>Nuansa hangat dengan filter pengurang cahaya biru & silau agar mata tidak cepat lelah.</span>
                </button>
                <button type="button" class="mode-card ${curT === "dark" ? "active" : ""}" onclick="PPDIApp.setTheme('dark',false); PPDIApp.rerender()">
                  <div class="mode-preview mode-preview-dark"></div>
                  <strong>Mode Malam</strong>
                  <span>Latar gelap navy-obsidian nyaman dipakai malam hari di ruangan minim cahaya.</span>
                </button>
              </div>
              <div class="card" style="box-shadow:none">
                <div class="card-body">
                  <div class="flex justify-between items-center mb-8">
                    <div>
                      <h4 class="mt-0 mb-0" style="color:var(--navy-900)">Intensitas Filter Redup / Hangat (Mode Redup)</h4>
                      <p class="form-help mt-0 mb-0">Atur seberapa hangat &amp; redup lapisan filter pelindung mata saat Mode Redup aktif.</p>
                    </div>
                    <span id="settings-dim-label" class="badge badge-gold">${curD}%</span>
                  </div>
                  <input id="settings-dim-slider" type="range" min="0" max="50" step="2" value="${curD}" class="dim-slider" oninput="PPDIApp.setDimLevel(this.value)" />
                  <div class="dim-slider-labels"><span>0% (Normal)</span><span>22% (Nyaman)</span><span>50% (Sangat Redup)</span></div>
                  <div class="callout gold mt-16">
                    <strong>Catatan Kenyamanan Mata:</strong> Mode Redup mengurangi intensitas cahaya biru dan silau layar agar mata lebih rileks. Mode ini juga tidak memengaruhi hasil cetak PDF (KTA, Surat, dan Laporan tetap tercetak putih bersih).
                  </div>
                </div>
              </div>`;
          })() : settingsTab === "profil" ? `
            <form id="org-profile-form" class="form-grid">
              <div class="form-group">
                <label class="form-label">Nama Organisasi</label>
                <input name="name" class="form-control" ${isAdmin ? "" : "readonly"} value="${S.esc(st.organization.name)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Kode Organisasi (Penomoran Surat)</label>
                <input name="code" class="form-control mono" ${isAdmin ? "" : "readonly"} value="${S.esc(st.organization.code)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Nama Ketua PPDI PK</label>
                <input name="chairperson" class="form-control" ${isAdmin ? "" : "readonly"} value="${S.esc(st.organization.chairperson)}" placeholder="Isi nama lengkap ketua" />
              </div>
              <div class="form-group">
                <label class="form-label">Nama Sekretaris PPDI PK</label>
                <input name="secretary" class="form-control" ${isAdmin ? "" : "readonly"} value="${S.esc(st.organization.secretary)}" placeholder="Isi nama lengkap sekretaris" />
              </div>
              <div class="form-group">
                <label class="form-label">Email Sekretariat</label>
                <input name="email" type="email" class="form-control" ${isAdmin ? "" : "readonly"} value="${S.esc(st.organization.email)}" placeholder="sekretariat@..." />
              </div>
              <div class="form-group">
                <label class="form-label">Nominal Iuran Bulanan (Rp)</label>
                <input name="duesAmount" type="number" min="0" step="1000" class="form-control" ${isAdmin ? "" : "readonly"} value="${Number(st.organization.duesAmount) || 0}" />
              </div>
              <div class="form-group span-2">
                <label class="form-label">Alamat Sekretariat</label>
                <input name="address" class="form-control" ${isAdmin ? "" : "readonly"} value="${S.esc(st.organization.address)}" />
              </div>
              <div class="form-group span-2">
                <label class="form-label">URL Publik Aplikasi (Tujuan Scan Barcode / QR Code)</label>
                <input name="appBaseUrl" type="url" class="form-control mono" ${isAdmin ? "" : "readonly"} value="${S.esc(st.settings.appBaseUrl || "")}" placeholder="Contoh: https://ppdi-cihaurbeuti.pages.dev/" />
                <span class="form-help">Saat QR Code KTA atau Absensi dipindai kamera HP, sistem akan langsung membuka alamat aplikasi ini. Jika masih kosong, QR menggunakan alamat saat aplikasi dibuka (${S.isLocalAppUrl() ? "<strong>saat ini masih lokal/file — isi URL domain online HTTPS agar bisa dibuka dari HP lain</strong>" : "URL publik terdeteksi otomatis"}).</span>
              </div>
              ${isAdmin ? `<div class="form-group span-2">
                <button type="button" class="btn btn-primary btn-sm" style="align-self:flex-start" onclick="PPDIPages.saveOrgProfile()">Simpan Identitas Organisasi</button>
              </div>` : ""}
            </form>` : settingsTab === "regulasi" ? `
            <div class="callout warn mb-16">
              <strong>Catatan Kelembagaan:</strong> PPDI merupakan organisasi profesi/kemasyarakatan perangkat desa, bukan lembaga pemerintahan desa. Daftar regulasi dan ketentuan teknis menteri wajib diverifikasi berdasarkan peraturan perundang-undangan yang berlaku saat sistem diluncurkan.
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Regulasi / Dokumen</th><th>Fungsi dalam Sistem</th><th>Status Verifikasi</th></tr></thead>
                <tbody>
                  <tr><td><strong>UU No. 6 Tahun 2014 tentang Desa</strong></td><td>Referensi pengaturan pemerintahan desa dan perangkat desa</td><td><span class="badge badge-success">Referensi Utama</span></td></tr>
                  <tr><td><strong>UU No. 3 Tahun 2024</strong></td><td>Perubahan kedua atas UU Desa, termasuk ketentuan terkait perangkat desa</td><td><span class="badge badge-success">Referensi Utama</span></td></tr>
                  <tr><td><strong>PP No. 16 Tahun 2026</strong></td><td>Peraturan pelaksanaan UU Desa; ditelaah untuk relevansi administrasi perangkat desa</td><td><span class="badge badge-warn">Perlu Verifikasi Teknis</span></td></tr>
                  <tr><td><strong>AD/ART PPDI</strong></td><td>Dasar keanggotaan, kepengurusan, hak dan kewajiban organisasi</td><td><span class="badge badge-info">Pedoman Internal</span></td></tr>
                  <tr><td><strong>Peraturan Menteri terkait</strong></td><td>Referensi administrasi & status perangkat desa</td><td><span class="badge badge-warn">Diverifikasi Saat Rilis</span></td></tr>
                  <tr><td><strong>UU No. 27 Tahun 2022 (UU PDP)</strong></td><td>Perlindungan data pribadi anggota (masking NIK, minimasi, RBAC, audit)</td><td><span class="badge badge-success">Aktif Diterapkan</span></td></tr>
                </tbody>
              </table>
            </div>` : settingsTab === "desa" ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Kode</th><th>Nama Desa</th><th>Kode Wilayah (Referensi*)</th><th>Alamat Sekretariat</th><th>Anggota Aktif</th></tr></thead>
                <tbody>
                  ${st.villages.map((v) => `<tr>
                    <td class="mono">${S.esc(v.code)}</td>
                    <td><strong>Desa ${S.esc(v.name)}</strong></td>
                    <td class="mono" style="font-size:12px">${S.esc(v.kemendagri)}</td>
                    <td>${S.esc(v.address)}</td>
                    <td><span class="badge badge-success">${st.members.filter((m) => m.villageId === v.id && m.status === "active").length}</span></td>
                  </tr>`).join("")}
                </tbody>
              </table>
            </div>
            <p class="form-help mt-8">*Kode wilayah bersifat referensi awal dan perlu diverifikasi terhadap data resmi Pemkab Ciamis / Kemendagri saat implementasi produksi.</p>` : settingsTab === "rbac" ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Modul</th>${Object.values(S.ROLE_LABELS).map((rl) => `<th class="text-center" style="font-size:10.5px">${S.esc(rl)}</th>`).join("")}</tr></thead>
                <tbody>
                  ${Object.keys(S.PERMISSIONS).filter((k) => k !== "informasi").map((mod) => `<tr>
                    <td><strong>${mod.toUpperCase()}</strong></td>
                    ${Object.keys(S.ROLE_LABELS).map((role) => {
                      const actions = Object.entries(S.PERMISSIONS[mod]).filter(([, roles]) => roles.includes(role)).map(([a]) => a);
                      return `<td class="text-center" style="font-size:10.5px">${actions.length ? `<span class="badge badge-success">${actions.join(", ")}</span>` : `<span class="text-muted">—</span>`}</td>`;
                    }).join("")}
                  </tr>`).join("")}
                </tbody>
              </table>
            </div>` : settingsTab === "audit" ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Waktu</th><th>Aktor</th><th>Role</th><th>Aksi</th><th>Ringkasan Aktivitas</th></tr></thead>
                <tbody>
                  ${st.auditLogs.slice(0, 60).map((au) => `<tr>
                    <td style="font-size:11.5px;white-space:nowrap">${S.formatDateTime(au.at)}</td>
                    <td><strong>${S.esc(au.actor)}</strong></td>
                    <td><span class="badge badge-muted">${S.esc(au.role)}</span></td>
                    <td class="mono" style="font-size:11.5px">${S.esc(au.action)}</td>
                    <td style="font-size:12.5px">${S.esc(au.summary)}</td>
                  </tr>`).join("") || `<tr><td colspan="5"><div class="empty-state"><strong>Belum ada riwayat aktivitas.</strong>Log audit akan tercatat otomatis saat sistem digunakan.</div></td></tr>`}
                </tbody>
              </table>
            </div>` : `
            <div class="grid-2">
              <div class="card" style="box-shadow:none">
                <div class="card-body">
                  <h4 class="mt-0" style="color:var(--navy-900)">Perlindungan Data Pribadi (UU PDP)</h4>
                  <label class="flex items-center gap-8 mb-12" style="font-size:13px">
                    <input type="checkbox" ${st.settings.maskNikByDefault ? "checked" : ""} ${isAdmin ? "" : "disabled"} onchange="PPDIPages.toggleSetting('maskNikByDefault', this.checked)" />
                    <span>Masking NIK secara default pada tabel & ekspor</span>
                  </label>
                  <label class="flex items-center gap-8" style="font-size:13px">
                    <input type="checkbox" ${st.settings.requirePdpConsent ? "checked" : ""} ${isAdmin ? "" : "disabled"} onchange="PPDIPages.toggleSetting('requirePdpConsent', this.checked)" />
                    <span>Wajibkan persetujuan UU PDP saat registrasi anggota</span>
                  </label>
                  <p class="form-help mt-12">Backup terakhir: ${st.settings.lastBackupAt ? S.formatDateTime(st.settings.lastBackupAt) : "Belum pernah diekspor"}</p>
                </div>
              </div>
              <div class="card" style="box-shadow:none">
                <div class="card-body">
                  <h4 class="mt-0" style="color:var(--navy-900)">Backup, Restore & Pemulihan Data</h4>
                  <div class="flex flex-wrap gap-8">
                    <button class="btn btn-primary btn-sm" onclick="PPDIPages.downloadBackup()">Unduh Backup JSON</button>
                    <button class="btn btn-outline btn-sm" onclick="PPDIApp.hardRefresh()">Segarkan Cache</button>
                    ${isAdmin ? `
                      <label class="btn btn-gold-outline btn-sm" style="cursor:pointer">
                        Restore JSON<input type="file" accept=".json" style="display:none" onchange="PPDIPages.restoreBackup(this)" />
                      </label>
                      <button class="btn btn-danger btn-sm" onclick="PPDIPages.confirmReset()">Kosongkan Semua Data (0)</button>` : ""}
                  </div>
                  <p class="form-help mt-12">Untuk skala produksi (VPS + PostgreSQL), gunakan backup terenkripsi harian otomatis (<code>pg_dump</code> + sinkronisasi S3).</p>
                </div>
              </div>
            </div>`}
        </div>
      </div>
    `;
  }

  function setSettingsTab(t) { settingsTab = t; PPDIApp.rerender(); }

  function toggleSetting(key, val) {
    S.getState().settings[key] = val;
    S.logAudit("CONFIG", "settings", `Mengubah pengaturan ${key} menjadi ${val}.`);
    S.saveState();
    UI.toast("Pengaturan diperbarui.", "success");
  }

  function downloadBackup() {
    const st = S.getState();
    st.settings.lastBackupAt = new Date().toISOString();
    S.saveState();
    const blob = new Blob([JSON.stringify(st, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup_ppdi_cihaurbeuti_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    S.logAudit("BACKUP", "system", "Mengunduh salinan backup database JSON.");
    S.saveState();
    UI.toast("Backup JSON berhasil diunduh.", "success");
  }

  function restoreBackup(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.villages || !parsed.members) throw new Error("Format tidak valid");
        S.replaceState(parsed);
        UI.toast("Data berhasil dipulihkan dari backup.", "success");
        PPDIApp.rerender();
      } catch (e) {
        UI.toast("Gagal membaca file backup JSON.", "error");
      }
    };
    reader.readAsText(file);
  }

  function saveOrgProfile() {
    const form = document.getElementById("org-profile-form");
    const fd = new FormData(form);
    const st = S.getState();
    Object.assign(st.organization, {
      name: fd.get("name").trim() || st.organization.name,
      code: fd.get("code").trim() || st.organization.code,
      chairperson: fd.get("chairperson").trim(),
      secretary: fd.get("secretary").trim(),
      email: fd.get("email").trim(),
      duesAmount: Number(fd.get("duesAmount")) || 0,
      address: fd.get("address").trim()
    });
    st.settings.appBaseUrl = (fd.get("appBaseUrl") || "").trim();
    S.logAudit("CONFIG", "organization", "Memperbarui identitas organisasi & URL aplikasi.");
    S.saveState();
    UI.toast("Identitas organisasi berhasil disimpan.", "success");
    PPDIApp.rerender();
  }

  function openTrainingForm() {
    UI.openModal({
      title: "Tambah Modul Pelatihan / Regulasi",
      body: `<form id="tm-form" class="form-grid">
        <div class="form-group span-2"><label class="form-label">Judul Modul <span class="req">*</span></label><input name="title" class="form-control" required /></div>
        <div class="form-group"><label class="form-label">Kategori</label><select name="category" class="form-control"><option value="regulasi">Regulasi</option><option value="pelatihan">Pelatihan</option><option value="sosialisasi">Sosialisasi</option><option value="webinar">Webinar</option><option value="ad_art">AD/ART</option></select></div>
        <div class="form-group"><label class="form-label">Durasi (menit)</label><input name="durationMin" type="number" min="5" class="form-control" value="30" /></div>
        <div class="form-group span-2"><label class="form-label">Narasumber</label><input name="speaker" class="form-control" placeholder="Nama narasumber / bidang" /></div>
        <div class="form-group span-2"><label class="form-label">Ringkasan Materi <span class="req">*</span></label><textarea name="summary" class="form-control" required></textarea></div>
      </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.saveTraining()">Simpan Modul</button>`
    });
  }

  function saveTraining() {
    const form = document.getElementById("tm-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const mod = {
      id: S.uid("tm"),
      category: fd.get("category"),
      durationMin: Number(fd.get("durationMin")) || 30,
      speaker: fd.get("speaker").trim() || "Pengurus PK",
      title: fd.get("title").trim(),
      summary: fd.get("summary").trim(),
      keyPoints: [],
      quiz: []
    };
    S.getState().trainingModules.unshift(mod);
    S.logAudit("CREATE", "training_modules", `Menambahkan modul pelatihan: ${mod.title}.`);
    S.saveState();
    UI.closeModal();
    UI.toast("Modul pelatihan berhasil ditambahkan.", "success");
    PPDIApp.rerender();
  }

  let lastBulkCreated = [];

  function normalizeWaDigits(phone) {
    let d = String(phone || "").replace(/\D+/g, "");
    if (!d) return "";
    if (d.startsWith("0")) d = "62" + d.slice(1);
    else if (d.startsWith("8")) d = "62" + d;
    return d.length >= 9 ? d : "";
  }

  function waShareUrl(phone, text) {
    const digits = normalizeWaDigits(phone);
    const enc = encodeURIComponent(String(text || ""));
    return digits ? `https://wa.me/${digits}?text=${enc}` : `https://wa.me/?text=${enc}`;
  }

  function buildNewAccountWaText(u, password) {
    const roleLabel = S.ROLE_LABELS[u.role] || u.role;
    const hpNote = u.phone ? ` (atau No. HP ${u.phone})` : "";
    return `Assalamu'alaikum ${u.name},\nAkun PPDI PK Kec. Cihaurbeuti Anda sudah aktif.\n\nLink Aplikasi: ${S.getAppBaseUrl()}\nPeran: ${roleLabel}\nMasuk pakai Username: ${u.username}${hpNote}\nSandi Awal: ${password}\n\nSetelah masuk, silakan ganti sandi sendiri melalui menu Profil & Sandi.`;
  }

  function buildExistingUserWaText(u) {
    const roleLabel = S.ROLE_LABELS[u.role] || u.role;
    const hpNote = u.phone ? ` atau No. HP ${u.phone}` : "";
    return `Assalamu'alaikum ${u.name},\nBerikut info akses aplikasi PPDI PK Kec. Cihaurbeuti Anda:\n\nLink Aplikasi: ${S.getAppBaseUrl()}\nPeran: ${roleLabel}\nMasuk pakai Username: ${u.username}${hpNote}\n\nJika lupa kata sandi, silakan hubungi Super Admin PK untuk reset sandi.`;
  }

  function waShareUser(userId) {
    const u = S.userById(userId);
    if (!u) return;
    const url = waShareUrl(u.phone, buildExistingUserWaText(u));
    window.open(url, "_blank", "noopener");
  }

  function genTempPassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let out = "Ppdi#";
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function suggestUsername(member, users, extraUsed) {
    const firstWord = String(member.fullName || "anggota").replace(/,.*$/, "").trim().toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(Boolean)[0] || "anggota";
    const vObj = S.getState().villages.find((v) => v.id === member.villageId);
    const vCode = vObj ? String(vObj.code || "").replace(/\D+/g, "") : "";
    const base = `${firstWord}${vCode}` || "anggota";
    const isTaken = (uName) =>
      users.some((u) => (u.username || "").toLowerCase() === uName) ||
      (extraUsed && extraUsed.has(uName));
    let candidate = base;
    let bump = 2;
    while (isTaken(candidate)) {
      candidate = `${base}${bump}`;
      bump += 1;
    }
    if (extraUsed) extraUsed.add(candidate);
    return candidate;
  }

  function openAccountForm(preselectMemberId) {
    const st = S.getState();
    const linkedByMember = {};
    st.users.forEach((usr) => { if (usr.memberId) linkedByMember[usr.memberId] = usr.username || "aktif"; });
    const preMem = preselectMemberId ? st.members.find((m) => m.id === preselectMemberId) : null;
    const defaultRole = preMem ? "anggota" : "ketua_pk";
    const initPw = genTempPassword();

    UI.openModal({
      title: preMem ? `Buat Akun Anggota — ${preMem.fullName}` : "Buat Akun Pengguna Baru",
      body: `
        <div id="acc-err" class="callout danger hidden mb-12" style="font-size:12.3px"></div>
        <form id="acc-form" class="form-grid">
          <div class="form-group span-2">
            <label class="form-label">Peran Akun <span class="req">*</span></label>
            <select id="acc-role" name="role" class="form-control">
              <option value="ketua_pk" ${defaultRole === "ketua_pk" ? "selected" : ""}>Ketua PPDI PK</option>
              <option value="sekretaris">Sekretaris</option>
              <option value="bendahara">Bendahara</option>
              <option value="pengurus_desa">Pengurus Desa</option>
              <option value="anggota" ${defaultRole === "anggota" ? "selected" : ""}>Anggota PPDI</option>
              <option value="auditor">Auditor / Reviewer</option>
            </select>
            <span class="form-help">Super Admin dibatasi 1 akun utama. Setiap anggota memiliki 1 akun sendiri yang terpisah.</span>
          </div>
          <div class="form-group span-2" id="acc-member-wrap" style="display:none">
            <label class="form-label">Hubungkan ke Data Anggota (1 Anggota = 1 Akun Unik)</label>
            <select id="acc-member-sel" name="memberId" class="form-control">
              <option value="">— Pilih anggota untuk isi otomatis —</option>
              ${st.members.map((m) => {
                const taken = linkedByMember[m.id];
                const isSel = preselectMemberId && m.id === preselectMemberId;
                return `<option value="${m.id}" ${isSel ? "selected" : ""} ${taken && !isSel ? "disabled" : ""}>${S.esc(m.fullName)} — Desa ${S.esc(S.villageName(m.villageId))}${taken ? ` (Sudah ada akun @${S.esc(taken)})` : ""}</option>`;
              }).join("")}
            </select>
          </div>
          <div class="form-group" id="acc-village-wrap" style="display:none">
            <label class="form-label">Desa (Untuk Pengurus Desa)</label>
            <select id="acc-village-sel" name="villageId" class="form-control">
              ${st.villages.map((v) => `<option value="${v.id}" ${preMem && preMem.villageId === v.id ? "selected" : ""}>Desa ${S.esc(v.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Nama Lengkap <span class="req">*</span></label>
            <input id="acc-name" name="name" class="form-control" required placeholder="Nama pemilik akun" value="${S.esc(preMem ? preMem.fullName : "")}" />
          </div>
          <div class="form-group">
            <label class="form-label">No. WhatsApp / HP</label>
            <input id="acc-phone" name="phone" class="form-control" placeholder="08xxxxxxxxxx" value="${S.esc(preMem ? (preMem.phone || "") : "")}" />
          </div>
          <div class="form-group">
            <label class="form-label">Username Login Unik <span class="req">*</span></label>
            <input id="acc-username" name="username" class="form-control mono" required placeholder="contoh: hendra01" value="${S.esc(preMem ? suggestUsername(preMem, st.users) : "")}" />
          </div>
          <div class="form-group">
            <label class="form-label">Email (Opsional)</label>
            <input name="email" type="email" class="form-control" placeholder="email@contoh.id" />
          </div>
          <div class="form-group span-2">
            <label class="form-label">Kata Sandi Awal Unik (min. 6 karakter) <span class="req">*</span></label>
            <div class="flex gap-8">
              <input id="acc-password" name="password" type="text" class="form-control mono" required minlength="6" value="${S.esc(initPw)}" style="flex:1" />
              <button type="button" id="acc-rand-pw" class="btn btn-outline btn-sm">Acak</button>
            </div>
            <span class="form-help">Pengguna wajib mengganti kata sandi sendiri saat pertama kali masuk.</span>
          </div>
        </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.saveAccount()">Buat Akun</button>`,
      onOpen: () => {
        const sel = document.getElementById("acc-role");
        const mSel = document.getElementById("acc-member-sel");
        const vSel = document.getElementById("acc-village-sel");
        const randBtn = document.getElementById("acc-rand-pw");
        const sync = () => {
          document.getElementById("acc-village-wrap").style.display = sel.value === "pengurus_desa" ? "flex" : "none";
          document.getElementById("acc-member-wrap").style.display = (sel.value === "anggota" || sel.value === "pengurus_desa") ? "flex" : "none";
        };
        if (mSel) {
          mSel.addEventListener("change", () => {
            const mem = st.members.find((x) => x.id === mSel.value);
            if (!mem) return;
            document.getElementById("acc-name").value = mem.fullName || "";
            document.getElementById("acc-phone").value = mem.phone || "";
            document.getElementById("acc-username").value = suggestUsername(mem, st.users);
            if (vSel && mem.villageId) vSel.value = mem.villageId;
          });
        }
        if (randBtn) {
          randBtn.addEventListener("click", () => {
            document.getElementById("acc-password").value = genTempPassword();
          });
        }
        sel.addEventListener("change", sync);
        sync();
      }
    });
  }

  async function saveAccount() {
    const form = document.getElementById("acc-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const pw = fd.get("password");
    const err = document.getElementById("acc-err");
    err.classList.add("hidden");
    const res = await global.PPDICloud.createProfile({
      role: fd.get("role"),
      name: fd.get("name"),
      phone: fd.get("phone"),
      username: fd.get("username"),
      email: fd.get("email"),
      villageId: fd.get("role") === "pengurus_desa" ? fd.get("villageId") : null,
      memberId: fd.get("memberId") || null,
      password: pw
    });
    if (!res.ok) { err.textContent = res.message; err.classList.remove("hidden"); return; }
    const u = res.user;
    S.getState().users.push(u);
    S.saveLocalOnly();
    const msg = buildNewAccountWaText(u, pw);
    const waUrl = waShareUrl(u.phone, msg);
    UI.openModal({
      title: "Akun Berhasil Dibuat di Cloud",
      size: "sm",
      body: `
        <p class="mt-0" style="font-size:13px">Akun <strong>${S.esc(u.name)}</strong> sudah aktif di server cloud. Langsung kirim lewat WhatsApp atau salin info login:</p>
        <pre class="mono" style="background:var(--navy-50);padding:12px;border-radius:9px;border:1px solid var(--border);font-size:12px;white-space:pre-wrap;margin:0">${S.esc(msg)}</pre>`,
      footer: `
        <a class="btn btn-success" href="${S.esc(waUrl)}" target="_blank" rel="noopener">Kirim WA</a>
        <button class="btn btn-gold" onclick="PPDIStore.copyText(this.dataset.msg,'Info login disalin!')" data-msg="${S.esc(msg)}">Salin Info Login</button>
        <button class="btn btn-primary" onclick="PPDIUI.closeModal(); PPDIApp.rerender()">Selesai</button>`
    });
  }

  function getMissingActiveMembers(villageId) {
    const st = S.getState();
    const linked = new Set(st.users.map((u) => u.memberId).filter(Boolean));
    return st.members.filter((m) =>
      m.status === "active" &&
      !linked.has(m.id) &&
      (!villageId || m.villageId === villageId)
    );
  }

  function openBulkAccountModal(preselectVillageId) {
    const st = S.getState();
    const allMissing = getMissingActiveMembers("");
    const initialVillage = preselectVillageId || "";
    const draftCount = st.members.filter((m) => m.status !== "active").length;

    if (!allMissing.length) {
      UI.openModal({
        title: "Semua Anggota Aktif Sudah Punya Akun",
        size: "sm",
        body: `<div class="callout success" style="font-size:13px">
          Seluruh anggota berstatus <strong>Aktif</strong> sudah memiliki akun login masing-masing.
          ${draftCount > 0 ? `<br/><br/>Catatan: Ada <strong>${draftCount} anggota</strong> masih berstatus draft/proses. Aktifkan dulu di menu Anggota agar bisa dibuatkan akun otomatis.` : ""}
        </div>`,
        footer: `<button class="btn btn-primary" onclick="PPDIUI.closeModal()">Mengerti</button>`
      });
      return;
    }

    const initTargets = getMissingActiveMembers(initialVillage);
    UI.openModal({
      title: "Buat Akun Otomatis untuk Semua Anggota",
      size: "md",
      body: `
        <div id="bulk-err" class="callout danger hidden mb-12" style="font-size:12.3px"></div>
        <div class="callout success mb-12" style="font-size:12.5px">
          Cukup <strong>1 klik</strong>: sistem otomatis membuat username pendek (mis. <span class="mono">hendra01</span>) untuk tiap anggota aktif yang belum punya akun. Semua akun langsung terhubung ke data masing-masing dan bisa masuk pakai <strong>Username</strong> atau <strong>No. HP</strong>.
        </div>
        <form id="bulk-acc-form" class="form-grid">
          <div class="form-group span-2">
            <label class="form-label">Pilih Cakupan Desa</label>
            <select id="bulk-village" name="villageId" class="form-control">
              <option value="" ${!initialVillage ? "selected" : ""}>Semua Desa (${allMissing.length} anggota belum punya akun)</option>
              ${st.villages.map((v) => {
                const cnt = getMissingActiveMembers(v.id).length;
                return `<option value="${v.id}" ${initialVillage === v.id ? "selected" : ""} ${cnt === 0 ? "disabled" : ""}>Desa ${S.esc(v.name)} (${cnt} anggota)</option>`;
              }).join("")}
            </select>
          </div>
          <div class="form-group span-2">
            <label class="form-label">Pilihan Kata Sandi Awal</label>
            <label class="flex items-center gap-8" style="font-size:13px;padding:8px 10px;border:1px solid var(--border);border-radius:8px;cursor:pointer">
              <input type="radio" name="pwMode" value="random" checked />
              <span><strong>Otomatis acak per anggota</strong> (direkomendasikan — paling aman)</span>
            </label>
            <label class="flex items-center gap-8 mt-8" style="font-size:13px;padding:8px 10px;border:1px solid var(--border);border-radius:8px;cursor:pointer">
              <input type="radio" name="pwMode" value="shared" />
              <span><strong>Pakai 1 sandi awal sama untuk semua</strong> (mudah diumumkan di grup WA)</span>
            </label>
          </div>
          <div class="form-group span-2" id="bulk-shared-wrap" style="display:none">
            <label class="form-label">Sandi Awal Bersama (min. 6 karakter)</label>
            <input id="bulk-shared-pw" name="sharedPw" type="text" class="form-control mono" placeholder="contoh: ppdi2026" value="ppdi2026" minlength="6" />
            <span class="form-help">Setiap anggota tetap diminta mengganti sandi sendiri saat pertama kali masuk.</span>
          </div>
        </form>
        <div id="bulk-progress" class="callout hidden mt-12" style="font-size:12.5px"></div>`,
      footer: `
        <button id="bulk-cancel-btn" class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button>
        <button id="bulk-submit-btn" class="btn btn-gold" onclick="PPDIPages.runBulkCreateAccounts()">Buat ${initTargets.length} Akun Sekarang</button>`,
      onOpen: () => {
        const vSel = document.getElementById("bulk-village");
        const submitBtn = document.getElementById("bulk-submit-btn");
        const sharedWrap = document.getElementById("bulk-shared-wrap");
        const updateCount = () => {
          const n = getMissingActiveMembers(vSel.value).length;
          submitBtn.textContent = `Buat ${n} Akun Sekarang`;
          submitBtn.disabled = n === 0;
        };
        vSel.addEventListener("change", updateCount);
        document.querySelectorAll("input[name='pwMode']").forEach((r) => {
          r.addEventListener("change", () => {
            sharedWrap.style.display = r.value === "shared" && r.checked ? "flex" : "none";
          });
        });
      }
    });
  }

  async function runBulkCreateAccounts() {
    const err = document.getElementById("bulk-err");
    const prog = document.getElementById("bulk-progress");
    const btn = document.getElementById("bulk-submit-btn");
    const cancelBtn = document.getElementById("bulk-cancel-btn");
    const vSel = document.getElementById("bulk-village");
    err.classList.add("hidden");

    const modeEl = document.querySelector("input[name='pwMode']:checked");
    const pwMode = modeEl ? modeEl.value : "random";
    const sharedPw = (document.getElementById("bulk-shared-pw").value || "").trim();
    if (pwMode === "shared" && sharedPw.length < 6) {
      err.textContent = "Sandi awal bersama minimal 6 karakter.";
      err.classList.remove("hidden");
      return;
    }

    const targets = getMissingActiveMembers(vSel ? vSel.value : "");
    if (!targets.length) {
      err.textContent = "Tidak ada anggota aktif tanpa akun pada pilihan desa ini.";
      err.classList.remove("hidden");
      return;
    }

    const usedLocal = new Set();
    const allItems = targets.map((m) => ({
      memberId: m.id,
      name: m.fullName,
      phone: m.phone || "",
      villageId: m.villageId,
      username: suggestUsername(m, S.getState().users, usedLocal),
      password: pwMode === "shared" ? sharedPw : genTempPassword()
    }));

    btn.disabled = true;
    cancelBtn.disabled = true;
    prog.classList.remove("hidden");

    const allCreated = [];
    const allSkipped = [];
    const batchSize = 50;

    for (let i = 0; i < allItems.length; i += batchSize) {
      const batch = allItems.slice(i, i + batchSize);
      const end = Math.min(i + batchSize, allItems.length);
      prog.textContent = `Membuat akun ${i + 1}–${end} dari ${allItems.length} anggota di server cloud...`;
      btn.textContent = `Memproses (${end}/${allItems.length})...`;
      const res = await global.PPDICloud.bulkCreateMemberAccounts(batch);
      if (!res.ok) {
        err.textContent = res.message || "Gagal membuat akun massal.";
        err.classList.remove("hidden");
        btn.disabled = false;
        cancelBtn.disabled = false;
        btn.textContent = "Coba Lagi";
        return;
      }
      if (Array.isArray(res.created)) {
        res.created.forEach((entry) => {
          if (entry && entry.user) {
            S.getState().users.push(entry.user);
            allCreated.push(entry);
          }
        });
      }
      if (Array.isArray(res.skipped)) allSkipped.push(...res.skipped);
    }

    S.saveLocalOnly();
    lastBulkCreated = allCreated;
    showBulkResultModal(allCreated, allSkipped);
  }

  function buildBulkShareText(entries) {
    const lines = [
      "DAFTAR AKUN PPDI PK KEC. CIHAURBEUTI",
      `Link Aplikasi: ${S.getAppBaseUrl()}`,
      "(Masuk pakai Username atau No. HP terdaftar; wajib ganti sandi saat pertama masuk.)",
      ""
    ];
    entries.forEach((e, idx) => {
      const u = e.user;
      lines.push(`${idx + 1}. ${u.name} (${S.villageName(u.villageId)})`);
      lines.push(`   Username: ${u.username} | Sandi Awal: ${e.password}`);
    });
    return lines.join("\n");
  }

  function showBulkResultModal(created, skipped) {
    UI.openModal({
      title: `Selesai! ${created.length} Akun Siap Dibagikan`,
      size: "lg",
      body: `
        <div class="callout ${created.length ? "success" : "warn"} mb-12" style="font-size:12.5px">
          <strong>${created.length} akun baru</strong> berhasil aktif di server cloud${skipped.length ? ` (${skipped.length} dilewati karena sudah punya akun atau data belum lengkap)` : ""}.
          <br/>Segera bagikan lewat <strong>Kirim WA</strong> atau simpan cadangan lewat <strong>Unduh CSV</strong> sebelum menutup jendela ini (sandi awal hanya tampil sekali demi keamanan).
        </div>
        ${created.length ? `
          <div class="flex gap-8 flex-wrap mb-12">
            <button type="button" class="btn btn-gold btn-sm" onclick="PPDIPages.copyBulkText()">Salin Semua Daftar</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="PPDIPages.downloadBulkAccountsCSV()">Unduh CSV / Excel</button>
          </div>
          <div class="table-wrap" style="max-height:330px;overflow:auto">
            <table class="data-table">
              <thead><tr><th>Nama &amp; Desa</th><th>Username</th><th>Sandi Awal</th><th>Bagikan</th></tr></thead>
              <tbody>
                ${created.map((e) => {
                  const u = e.user;
                  const waUrl = waShareUrl(u.phone, buildNewAccountWaText(u, e.password));
                  return `<tr>
                    <td><strong>${S.esc(u.name)}</strong><div class="text-muted" style="font-size:11px">Desa ${S.esc(S.villageName(u.villageId))}${u.phone ? ` • ${S.esc(u.phone)}` : " • (tanpa No. HP)"}</div></td>
                    <td class="mono" style="font-size:12px">${S.esc(u.username)}</td>
                    <td class="mono" style="font-size:12px">${S.esc(e.password)}</td>
                    <td><a class="btn btn-success btn-xs" href="${S.esc(waUrl)}" target="_blank" rel="noopener">Kirim WA</a></td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>` : ""}`,
      footer: `<button class="btn btn-primary" onclick="PPDIUI.closeModal(); PPDIApp.rerender()">Selesai</button>`
    });
  }

  function copyBulkText() {
    if (!lastBulkCreated.length) return;
    S.copyText(buildBulkShareText(lastBulkCreated), "Daftar semua akun berhasil disalin!");
  }

  function downloadBulkAccountsCSV() {
    if (!lastBulkCreated.length) return;
    const base = S.getAppBaseUrl();
    S.exportCSV(
      `akun_anggota_ppdi_${new Date().toISOString().slice(0, 10)}.csv`,
      ["Nama", "Desa", "No. HP", "Username", "Sandi Awal", "Link Aplikasi"],
      lastBulkCreated.map((e) => [
        e.user.name,
        S.villageName(e.user.villageId),
        e.user.phone || "",
        e.user.username,
        e.password,
        base
      ])
    );
  }

  async function promptResetPassword(userId) {
    const u = S.userById(userId);
    if (!u) return;
    const newPw = prompt(`Masukkan kata sandi baru untuk ${u.name} (min. 6 karakter):`);
    if (newPw === null) return;
    const res = await global.PPDICloud.resetPassword(userId, newPw);
    if (!res.ok) return UI.toast(res.message, "error");
    UI.toast(`Kata sandi ${u.name} berhasil direset di server cloud.`, "success");
    PPDIApp.rerender();
  }

  async function toggleAccount(userId) {
    const res = await global.PPDICloud.toggleActive(userId);
    if (!res.ok) return UI.toast(res.message, "error");
    const u = S.userById(userId);
    if (u) u.active = res.active;
    S.saveLocalOnly();
    UI.toast(res.active ? "Akun diaktifkan." : "Akun dinonaktifkan.", "info");
    PPDIApp.rerender();
  }

  async function removeAccount(userId) {
    const u = S.userById(userId);
    if (!u) return;
    if (!confirm(`Hapus akun ${u.name} (${S.ROLE_LABELS[u.role]}) secara permanen?`)) return;
    const res = await global.PPDICloud.deleteProfile(userId);
    if (!res.ok) return UI.toast(res.message, "error");
    S.getState().users = S.getState().users.filter((x) => x.id !== userId);
    S.saveLocalOnly();
    UI.toast("Akun berhasil dihapus dari server cloud.", "info");
    PPDIApp.rerender();
  }

  async function testCloudNow() {
    const box = document.getElementById("cloud-status-box");
    if (box) box.innerHTML = `<div class="callout">Menguji koneksi ke server Supabase...</div>`;
    const t = await global.PPDICloud.testConnection();
    if (box) box.innerHTML = `<div class="callout ${t.ok ? "success" : "danger"}">${S.esc(t.message)}</div>`;
    UI.toast(t.message, t.ok ? "success" : "error");
  }

  async function saveCloudConfig() {
    const form = document.getElementById("cloud-cfg-form");
    const fd = new FormData(form);
    const res = global.PPDICloud.saveConfig(fd.get("url"), fd.get("anonKey"));
    if (!res.ok) { UI.toast(res.message, "error"); return; }
    await testCloudNow();
    if (res.usingDefault) UI.toast("Kembali ke konfigurasi server default PPDI.", "info");
  }

  async function openCloudLogin() {
    UI.toast("Login cloud otomatis terhubung saat Anda masuk ke aplikasi.", "info");
  }

  async function doCloudLogin() {}

  async function syncPushMembers() {
    const res = await global.PPDICloud.pushLocalMembers(S);
    UI.toast(res.message, res.ok ? "success" : "error");
  }

  async function syncPullMembers() {
    const res = await global.PPDICloud.pullMembersToLocal(S);
    UI.toast(res.message, res.ok ? "success" : "error");
    if (res.ok) PPDIApp.rerender();
  }

  async function cloudLogout() {
    await PPDIApp.logout();
  }

  function confirmReset() {
    if (!confirm("Hapus dan kosongkan seluruh data menjadi 0 (siap pakai dari awal)?")) return;
    S.resetDemoData();
    PPDIApp.rerender();
  }

  function openAnnouncementForm() {
    UI.openModal({
      title: "Terbitkan Pengumuman / Informasi Baru",
      body: `
        <form id="ann-form" class="form-grid">
          <div class="form-group"><label class="form-label">Kategori</label><select name="category" class="form-control"><option value="pengumuman">Pengumuman</option><option value="regulasi">Informasi Regulasi</option><option value="berita">Berita PPDI</option><option value="rapat">Pemberitahuan Rapat</option></select></div>
          <div class="form-group" style="justify-content:center"><label class="flex items-center gap-8" style="font-size:13px"><input type="checkbox" name="pinned" /> Sematkan di bagian atas</label></div>
          <div class="form-group span-2"><label class="form-label">Judul <span class="req">*</span></label><input name="title" class="form-control" required /></div>
          <div class="form-group span-2"><label class="form-label">Isi Pengumuman <span class="req">*</span></label><textarea name="content" class="form-control" required></textarea></div>
        </form>`,
      footer: `<button class="btn btn-outline" onclick="PPDIUI.closeModal()">Batal</button><button class="btn btn-primary" onclick="PPDIPages.saveAnnouncement()">Terbitkan</button>`
    });
  }

  function saveAnnouncement() {
    const form = document.getElementById("ann-form");
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const u = S.getCurrentUser();
    const a = {
      id: S.uid("an"),
      category: fd.get("category"),
      pinned: fd.get("pinned") === "on",
      date: new Date().toISOString().slice(0, 10),
      author: u.name,
      title: fd.get("title").trim(),
      content: fd.get("content").trim()
    };
    S.getState().announcements.unshift(a);
    S.pushNotification(["all"], a.title, a.content.slice(0, 110), "info", "dashboard");
    S.logAudit("PUBLISH", "announcements", `Menerbitkan pengumuman: ${a.title}.`);
    S.saveState();
    UI.closeModal();
    UI.toast("Pengumuman diterbitkan & notifikasi dikirim ke anggota.", "success");
    PPDIApp.rerender();
  }

  global.PPDIPages = Object.assign(global.PPDIPages || {}, {
    renderKeuangan, setFinanceTab, openTxForm, saveTx, markDuePaid, exportFinanceCSV, printFinanceReport,
    renderPelatihan, openQuiz, submitQuiz, openTrainingForm, saveTraining,
    renderLaporan, exportVillageRecapCSV,
    renderPengaturan, setSettingsTab, toggleSetting, saveOrgProfile, downloadBackup, restoreBackup, confirmReset,
    openAccountForm, saveAccount, promptResetPassword, toggleAccount, removeAccount,
    openBulkAccountModal, runBulkCreateAccounts, copyBulkText, downloadBulkAccountsCSV, waShareUser,
    saveCloudConfig, testCloudNow, openCloudLogin, doCloudLogin, syncPushMembers, syncPullMembers, cloudLogout,
    openAnnouncementForm, saveAnnouncement
  });
})(window);
