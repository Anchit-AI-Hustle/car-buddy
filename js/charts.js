(function (root) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderLineChart(series, opts) {
    const o = Object.assign({
      height: 170,
      width: 520,
      unit: '',
      min: null,
      max: null,
      refLow: null,
      refHigh: null,
      title: 'Telemetry chart'
    }, opts || {});

    const allVals = [];
    series.forEach((s) => (s.values || []).forEach((v) => {
      if (v != null && Number.isFinite(v)) allVals.push(v);
    }));
    if (o.refLow != null) allVals.push(o.refLow);
    if (o.refHigh != null) allVals.push(o.refHigh);

    if (allVals.length === 0) {
      return '<div class="chart-empty">Waiting for samples...</div>';
    }

    let lo = o.min != null ? o.min : Math.min.apply(null, allVals);
    let hi = o.max != null ? o.max : Math.max.apply(null, allVals);
    if (lo === hi) { lo -= 1; hi += 1; }
    const padRange = (hi - lo) * 0.14;
    lo -= padRange;
    hi += padRange;

    const pL = 42, pR = 14, pT = 14, pB = 22;
    const plotW = o.width - pL - pR;
    const plotH = o.height - pT - pB;
    const maxLen = Math.max(2, ...series.map((s) => (s.values || []).length));

    const xOf = (i, len) => pL + (len <= 1 ? plotW : (i / (maxLen - 1)) * plotW);
    const yOf = (v) => pT + plotH - ((v - lo) / (hi - lo)) * plotH;

    let svg = '<svg class="svg-chart" viewBox="0 0 ' + o.width + ' ' + o.height + '" role="img" aria-label="' + esc(o.title) + '">';
    svg += '<defs>';
    series.forEach((s, idx) => {
      const id = 'grad_' + idx + '_' + o.title.replace(/[^a-zA-Z0-9]/g, '') + '_' + (s.label || '').replace(/[^a-zA-Z0-9]/g, '');
      svg += '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="' + s.color + '" stop-opacity="0.28"/>' +
        '<stop offset="100%" stop-color="' + s.color + '" stop-opacity="0.01"/>' +
        '</linearGradient>';
    });
    svg += '</defs>';

    // Reference band
    if (o.refLow != null && o.refHigh != null) {
      const y1 = Math.max(pT, yOf(o.refHigh));
      const y2 = Math.min(pT + plotH, yOf(o.refLow));
      if (y2 > y1) {
        svg += '<rect x="' + pL + '" y="' + y1.toFixed(1) + '" width="' + plotW + '" height="' + (y2 - y1).toFixed(1) + '" fill="#32d49a" fill-opacity="0.06"/>';
      }
      svg += '<line x1="' + pL + '" y1="' + y1.toFixed(1) + '" x2="' + (pL + plotW) + '" y2="' + y1.toFixed(1) + '" stroke="#32d49a" stroke-opacity="0.35" stroke-dasharray="4 4"/>';
      svg += '<line x1="' + pL + '" y1="' + y2.toFixed(1) + '" x2="' + (pL + plotW) + '" y2="' + y2.toFixed(1) + '" stroke="#32d49a" stroke-opacity="0.35" stroke-dasharray="4 4"/>';
    }

    // Grid lines (4 rows)
    for (let g = 0; g <= 3; g++) {
      const val = lo + ((hi - lo) * g) / 3;
      const y = yOf(val);
      svg += '<line x1="' + pL + '" y1="' + y.toFixed(1) + '" x2="' + (pL + plotW) + '" y2="' + y.toFixed(1) + '" stroke="#20364c" stroke-width="1"/>';
      svg += '<text x="' + (pL - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" class="chart-axis">' + (Math.abs(val) >= 100 ? Math.round(val) : val.toFixed(1)) + '</text>';
    }

    // Series paths
    series.forEach((s, idx) => {
      const pts = [];
      const vals = s.values || [];
      vals.forEach((v, i) => {
        if (v != null && Number.isFinite(v)) pts.push([xOf(i, vals.length), yOf(v), v]);
      });
      if (pts.length === 0) return;

      const lineD = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      if (pts.length >= 2 && s.fill !== false) {
        const id = 'grad_' + idx + '_' + o.title.replace(/[^a-zA-Z0-9]/g, '') + '_' + (s.label || '').replace(/[^a-zA-Z0-9]/g, '');
        const areaD = lineD + ' L' + pts[pts.length - 1][0].toFixed(1) + ',' + (pT + plotH).toFixed(1) + ' L' + pts[0][0].toFixed(1) + ',' + (pT + plotH).toFixed(1) + ' Z';
        svg += '<path d="' + areaD + '" fill="url(#' + id + ')"/>';
      }
      svg += '<path d="' + lineD + '" fill="none" stroke="' + s.color + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
      const last = pts[pts.length - 1];
      svg += '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3.6" fill="' + s.color + '" stroke="#0d1b2b" stroke-width="1.5"><title>' + esc(s.label) + ': ' + last[2] + (o.unit ? ' ' + o.unit : '') + '</title></circle>';
    });

    svg += '<text x="' + pL + '" y="' + (o.height - 5) + '" class="chart-axis">' + maxLen + ' sample window</text>';
    svg += '<text x="' + (pL + plotW) + '" y="' + (o.height - 5) + '" text-anchor="end" class="chart-axis">' + esc(o.badge || 'LIVE') + '</text>';
    svg += '</svg>';
    return svg;
  }

  function renderLegend(series) {
    return '<div class="chart-legend">' + series.map((s) => {
      const vals = s.values || [];
      const latest = vals.length ? vals[vals.length - 1] : null;
      return '<span><i style="background:' + s.color + '"></i>' + esc(s.label) + ': <b>' + (latest != null ? latest : '--') + esc(s.unit || '') + '</b></span>';
    }).join('') + '</div>';
  }

  function renderSparkline(values, color, width, height) {
    const w = width || 96;
    const h = height || 26;
    const clean = (values || []).filter((v) => v != null && Number.isFinite(v));
    if (clean.length < 2) return '';
    let lo = Math.min.apply(null, clean);
    let hi = Math.max.apply(null, clean);
    if (lo === hi) { lo -= 1; hi += 1; }
    const d = clean.map((v, i) => {
      const x = (i / (clean.length - 1)) * w;
      const y = h - 3 - ((v - lo) / (hi - lo)) * (h - 6);
      return (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<svg class="sparkline" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '"><path d="' + d + '" fill="none" stroke="' + (color || '#32d49a') + '" stroke-width="1.8" stroke-linecap="round"/></svg>';
  }

  root.CB = root.CB || {};
  root.CB.charts = { renderLineChart, renderLegend, renderSparkline };
})(window);
