/* ============================================================================
   Pure SVG Responsive Chart Helpers — PPDI PK Kecamatan Cihaurbeuti
   - Warna unik gradasi untuk tiap desa (11 desa Cihaurbeuti)
   - Sumbu Y integer rapi (tanpa duplikasi label)
   - Donut chart mulus tanpa celah saat 100% + watermark logo PPDI
   ============================================================================ */
(function (global) {
  "use strict";

  // 11 warna gradasi berbeda & elegan (selaras dengan tema resmi PPDI)
  const VILLAGE_COLORS = [
    { start: "#0B2354", end: "#1E4B9E", soft: "#EBF0FA" }, // 01 Cihaurbeuti - Royal Navy
    { start: "#C99714", end: "#F2CB50", soft: "#FDF6DF" }, // 02 Cijulang - Gold PPDI
    { start: "#0E7444", end: "#22B06B", soft: "#E6F6EE" }, // 03 Padamulya - Emerald
    { start: "#A61C24", end: "#E03E48", soft: "#FDECEE" }, // 04 Pamokolan - Patriot Red
    { start: "#0B6E7D", end: "#1BA3B5", soft: "#E5F5F8" }, // 05 Pasirtamiang - Ocean Teal
    { start: "#5B2C83", end: "#8B55C4", soft: "#F2ECFA" }, // 06 Sukahaji - Royal Purple
    { start: "#B45309", end: "#F59E0B", soft: "#FEF3E2" }, // 07 Sukahurip - Amber
    { start: "#1D4ED8", end: "#60A5FA", soft: "#EAF2FE" }, // 08 Sukamaju - Cobalt Blue
    { start: "#9D174D", end: "#EC4899", soft: "#FCEAF3" }, // 09 Sukamulya - Deep Rose
    { start: "#0F766E", end: "#2DD4BF", soft: "#E6F7F5" }, // 10 Sukasetia - Cyan Slate
    { start: "#312E81", end: "#6366F1", soft: "#ECEEFE" }  // 11 Sumberjaya - Indigo
  ];

  const PALETTE = [
    "#0B2354", "#C99714", "#0E7444", "#A61C24", "#0B6E7D",
    "#5B2C83", "#B45309", "#1D4ED8", "#9D174D", "#0F766E", "#312E81"
  ];

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  function renderBarChart(items, opts) {
    const o = Object.assign({ height: 248, unit: "", showChips: true }, opts);
    if (!items || !items.length) return `<div class="empty-state">Tidak ada data grafik</div>`;

    const rawMax = Math.max(0, ...items.map((x) => Number(x.value) || 0));
    const tickCount = 4;
    const stepVal = Math.max(1, Math.ceil(Math.max(1, rawMax) / tickCount));
    const yMax = stepVal * tickCount;

    const W = Math.max(560, items.length * 56);
    const H = o.height;
    const padL = 36, padR = 16, padT = 30, padB = 62;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;
    const step = chartW / items.length;
    const barW = Math.min(30, step * 0.56);

    let defs = `<defs>
      <filter id="barSoftShadow" x="-15%" y="-10%" width="130%" height="125%">
        <feDropShadow dx="0" dy="2" stdDeviation="2.2" flood-color="#071636" flood-opacity="0.16"/>
      </filter>`;
    items.forEach((it, i) => {
      const col = it.colorPair || VILLAGE_COLORS[i % VILLAGE_COLORS.length];
      defs += `<linearGradient id="ppdiVBar${i}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${col.end}"/>
        <stop offset="100%" stop-color="${col.start}"/>
      </linearGradient>`;
    });
    defs += `</defs>`;

    let grid = "";
    for (let g = 0; g <= tickCount; g++) {
      const y = padT + (chartH * g) / tickCount;
      const val = yMax - g * stepVal;
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${g === tickCount ? "var(--chart-axis, #CBD5E4)" : "var(--chart-grid, #E5EAF3)"}" stroke-width="${g === tickCount ? "1.3" : "1"}" ${g === tickCount ? "" : 'stroke-dasharray="3,4"'}/>`;
      grid += `<text x="${padL - 9}" y="${y + 4}" text-anchor="end" font-size="11" font-weight="600" fill="var(--chart-label, #64748B)">${val}</text>`;
    }

    let bars = "";
    items.forEach((it, i) => {
      const v = Number(it.value) || 0;
      const col = it.colorPair || VILLAGE_COLORS[i % VILLAGE_COLORS.length];
      const bh = v > 0 ? Math.max(8, (v / yMax) * chartH) : 0;
      const x = padL + step * i + (step - barW) / 2;
      const y = padT + chartH - bh;
      const cx = x + barW / 2;
      const lbl = String(it.label);
      const pillY = v > 0 ? y - 22 : padT + chartH - 22;

      bars += `<g class="chart-bar-group">
        <title>${esc(it.label)}: ${v}${o.unit}</title>
        <rect x="${x.toFixed(1)}" y="${padT}" width="${barW.toFixed(1)}" height="${chartH}" rx="7" fill="${col.soft}" fill-opacity="var(--track-opacity, 1)" stroke="${col.start}" stroke-opacity="0.22"/>
        ${v > 0
          ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="7" fill="url(#ppdiVBar${i})" filter="url(#barSoftShadow)"/>
             <rect x="${(cx - 12).toFixed(1)}" y="${pillY.toFixed(1)}" width="24" height="17" rx="8.5" fill="${col.start}"/>
             <text x="${cx.toFixed(1)}" y="${(pillY + 12.2).toFixed(1)}" text-anchor="middle" font-size="10.2" font-weight="800" fill="#FFFFFF">${v}</text>`
          : `<rect x="${x.toFixed(1)}" y="${(padT + chartH - 5).toFixed(1)}" width="${barW.toFixed(1)}" height="5" rx="2.5" fill="${col.end}" opacity="0.72"/>
             <text x="${cx.toFixed(1)}" y="${(padT + chartH - 10).toFixed(1)}" text-anchor="middle" font-size="10.2" font-weight="700" fill="var(--chart-text, ${col.start})" opacity="0.78">0</text>`}
        <circle cx="${cx.toFixed(1)}" cy="${(padT + chartH + 10).toFixed(1)}" r="3.2" fill="${col.start}"/>
        <text x="${cx.toFixed(1)}" y="${(padT + chartH + 24).toFixed(1)}" text-anchor="end" font-size="10.6" font-weight="600" fill="var(--chart-text, #334155)" transform="rotate(-30 ${cx.toFixed(1)} ${(padT + chartH + 24).toFixed(1)})">${esc(lbl)}</text>
      </g>`;
    });

    const chips = o.showChips
      ? `<div class="chart-village-chips">${items.map((it, i) => {
          const col = it.colorPair || VILLAGE_COLORS[i % VILLAGE_COLORS.length];
          const v = Number(it.value) || 0;
          return `<span class="village-chip ${v > 0 ? "has-data" : ""}" style="--vc:${col.start};--vc-soft:${col.soft}">
            <span class="village-chip-dot" style="background:linear-gradient(135deg,${col.end},${col.start})"></span>
            <span class="village-chip-name">${esc(it.label)}</span>
            <strong class="village-chip-count">${v}</strong>
          </span>`;
        }).join("")}</div>`
      : "";

    return `<div class="bar-chart-wrap">
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:${H}px;overflow:visible">${defs}${grid}${bars}</svg>
      ${chips}
    </div>`;
  }

  function renderDonutChart(items, opts) {
    const o = Object.assign({ size: 204, centerLabel: "Total" }, opts);
    const total = items.reduce((a, b) => a + (Number(b.value) || 0), 0);
    if (!total) return `<div class="empty-state">Belum ada data</div>`;
    const r = 70, cx = 100, cy = 100, circ = 2 * Math.PI * r;
    const isSingle = items.filter((x) => (Number(x.value) || 0) > 0).length === 1;

    let offset = 0;
    let segs = `<defs>
      <filter id="donutShadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#071636" flood-opacity="0.16"/>
      </filter>
    </defs>`;
    segs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--chart-grid, #EDF2FA)" stroke-width="24"/>`;
    segs += `<circle cx="${cx}" cy="${cy}" r="${r - 17}" fill="var(--chart-inner-bg, #F8FAFE)" stroke="var(--chart-grid, #E5ECF6)" stroke-width="1"/>`;
    // Subtle official PPDI emblem watermark right inside donut cavity
    segs += `<image href="assets/logo-ppdi.png" x="${cx - 38}" y="${cy - 38}" width="76" height="76" opacity="0.11" preserveAspectRatio="xMidYMid meet"/>`;

    let legend = "";
    items.forEach((it, idx) => {
      const v = Number(it.value) || 0;
      const color = it.color || PALETTE[idx % PALETTE.length];
      const frac = v / total;
      const pct = Math.round(frac * 100);
      if (v > 0) {
        if (isSingle) {
          segs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="24" filter="url(#donutShadow)">
            <title>${esc(it.label)}: ${v} (${(frac * 100).toFixed(1)}%)</title>
          </circle>`;
        } else {
          const dash = frac * circ;
          segs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="24"
            stroke-dasharray="${Math.max(0, dash - 2).toFixed(2)} ${(circ - Math.max(0, dash - 2)).toFixed(2)}"
            stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" filter="url(#donutShadow)">
            <title>${esc(it.label)}: ${v} (${(frac * 100).toFixed(1)}%)</title>
          </circle>`;
          offset += dash;
        }
      }
      legend += `<div class="donut-legend-row" style="--lc:${color}">
        <span class="donut-legend-dot" style="background:${color}"></span>
        <span class="donut-legend-label">${esc(it.label)}</span>
        <strong class="donut-legend-val">${v}</strong>
        <span class="donut-legend-pct">${pct}%</span>
      </div>`;
    });

    return `<div class="donut-layout">
      <svg viewBox="0 0 200 200" width="${o.size}" height="${o.size}">
        ${segs}
        <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="28" font-weight="800" fill="var(--chart-total, #071636)">${total}</text>
        <text x="${cx}" y="${cy + 17}" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--chart-label, #64748B)" letter-spacing="0.04em">${esc(o.centerLabel.toUpperCase())}</text>
      </svg>
      <div class="donut-legend">${legend}</div>
    </div>`;
  }

  function renderDualBarChart(labels, seriesA, seriesB, opts) {
    const o = Object.assign({ height: 230, labelA: "Pemasukan", labelB: "Pengeluaran", colorA: "#137D47", colorB: "#C8232C" }, opts);
    if (!labels || !labels.length) return `<div class="empty-state">Tidak ada data</div>`;
    const maxVal = Math.max(100000, ...seriesA, ...seriesB);
    const W = Math.max(460, labels.length * 72);
    const H = o.height;
    const padL = 56, padR = 14, padT = 18, padB = 34;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;
    const step = chartW / labels.length;
    const bw = Math.min(22, step * 0.29);

    const fmtK = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "jt" : Math.round(n / 1e3) + "rb");

    let grid = "";
    for (let g = 0; g <= 4; g++) {
      const y = padT + (chartH * g) / 4;
      const val = maxVal * (1 - g / 4);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--chart-grid, #E5EAF3)" stroke-dasharray="3,4"/>`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" font-weight="600" fill="var(--chart-label, #64748B)">${fmtK(val)}</text>`;
    }

    let bars = "";
    labels.forEach((lbl, i) => {
      const a = Number(seriesA[i]) || 0;
      const b = Number(seriesB[i]) || 0;
      const ha = Math.max(a > 0 ? 4 : 0, (a / maxVal) * chartH);
      const hb = Math.max(b > 0 ? 4 : 0, (b / maxVal) * chartH);
      const cx = padL + step * i + step / 2;
      bars += `<g>
        <rect x="${(cx - bw - 3).toFixed(1)}" y="${(padT + chartH - ha).toFixed(1)}" width="${bw}" height="${ha.toFixed(1)}" rx="4" fill="${o.colorA}">
          <title>${esc(lbl)} ${o.labelA}: Rp ${a.toLocaleString("id-ID")}</title>
        </rect>
        <rect x="${(cx + 3).toFixed(1)}" y="${(padT + chartH - hb).toFixed(1)}" width="${bw}" height="${hb.toFixed(1)}" rx="4" fill="${o.colorB}">
          <title>${esc(lbl)} ${o.labelB}: Rp ${b.toLocaleString("id-ID")}</title>
        </rect>
        <text x="${cx.toFixed(1)}" y="${padT + chartH + 17}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--chart-text, #334155)">${esc(lbl)}</text>
      </g>`;
    });

    return `<div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:${H}px">${grid}${bars}</svg>
      <div class="chart-legend" style="justify-content:center;gap:18px">
        <span class="legend-item"><span class="legend-swatch" style="background:${o.colorA}"></span>${esc(o.labelA)}</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${o.colorB}"></span>${esc(o.labelB)}</span>
      </div>
    </div>`;
  }

  global.PPDICharts = { renderBarChart, renderDonutChart, renderDualBarChart, PALETTE, VILLAGE_COLORS };
})(window);
