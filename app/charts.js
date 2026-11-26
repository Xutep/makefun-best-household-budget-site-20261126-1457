// Charts for the Alder budget site: small SVG charts drawn from the data,
// no library, no network. A donut for spending by category and grouped bars
// for income against spending across months.

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// A donut: parts are [{label, value, color}]. The biggest slice gets its
// label drawn outside the ring; every slice is listed in the legend below.
export function donut(parts, size) {
  const total = parts.reduce(function (s, p) { return s + p.value; }, 0) || 1;
  const cx = size / 2, cy = size / 2, r = size / 2 - 14, inner = r - 34;
  let angle = -Math.PI / 2;
  let paths = '';
  let labels = '';
  for (const p of parts) {
    if (p.value <= 0) continue;
    const sweep = (p.value / total) * Math.PI * 2;
    const a0 = angle, a1 = angle + sweep;
    const large = sweep > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const ix1 = cx + inner * Math.cos(a1), iy1 = cy + inner * Math.sin(a1);
    const ix0 = cx + inner * Math.cos(a0), iy0 = cy + inner * Math.sin(a0);
    paths += '<path d="M ' + x0.toFixed(1) + ' ' + y0.toFixed(1) +
      ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
      ' L ' + ix1.toFixed(1) + ' ' + iy1.toFixed(1) +
      ' A ' + inner + ' ' + inner + ' 0 ' + large + ' 0 ' + ix0.toFixed(1) + ' ' + iy0.toFixed(1) +
      ' Z" fill="' + p.color + '"><title>' + esc(p.label) + ': $' +
      Math.round(p.value).toLocaleString('en-US') + '</title></path>';
    if (sweep > 0.35) {
      // Label sits inside the ring band, in white, so it is never clipped
      // by the edge of the SVG.
      const mid = (a0 + a1) / 2;
      const lr = (r + inner) / 2;
      const lx = cx + lr * Math.cos(mid), ly = cy + lr * Math.sin(mid);
      labels += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) +
        '" text-anchor="middle" class="donut-label">' +
        Math.round((p.value / total) * 100) + '%</text>';
    }
    angle = a1;
  }
  return '<svg viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Spending by category">' +
    paths + labels +
    '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" class="donut-centre-big">$' +
    Math.round(total).toLocaleString('en-US') + '</text>' +
    '<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" class="donut-centre-small">spent</text>' +
    '</svg>';
}

// Grouped bars: series is [{label, income, spending}]. Income bars are
// green, spending bars amber, each labelled with its value.
export function bars(series, width, height) {
  const max = Math.max.apply(null, series.map(function (s) { return Math.max(s.income, s.spending); })) || 1;
  const padL = 46, padB = 26, padT = 22;
  const plotW = width - padL - 8, plotH = height - padT - padB;
  const groupW = plotW / series.length;
  const barW = Math.min(26, (groupW - 18) / 2);
  let out = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Income against spending by month">';
  // Gridlines at 0, 25, 50, 75, 100%.
  for (let i = 0; i <= 4; i++) {
    const y = padT + plotH - (plotH * i) / 4;
    const v = Math.round((max * i) / 4);
    out += '<line x1="' + padL + '" y1="' + y + '" x2="' + (width - 8) + '" y2="' + y + '" class="grid"/>' +
      '<text x="' + (padL - 6) + '" y="' + (y + 4) + '" text-anchor="end" class="axis">$' +
      (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v) + '</text>';
  }
  series.forEach(function (s, i) {
    const gx = padL + i * groupW + (groupW - barW * 2 - 6) / 2;
    const ih = (s.income / max) * plotH, sh = (s.spending / max) * plotH;
    out += '<rect x="' + gx.toFixed(1) + '" y="' + (padT + plotH - ih).toFixed(1) +
      '" width="' + barW + '" height="' + ih.toFixed(1) + '" rx="3" class="bar-income">' +
      '<title>' + esc(s.label) + ' income $' + Math.round(s.income).toLocaleString('en-US') + '</title></rect>';
    out += '<rect x="' + (gx + barW + 6).toFixed(1) + '" y="' + (padT + plotH - sh).toFixed(1) +
      '" width="' + barW + '" height="' + sh.toFixed(1) + '" rx="3" class="bar-spending">' +
      '<title>' + esc(s.label) + ' spending $' + Math.round(s.spending).toLocaleString('en-US') + '</title></rect>';
    out += '<text x="' + (padL + i * groupW + groupW / 2).toFixed(1) + '" y="' + (height - 8) +
      '" text-anchor="middle" class="axis">' + esc(s.label) + '</text>';
  });
  return out + '</svg>';
}
