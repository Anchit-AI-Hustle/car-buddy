(function (root) {
  'use strict';

  const db = root.CB.db;
  const diag = root.CB.diag;
  const elm = root.CB.elm.session;
  const charts = root.CB.charts;

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const DEFAULT_CAR = {
    make: 'Your vehicle',
    model: 'Not configured',
    year: '',
    vin: '',
    fuel: 'Petrol',
    odo: '',
    reg: '',
    notes: ''
  };

  const state = {
    presetKey: 'healthy',
    metrics: Object.assign({}, diag.PRESETS.healthy.metrics),
    dtcs: [],
    pendingDtcs: [],
    readiness: diag.PRESETS.healthy.readiness,
    supportedPids: [],
    car: Object.assign({}, DEFAULT_CAR),
    checks: {},
    resolved: [],
    scans: [],
    trips: [],
    telemetry: [], // rolling up to 60 real/sim samples
    liveStreaming: false,
    pollMs: 1000,
    liveTimer: null,
    simTick: 0,
    scanning: false,
    scanToken: 0,
    scanStages: ['Adapter handshake', 'VIN & ECU discovery', 'Supported PID sweep', 'Fault code sweep', 'Emissions readiness', 'Scoring & repair plan'],
    scanStageStatus: Array(6).fill('Ready'),
    scanProgress: 0,
    scanMsg: 'Ready to scan',
    selectedSystem: 0,
    repairFilter: 'active',
    repairQuery: '',
    compareA: '',
    compareB: '',
    selectedProfile: 'auto',
    selectedBaud: 38400,
    cmdHistory: [],
    cmdHistIdx: -1
  };

  elm.simPresetGetter = () => diag.PRESETS[state.presetKey] || diag.PRESETS.healthy;
  elm.onStateChange = () => {
    updateStatusBadge();
    if (currentRoute() === '/setup' || currentRoute() === '/') render();
  };

  function currentRoute() {
    const raw = (location.hash.slice(1) || '/').split('?')[0];
    return PAGES[raw] ? raw : '/';
  }

  function currentQuery() {
    const idx = location.hash.indexOf('?');
    return idx >= 0 ? new URLSearchParams(location.hash.slice(idx + 1)) : new URLSearchParams();
  }

  function activeDataSource() {
    const st = elm.getStatus();
    if (st.isLive) return st.mode === 'ble-live' ? 'Live BLE OBD-II' : 'Live USB Serial';
    if (st.isPartialGatt) return 'GATT Only (Simulated Display)';
    return 'Simulator (' + diag.PRESETS[state.presetKey].label + ')';
  }

  function getHealth() {
    return diag.computeHealth(
      state.metrics,
      state.dtcs,
      state.checks,
      state.resolved,
      elm.getStatus().isLive ? state.supportedPids : []
    );
  }

  function seedTelemetryBuffer() {
    state.telemetry = [];
    const base = state.metrics;
    for (let i = 23; i >= 0; i--) {
      const m = elm.getStatus().isLive ? base : diag.jitterMetrics(base, (24 - i) * 0.55);
      state.telemetry.push(Object.assign({ ts: new Date(Date.now() - i * 1000).toISOString() }, m));
    }
    state.simTick = 14;
  }

  function pushTelemetrySample(m) {
    const sample = Object.assign({ ts: new Date().toISOString() }, m);
    state.telemetry.push(sample);
    if (state.telemetry.length > 60) state.telemetry.shift();
  }

  function toast(msg, kind) {
    const stack = $('#toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'info');
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add('fade');
      setTimeout(() => el.remove(), 300);
    }, 3400);
  }

  function confirmModal(title, body, confirmLabel, onConfirm, isDanger) {
    const host = $('#modalHost');
    if (!host) return;
    host.innerHTML =
      '<div class="modal-backdrop" id="cbModal">' +
      '<div class="modal-card" role="dialog" aria-modal="true">' +
      '<h3>' + esc(title) + '</h3>' +
      '<p>' + esc(body) + '</p>' +
      '<div class="modal-actions">' +
      '<button class="btn" id="modalCancel">Cancel</button>' +
      '<button class="btn ' + (isDanger ? 'btn-danger' : 'btn-primary') + '" id="modalOk">' + esc(confirmLabel) + '</button>' +
      '</div></div></div>';
    $('#modalCancel').onclick = () => { host.innerHTML = ''; };
    $('#cbModal').onclick = (e) => { if (e.target.id === 'cbModal') host.innerHTML = ''; };
    $('#modalOk').onclick = async () => {
      host.innerHTML = '';
      await onConfirm();
    };
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function updateStatusBadge() {
    const el = $('#connectionStatus');
    if (!el) return;
    const st = elm.getStatus();
    if (st.mode === 'ble-live') {
      el.innerHTML = '<i class="dot green pulse"></i> BLE LIVE';
      el.title = st.deviceName + ' | ' + st.protocol;
    } else if (st.mode === 'serial-live') {
      el.innerHTML = '<i class="dot green pulse"></i> USB LIVE';
      el.title = st.deviceName + ' | ' + st.protocol;
    } else if (st.mode === 'gatt-limited') {
      el.innerHTML = '<i class="dot amber"></i> GATT ONLY';
      el.title = 'Connected without verified TX/RX characteristics';
    } else {
      el.innerHTML = '<i class="dot amber"></i> SIMULATOR';
      el.title = 'Showing simulated test data';
    }
    const stor = $('#storageBadge');
    if (stor) stor.textContent = db.getStorageMode();
  }

  function sectionHead(title, sub, actions) {
    return '<div class="section-head"><div><h2>' + esc(title) + '</h2>' + (sub ? '<div class="tiny">' + esc(sub) + '</div>' : '') + '</div><div class="head-actions">' + (actions || '') + '</div></div>';
  }

  function kpiCard(label, val, unit, sub, sparkVals, sparkColor, valueCls) {
    const display = val == null ? '--' : esc(val);
    return '<article class="card kpi">' +
      '<div class="kpi-top"><span class="tiny">' + esc(label) + '</span>' + (sparkVals ? charts.renderSparkline(sparkVals, sparkColor, 72, 22) : '') + '</div>' +
      '<div class="value ' + (valueCls || '') + '">' + display + '<span class="unit"> ' + esc(unit) + '</span></div>' +
      '<div class="tiny">' + esc(sub) + '</div>' +
      '</article>';
  }

  function systemsGridHtml(health, selectable) {
    return health.systems.map((sys, i) => {
      const active = selectable && state.selectedSystem === i ? ' selected' : '';
      const pct = sys.score === null ? 0 : sys.score;
      const barColor = sys.score === null ? 'var(--line)' : sys.score < 50 ? 'var(--red)' : sys.score < 70 ? 'var(--amber)' : 'var(--green)';
      const scoreText = sys.score === null ? 'N/A' : sys.score;
      return '<div class="system' + active + '" data-sys-idx="' + i + '" role="button" tabindex="0">' +
        '<div class="sys-head"><strong>' + esc(sys.name) + '</strong>' + (sys.dtcCount ? '<span class="badge-mini">' + sys.dtcCount + ' DTC</span>' : '') + '</div>' +
        '<div class="value ' + sys.cls + '">' + esc(scoreText) + '</div>' +
        '<div class="bar"><span style="width:' + pct + '%;background:' + barColor + '"></span></div>' +
        '<small>' + esc(sys.score === null ? 'Not reported by ECU' : sys.status + ' health') + '</small>' +
        '</div>';
    }).join('');
  }

  // ---- Route Views ----

  function renderHome() {
    const m = state.metrics;
    const health = getHealth();
    const score = health.overall;
    const color = diag.scoreColor(score);
    const activeFaults = health.activeDtcs.length;
    const q = diag.buildRepairQueue(m, state.dtcs, state.pendingDtcs, state.resolved, state.checks);
    const st = elm.getStatus();
    const seriesRpm = state.telemetry.slice(-16).map((s) => s.rpm);
    const seriesTemp = state.telemetry.slice(-16).map((s) => s.coolant);
    const seriesVolt = state.telemetry.slice(-16).map((s) => s.voltage);
    const seriesLoad = state.telemetry.slice(-16).map((s) => s.load);

    const headline = score >= 88 ? 'Vehicle looking healthy' : score >= 65 ? 'Attention recommended' : 'Inspection required';

    const banner = !st.isLive
      ? '<div class="notice">' + (st.isPartialGatt ? 'GATT connected without verified TX/RX characteristics. Values below remain SIMULATED.' : 'SIMULATOR MODE: readings shown are test data (' + esc(diag.PRESETS[state.presetKey].label) + '). Connect a compatible OBD-II adapter in Hardware Setup for real vehicle data.') + '</div>'
      : '';

    const alertHtml = q.activeCount > 0
      ? '<div class="alert ' + (score < 65 ? 'critical-alert' : '') + '">' +
        '<div><b>' + q.activeCount + ' active finding' + (q.activeCount > 1 ? 's' : '') + ' requiring attention</b>' +
        '<br><span>Estimated workshop range: ' + esc(diag.formatINR(q.totalMin)) + ' to ' + esc(diag.formatINR(q.totalMax)) + ' | Verify with a qualified technician.</span></div>' +
        '<button class="btn" data-nav="#/repairs">Review repairs</button></div>'
      : '';

    return banner +
      '<div class="hero">' +
      '<article class="card score-card">' +
      '<div class="gauge" style="background:conic-gradient(' + color + ' 0 ' + score + '%,#1a3042 ' + score + '% 100%)"><div><strong style="color:' + color + '">' + score + '</strong><small>HEALTH SCORE</small></div></div>' +
      '<div class="score-copy">' +
      '<div class="tiny">OVERALL VEHICLE HEALTH</div>' +
      '<h2>' + esc(headline) + '</h2>' +
      '<p>Weighted composite across ' + health.systems.filter((s) => s.score !== null).length + '/10 reported subsystems, active DTC penalties, and manual checks. Advisory only, not an OEM-certified diagnosis.</p>' +
      '<div class="btn-row"><button class="btn btn-primary" data-nav="#/scan">Run full scan</button><button class="btn" data-nav="#/live">Live studio</button></div>' +
      '</div></article>' +
      '<article class="card"><h3>VEHICLE IDENTITY</h3>' +
      '<div class="vehicle-row"><span>Vehicle</span><b>' + esc((state.car.year ? state.car.year + ' ' : '') + state.car.make + ' ' + state.car.model) + '</b></div>' +
      '<div class="vehicle-row"><span>VIN</span><b class="mono">' + esc(state.car.vin || 'Not read') + '</b></div>' +
      '<div class="vehicle-row"><span>Data source</span><b>' + esc(activeDataSource()) + '</b></div>' +
      '<div class="vehicle-row"><span>Protocol</span><b>' + esc(st.protocol) + '</b></div>' +
      '<div class="vehicle-row"><span>Last scan</span><b>' + esc(state.scans[0] ? new Date(state.scans[0].date).toLocaleString() : 'Not scanned yet') + '</b></div>' +
      '</article></div>' +
      '<div class="content-grid grid-4">' +
      kpiCard('ENGINE SPEED', m.rpm, 'RPM', st.isLive ? 'Live ECU value' : 'Simulated idle', seriesRpm, '#32d49a', m.rpm > 1200 ? 'warning' : '') +
      kpiCard('COOLANT TEMP', m.coolant, 'C', m.coolant >= 108 ? 'Overheating risk' : m.coolant >= 103 ? 'Running warm' : 'Normal warm range', seriesTemp, m.coolant >= 105 ? '#ff6475' : '#58a6ff', m.coolant >= 108 ? 'critical' : m.coolant >= 103 ? 'warning' : '') +
      kpiCard('SYSTEM VOLTAGE', m.voltage, 'V', m.voltage < 12.2 ? 'Low charging alert' : m.voltage < 13.3 ? 'Borderline charge' : 'Healthy charging', seriesVolt, m.voltage < 12.4 ? '#ff6475' : '#32d49a', m.voltage < 12.2 ? 'critical' : m.voltage < 13.2 ? 'warning' : '') +
      kpiCard('ENGINE LOAD', m.load, '%', 'Calculated load', seriesLoad, '#f6b94b', m.load > 85 ? 'critical' : '') +
      kpiCard('SHORT FUEL TRIM', m.stft, '%', 'Bank 1 immediate', null, null, Math.abs(m.stft || 0) > 12 ? 'critical' : Math.abs(m.stft || 0) > 7 ? 'warning' : '') +
      kpiCard('LONG FUEL TRIM', m.ltft, '%', 'Bank 1 learned', null, null, Math.abs(m.ltft || 0) > 10 ? 'critical' : Math.abs(m.ltft || 0) > 6 ? 'warning' : '') +
      kpiCard('INTAKE MAP', m.map, 'kPa', 'Absolute manifold pressure') +
      kpiCard('ACTIVE FAULTS', activeFaults, 'DTCs', state.pendingDtcs.length + ' pending | ' + (state.dtcs.length - activeFaults) + ' resolved', null, null, activeFaults > 0 ? 'critical' : 'positive') +
      '</div>' +
      alertHtml +
      sectionHead('Subsystem health', 'Click any subsystem card to inspect contributing metrics and score deductions') +
      '<div class="system-grid">' + systemsGridHtml(health, false) + '</div>' +
      (!st.isLive
        ? '<div class="section-head"><div><h2>Demo scenario</h2><div class="tiny">Switch simulated vehicle profiles to test diagnostics and alerts</div></div>' +
          '<select id="presetSelect" class="btn">' +
          Object.entries(diag.PRESETS).map(([k, v]) => '<option value="' + k + '"' + (state.presetKey === k ? ' selected' : '') + '>' + esc(v.label) + '</option>').join('') +
          '</select></div>'
        : '');
  }

  function renderScan() {
    const st = elm.getStatus();
    const m = state.metrics;
    const rows = diag.PID_SPECS.map((spec) => {
      const supported = !st.isLive || !state.supportedPids.length || state.supportedPids.includes(spec.pid);
      const val = m[spec.key];
      let tagLabel = 'N/A', tagCls = 'na', note = 'Not supported by ECU';
      if (supported && val != null) {
        const res = spec.eval(val);
        tagLabel = res[0]; tagCls = res[1]; note = res[2];
      }
      return '<tr>' +
        '<td class="mono">' + spec.pid + '</td>' +
        '<td>' + esc(spec.name) + '</td>' +
        '<td class="mono"><b>' + (val == null ? '--' : esc(val) + ' ' + esc(spec.unit)) + '</b></td>' +
        '<td>' + esc(spec.ref) + '</td>' +
        '<td><span class="tag ' + tagCls + '">' + esc(tagLabel) + '</span> <span class="tiny">' + esc(note) + '</span></td>' +
        '</tr>';
    }).join('');

    const monitors = state.readiness && state.readiness.monitors
      ? Object.entries(state.readiness.monitors).map(([k, v]) =>
        '<div class="vehicle-row"><span>' + esc(k) + '</span><span class="tag ' + (v === 'Ready' ? 'good' : v === 'Incomplete' ? 'warn' : 'na') + '">' + esc(v) + '</span></div>'
      ).join('')
      : '<div class="tiny">Run a scan to inspect readiness monitors.</div>';

    return sectionHead(
      'Full system scanner',
      'Six-stage OBD-II pipeline and 16-PID sensor inventory',
      '<button class="btn btn-primary" id="btnRunScan"' + (state.scanning ? ' disabled' : '') + '>' + (state.scanning ? 'Scanning...' : 'Run complete scan') + '</button>'
    ) +
      (!st.isLive ? '<div class="notice">SIMULATOR MODE: scan steps execute against the virtual ELM327 simulator. Connect an adapter in Hardware Setup for real ECU queries.</div>' : '<div class="notice good-notice">LIVE HARDWARE: ' + esc(st.deviceName) + ' (' + esc(st.protocol) + ')</div>') +
      '<div class="card"><div class="tiny">SCAN PIPELINE</div>' +
      '<div class="content-grid grid-3" style="margin-top:12px">' +
      state.scanStages.map((name, i) => {
        const s = state.scanStageStatus[i] || 'Ready';
        const cls = s === 'Complete' ? 'positive' : s === 'Running' ? 'warning' : 'muted';
        return '<div class="vehicle-row"><b>' + (i + 1) + '. ' + esc(name) + '</b><span class="' + cls + '">' + esc(s) + '</span></div>';
      }).join('') +
      '</div>' +
      '<div class="bar"><span style="width:' + state.scanProgress + '%;background:var(--green)"></span></div>' +
      '<div class="tiny">' + esc(state.scanMsg) + '</div></div>' +
      '<div class="content-grid grid-2" style="margin-top:16px">' +
      '<div class="card"><h3>EMISSIONS READINESS (MODE 0101)</h3>' +
      '<div class="vehicle-row"><span>MIL (Check Engine Light)</span><span class="tag ' + (state.readiness && state.readiness.mil ? 'bad' : 'good') + '">' + (state.readiness && state.readiness.mil ? 'ON' : 'OFF') + '</span></div>' +
      monitors + '</div>' +
      '<div class="card"><h3>SNAPSHOT ACTIONS</h3>' +
      '<p class="muted" style="font-size:12px;line-height:1.6">Save this diagnostic snapshot to IndexedDB to track score trends and compare changes after repairs, or export raw JSON for your mechanic.</p>' +
      '<div class="btn-row"><button class="btn btn-primary" id="btnSaveScan">Save scan snapshot</button><button class="btn" id="btnExportJson">Export JSON</button><button class="btn" id="btnExportScanCsv">Export PIDs CSV</button></div>' +
      '</div></div>' +
      sectionHead('Sensor inventory (Mode 01)', '16 standard OBD-II PIDs. Vehicle support varies by make, model, and year.') +
      '<div class="card table-wrap"><table class="data-table"><thead><tr><th>PID</th><th>PARAMETER</th><th>VALUE</th><th>REFERENCE</th><th>STATUS</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function renderSystems() {
    const qParam = currentQuery().get('item');
    if (qParam !== null) {
      const idx = parseInt(qParam, 10);
      if (Number.isInteger(idx) && idx >= 0 && idx < diag.SYSTEMS.length) state.selectedSystem = idx;
    }
    const health = getHealth();
    const selMeta = diag.SYSTEMS[state.selectedSystem];
    const selScore = health.systems[state.selectedSystem];
    const selPids = selMeta.pids.map((pid) => {
      const spec = diag.PID_MAP[pid];
      if (!spec) return '<div class="vehicle-row"><span class="mono">' + pid + '</span><span>Protocol metadata</span></div>';
      const val = state.metrics[spec.key];
      const res = val != null ? spec.eval(val) : ['N/A', 'na', 'No reading'];
      return '<div class="vehicle-row"><span>' + esc(spec.name) + ' <small class="mono muted">(' + pid + ')</small></span><b>' + (val == null ? '--' : esc(val) + ' ' + esc(spec.unit)) + ' <span class="tag ' + res[1] + '">' + esc(res[0]) + '</span></b></div>';
    }).join('') || '<div class="tiny">Driven by the 10-point physical inspection checklist below.</div>';

    const selDtcs = state.dtcs.filter((c) => diag.getDTCInfo(c).sys === state.selectedSystem);
    const dtcList = selDtcs.length
      ? selDtcs.map((c) => {
        const info = diag.getDTCInfo(c);
        const resolved = state.resolved.includes(c);
        return '<div class="vehicle-row"><span><b class="mono">' + esc(c) + '</b> ' + esc(info.title) + '</span><span class="tag ' + (resolved ? 'good' : 'bad') + '">' + (resolved ? 'Resolved' : esc(info.priority)) + '</span></div>';
      }).join('')
      : '<div class="tiny">No active DTCs mapped to this subsystem.</div>';

    const checkRows = diag.CHECKLIST_ITEMS.map((item) => {
      const cur = state.checks[item] || 'unverified';
      return '<div class="check-row">' +
        '<span class="check-label">' + esc(item) + '</span>' +
        '<select class="check-select" data-check-item="' + esc(item) + '">' +
        '<option value="unverified"' + (cur === 'unverified' ? ' selected' : '') + '>Not verified</option>' +
        '<option value="pass"' + (cur === 'pass' ? ' selected' : '') + '>Verified OK</option>' +
        '<option value="warn"' + (cur === 'warn' ? ' selected' : '') + '>Needs attention (-7)</option>' +
        '<option value="fail"' + (cur === 'fail' ? ' selected' : '') + '>Critical fault (-18)</option>' +
        '</select></div>';
    }).join('');

    return sectionHead('Subsystem analysis', '10 diagnostic domains. Unsupported systems on live vehicles are marked N/A rather than assumed healthy.') +
      '<div class="system-grid">' + systemsGridHtml(health, true) + '</div>' +
      '<div class="card detail-panel" style="margin-top:16px">' +
      '<div class="detail-head"><div><div class="tiny">SELECTED SUBSYSTEM #' + (state.selectedSystem + 1) + '</div><h3>' + esc(selMeta.name) + '</h3><p class="muted" style="font-size:12px;margin:4px 0 0">' + esc(selMeta.desc) + '</p></div>' +
      '<div class="detail-score ' + selScore.cls + '">' + (selScore.score === null ? 'N/A' : selScore.score + '<span>/100</span>') + '</div></div>' +
      '<div class="content-grid grid-2" style="margin-top:14px">' +
      '<div><div class="tiny" style="margin-bottom:6px">CONTRIBUTING METRICS</div>' + selPids + '<div class="tiny" style="margin-top:8px">Target: ' + esc(selMeta.criteria) + '</div></div>' +
      '<div><div class="tiny" style="margin-bottom:6px">SCORE FACTORS & FAULTS</div>' +
      (selScore.reasons.length ? '<ul class="factor-list">' + selScore.reasons.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>' : '<div class="tiny positive">No penalties applied.</div>') +
      '<div class="tiny" style="margin:10px 0 6px">MAPPED DTCs</div>' + dtcList + '</div></div></div>' +
      sectionHead('Mechanical inspection checklist', 'Verified OK items never lower your score; only Watch and Critical items apply wear deductions.') +
      '<div class="card">' + checkRows + '</div>';
  }

  function renderRepairs() {
    const q = diag.buildRepairQueue(state.metrics, state.dtcs, state.pendingDtcs, state.resolved, state.checks);
    const term = state.repairQuery.trim().toLowerCase();
    const filtered = q.items.filter((item) => {
      if (state.repairFilter === 'active' && item.resolved) return false;
      if (state.repairFilter === 'resolved' && !item.resolved) return false;
      if (state.repairFilter === 'critical' && item.priority !== 'Critical' && item.priority !== 'High') return false;
      if (term) {
        const hay = (item.code + ' ' + item.title + ' ' + item.subsystem + ' ' + item.causes).toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    const isLive = elm.getStatus().isLive;

    const cards = filtered.length
      ? filtered.map((item) => {
        const pCls = item.priority === 'Critical' ? 'bad' : item.priority === 'High' ? 'bad' : item.priority === 'Medium' ? 'warn' : 'info';
        return '<article class="card repair ' + (item.priority === 'Critical' ? 'critical-repair' : item.resolved ? 'resolved-repair' : '') + '">' +
          '<div class="repair-top"><span class="tiny mono">' + esc(item.code) + ' | ' + esc(item.subsystem) + ' | ' + esc(item.source) + '</span>' +
          '<span class="tag ' + (item.resolved ? 'good' : pCls) + '">' + (item.resolved ? 'RESOLVED' : esc(item.priority.toUpperCase())) + '</span></div>' +
          '<h3>' + esc(item.title) + '</h3>' +
          '<p>' + esc(item.desc) + '</p>' +
          '<div class="repair-detail"><b>Likely causes:</b> ' + esc(item.causes) + '<br><b>Recommended action:</b> ' + esc(item.action) + '</div>' +
          '<div class="repair-meta">' +
          '<span>Est. India workshop: <b>' + esc(diag.formatINR(item.min)) + ' to ' + esc(diag.formatINR(item.max)) + '</b></span>' +
          '<span>DIY difficulty: <b>' + esc(item.diy) + '</b></span>' +
          '<button class="btn" data-toggle-resolve="' + esc(item.id) + '" style="margin-left:auto">' + (item.resolved ? 'Reopen issue' : 'Mark resolved') + '</button>' +
          '</div></article>';
      }).join('')
      : '<div class="card"><h3>No matching findings</h3><p class="muted" style="font-size:12px">Try switching the filter tab or run a fresh scan. Absence of DTCs does not guarantee roadworthiness.</p></div>';

    return sectionHead(
      'Repair optimizer',
      'Prioritized queue sorted by severity with Indian workshop INR cost estimates',
      '<button class="btn btn-danger" id="btnClearDtcs"' + (!isLive ? ' disabled title="Connect a live adapter to clear vehicle DTCs"' : '') + '>Clear vehicle DTCs (Mode 04)</button>'
    ) +
      '<div class="notice danger-notice">Safety warning: If the engine is overheating, oil pressure warning is lit, brakes feel soft, or Check Engine Light is flashing during misfire, pull over safely and arrange professional inspection.</div>' +
      '<div class="content-grid grid-3" style="margin-bottom:16px">' +
      kpiCard('ACTIVE FINDINGS', q.activeCount, 'items', 'Affecting current health score', null, null, q.activeCount ? 'critical' : 'positive') +
      kpiCard('EST. BUDGET (LOW)', diag.formatINR(q.totalMin), '', 'Active issues conservative floor') +
      kpiCard('EST. BUDGET (HIGH)', diag.formatINR(q.totalMax), '', 'Active issues upper estimate') +
      '</div>' +
      '<div class="toolbar">' +
      '<div class="tabs">' +
      [['active', 'Active (' + q.activeCount + ')'], ['critical', 'High / Critical'], ['resolved', 'Resolved'], ['all', 'All (' + q.items.length + ')']].map(([k, lbl]) =>
        '<button class="btn' + (state.repairFilter === k ? ' active' : '') + '" data-repair-filter="' + k + '">' + esc(lbl) + '</button>'
      ).join('') +
      '</div>' +
      '<input class="search-input" id="repairSearch" placeholder="Search DTC code, sensor, or cause..." value="' + esc(state.repairQuery) + '">' +
      '</div>' +
      cards +
      '<div class="card" style="margin-top:16px"><h3>DTC Knowledge Base Coverage</h3><p class="tiny">Local database includes ' + Object.keys(diag.DTC_DB).length + ' common Powertrain (P), Chassis (C), Body (B), and Network (U) codes with offline lookup. Any unlisted code still displays category guidance.</p></div>';
  }

  function statsOf(vals) {
    const clean = vals.filter((v) => v != null && Number.isFinite(v));
    if (!clean.length) return { min: '--', avg: '--', max: '--' };
    const min = Math.min.apply(null, clean);
    const max = Math.max.apply(null, clean);
    const avg = clean.reduce((a, b) => a + b, 0) / clean.length;
    const fmt = (n) => Math.abs(n) >= 100 ? Math.round(n) : n.toFixed(1);
    return { min: fmt(min), avg: fmt(avg), max: fmt(max) };
  }

  function renderLive() {
    const st = elm.getStatus();
    const samples = state.telemetry;
    const badge = st.isLive ? 'LIVE ECU' : 'SIMULATED';
    const rpmArr = samples.map((s) => s.rpm);
    const loadArr = samples.map((s) => s.load);
    const coolArr = samples.map((s) => s.coolant);
    const iatArr = samples.map((s) => s.iat);
    const stftArr = samples.map((s) => s.stft);
    const ltftArr = samples.map((s) => s.ltft);
    const voltArr = samples.map((s) => s.voltage);

    const s1 = [{ label: 'RPM', color: '#32d49a', values: rpmArr, unit: ' rpm' }];
    const s2 = [
      { label: 'Coolant', color: '#ff6475', values: coolArr, unit: ' C' },
      { label: 'Intake', color: '#58a6ff', values: iatArr, unit: ' C', fill: false }
    ];
    const s3 = [
      { label: 'STFT', color: '#f6b94b', values: stftArr, unit: '%' },
      { label: 'LTFT', color: '#58a6ff', values: ltftArr, unit: '%', fill: false }
    ];
    const s4 = [{ label: 'Voltage', color: '#32d49a', values: voltArr, unit: ' V' }];

    const latest = samples[samples.length - 1] || state.metrics;
    const rpmStat = statsOf(rpmArr);
    const coolStat = statsOf(coolArr);
    const voltStat = statsOf(voltArr);
    const loadStat = statsOf(loadArr);

    return sectionHead(
      'Live telemetry studio',
      'Rolling 60-sample real-time SVG telemetry recorder (' + samples.length + ' samples buffered)',
      '<div class="btn-row">' +
      '<select id="pollRateSelect" class="btn"><option value="500"' + (state.pollMs === 500 ? ' selected' : '') + '>500 ms</option><option value="1000"' + (state.pollMs === 1000 ? ' selected' : '') + '>1 sec</option><option value="2000"' + (state.pollMs === 2000 ? ' selected' : '') + '>2 sec</option></select>' +
      '<button class="btn ' + (state.liveStreaming ? 'btn-danger' : 'btn-primary') + '" id="btnToggleLive">' + (state.liveStreaming ? 'Pause stream' : 'Start stream') + '</button>' +
      '</div>'
    ) +
      '<div class="notice danger-notice">DRIVER DISTRACTION WARNING: Never operate this screen while driving. Set up while parked and have a passenger monitor live telemetry.</div>' +
      '<div class="content-grid grid-4">' +
      kpiCard('RPM', latest.rpm, 'rpm', 'Min ' + rpmStat.min + ' | Avg ' + rpmStat.avg + ' | Max ' + rpmStat.max) +
      kpiCard('COOLANT', latest.coolant, 'C', 'Min ' + coolStat.min + ' | Avg ' + coolStat.avg + ' | Max ' + coolStat.max) +
      kpiCard('VOLTAGE', latest.voltage, 'V', 'Min ' + voltStat.min + ' | Avg ' + voltStat.avg + ' | Max ' + voltStat.max) +
      kpiCard('ENGINE LOAD', latest.load, '%', 'Min ' + loadStat.min + ' | Avg ' + loadStat.avg + ' | Max ' + loadStat.max) +
      '</div>' +
      '<div class="content-grid grid-2" style="margin-top:16px">' +
      '<article class="card"><h3>Engine Speed (RPM)</h3>' + charts.renderLegend(s1) + charts.renderLineChart(s1, { title: 'RPM', unit: 'rpm', refLow: 600, refHigh: 1000, badge }) + '</article>' +
      '<article class="card"><h3>Thermal: Coolant vs Intake Air (C)</h3>' + charts.renderLegend(s2) + charts.renderLineChart(s2, { title: 'Temperatures', unit: 'C', refLow: 82, refHigh: 105, badge }) + '</article>' +
      '<article class="card"><h3>Fuel Trims: STFT vs LTFT (%)</h3>' + charts.renderLegend(s3) + charts.renderLineChart(s3, { title: 'Fuel Trims', unit: '%', refLow: -10, refHigh: 10, badge }) + '</article>' +
      '<article class="card"><h3>Charging Voltage (V)</h3>' + charts.renderLegend(s4) + charts.renderLineChart(s4, { title: 'Voltage', unit: 'V', refLow: 13.5, refHigh: 14.8, badge }) + '</article>' +
      '</div>' +
      '<div class="section-head"><div class="btn-row">' +
      '<button class="btn btn-primary" id="btnSaveTrip">Save trip to Garage</button>' +
      '<button class="btn" id="btnExportTripCsv">Download recorded CSV</button>' +
      '<button class="btn" id="btnResetBuffer">Reset buffer</button>' +
      '</div><span class="tiny">' + (state.liveStreaming ? 'Streaming active' : 'Stream paused') + ' | ' + samples.length + ' samples</span></div>';
  }

  function renderGarage() {
    const c = state.car;
    const scanRows = state.scans.length
      ? state.scans.map((h) =>
        '<tr>' +
        '<td>' + esc(new Date(h.date).toLocaleString()) + '</td>' +
        '<td>' + esc(h.label) + ' <span class="tag ' + (h.source === 'live' ? 'good' : 'na') + '">' + esc(h.source === 'live' ? 'LIVE' : 'SIM') + '</span></td>' +
        '<td><b class="' + diag.statusClass(h.score) + '">' + esc(h.score) + '/100</b></td>' +
        '<td class="mono">' + esc((h.dtcs || []).join(', ') || 'None') + '</td>' +
        '<td><button class="btn btn-sm btn-danger" data-del-scan="' + esc(h.id) + '">Delete</button></td>' +
        '</tr>'
      ).join('')
      : '<tr><td colspan="5" class="muted">No saved scans yet. Run a scan and click Save scan snapshot.</td></tr>';

    const tripRows = state.trips.length
      ? state.trips.map((t) =>
        '<tr>' +
        '<td>' + esc(new Date(t.date).toLocaleString()) + '</td>' +
        '<td>' + esc(t.samples.length) + ' pts</td>' +
        '<td>' + esc(t.summary.maxRpm) + ' rpm</td>' +
        '<td>' + esc(t.summary.maxCoolant) + ' C</td>' +
        '<td>' + esc(t.summary.minVolt) + ' V</td>' +
        '<td><button class="btn btn-sm" data-export-trip="' + esc(t.id) + '">CSV</button> <button class="btn btn-sm btn-danger" data-del-trip="' + esc(t.id) + '">Delete</button></td>' +
        '</tr>'
      ).join('')
      : '<tr><td colspan="6" class="muted">No recorded trips yet. Save a recording from Live Telemetry Studio.</td></tr>';

    // Snapshot comparison
    let compareHtml = '';
    if (state.scans.length >= 2) {
      const aId = state.compareA || state.scans[1].id;
      const bId = state.compareB || state.scans[0].id;
      const sa = state.scans.find((s) => s.id === aId) || state.scans[1];
      const sb = state.scans.find((s) => s.id === bId) || state.scans[0];
      const delta = sb.score - sa.score;
      const added = (sb.dtcs || []).filter((d) => !(sa.dtcs || []).includes(d));
      const cleared = (sa.dtcs || []).filter((d) => !(sb.dtcs || []).includes(d));

      compareHtml = '<div class="card" style="margin-top:16px"><h3>Compare Scan Snapshots</h3>' +
        '<div class="form-grid" style="margin-bottom:12px">' +
        '<div class="field"><label>Baseline (Scan A)</label><select id="cmpA">' + state.scans.map((s) => '<option value="' + esc(s.id) + '"' + (s.id === sa.id ? ' selected' : '') + '>' + esc(new Date(s.date).toLocaleString() + ' (' + s.score + '/100)') + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>Latest (Scan B)</label><select id="cmpB">' + state.scans.map((s) => '<option value="' + esc(s.id) + '"' + (s.id === sb.id ? ' selected' : '') + '>' + esc(new Date(s.date).toLocaleString() + ' (' + s.score + '/100)') + '</option>').join('') + '</select></div>' +
        '</div>' +
        '<div class="vehicle-row"><span>Health score delta</span><b class="' + (delta >= 0 ? 'positive' : 'critical') + '">' + (delta >= 0 ? '+' : '') + delta + ' pts (' + sa.score + ' to ' + sb.score + ')</b></div>' +
        '<div class="vehicle-row"><span>New DTCs</span><b class="mono">' + esc(added.join(', ') || 'None') + '</b></div>' +
        '<div class="vehicle-row"><span>Cleared DTCs</span><b class="mono positive">' + esc(cleared.join(', ') || 'None') + '</b></div>' +
        '</div>';
    }

    return sectionHead('My garage', 'Vehicle profile, IndexedDB scan archive, trip logs, and JSON backup', '<button class="btn" id="btnPrint">Print report</button>') +
      '<div class="card"><h3>Vehicle Identity</h3><div class="form-grid">' +
      [['make', 'Make'], ['model', 'Model'], ['year', 'Year'], ['vin', 'VIN'], ['fuel', 'Fuel type'], ['odo', 'Odometer (km)'], ['reg', 'Registration no.'], ['notes', 'Service notes']].map(([k, lbl]) =>
        '<div class="field"><label>' + esc(lbl) + '</label><input id="car-' + k + '" value="' + esc(c[k] || '') + '" placeholder="' + esc(lbl) + '"></div>'
      ).join('') +
      '</div><div class="btn-row" style="margin-top:14px"><button class="btn btn-primary" id="btnSaveCar">Save vehicle profile</button></div></div>' +
      sectionHead('Scan archive', 'Stored locally in ' + db.getStorageMode()) +
      '<div class="card table-wrap"><table class="data-table"><thead><tr><th>DATE</th><th>SCENARIO / SOURCE</th><th>SCORE</th><th>FAULTS</th><th>ACTION</th></tr></thead><tbody>' + scanRows + '</tbody></table></div>' +
      compareHtml +
      sectionHead('Recorded trip logs', 'Telemetry recordings saved from Live Studio') +
      '<div class="card table-wrap"><table class="data-table"><thead><tr><th>DATE</th><th>SAMPLES</th><th>MAX RPM</th><th>MAX COOLANT</th><th>MIN VOLT</th><th>ACTION</th></tr></thead><tbody>' + tripRows + '</tbody></table></div>' +
      '<div class="card" style="margin-top:16px"><h3>Local Data Backup</h3><p class="muted" style="font-size:12px">Export everything (vehicle profile, checklists, scans, and trips) to JSON or restore from a previous backup.</p>' +
      '<div class="btn-row"><button class="btn" id="btnExportBackup">Export full backup JSON</button>' +
      '<label class="btn" style="cursor:pointer">Import backup JSON<input type="file" id="importBackupFile" accept=".json,application/json" class="hidden"></label>' +
      '<button class="btn btn-danger" id="btnClearAllData">Erase local data</button></div></div>';
  }

  function renderSetup() {
    const st = elm.getStatus();
    const caps = [
      ['Secure context (HTTPS / localhost)', !!window.isSecureContext],
      ['Web Bluetooth API', !!navigator.bluetooth],
      ['Web Serial API', !!navigator.serial],
      ['IndexedDB storage', !!window.indexedDB],
      ['Service Worker (offline PWA)', 'serviceWorker' in navigator]
    ];
    const logLines = elm.log.map((l) => '[' + esc(l.ts) + '] ' + esc(l.dir) + ': ' + esc(l.text)).join('\n') || 'Console ready. Try ATI, ATRV, 0100, 010C, 03, or 0902.';

    return sectionHead('Hardware & diagnostics setup', 'BLE adapter profiles, USB Web Serial, browser capability checks, and raw ELM327 console') +
      '<div class="notice">Web Bluetooth works in Chromium browsers on desktop and Android over HTTPS. iOS Safari does not expose Web Bluetooth; use a BLE-capable browser wrapper (e.g. Bluefy) or desktop Chrome with USB Serial.</div>' +
      '<div class="content-grid grid-2">' +
      '<div class="card"><h3>Browser Capabilities</h3>' +
      caps.map(([n, ok]) => '<div class="vehicle-row"><span>' + esc(n) + '</span><b class="' + (ok ? 'positive' : 'warning') + '">' + (ok ? 'Available' : 'Unavailable') + '</b></div>').join('') +
      '<div class="vehicle-row"><span>Active storage backend</span><b>' + esc(db.getStorageMode()) + '</b></div>' +
      '<div class="tiny" style="margin-top:10px">Capability checks confirm browser APIs only; verify adapter compatibility after connecting.</div></div>' +
      '<div class="card"><h3>Connection Manager</h3>' +
      '<div class="field" style="margin-bottom:10px"><label>BLE Adapter Profile</label><select id="bleProfileSelect">' +
      root.CB.elm.ADAPTER_PROFILES.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === state.selectedProfile ? ' selected' : '') + '>' + esc(p.label) + '</option>').join('') +
      '</select></div>' +
      '<button class="btn btn-primary" style="width:100%;margin-bottom:8px" id="btnConnectBLE">Connect Bluetooth LE (OBD-II)</button>' +
      '<div class="field" style="margin-bottom:10px"><label>USB Serial Baud Rate</label><select id="serialBaudSelect">' +
      [38400, 115200, 9600].map((b) => '<option value="' + b + '"' + (b === state.selectedBaud ? ' selected' : '') + '>' + b + ' baud</option>').join('') +
      '</select></div>' +
      '<button class="btn" style="width:100%;margin-bottom:8px" id="btnConnectSerial">Connect USB Serial</button>' +
      '<button class="btn ' + (st.isLive || st.isPartialGatt ? 'btn-danger' : '') + '" style="width:100%" id="btnDisconnect">' + (st.isLive || st.isPartialGatt ? 'Disconnect (' + esc(st.deviceName) + ')' : 'Using Simulator Mode') + '</button>' +
      '</div></div>' +
      sectionHead('Recommended hardware setup', 'Five safe steps to connect a BLE adapter such as Vgate iCar Pro or Veepeak OBDCheck BLE+') +
      '<div class="card">' +
      ['Locate the 16-pin OBD-II port under the dashboard (usually driver side near steering column).',
       'Plug in a BLE 4.0+ ELM327 adapter firmly (avoid unverified cheap clones lacking 18F0/FFF0 GATT profiles).',
       'Turn ignition to ON. Only start the engine in a safe, well-ventilated area.',
       'Leave Bluetooth enabled without manual OS pairing unless the adapter manual requires it.',
       'Click Connect Bluetooth LE, select the adapter, then verify live RPM and voltage before relying on readings.'].map((x, i) => '<div class="vehicle-row"><b>' + (i + 1) + '. ' + esc(x) + '</b></div>').join('') +
      '</div>' +
      sectionHead('Raw ELM327 console', st.isLive ? 'Connected to live hardware adapter' : 'Simulator mode (virtual AT/OBD responses)') +
      '<div class="card">' +
      '<div class="chip-row">' + ['ATI', 'ATDP', 'ATRV', '0100', '010C', '0105', '03', '07', '0902'].map((cmd) => '<button class="chip" data-quick-cmd="' + cmd + '">' + cmd + '</button>').join('') + '</div>' +
      '<div class="console-input-row">' +
      '<input id="rawCmdInput" class="mono" placeholder="Enter AT or OBD-II command (e.g. ATI, 010C, 03)">' +
      '<button class="btn btn-primary" id="btnSendRaw">Send</button>' +
      '<button class="btn" id="btnClearLog">Clear</button>' +
      '</div>' +
      '<pre id="rawLogOut" class="console-out">' + logLines + '</pre>' +
      '</div>';
  }

  const PAGES = {
    '/': ['Command Center', renderHome],
    '/scan': ['Full System Scan', renderScan],
    '/systems': ['System Health', renderSystems],
    '/repairs': ['Repair Optimizer', renderRepairs],
    '/live': ['Live Telemetry', renderLive],
    '/garage': ['My Garage', renderGarage],
    '/setup': ['Hardware Setup', renderSetup]
  };

  function bindDynamicEvents() {
    $$('[data-nav]').forEach((el) => {
      el.onclick = () => { location.hash = el.dataset.nav; };
    });

    $$('[data-sys-idx]').forEach((card) => {
      const go = () => {
        const idx = parseInt(card.dataset.sysIdx, 10);
        state.selectedSystem = idx;
        if (currentRoute() === '/systems') {
          history.replaceState(null, '', '#/systems?item=' + idx);
          render();
        } else {
          location.hash = '#/systems?item=' + idx;
        }
      };
      card.onclick = go;
      card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });

    const presetSel = $('#presetSelect');
    if (presetSel) {
      presetSel.onchange = () => {
        const key = presetSel.value;
        if (!diag.PRESETS[key]) return;
        state.presetKey = key;
        state.metrics = Object.assign({}, diag.PRESETS[key].metrics);
        state.dtcs = diag.PRESETS[key].dtcs.slice();
        state.pendingDtcs = diag.PRESETS[key].pendingDtcs.slice();
        state.readiness = diag.PRESETS[key].readiness;
        seedTelemetryBuffer();
        toast('Loaded demo scenario: ' + diag.PRESETS[key].label, 'info');
        render();
      };
    }

    const btnRunScan = $('#btnRunScan');
    if (btnRunScan) btnRunScan.onclick = runScanPipeline;

    const btnSaveScan = $('#btnSaveScan');
    if (btnSaveScan) btnSaveScan.onclick = saveScanSnapshot;

    const btnExportJson = $('#btnExportJson');
    if (btnExportJson) btnExportJson.onclick = () => {
      const payload = {
        app: 'Car Buddy v2',
        date: new Date().toISOString(),
        source: activeDataSource(),
        vehicle: state.car,
        health: getHealth(),
        metrics: state.metrics,
        dtcs: state.dtcs,
        pendingDtcs: state.pendingDtcs,
        readiness: state.readiness
      };
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'car-buddy-report-' + Date.now() + '.json');
      toast('Exported diagnostic JSON report.', 'success');
    };

    const btnExportScanCsv = $('#btnExportScanCsv');
    if (btnExportScanCsv) btnExportScanCsv.onclick = () => {
      const rows = ['pid,parameter,value,unit,reference,status'];
      diag.PID_SPECS.forEach((s) => {
        const v = state.metrics[s.key];
        const status = v != null ? s.eval(v)[0] : 'N/A';
        rows.push([s.pid, '"' + s.name + '"', v == null ? '' : v, s.unit, '"' + s.ref + '"', status].join(','));
      });
      downloadBlob(new Blob([rows.join('\n')], { type: 'text/csv' }), 'car-buddy-pids-' + Date.now() + '.csv');
      toast('Exported PID inventory CSV.', 'success');
    };

    $$('[data-check-item]').forEach((sel) => {
      sel.onchange = async () => {
        state.checks[sel.dataset.checkItem] = sel.value;
        await db.setKV('checks', state.checks);
        toast('Updated inspection item.', 'info');
        render();
      };
    });

    $$('[data-repair-filter]').forEach((btn) => {
      btn.onclick = () => { state.repairFilter = btn.dataset.repairFilter; render(); };
    });

    const repairSearch = $('#repairSearch');
    if (repairSearch) {
      repairSearch.oninput = (e) => {
        state.repairQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const el = $('#repairSearch');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      };
    }

    $$('[data-toggle-resolve]').forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.dataset.toggleResolve;
        if (state.resolved.includes(id)) {
          state.resolved = state.resolved.filter((x) => x !== id);
          toast('Issue reopened.', 'info');
        } else {
          state.resolved.push(id);
          toast('Marked resolved. Health score recalculated.', 'success');
        }
        await db.setKV('resolved', state.resolved);
        render();
      };
    });

    const btnClearDtcs = $('#btnClearDtcs');
    if (btnClearDtcs) {
      btnClearDtcs.onclick = () => {
        confirmModal(
          'Clear Vehicle Fault Codes (Mode 04)?',
          'Clearing DTCs turns off the Check Engine Light, erases freeze-frame data, and resets emissions readiness monitors. Only clear codes after diagnosing or completing repairs.',
          'Clear DTCs Now',
          async () => {
            try {
              await elm.clearDTCs();
              state.dtcs = [];
              state.pendingDtcs = [];
              toast('Mode 04 sent. Re-scan to confirm cleared codes.', 'success');
              render();
            } catch (err) {
              toast(err.message, 'error');
            }
          },
          true
        );
      };
    }

    const pollSel = $('#pollRateSelect');
    if (pollSel) {
      pollSel.onchange = () => {
        state.pollMs = parseInt(pollSel.value, 10) || 1000;
        if (state.liveStreaming) { stopLiveStream(); startLiveStream(); }
      };
    }

    const btnToggleLive = $('#btnToggleLive');
    if (btnToggleLive) {
      btnToggleLive.onclick = () => {
        if (state.liveStreaming) stopLiveStream();
        else startLiveStream();
        render();
      };
    }

    const btnSaveTrip = $('#btnSaveTrip');
    if (btnSaveTrip) {
      btnSaveTrip.onclick = async () => {
        if (state.telemetry.length < 2) {
          toast('Need at least 2 samples to save a trip.', 'warn');
          return;
        }
        const summary = {
          maxRpm: Math.max(...state.telemetry.map((s) => s.rpm || 0)),
          maxCoolant: Math.max(...state.telemetry.map((s) => s.coolant || 0)),
          minVolt: Math.min(...state.telemetry.map((s) => s.voltage || 99))
        };
        const trip = await db.addTrip({
          date: new Date().toISOString(),
          source: elm.getStatus().isLive ? 'live' : 'simulator',
          samples: state.telemetry.slice(),
          summary
        });
        state.trips = await db.listTrips();
        toast('Saved trip log (' + trip.samples.length + ' samples) to IndexedDB.', 'success');
      };
    }

    const btnExportTripCsv = $('#btnExportTripCsv');
    if (btnExportTripCsv) {
      btnExportTripCsv.onclick = () => exportTripSamplesCsv(state.telemetry, 'car-buddy-live-trip-' + Date.now() + '.csv');
    }

    const btnResetBuffer = $('#btnResetBuffer');
    if (btnResetBuffer) {
      btnResetBuffer.onclick = () => {
        state.telemetry = [];
        pushTelemetrySample(state.metrics);
        toast('Telemetry buffer cleared.', 'info');
        render();
      };
    }

    const btnPrint = $('#btnPrint');
    if (btnPrint) btnPrint.onclick = () => window.print();

    const btnSaveCar = $('#btnSaveCar');
    if (btnSaveCar) {
      btnSaveCar.onclick = async () => {
        ['make', 'model', 'year', 'vin', 'fuel', 'odo', 'reg', 'notes'].forEach((k) => {
          const input = $('#car-' + k);
          if (input) state.car[k] = input.value.trim();
        });
        await db.setKV('car', state.car);
        toast('Vehicle profile saved locally.', 'success');
        render();
      };
    }

    $$('[data-del-scan]').forEach((btn) => {
      btn.onclick = async () => {
        await db.deleteScan(btn.dataset.delScan);
        state.scans = await db.listScans();
        toast('Scan deleted.', 'info');
        render();
      };
    });

    $$('[data-del-trip]').forEach((btn) => {
      btn.onclick = async () => {
        await db.deleteTrip(btn.dataset.delTrip);
        state.trips = await db.listTrips();
        toast('Trip deleted.', 'info');
        render();
      };
    });

    $$('[data-export-trip]').forEach((btn) => {
      btn.onclick = () => {
        const trip = state.trips.find((t) => t.id === btn.dataset.exportTrip);
        if (trip) exportTripSamplesCsv(trip.samples, 'car-buddy-trip-' + trip.id + '.csv');
      };
    });

    const cmpA = $('#cmpA');
    const cmpB = $('#cmpB');
    if (cmpA) cmpA.onchange = () => { state.compareA = cmpA.value; render(); };
    if (cmpB) cmpB.onchange = () => { state.compareB = cmpB.value; render(); };

    const btnExportBackup = $('#btnExportBackup');
    if (btnExportBackup) {
      btnExportBackup.onclick = async () => {
        const dump = await db.exportAll();
        downloadBlob(new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' }), 'car-buddy-backup-' + new Date().toISOString().slice(0, 10) + '.json');
        toast('Full backup exported.', 'success');
      };
    }

    const importInput = $('#importBackupFile');
    if (importInput) {
      importInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          await db.importAll(JSON.parse(text));
          await hydrateFromDB();
          toast('Backup imported successfully.', 'success');
          render();
        } catch (err) {
          toast('Import failed: ' + err.message, 'error');
        }
      };
    }

    const btnClearAll = $('#btnClearAllData');
    if (btnClearAll) {
      btnClearAll.onclick = () => {
        confirmModal(
          'Erase All Local Data?',
          'This removes your saved vehicle profile, scan history, trip logs, and checklists from this browser.',
          'Erase Everything',
          async () => {
            await db.clearAll();
            await hydrateFromDB();
            toast('All local Car Buddy data cleared.', 'info');
            render();
          },
          true
        );
      };
    }

    const profSel = $('#bleProfileSelect');
    if (profSel) profSel.onchange = () => { state.selectedProfile = profSel.value; };

    const baudSel = $('#serialBaudSelect');
    if (baudSel) baudSel.onchange = () => { state.selectedBaud = parseInt(baudSel.value, 10) || 38400; };

    const btnBLE = $('#btnConnectBLE');
    if (btnBLE) {
      btnBLE.onclick = async () => {
        try {
          btnBLE.disabled = true;
          btnBLE.textContent = 'Connecting BLE...';
          const res = await elm.connectBLE(state.selectedProfile);
          toast(res.message, res.mode === 'ble-live' ? 'success' : 'warn');
          if (res.mode === 'ble-live') await runScanPipeline();
        } catch (err) {
          toast('BLE connection failed: ' + err.message, 'error');
        } finally {
          render();
        }
      };
    }

    const btnSerial = $('#btnConnectSerial');
    if (btnSerial) {
      btnSerial.onclick = async () => {
        try {
          btnSerial.disabled = true;
          btnSerial.textContent = 'Opening port...';
          const res = await elm.connectSerial(state.selectedBaud);
          toast(res.message, 'success');
          await runScanPipeline();
        } catch (err) {
          toast('USB Serial failed: ' + err.message, 'error');
        } finally {
          render();
        }
      };
    }

    const btnDisc = $('#btnDisconnect');
    if (btnDisc) {
      btnDisc.onclick = async () => {
        if (elm.getStatus().mode === 'simulator') {
          toast('Already in Simulator Mode.', 'info');
          return;
        }
        stopLiveStream();
        await elm.disconnect();
        toast('Disconnected. Reverted to Simulator Mode.', 'info');
        render();
      };
    }

    const rawInput = $('#rawCmdInput');
    const btnSendRaw = $('#btnSendRaw');
    const runRaw = async (cmdOverride) => {
      const cmd = (cmdOverride != null ? cmdOverride : (rawInput ? rawInput.value : '')).trim();
      if (!cmd) return;
      state.cmdHistory.push(cmd);
      state.cmdHistIdx = state.cmdHistory.length;
      if (rawInput) rawInput.value = '';
      try {
        await elm.sendCommand(cmd);
      } catch (err) {
        toast('Command error: ' + err.message, 'error');
      }
      const out = $('#rawLogOut');
      if (out) {
        out.textContent = elm.log.map((l) => '[' + l.ts + '] ' + l.dir + ': ' + l.text).join('\n');
        out.scrollTop = out.scrollHeight;
      }
    };
    if (btnSendRaw) btnSendRaw.onclick = () => runRaw();
    if (rawInput) {
      rawInput.onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); runRaw(); }
        else if (e.key === 'ArrowUp' && state.cmdHistory.length) {
          state.cmdHistIdx = Math.max(0, state.cmdHistIdx - 1);
          rawInput.value = state.cmdHistory[state.cmdHistIdx];
        } else if (e.key === 'ArrowDown') {
          state.cmdHistIdx = Math.min(state.cmdHistory.length, state.cmdHistIdx + 1);
          rawInput.value = state.cmdHistory[state.cmdHistIdx] || '';
        }
      };
    }
    $$('[data-quick-cmd]').forEach((chip) => {
      chip.onclick = () => runRaw(chip.dataset.quickCmd);
    });
    const btnClearLog = $('#btnClearLog');
    if (btnClearLog) {
      btnClearLog.onclick = () => {
        elm.log = [];
        const out = $('#rawLogOut');
        if (out) out.textContent = 'Console cleared.';
      };
    }
  }

  function exportTripSamplesCsv(samples, filename) {
    if (!samples || !samples.length) {
      toast('No telemetry samples to export.', 'warn');
      return;
    }
    const header = 'timestamp,rpm,speed_kmh,coolant_c,voltage_v,engine_load_pct,stft_pct,ltft_pct,map_kpa,maf_gps,throttle_pct,iat_c';
    const rows = [header].concat(samples.map((s) => [
      s.ts, s.rpm ?? '', s.speed ?? '', s.coolant ?? '', s.voltage ?? '', s.load ?? '', s.stft ?? '', s.ltft ?? '', s.map ?? '', s.maf ?? '', s.throttle ?? '', s.iat ?? ''
    ].join(',')));
    downloadBlob(new Blob([rows.join('\n')], { type: 'text/csv' }), filename);
    toast('Exported CSV (' + samples.length + ' samples).', 'success');
  }

  async function saveScanSnapshot() {
    const health = getHealth();
    const scan = await db.addScan({
      date: new Date().toISOString(),
      label: elm.getStatus().isLive ? elm.getStatus().deviceName : diag.PRESETS[state.presetKey].label,
      source: elm.getStatus().isLive ? 'live' : 'simulator',
      score: health.overall,
      dtcs: state.dtcs.slice(),
      pendingDtcs: state.pendingDtcs.slice(),
      metrics: Object.assign({}, state.metrics)
    });
    state.scans = await db.listScans();
    toast('Saved scan snapshot (' + scan.score + '/100) to IndexedDB.', 'success');
    render();
  }

  async function runScanPipeline() {
    if (state.scanning) return;
    const token = ++state.scanToken;
    state.scanning = true;
    state.scanStageStatus = Array(6).fill('Pending');
    state.scanProgress = 0;
    state.scanMsg = 'Starting diagnostic scan...';
    render();

    const stepDelay = (ms) => new Promise((r) => setTimeout(r, ms));
    const updateStage = (idx, status, msg) => {
      if (token !== state.scanToken) return false;
      state.scanStageStatus[idx] = status;
      state.scanProgress = Math.round(((idx + (status === 'Complete' ? 1 : 0.35)) / 6) * 100);
      state.scanMsg = msg;
      if (currentRoute() === '/scan') render();
      return true;
    };

    try {
      const isLive = elm.getStatus().isLive;
      if (!updateStage(0, 'Running', 'Checking adapter handshake...')) return;
      if (isLive) await elm.sendCommand('ATI').catch(() => {});
      else await stepDelay(240);
      if (!updateStage(0, 'Complete', 'Adapter ready.')) return;

      if (!updateStage(1, 'Running', 'Requesting VIN (Mode 0902)...')) return;
      const vin = await elm.readVIN().catch(() => '');
      if (vin && isLive) {
        state.car.vin = vin;
        await db.setKV('car', state.car);
      }
      if (!isLive) await stepDelay(240);
      if (!updateStage(1, 'Complete', vin ? 'VIN read: ' + vin : 'VIN skipped or unsupported.')) return;

      if (!updateStage(2, 'Running', 'Sweeping supported Mode 01 PIDs...')) return;
      const pids = await elm.readSupportedPIDs().catch(() => []);
      state.supportedPids = pids;
      const metrics = await elm.pollMetrics(isLive && pids.length ? pids : null);
      if (Object.keys(metrics).length) {
        state.metrics = Object.assign({}, state.metrics, metrics);
        pushTelemetrySample(state.metrics);
      }
      if (!isLive) await stepDelay(240);
      if (!updateStage(2, 'Complete', 'Polled ' + Object.keys(metrics).length + ' sensors.')) return;

      if (!updateStage(3, 'Running', 'Reading stored and pending DTCs (Mode 03 / 07)...')) return;
      const dtcs = await elm.readDTCs().catch(() => []);
      const pending = await elm.readPendingDTCs().catch(() => []);
      state.dtcs = dtcs;
      state.pendingDtcs = pending;
      if (!isLive) await stepDelay(240);
      if (!updateStage(3, 'Complete', dtcs.length + ' stored, ' + pending.length + ' pending DTC(s).')) return;

      if (!updateStage(4, 'Running', 'Reading emissions readiness (Mode 0101)...')) return;
      const readiness = await elm.readReadiness().catch(() => null);
      if (readiness) state.readiness = readiness;
      if (!isLive) await stepDelay(220);
      if (!updateStage(4, 'Complete', 'Readiness status updated.')) return;

      if (!updateStage(5, 'Running', 'Calculating subsystem health and repair plan...')) return;
      if (!isLive) await stepDelay(200);
      const h = getHealth();
      if (!updateStage(5, 'Complete', 'Scan complete. Health Score: ' + h.overall + '/100. Save snapshot or review repairs.')) return;
      toast('Scan complete: Health Score ' + h.overall + '/100 (' + h.activeDtcs.length + ' active DTCs).', 'success');
    } catch (err) {
      if (token === state.scanToken) {
        state.scanMsg = 'Scan stopped: ' + err.message;
        toast('Scan error: ' + err.message, 'error');
      }
    } finally {
      if (token === state.scanToken) {
        state.scanning = false;
        if (currentRoute() === '/scan') render();
      }
    }
  }

  function startLiveStream() {
    if (state.liveTimer) return;
    state.liveStreaming = true;
    const pollPids = ['010C', '0104', '0105', '010F', '0106', '0107', '0142', '010B', '0110'];
    state.liveTimer = setInterval(async () => {
      if (!state.liveStreaming) return;
      if (elm.getStatus().isLive) {
        try {
          const vals = await elm.pollMetrics(pollPids);
          if (Object.keys(vals).length) {
            state.metrics = Object.assign({}, state.metrics, vals);
            pushTelemetrySample(state.metrics);
          }
        } catch (_e) {
          // keep running cleanly
        }
      } else {
        state.simTick += 0.55;
        const next = diag.jitterMetrics(diag.PRESETS[state.presetKey].metrics, state.simTick);
        state.metrics = next;
        pushTelemetrySample(next);
      }
      if (currentRoute() === '/live') render();
    }, state.pollMs);
  }

  function stopLiveStream() {
    state.liveStreaming = false;
    if (state.liveTimer) {
      clearInterval(state.liveTimer);
      state.liveTimer = null;
    }
  }

  function render() {
    const path = currentRoute();
    $('#pageTitle').textContent = PAGES[path][0];
    $('#routeName').textContent = PAGES[path][0].toUpperCase();
    $('#view').innerHTML = PAGES[path][1]();
    $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === path));
    updateStatusBadge();
    bindDynamicEvents();
  }

  async function hydrateFromDB() {
    const [car, checks, resolved, scans, trips] = await Promise.all([
      db.getKV('car', DEFAULT_CAR),
      db.getKV('checks', {}),
      db.getKV('resolved', []),
      db.listScans(),
      db.listTrips()
    ]);
    state.car = Object.assign({}, DEFAULT_CAR, car || {});
    state.checks = checks || {};
    state.resolved = Array.isArray(resolved) ? resolved : [];
    state.scans = scans || [];
    state.trips = trips || [];
  }

  async function boot() {
    await db.openDB();
    await db.migrateFromV1();
    await hydrateFromDB();
    seedTelemetryBuffer();

    const quickConnect = $('#quickConnect');
    if (quickConnect) quickConnect.onclick = () => { location.hash = '#/setup'; };

    window.addEventListener('hashchange', () => {
      if (state.scanning && currentRoute() !== '/scan') {
        state.scanToken++;
        state.scanning = false;
      }
      if (currentRoute() !== '/live' && state.liveStreaming) {
        stopLiveStream();
      }
      render();
    });

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      });
    }
    render();
  }

  boot();
})(window);
