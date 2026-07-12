/**
 * ANUBIS AI v5.0 — Underground Wire Detection Dashboard
 * Production-level interactive telemetry, YOLO simulation, charts & real-time UX
 */

// ============================================================
// CORE STATE
// ============================================================
const state = {
  isManual: false,
  robotState: 'MOVING',
  speed: 0.85,
  targetSpeed: 0.85,
  heading: 284,
  distanceTraveled: 128.4,

  battery: 88,
  gasMethane: 12,
  temperature: 28.5,
  metalDensity: 64,
  voltage: 228.4,
  currentDraw: 1.38,
  frequency: 50.1,
  signalIntensity: 92.5,
  obstacleDistance: 1.48,

  robotX: 350,
  robotY: 180,
  mapScale: 1.0,
  pathHistory: [],
  faults: [
    { x: 220, y: 110, id: 'FLT-01', type: 'WIRE_DAMAGE', desc: 'Voltage Leak' },
    { x: 480, y: 220, id: 'FLT-02', type: 'INSULATION_BREAK', desc: 'Arcing Risk' },
    { x: 550, y: 80, id: 'FLT-03', type: 'CORROSION', desc: 'Structural Failure' }
  ],

  activeFilter: 'normal',
  fps: 58.4,
  cameraYOffset: 0,
  cameraXOffset: 0,
  movementPhase: 0,

  // System Health
  cpuUsage: 34,
  gpuUsage: 52,
  ramUsage: 4.2,
  networkLatency: 12,

  // Mission Stats
  detections: 24,
  anomalies: 7,
  coverage: 68,
  aiAccuracy: 96.8,
  activeAlerts: 3,

  // Analytics History
  analyticsHistory: { labels: [], temp: [], gas: [], metal: [] },
  healthHistory: { labels: [], cpu: [], gpu: [], ram: [], latency: [] },
  emfHistory: [],
  detectionTrend: [],
  batteryHistory: [],
  signalHistory: [],

  // Timeline
  timelineEvents: [],

  // Alerts
  allAlerts: [],
  alertFilter: 'all',

  // Uptime
  startTime: Date.now(),
  speedLimit: 0.85
};

// ============================================================
// BOOT SEQUENCE
// ============================================================
const bootMessages = [
  'INITIALIZING CORE SYSTEMS...',
  'LOADING NEURAL NETWORK...',
  'CALIBRATING SENSORS...',
  'CONNECTING ESP32-S3...',
  'ESTABLISHING MQTT LINK...',
  'LOADING YOLOv8s MODEL...',
  'MAPPING UNDERGROUND GRID...',
  'SYSTEM READY ✓'
];

function runBootSequence() {
  const bar = document.getElementById('boot-progress');
  const status = document.getElementById('boot-status');
  const screen = document.getElementById('boot-screen');
  let step = 0;
  const interval = setInterval(() => {
    if (step < bootMessages.length) {
      const pct = ((step + 1) / bootMessages.length) * 100;
      bar.style.width = pct + '%';
      status.textContent = bootMessages[step];
      step++;
    } else {
      clearInterval(interval);
      setTimeout(() => {
        screen.classList.add('hide');
        setTimeout(() => screen.remove(), 800);
      }, 400);
    }
  }, 350);
}

// ============================================================
// INITIALIZATION
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  console.log('⚡ ANUBIS AI v5.0 — System Core Engaged');
  runBootSequence();

  // Seed analytics history
  for (let i = 9; i >= 0; i--) {
    const t = getPastTimeStr(i);
    state.analyticsHistory.labels.push(t);
    state.analyticsHistory.temp.push(27.8 + Math.random() * 1.5);
    state.analyticsHistory.gas.push(10 + Math.floor(Math.random() * 4));
    state.analyticsHistory.metal.push(58 + Math.floor(Math.random() * 10));
  }

  // Seed health history
  for (let i = 19; i >= 0; i--) {
    state.healthHistory.labels.push(getPastTimeStr(i));
    state.healthHistory.cpu.push(30 + Math.random() * 15);
    state.healthHistory.gpu.push(45 + Math.random() * 15);
    state.healthHistory.ram.push(48 + Math.random() * 8);
    state.healthHistory.latency.push(8 + Math.random() * 10);
  }

  // Seed EMF history
  for (let i = 0; i < 30; i++) state.emfHistory.push(Math.sin(i * 0.3) * 50 + 50 + Math.random() * 10);

  // Seed detection trend
  for (let i = 0; i < 12; i++) state.detectionTrend.push(Math.floor(Math.random() * 6) + 1);

  // Seed battery & signal
  for (let i = 0; i < 20; i++) {
    state.batteryHistory.push(90 - i * 0.3 + Math.random() * 2);
    state.signalHistory.push(60 + Math.random() * 35);
  }

  // Seed initial timeline
  seedTimeline();

  // Init path
  state.pathHistory.push({ x: state.robotX, y: state.robotY, intensity: state.signalIntensity });

  setupEventListeners();
  setupCameraStreamHandling();
  initAllCharts();

  // Start loops
  requestAnimationFrame(mainTickLoop);
  setInterval(slowTelemetryTick, 1000);
  setInterval(updateUptime, 1000);
  setInterval(updateSystemHealth, 2000);
});

// ============================================================
// HELPERS
// ============================================================
function getPastTimeStr(secsAgo) {
  const d = new Date(Date.now() - secsAgo * 1000);
  return d.toTimeString().split(' ')[0].substring(3);
}
function getFormattedTime() {
  return new Date().toTimeString().split(' ')[0];
}
function getShortTime() {
  return getFormattedTime().substring(0, 5);
}
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function updateUptime() {
  const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
  const h = String(Math.floor(elapsed / 3600)).padStart(2, '0');
  const m = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
  const s = String(elapsed % 60).padStart(2, '0');
  const str = `${h}:${m}:${s}`;
  const el = document.getElementById('uptime-val');
  if (el) el.textContent = str;
  const sysUp = document.getElementById('sys-uptime');
  if (sysUp) sysUp.textContent = `UPTIME: ${str}`;
}

// ============================================================
// TOAST NOTIFICATIONS
// ============================================================
function showToast(title, msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icons = { critical: '🚨', warning: '⚠️', success: '✅', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      <div class="toast-msg">${msg}</div>
    </div>
    <div class="toast-timer"></div>
  `;
  toast.addEventListener('click', () => dismissToast(toast));
  container.appendChild(toast);

  // Auto dismiss
  setTimeout(() => dismissToast(toast), 5000);

  // Max 4 toasts
  while (container.children.length > 4) {
    container.removeChild(container.firstChild);
  }
}

function dismissToast(toast) {
  if (!toast || !toast.parentNode) return;
  toast.classList.add('toast-out');
  setTimeout(() => toast.remove(), 300);
}

// ============================================================
// ALERT SYSTEM
// ============================================================
function pushSystemAlert(title, text, type) {
  const timeStr = getFormattedTime();
  const alertObj = { title, text, type, time: timeStr, timestamp: Date.now() };
  state.allAlerts.unshift(alertObj);
  state.activeAlerts = state.allAlerts.filter(a => a.type === 'danger').length;

  // Update dashboard alert feed
  renderAlertFeed('alert-feed-list', 8);

  // Update full alert feed
  renderAlertFeed('full-alert-feed', 50);

  // Update badge
  const badge = document.getElementById('alert-badge-count');
  if (badge) badge.textContent = Math.min(state.allAlerts.length, 99);

  // Update stat
  const statEl = document.getElementById('stat-active-alerts');
  if (statEl) statEl.textContent = state.activeAlerts;

  // Show toast
  const toastType = type === 'danger' ? 'critical' : type === 'warning' ? 'warning' : 'success';
  showToast(title, text, toastType);

  // Add to timeline
  addTimelineEvent(type === 'danger' ? 'alert' : type === 'warning' ? 'alert' : 'system', title, text);
}

function renderAlertFeed(containerId, max) {
  const feed = document.getElementById(containerId);
  if (!feed) return;

  const searchEl = document.getElementById('alert-search');
  const searchTerm = searchEl ? searchEl.value.toLowerCase() : '';

  let filtered = state.allAlerts;
  if (state.alertFilter !== 'all') {
    const filterMap = { critical: 'danger', warning: 'warning', info: 'info' };
    filtered = filtered.filter(a => a.type === filterMap[state.alertFilter]);
  }
  if (searchTerm) {
    filtered = filtered.filter(a => a.title.toLowerCase().includes(searchTerm) || a.text.toLowerCase().includes(searchTerm));
  }

  const items = filtered.slice(0, max);
  feed.innerHTML = items.map(a => `
    <div class="alert-item alert-${a.type}">
      <div class="alert-indicator"></div>
      <div class="alert-content">
        <div class="alert-header-row font-orbitron"><span>${a.title}</span><span class="alert-time">${a.time}</span></div>
        <p>${a.text}</p>
      </div>
    </div>
  `).join('');

  if (items.length === 0) {
    feed.innerHTML = '<div class="alert-item alert-info" style="border-style:dashed;background:none"><div class="alert-indicator"></div><div class="alert-content"><p class="font-orbitron" style="color:var(--text-dark);text-align:center;letter-spacing:1px">NO ALERTS MATCHING FILTER</p></div></div>';
  }
}

// ============================================================
// TIMELINE
// ============================================================
function seedTimeline() {
  const events = [
    { type: 'system', title: 'MISSION STARTED', desc: 'Autonomous mapping mission initialized. All sensor suites active.', time: '10:30:00' },
    { type: 'detection', title: 'WIRE DETECTED', desc: 'Live electrical wire detected at segment C-9. Confidence: 94.1%', time: '10:32:04' },
    { type: 'detection', title: 'PIPE DETECTED', desc: 'Metallic water pipe identified in corridor D-2. Non-hazardous.', time: '10:34:12' },
    { type: 'alert', title: 'HIGH EM FIELD', desc: 'Active conductor at D-4. Voltage: 228V. Route hazard flagged.', time: '10:36:12' },
    { type: 'success', title: 'SECTOR C CLEARED', desc: 'Sector C mapping complete. 100% coverage. No active faults.', time: '10:38:45' },
  ];
  state.timelineEvents = events;
  renderTimeline();
}

function addTimelineEvent(type, title, desc) {
  state.timelineEvents.push({ type, title, desc, time: getFormattedTime() });
  if (state.timelineEvents.length > 50) state.timelineEvents.shift();
  renderTimeline();
}

function renderTimeline(filter = 'all') {
  const feed = document.getElementById('timeline-feed');
  if (!feed) return;
  let events = [...state.timelineEvents].reverse();
  if (filter !== 'all') {
    events = events.filter(e => e.type === filter);
  }
  feed.innerHTML = events.slice(0, 30).map(e => `
    <div class="tl-item tl-${e.type}">
      <span class="tl-time">${e.time}</span>
      <div class="tl-body">
        <div class="tl-title">${e.title}</div>
        <div class="tl-desc">${e.desc}</div>
      </div>
    </div>
  `).join('');
}

// ============================================================
// CAMERA STREAM HANDLING
// ============================================================
let camReconnectTimer = null;
let camConnected = false;
let camRetryCount = 0;

function setupCameraStreamHandling() {
  const img = document.getElementById('camera-stream');
  const overlay = document.getElementById('camera-reconnecting-overlay');
  if (!img) return;

  img.addEventListener('load', () => {
    camConnected = true;
    camRetryCount = 0;
    if (overlay) overlay.classList.add('hidden');
    updateConnectionStatus(true);
  });

  img.addEventListener('error', () => {
    handleCameraDisconnect(img, overlay);
  });

  setInterval(() => {
    if (img && (!img.complete || img.naturalWidth === 0) && camConnected) {
      handleCameraDisconnect(img, overlay);
    }
  }, 5000);

  applyCameraFilter(img, state.activeFilter);
}

function handleCameraDisconnect(img, overlay) {
  if (!camConnected && camRetryCount > 0) return;
  camConnected = false;
  if (overlay) overlay.classList.remove('hidden');
  updateConnectionStatus(false);

  if (camRetryCount === 0) {
    pushSystemAlert('📷 CAMERA SIGNAL LOST', 'Connection dropped. Auto-reconnecting...', 'danger');
  }

  if (camReconnectTimer) clearTimeout(camReconnectTimer);
  camRetryCount++;
  const delay = Math.min(2000 * Math.pow(1.5, camRetryCount - 1), 12000);
  camReconnectTimer = setTimeout(() => {
    if (img) img.src = img.src.split('?')[0] + '?t=' + Date.now();
  }, delay);
}

function updateConnectionStatus(online) {
  const el = document.getElementById('connection-status');
  if (!el) return;
  const ind = el.querySelector('.status-indicator');
  const txt = el.querySelector('.status-text');
  if (online) {
    if (ind) ind.classList.add('online');
    if (txt) { txt.textContent = 'MQTT: ONLINE'; txt.style.color = ''; }
  } else {
    if (ind) ind.classList.remove('online');
    if (txt) { txt.textContent = 'RECONNECTING'; txt.style.color = 'var(--neon-pink)'; }
  }
}

function applyCameraFilter(img, mode) {
  if (!img) return;
  switch (mode) {
    case 'thermal':
      img.style.filter = 'saturate(0.6) hue-rotate(195deg) brightness(0.75) contrast(1.3) sepia(0.4)';
      break;
    case 'scanner':
      img.style.filter = 'saturate(0.3) hue-rotate(155deg) brightness(0.6) contrast(1.5)';
      break;
    default:
      img.style.filter = 'brightness(0.88) contrast(1.08) saturate(1.05)';
  }
}

// ============================================================
// EVENT LISTENERS
// ============================================================
function setupEventListeners() {
  // Sidebar Navigation
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      const target = item.getAttribute('data-target');
      switchPage(target);
    });
  });

  // Sidebar toggle (mobile)
  const sidebarBtn = document.getElementById('sidebarCollapse');
  const sidebar = document.getElementById('sidebar');
  if (sidebarBtn && sidebar) {
    sidebarBtn.addEventListener('click', () => sidebar.classList.toggle('show-sidebar'));
    // Close on outside click
    document.addEventListener('click', (e) => {
      if (sidebar.classList.contains('show-sidebar') && !sidebar.contains(e.target) && !sidebarBtn.contains(e.target)) {
        sidebar.classList.remove('show-sidebar');
      }
    });
  }

  // Manual Control Toggle
  const manualToggle = document.getElementById('manual-control-toggle');
  if (manualToggle) {
    manualToggle.addEventListener('change', (e) => {
      state.isManual = e.target.checked;
      const steer = document.getElementById('steering-controls');
      const txt = document.getElementById('control-mode-text');
      if (state.isManual) {
        if (steer) steer.classList.remove('disabled');
        if (txt) { txt.textContent = 'MANUAL'; txt.classList.add('text-glow-purple'); }
        pushSystemAlert('⚠️ MANUAL OVERRIDE', 'Robot set to manual piloting. Safety guards active.', 'warning');
      } else {
        if (steer) steer.classList.add('disabled');
        if (txt) { txt.textContent = 'AUTO-PILOT'; txt.classList.remove('text-glow-purple'); }
        pushSystemAlert('🟢 AUTO-PILOT', 'Autonomous AI navigation re-engaged.', 'info');
      }
    });
  }

  // D-Pad buttons (dashboard)
  ['dpad-up', 'dpad-down', 'dpad-left', 'dpad-right'].forEach(id => setupDpadButton(id));
  const stopBtn = document.getElementById('dpad-stop');
  if (stopBtn) stopBtn.addEventListener('click', () => emergencyStop());

  // D-Pad buttons (control page)
  ['lg-dpad-up', 'lg-dpad-down', 'lg-dpad-left', 'lg-dpad-right'].forEach(id => {
    const btn = document.getElementById(id);
    if (!btn) return;
    const dir = id.includes('up') ? 'FORWARD' : id.includes('down') ? 'REVERSE' : id.includes('left') ? 'LEFT' : 'RIGHT';
    btn.addEventListener('mousedown', () => { if (state.isManual || true) executeSteerAction(dir); });
    btn.addEventListener('mouseup', () => resetSteerTelemetry());
    btn.addEventListener('mouseleave', () => resetSteerTelemetry());
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); executeSteerAction(dir); });
    btn.addEventListener('touchend', () => resetSteerTelemetry());
  });
  const lgStop = document.getElementById('lg-emergency-stop');
  if (lgStop) lgStop.addEventListener('click', () => emergencyStop());

  // Keyboard WASD + Arrow controls
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);

  // Camera filter buttons (dashboard)
  document.querySelectorAll('.cam-btn-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cam-btn-filter').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeFilter = btn.dataset.filter;
      applyCameraFilter(document.getElementById('camera-stream'), state.activeFilter);
      applyCameraFilter(document.getElementById('camera-stream-full'), state.activeFilter);
      showToast('LENS MODE', `Camera set to ${state.activeFilter.toUpperCase()}`, 'info');
    });
  });

  // Camera filter buttons (full page)
  document.querySelectorAll('.cam-btn-filter-page').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cam-btn-filter-page').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeFilter = btn.dataset.filter;
      applyCameraFilter(document.getElementById('camera-stream'), state.activeFilter);
      applyCameraFilter(document.getElementById('camera-stream-full'), state.activeFilter);
    });
  });

  // Camera URL connect
  const camConnectBtn = document.getElementById('cam-connect-btn');
  if (camConnectBtn) {
    camConnectBtn.addEventListener('click', () => {
      const url = document.getElementById('camera-url-input')?.value;
      if (url) {
        const img = document.getElementById('camera-stream');
        const imgFull = document.getElementById('camera-stream-full');
        if (img) img.src = url;
        if (imgFull) imgFull.src = url;
        showToast('CAMERA', `Connecting to ${url}`, 'info');
      }
    });
  }

  // Camera snapshot
  const snapBtn = document.getElementById('cam-snapshot');
  if (snapBtn) {
    snapBtn.addEventListener('click', () => {
      showToast('📸 SNAPSHOT', 'Frame captured and saved to buffer.', 'success');
      addTimelineEvent('system', 'SNAPSHOT CAPTURED', 'Camera frame saved to local buffer.');
    });
  }

  // Camera fullscreen
  const fsBtn = document.getElementById('cam-fullscreen');
  if (fsBtn) {
    fsBtn.addEventListener('click', () => {
      const container = document.getElementById('cam-simulation-container');
      if (container && container.requestFullscreen) container.requestFullscreen();
    });
  }

  // Map Controls (dashboard)
  bindMapControls('map-zoom-in', 'map-zoom-out', 'map-reset');
  // Map Controls (full page)
  bindMapControls('fmap-zoom-in', 'fmap-zoom-out', 'fmap-reset');

  // Alert Clear buttons
  document.getElementById('clear-alerts')?.addEventListener('click', () => clearAlerts());
  document.getElementById('clear-all-alerts')?.addEventListener('click', () => clearAlerts());

  // Alert filters
  document.querySelectorAll('.alert-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.alert-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.alertFilter = btn.dataset.alertFilter;
      renderAlertFeed('full-alert-feed', 50);
    });
  });

  // Alert search
  const searchInput = document.getElementById('alert-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => renderAlertFeed('full-alert-feed', 50));
  }

  // Download logs
  document.getElementById('download-logs')?.addEventListener('click', () => downloadLogs());

  // Timeline filters
  document.querySelectorAll('.tl-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tl-filter').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTimeline(btn.dataset.tlFilter);
    });
  });

  // Fullscreen button
  document.getElementById('fullscreen-btn')?.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

  // Notification bell
  document.getElementById('notification-btn')?.addEventListener('click', () => {
    showToast('🔔 NOTIFICATIONS', `${state.allAlerts.length} total alerts logged.`, 'info');
  });

  // Speed limiter
  const speedSlider = document.getElementById('speed-limiter');
  if (speedSlider) {
    speedSlider.addEventListener('input', () => {
      state.speedLimit = (speedSlider.value / 100) * 2.0;
      const val = document.getElementById('speed-limit-val');
      if (val) val.textContent = state.speedLimit.toFixed(2) + ' m/s';
    });
  }

  // Settings
  document.getElementById('setting-scanlines')?.addEventListener('change', (e) => {
    const overlay = document.querySelector('.screen-overlay');
    if (overlay) overlay.classList.toggle('disabled', !e.target.checked);
  });

  document.getElementById('save-settings')?.addEventListener('click', () => {
    showToast('⚙️ SETTINGS', 'Configuration saved successfully.', 'success');
  });

  // Seed initial alerts
  pushSystemAlert('🟢 MISSION ACTIVE', 'Autonomous mapping started. All sensors operational.', 'info');
  pushSystemAlert('⚡ HIGH EM FIELD', 'Active conductor detected at Segment D-4.', 'danger');
  pushSystemAlert('⚠️ OBSTACLE AHEAD', 'Ultrasonic reports blockage at 1.48m.', 'warning');
}

function switchPage(target) {
  const sectionMap = {
    dashboard: 'dashboard-section',
    control: 'control-section',
    camera: 'camera-section',
    mapping: 'mapping-section',
    alerts: 'alerts-section',
    analytics: 'analytics-section',
    health: 'health-section',
    settings: 'settings-section'
  };

  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active-page'));
  const sectionId = sectionMap[target];
  if (sectionId) {
    const section = document.getElementById(sectionId);
    if (section) section.classList.add('active-page');
  }

  // Close mobile sidebar
  document.getElementById('sidebar')?.classList.remove('show-sidebar');
}

function bindMapControls(zoomInId, zoomOutId, resetId) {
  document.getElementById(zoomInId)?.addEventListener('click', () => { state.mapScale = Math.min(state.mapScale + 0.15, 2.5); });
  document.getElementById(zoomOutId)?.addEventListener('click', () => { state.mapScale = Math.max(state.mapScale - 0.15, 0.4); });
  document.getElementById(resetId)?.addEventListener('click', () => { state.mapScale = 1.0; state.robotX = 350; state.robotY = 180; });
}

function clearAlerts() {
  state.allAlerts = [];
  state.activeAlerts = 0;
  renderAlertFeed('alert-feed-list', 8);
  renderAlertFeed('full-alert-feed', 50);
  const badge = document.getElementById('alert-badge-count');
  if (badge) badge.textContent = '0';
  showToast('🗑️ CLEARED', 'All alerts have been flushed.', 'success');
}

function downloadLogs() {
  const logs = state.allAlerts.map(a => `[${a.time}] [${a.type.toUpperCase()}] ${a.title} — ${a.text}`).join('\n');
  const blob = new Blob([logs], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `anubis_logs_${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('📁 EXPORTED', 'Log file downloaded successfully.', 'success');
}

function emergencyStop() {
  state.robotState = 'EMERGENCY_STOP';
  state.targetSpeed = 0;
  state.speed = 0;
  pushSystemAlert('🚨 EMERGENCY STOP', 'All motor systems halted. Manual reset required.', 'danger');
}

// ============================================================
// STEERING / KEYBOARD CONTROLS
// ============================================================
function setupDpadButton(id) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const dir = id.includes('up') ? 'FORWARD' : id.includes('down') ? 'REVERSE' : id.includes('left') ? 'LEFT' : 'RIGHT';
  btn.addEventListener('mousedown', () => { if (state.isManual) executeSteerAction(dir); });
  btn.addEventListener('mouseup', () => resetSteerTelemetry());
  btn.addEventListener('mouseleave', () => resetSteerTelemetry());
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); if (state.isManual) executeSteerAction(dir); });
  btn.addEventListener('touchend', () => resetSteerTelemetry());
}

const activeKeys = {};
function handleKeyDown(e) {
  if (!state.isManual && e.key !== ' ') return;
  const key = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    e.preventDefault();
  }
  activeKeys[key] = true;

  if (key === ' ') { emergencyStop(); return; }
  if (key === 'w' || key === 'arrowup') { executeSteerAction('FORWARD'); toggleDpadHighlight('dpad-up', true); }
  if (key === 's' || key === 'arrowdown') { executeSteerAction('REVERSE'); toggleDpadHighlight('dpad-down', true); }
  if (key === 'a' || key === 'arrowleft') { executeSteerAction('LEFT'); toggleDpadHighlight('dpad-left', true); }
  if (key === 'd' || key === 'arrowright') { executeSteerAction('RIGHT'); toggleDpadHighlight('dpad-right', true); }
}

function handleKeyUp(e) {
  const key = e.key.toLowerCase();
  delete activeKeys[key];
  if (key === 'w' || key === 'arrowup') toggleDpadHighlight('dpad-up', false);
  if (key === 's' || key === 'arrowdown') toggleDpadHighlight('dpad-down', false);
  if (key === 'a' || key === 'arrowleft') toggleDpadHighlight('dpad-left', false);
  if (key === 'd' || key === 'arrowright') toggleDpadHighlight('dpad-right', false);

  if (!Object.keys(activeKeys).some(k => ['w', 's', 'a', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k))) {
    resetSteerTelemetry();
  }
}

function toggleDpadHighlight(id, on) {
  const btn = document.getElementById(id);
  if (btn) btn.classList.toggle('active-steer', on);
}

function executeSteerAction(dir) {
  state.robotState = 'MOVING';
  if (dir === 'FORWARD') {
    state.targetSpeed = Math.min(1.25, state.speedLimit);
    state.movementPhase = (state.movementPhase + 0.015) % 1;
    state.obstacleDistance = Math.max(state.obstacleDistance - 0.02, 0.18);
    const rad = (state.heading * Math.PI) / 180;
    state.robotX += Math.sin(rad) * 0.8;
    state.robotY -= Math.cos(rad) * 0.8;
    state.cameraYOffset = Math.sin(Date.now() / 150) * 2.5;
  } else if (dir === 'REVERSE') {
    state.targetSpeed = -0.6;
    state.movementPhase = (state.movementPhase - 0.008 + 1) % 1;
    state.obstacleDistance = Math.min(state.obstacleDistance + 0.01, 4.0);
    const rad = (state.heading * Math.PI) / 180;
    state.robotX -= Math.sin(rad) * 0.5;
    state.robotY += Math.cos(rad) * 0.5;
  }
  if (dir === 'LEFT') {
    state.heading = (state.heading - 1.5 + 360) % 360;
    state.cameraXOffset = Math.max(state.cameraXOffset - 1.2, -15);
  } else if (dir === 'RIGHT') {
    state.heading = (state.heading + 1.5) % 360;
    state.cameraXOffset = Math.min(state.cameraXOffset + 1.2, 15);
  }
}

function resetSteerTelemetry() {
  state.targetSpeed = 0;
  state.cameraXOffset *= 0.85;
}

// ============================================================
// MAIN ANIMATION LOOP (60fps)
// ============================================================
let lastTime = Date.now();
function mainTickLoop() {
  const now = Date.now();
  const delta = (now - lastTime) / 1000;
  lastTime = now;

  // FPS counter
  state.fps = clamp(56 + Math.random() * 3.8, 50, 62);
  const fpsEl = document.getElementById('camera-fps');
  if (fpsEl) fpsEl.textContent = `FPS: ${state.fps.toFixed(1)}`;
  const fpsFull = document.getElementById('camera-fps-full');
  if (fpsFull) fpsFull.textContent = `FPS: ${state.fps.toFixed(1)}`;

  // Autonomous drive
  if (!state.isManual && state.robotState !== 'EMERGENCY_STOP') {
    state.robotState = 'MOVING';
    state.targetSpeed = 0.85;
    state.movementPhase = (state.movementPhase + 0.003) % 1;
    const rad = (state.heading * Math.PI) / 180;
    state.robotX += Math.sin(rad) * 0.15;
    state.robotY -= Math.cos(rad) * 0.15;
    state.obstacleDistance = 1.8 + Math.sin(now / 3500) * 1.2;
    state.heading = (state.heading + Math.sin(now / 5000) * 0.15 + 360) % 360;
  }

  // Smooth speed
  state.speed += (state.targetSpeed - state.speed) * 0.1;
  if (Math.abs(state.speed) < 0.01) state.speed = 0;

  // Robot state label
  const stateLabel = document.getElementById('robot-state-label');
  if (stateLabel) {
    if (state.robotState === 'EMERGENCY_STOP') {
      stateLabel.textContent = 'E-STOP';
      stateLabel.className = 'status-badge stop-badge font-orbitron';
    } else if (Math.abs(state.speed) < 0.05) {
      stateLabel.textContent = 'IDLE';
      stateLabel.className = 'status-badge stop-badge font-orbitron';
    } else {
      stateLabel.textContent = 'MOVING';
      stateLabel.className = 'status-badge active-badge font-orbitron';
    }
  }

  // Distance traveled
  if (state.speed !== 0) {
    state.distanceTraveled += Math.abs(state.speed) * delta;
  }

  // Collision detection
  if (state.obstacleDistance <= 0.22 && state.robotState !== 'EMERGENCY_STOP') {
    emergencyStop();
  }

  // Update coverage
  state.coverage = clamp(Math.floor(state.distanceTraveled / 5), 0, 100);

  // Path tracking
  if (now % 250 < 20) {
    const last = state.pathHistory[state.pathHistory.length - 1];
    const distSq = last ? Math.pow(state.robotX - last.x, 2) + Math.pow(state.robotY - last.y, 2) : 999;
    if (distSq > 15) {
      state.pathHistory.push({ x: state.robotX, y: state.robotY, intensity: state.signalIntensity });
      if (state.pathHistory.length > 300) state.pathHistory.shift();
    }
  }

  // Update DOM readouts
  updateDomReadouts();

  // Draw canvases
  drawUltrasonicEcho();
  drawDistanceSparkline();
  drawOscilloscopeWaveform();
  drawCameraOverlay();
  drawUndergroundMap('underground-map-canvas');
  drawUndergroundMap('full-map-canvas');

  requestAnimationFrame(mainTickLoop);
}

function updateDomReadouts() {
  setText('metric-speed', Math.abs(state.speed).toFixed(2));

  let cardinal = 'N';
  const h = state.heading;
  if (h >= 22.5 && h < 67.5) cardinal = 'NE';
  else if (h >= 67.5 && h < 112.5) cardinal = 'E';
  else if (h >= 112.5 && h < 157.5) cardinal = 'SE';
  else if (h >= 157.5 && h < 202.5) cardinal = 'S';
  else if (h >= 202.5 && h < 247.5) cardinal = 'SW';
  else if (h >= 247.5 && h < 292.5) cardinal = 'W';
  else if (h >= 292.5 && h < 337.5) cardinal = 'NW';
  setText('metric-direction', `${Math.floor(h)}° ${cardinal}`);

  setHTML('val-dist-traveled', `${state.distanceTraveled.toFixed(1)} <span class="dist-unit">m</span>`);
  setHTML('val-obstacle-dist', `${state.obstacleDistance.toFixed(2)} <span class="dist-unit">m</span>`);

  // Control page
  setText('ctrl-speed', `${Math.abs(state.speed).toFixed(2)} m/s`);
  setText('ctrl-heading', `${Math.floor(h)}° ${cardinal}`);
  setText('ctrl-battery', `${state.battery}%`);
  setText('ctrl-obstacle', `${state.obstacleDistance.toFixed(2)}m`);
  setText('ctrl-distance', `${state.distanceTraveled.toFixed(1)}m`);
  setText('ctrl-signal', `${state.signalIntensity.toFixed(1)}%`);

  // Stats bar
  setText('stat-detections', state.detections);
  setText('stat-anomalies', state.anomalies);
  setHTML('stat-coverage', `${state.coverage}<span class="stat-unit">%</span>`);
  setHTML('stat-ai-accuracy', `${state.aiAccuracy.toFixed(1)}<span class="stat-unit">%</span>`);

  // Map coords
  setText('map-coords', `X: ${state.robotX.toFixed(1)}m, Y: ${state.robotY.toFixed(1)}m | ${Math.floor(h)}°`);
  setText('fmap-coords', `ROBOT: X: ${state.robotX.toFixed(1)}m, Y: ${state.robotY.toFixed(1)}m`);
}

function setText(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
function setHTML(id, val) { const el = document.getElementById(id); if (el) el.innerHTML = val; }

// ============================================================
// SLOW TELEMETRY (1 sec intervals)
// ============================================================
let tickCounter = 0;
function slowTelemetryTick() {
  tickCounter++;

  // Gas fluctuation
  state.gasMethane = clamp(state.gasMethane + (Math.random() > 0.5 ? 1 : -1), 8, 32);
  setText('analytics-gas-val', `${state.gasMethane} ppm`);

  // Temperature
  state.temperature = parseFloat((28.2 + Math.sin(Date.now() / 10000) * 0.4 + Math.random() * 0.2).toFixed(1));
  setText('analytics-temp-val', `${state.temperature}°C`);

  // Metal density
  state.metalDensity = clamp(state.metalDensity + Math.floor(Math.random() * 7) - 3, 30, 95);
  setText('analytics-metal-val', `${state.metalDensity}%`);

  // Battery decay
  if (tickCounter % 30 === 0 && state.battery > 5) {
    state.battery--;
    setText('analytics-battery-val', `${state.battery}%`);
    if (state.battery === 15) pushSystemAlert('🚨 BATTERY CRITICAL', 'Reserve cells at 15%. Deploy return sequence.', 'danger');
  }

  // EM values based on movement phase
  let proximityRatio = 0.1;
  if (state.movementPhase > 0.35 && state.movementPhase < 0.75) {
    proximityRatio = Math.sin(((state.movementPhase - 0.35) / 0.4) * Math.PI);
  }

  state.signalIntensity = parseFloat((15 + proximityRatio * 82.5 + Math.random() * 2).toFixed(1));
  state.voltage = parseFloat((12 + proximityRatio * 218.4 + Math.random() * 1.5).toFixed(1));
  state.currentDraw = parseFloat((0.12 + proximityRatio * 1.28 + Math.random() * 0.05).toFixed(2));
  state.frequency = parseFloat((49.5 + Math.random() * 1.2).toFixed(1));

  setText('val-em-intensity', `${state.signalIntensity}%`);
  setText('val-voltage', `${state.voltage} V`);
  setText('val-frequency', `${state.frequency} Hz`);
  setText('val-current-draw', `${state.currentDraw} A`);
  setText('current-peak', `Vpp: ${Math.floor(state.voltage * 1.414)}V`);

  // Alerts on high values
  if (state.signalIntensity > 88 && tickCounter % 10 === 0) {
    pushSystemAlert('⚡ HIGH EM FIELD', `Signal intensity: ${state.signalIntensity}%`, 'danger');
  }
  if (state.gasMethane > 25 && tickCounter % 7 === 0) {
    pushSystemAlert('⚠️ ELEVATED CH₄', `Methane: ${state.gasMethane} ppm`, 'warning');
  }

  // Sync radial gauges
  syncRadialGauge('gauge-circle-battery', state.battery);
  syncRadialGauge('gauge-circle-gas', (state.gasMethane / 50) * 100);
  syncRadialGauge('gauge-circle-temp', (state.temperature / 45) * 100);
  syncRadialGauge('gauge-circle-metal', state.metalDensity);

  // YOLO bars
  const wireEl = document.getElementById('gauge-live-wire');
  if (wireEl) {
    wireEl.style.width = `${state.signalIntensity}%`;
    const infoEl = wireEl.closest('.class-gauge-item')?.querySelector('.gauge-info');
    if (infoEl) infoEl.lastElementChild.textContent = `${Math.floor(state.signalIntensity)}%`;
  }
  const pipeEl = document.getElementById('gauge-water-pipe');
  if (pipeEl) {
    pipeEl.style.width = `${state.metalDensity * 0.8}%`;
    const infoEl = pipeEl.closest('.class-gauge-item')?.querySelector('.gauge-info');
    if (infoEl) infoEl.lastElementChild.textContent = `${Math.floor(state.metalDensity * 0.8)}%`;
  }
  const obsConf = state.obstacleDistance < 1.2 ? Math.floor((1.2 - state.obstacleDistance) / 1.2 * 96) : 0;
  const obsEl = document.getElementById('gauge-obstacle');
  if (obsEl) {
    obsEl.style.width = `${obsConf}%`;
    const infoEl = obsEl.closest('.class-gauge-item')?.querySelector('.gauge-info');
    if (infoEl) infoEl.lastElementChild.textContent = `${obsConf}%`;
  }

  // AI captures log
  if (state.signalIntensity > 80 && Math.random() > 0.6) {
    const list = document.getElementById('ai-capture-list');
    if (list) {
      const row = document.createElement('div');
      row.className = 'capture-row';
      row.innerHTML = `<span class="cap-time">${getFormattedTime().substring(3)}</span><span class="cap-tag badge-tag-wire">LIVE_WIRE</span><span class="cap-conf">${Math.floor(state.signalIntensity)}%</span><span class="cap-loc">D-${Math.floor(state.distanceTraveled / 20)}</span>`;
      list.insertBefore(row, list.firstChild);
      if (list.children.length > 6) list.removeChild(list.lastChild);

      state.detections++;
      if (state.signalIntensity > 90) state.anomalies++;
      addTimelineEvent('detection', 'WIRE DETECTED', `Live wire at D-${Math.floor(state.distanceTraveled / 20)}. Confidence: ${Math.floor(state.signalIntensity)}%`);
    }
  }

  // AI health
  const aiHealth = (96 + Math.random() * 3.5).toFixed(1);
  setText('ai-health-val', `${aiHealth}%`);
  state.aiAccuracy = parseFloat(aiHealth);

  // Update analytics chart
  updateAnalyticsChart();

  // Update AI Insights dynamically
  updateAIInsights();
}

function syncRadialGauge(id, pct) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.strokeDashoffset = 251.2 - (clamp(pct, 0, 100) / 100) * 251.2;
}

function updateSystemHealth() {
  state.cpuUsage = clamp(state.cpuUsage + (Math.random() - 0.5) * 8, 15, 85);
  state.gpuUsage = clamp(state.gpuUsage + (Math.random() - 0.5) * 6, 25, 80);
  state.ramUsage = clamp(state.ramUsage + (Math.random() - 0.3) * 0.3, 2, 7.5);
  state.networkLatency = clamp(state.networkLatency + (Math.random() - 0.5) * 6, 3, 60);

  setText('cpu-val', `${Math.floor(state.cpuUsage)}%`);
  setText('gpu-val', `${Math.floor(state.gpuUsage)}%`);
  setText('ram-val', `${state.ramUsage.toFixed(1)} / 8 GB`);
  setText('latency-val', `${Math.floor(state.networkLatency)}ms`);
  setText('sys-temp-val', `${state.temperature}°C`);

  const setBar = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = `${clamp(pct, 0, 100)}%`; };
  setBar('cpu-bar', state.cpuUsage);
  setBar('gpu-bar', state.gpuUsage);
  setBar('ram-bar', (state.ramUsage / 8) * 100);
  setBar('latency-bar', (state.networkLatency / 100) * 100);
  setBar('sys-temp-bar', (state.temperature / 50) * 100);

  // Health history
  state.healthHistory.labels.push(getPastTimeStr(0));
  state.healthHistory.labels.shift();
  state.healthHistory.cpu.push(state.cpuUsage);
  state.healthHistory.cpu.shift();
  state.healthHistory.gpu.push(state.gpuUsage);
  state.healthHistory.gpu.shift();
  state.healthHistory.ram.push((state.ramUsage / 8) * 100);
  state.healthHistory.ram.shift();
  state.healthHistory.latency.push(state.networkLatency);
  state.healthHistory.latency.shift();

  if (window.healthChart) {
    healthChart.data.labels = state.healthHistory.labels;
    healthChart.data.datasets[0].data = state.healthHistory.cpu;
    healthChart.data.datasets[1].data = state.healthHistory.gpu;
    healthChart.data.datasets[2].data = state.healthHistory.ram;
    healthChart.update('none');
  }
}

function updateAIInsights() {
  const riskEl = document.getElementById('insight-risk');
  const riskLevel = document.getElementById('insight-risk-level');
  if (riskEl && state.signalIntensity > 80) {
    riskEl.textContent = `High EM field (${state.signalIntensity.toFixed(0)}%) detected. Recommend alternate routing. Voltage: ${state.voltage.toFixed(0)}V.`;
    if (riskLevel) { riskLevel.textContent = 'HIGH RISK'; riskLevel.previousElementSibling.className = 'severity-dot high'; }
  } else if (riskEl) {
    riskEl.textContent = 'All sectors reporting nominal EM levels. Continue current trajectory.';
    if (riskLevel) { riskLevel.textContent = 'LOW RISK'; riskLevel.previousElementSibling.className = 'severity-dot low'; }
  }

  const navEl = document.getElementById('insight-nav');
  if (navEl) {
    const dist = (Math.random() * 20 + 5).toFixed(0);
    navEl.textContent = `Proceed ${dist}m forward, heading ${Math.floor(state.heading)}°. Wire-free path confidence: ${(85 + Math.random() * 12).toFixed(0)}%.`;
  }

  const faultEl = document.getElementById('insight-fault');
  if (faultEl) {
    const ahead = (Math.random() * 5 + 1).toFixed(1);
    faultEl.textContent = `Insulation degradation predicted in ${ahead}m. Confidence: ${(75 + Math.random() * 20).toFixed(0)}%.`;
  }
}

// ============================================================
// CANVAS: ULTRASONIC ECHO
// ============================================================
function drawUltrasonicEcho() {
  const canvas = document.getElementById('ultrasonic-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Emitter
  ctx.fillStyle = '#05d9e8';
  ctx.fillRect(5, h / 2 - 10, 8, 20);

  // Radiating arcs
  const time = Date.now() / 1000;
  for (let i = 0; i < 3; i++) {
    const progress = ((time * 0.8) + (i / 3)) % 1.0;
    const radius = progress * (w - 40);
    ctx.strokeStyle = `rgba(0, 240, 255, ${1.0 - progress})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(10, h / 2, radius, -Math.PI / 4, Math.PI / 4);
    ctx.stroke();
  }

  // Target wall
  const wallX = w - 30 - (state.obstacleDistance / 4.0) * 50;
  ctx.fillStyle = '#ff2a5f';
  ctx.fillRect(wallX, 10, 8, h - 20);

  if (state.obstacleDistance < 2.0) {
    for (let i = 0; i < 2; i++) {
      const progress = ((time * 1.2) + (i / 2)) % 1.0;
      const radius = progress * (wallX - 10);
      ctx.strokeStyle = `rgba(255, 42, 95, ${0.8 - progress})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(wallX, h / 2, radius, Math.PI * 0.75, Math.PI * 1.25);
      ctx.stroke();
    }
  }
}

// ============================================================
// CANVAS: DISTANCE SPARKLINE
// ============================================================
const sparklineHistory = Array(20).fill(1.5);
function drawDistanceSparkline() {
  const canvas = document.getElementById('distance-sparkline-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (Date.now() % 200 < 20) {
    sparklineHistory.push(state.obstacleDistance);
    sparklineHistory.shift();
  }

  // Grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 0.5;
  for (let x = 0; x < canvas.width; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y < canvas.height; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

  // Line
  ctx.strokeStyle = '#bc13fe';
  ctx.shadowColor = '#bc13fe';
  ctx.shadowBlur = 4;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const step = canvas.width / (sparklineHistory.length - 1);
  for (let i = 0; i < sparklineHistory.length; i++) {
    const yRatio = (sparklineHistory[i] - 0.2) / 3.8;
    const y = canvas.height - 10 - yRatio * (canvas.height - 20);
    if (i === 0) ctx.moveTo(i * step, y); else ctx.lineTo(i * step, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}

// ============================================================
// CANVAS: OSCILLOSCOPE WAVEFORM
// ============================================================
let oscPhase = 0;
function drawOscilloscopeWaveform() {
  const canvas = document.getElementById('waveform-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const ratio = state.signalIntensity / 100.0;
  const amplitude = 10 + ratio * 40;
  oscPhase += 0.08 + ratio * 0.15;

  // Primary wave
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#bc13fe';
  ctx.shadowColor = '#bc13fe';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x++) {
    const angle = (x / canvas.width) * Math.PI * 4 + oscPhase;
    let noise = ratio > 0.75 ? (Math.random() - 0.5) * 8 * (ratio - 0.6) : 0;
    const y = canvas.height / 2 + Math.sin(angle) * amplitude + noise;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Secondary wave
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
  ctx.shadowBlur = 0;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x++) {
    const angle = (x / canvas.width) * Math.PI * 3.5 + oscPhase * 0.8 + 1.2;
    const y = canvas.height / 2 + Math.sin(angle) * (amplitude * 0.5);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

// ============================================================
// CANVAS: CAMERA YOLO OVERLAY
// ============================================================
function drawCameraOverlay() {
  const canvas = document.getElementById('camera-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const cx = w / 2 + state.cameraXOffset;
  const cy = h / 2 + state.cameraYOffset;
  ctx.clearRect(0, 0, w, h);

  // Filter overlays
  if (state.activeFilter === 'scanner') {
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const scanY = (Date.now() / 6) % h;
    const scanGrad = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
    scanGrad.addColorStop(0, 'rgba(0, 240, 255, 0)');
    scanGrad.addColorStop(0.5, 'rgba(0, 240, 255, 0.15)');
    scanGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 12, w, 24);
  } else if (state.activeFilter === 'thermal') {
    const vgAlpha = 0.2 + Math.sin(Date.now() / 900) * 0.05;
    const vg = ctx.createRadialGradient(cx, cy, h * 0.2, cx, cy, h * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(80, 0, 40, ${vgAlpha})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  // Corner brackets
  ctx.strokeStyle = 'rgba(188, 19, 254, 0.25)';
  ctx.lineWidth = 1;
  const bSize = 22, margin = 15;
  [[margin, margin], [w - margin - bSize, margin], [margin, h - margin - bSize], [w - margin - bSize, h - margin - bSize]].forEach(([bx, by]) => {
    const dx = bx < w / 2 ? bSize : -bSize;
    const dy = by < h / 2 ? bSize : -bSize;
    ctx.beginPath();
    ctx.moveTo(bx, by + dy); ctx.lineTo(bx, by); ctx.lineTo(bx + dx, by);
    ctx.stroke();
  });

  // YOLO: Live Wire box
  if (state.signalIntensity > 30 && state.movementPhase > 0.25 && state.movementPhase < 0.85) {
    const scale = Math.min((state.movementPhase - 0.25) / 0.6, 1.0);
    const confScale = state.signalIntensity / 100;
    const boxW = (80 + confScale * 60) * scale;
    const boxH = (100 + confScale * 80) * scale;
    const boxX = cx - boxW * 0.65;
    const boxY = cy - boxH * 0.55;
    const wireColor = state.activeFilter === 'thermal' ? '#ff2a5f' : '#bc13fe';

    ctx.shadowColor = wireColor;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = wireColor;
    ctx.fillStyle = state.activeFilter === 'thermal' ? 'rgba(255,42,95,0.12)' : 'rgba(188,19,254,0.1)';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.shadowBlur = 0;

    // Corner ticks
    const tk = 10;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = wireColor;
    [[boxX, boxY, tk, tk], [boxX + boxW - tk, boxY, -tk, tk], [boxX, boxY + boxH - tk, tk, -tk], [boxX + boxW - tk, boxY + boxH - tk, -tk, -tk]].forEach(([x, y, tx, ty]) => {
      ctx.beginPath(); ctx.moveTo(x + tx, y); ctx.lineTo(x, y); ctx.lineTo(x, y + ty); ctx.stroke();
    });

    // Label
    const conf = Math.floor(state.signalIntensity);
    const dist = state.obstacleDistance.toFixed(1);
    ctx.fillStyle = wireColor;
    ctx.fillRect(boxX, boxY - 20, Math.max(boxW, 140), 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px Orbitron, monospace';
    ctx.fillText(`⚡ LIVE_WIRE ${conf}% | ${dist}m | HAZARD`, boxX + 5, boxY - 7);
  }

  // YOLO: Metal conduit
  if (state.metalDensity > 55 && state.movementPhase > 0.08 && state.movementPhase < 0.62) {
    const scale = Math.min((state.movementPhase - 0.08) / 0.54, 1.0);
    const boxW = (90 + (state.metalDensity / 100) * 50) * scale;
    const boxH = (55 + (state.metalDensity / 100) * 30) * scale;
    const boxX = cx + 25 * scale;
    const boxY = cy + 20 * scale;

    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;
    ctx.strokeStyle = '#00f0ff';
    ctx.fillStyle = 'rgba(0, 240, 255, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(boxX, boxY - 16, boxW, 16);
    ctx.fillStyle = '#030308';
    ctx.font = 'bold 8px Orbitron, monospace';
    ctx.fillText(`🚰 CONDUIT ${Math.floor(state.metalDensity * 0.82)}%`, boxX + 4, boxY - 4);
  }

  // YOLO: Obstacle
  if (state.obstacleDistance < 1.2) {
    const prox = 1 - (state.obstacleDistance / 1.2);
    const boxW = 120 + prox * 80;
    const boxH = 90 + prox * 60;
    const boxX = cx - boxW / 2;
    const boxY = cy + 40;
    const pulse = 0.5 + Math.sin(Date.now() / 120) * 0.35;

    ctx.shadowColor = '#ff2a5f';
    ctx.shadowBlur = 14 * pulse;
    ctx.strokeStyle = `rgba(255, 42, 95, ${0.6 + pulse * 0.4})`;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.shadowBlur = 0;

    ctx.fillStyle = `rgba(255, 42, 95, ${0.65 + pulse * 0.35})`;
    ctx.fillRect(boxX, boxY - 17, boxW, 17);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px Orbitron, monospace';
    ctx.fillText(`🛑 OBSTACLE ${state.obstacleDistance.toFixed(2)}m BRAKING`, boxX + 5, boxY - 5);
  }
}

// ============================================================
// CANVAS: UNDERGROUND MAP
// ============================================================
function drawUndergroundMap(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(state.mapScale, state.mapScale);
  ctx.translate(-w / 2, -h / 2);

  // Grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 25) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 25) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  // Corridor structure
  ctx.strokeStyle = 'rgba(188, 19, 254, 0.1)';
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, w - 80, h - 80);
  ctx.beginPath();
  ctx.moveTo(w / 2, 40); ctx.lineTo(w / 2, h - 40);
  ctx.moveTo(40, h / 2); ctx.lineTo(w - 40, h / 2);
  ctx.stroke();

  // Safe zones (green patches)
  ctx.fillStyle = 'rgba(57, 255, 20, 0.03)';
  ctx.fillRect(50, 50, w / 2 - 60, h / 2 - 60);
  ctx.fillRect(w / 2 + 10, h / 2 + 10, w / 2 - 60, h / 2 - 60);

  // Faults
  state.faults.forEach(flt => {
    const pr = 5 + Math.sin(Date.now() / 150) * 2;
    ctx.fillStyle = 'rgba(255, 42, 95, 0.25)';
    ctx.beginPath(); ctx.arc(flt.x, flt.y, pr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff2a5f';
    ctx.beginPath(); ctx.arc(flt.x, flt.y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8b9bb4';
    ctx.font = '6px Orbitron';
    ctx.fillText(flt.id, flt.x + 8, flt.y + 2);
  });

  // Path
  if (state.pathHistory.length > 1) {
    ctx.lineWidth = 2.5;
    for (let i = 1; i < state.pathHistory.length; i++) {
      const p1 = state.pathHistory[i - 1], p2 = state.pathHistory[i];
      const ratio = p2.intensity / 100;
      if (ratio > 0.75) ctx.strokeStyle = `rgba(255, 42, 95, ${0.4 + ratio * 0.6})`;
      else if (ratio > 0.4) ctx.strokeStyle = `rgba(188, 19, 254, ${0.4 + ratio * 0.6})`;
      else ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
  }

  // Robot
  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#00f0ff';
  ctx.beginPath(); ctx.arc(state.robotX, state.robotY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;

  // Heading vector
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  const rad = (state.heading * Math.PI) / 180;
  ctx.beginPath();
  ctx.moveTo(state.robotX, state.robotY);
  ctx.lineTo(state.robotX + Math.sin(rad) * 14, state.robotY - Math.cos(rad) * 14);
  ctx.stroke();

  // Scan radius ring
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.arc(state.robotX, state.robotY, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

// ============================================================
// CHART.JS INITIALIZATION
// ============================================================
let analyticsChart, emfChart, sensorHistoryChart, detectionTrendChart, batterySignalChart, healthChart;

const chartDefaults = () => {
  Chart.defaults.color = '#8b9bb4';
  Chart.defaults.font.family = 'Outfit';
  Chart.defaults.font.size = 9;
};

function createLineDataset(label, data, color, fill = true) {
  return {
    label,
    data,
    borderColor: color,
    backgroundColor: fill ? color.replace(')', ', 0.05)').replace('rgb', 'rgba') : 'transparent',
    borderWidth: 1.5,
    tension: 0.4,
    pointRadius: 0,
    pointHoverRadius: 3,
    fill
  };
}

function chartOptions(showLegend = true) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 0 },
    plugins: {
      legend: {
        display: showLegend,
        position: 'top',
        labels: { boxWidth: 8, boxHeight: 4, usePointStyle: true, padding: 6, font: { size: 9 } }
      }
    },
    scales: {
      x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } },
      y: { grid: { color: 'rgba(255, 255, 255, 0.02)' }, border: { dash: [2, 2] } }
    }
  };
}

function initAllCharts() {
  chartDefaults();

  // Dashboard Analytics Chart
  const anCtx = document.getElementById('analyticsLineChart');
  if (anCtx) {
    analyticsChart = new Chart(anCtx, {
      type: 'line',
      data: {
        labels: state.analyticsHistory.labels,
        datasets: [
          createLineDataset('Temp °C', state.analyticsHistory.temp, 'rgb(188, 19, 254)'),
          createLineDataset('CH₄ ppm', state.analyticsHistory.gas, 'rgb(0, 240, 255)'),
          createLineDataset('Metal %', state.analyticsHistory.metal, 'rgb(255, 0, 255)', false)
        ]
      },
      options: chartOptions()
    });
  }

  // EMF Waveform Chart
  const emfCtx = document.getElementById('emfChart');
  if (emfCtx) {
    emfChart = new Chart(emfCtx, {
      type: 'line',
      data: {
        labels: state.emfHistory.map((_, i) => i),
        datasets: [
          createLineDataset('EMF Intensity', state.emfHistory, 'rgb(188, 19, 254)'),
          createLineDataset('Noise Floor', state.emfHistory.map(() => 25 + Math.random() * 5), 'rgb(255, 42, 95)', false)
        ]
      },
      options: chartOptions()
    });
  }

  // Sensor History Chart
  const shCtx = document.getElementById('sensorHistoryChart');
  if (shCtx) {
    sensorHistoryChart = new Chart(shCtx, {
      type: 'line',
      data: {
        labels: state.analyticsHistory.labels,
        datasets: [
          createLineDataset('Voltage (V)', state.analyticsHistory.temp.map(() => 100 + Math.random() * 130), 'rgb(0, 240, 255)'),
          createLineDataset('Current (A)', state.analyticsHistory.temp.map(() => Math.random() * 1.5), 'rgb(255, 153, 0)', false),
          createLineDataset('Signal %', state.analyticsHistory.temp.map(() => 40 + Math.random() * 55), 'rgb(188, 19, 254)')
        ]
      },
      options: chartOptions()
    });
  }

  // Detection Trend Chart
  const dtCtx = document.getElementById('detectionTrendChart');
  if (dtCtx) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    detectionTrendChart = new Chart(dtCtx, {
      type: 'bar',
      data: {
        labels: months,
        datasets: [{
          label: 'Detections',
          data: state.detectionTrend,
          backgroundColor: 'rgba(188, 19, 254, 0.3)',
          borderColor: 'rgb(188, 19, 254)',
          borderWidth: 1,
          borderRadius: 4
        }, {
          label: 'Anomalies',
          data: state.detectionTrend.map(v => Math.floor(v * 0.3)),
          backgroundColor: 'rgba(255, 42, 95, 0.3)',
          borderColor: 'rgb(255, 42, 95)',
          borderWidth: 1,
          borderRadius: 4
        }]
      },
      options: chartOptions()
    });
  }

  // Battery & Signal Chart
  const bsCtx = document.getElementById('batterySignalChart');
  if (bsCtx) {
    batterySignalChart = new Chart(bsCtx, {
      type: 'line',
      data: {
        labels: state.batteryHistory.map((_, i) => i),
        datasets: [
          createLineDataset('Battery %', state.batteryHistory, 'rgb(57, 255, 20)'),
          createLineDataset('Signal Quality %', state.signalHistory, 'rgb(0, 240, 255)', false)
        ]
      },
      options: chartOptions()
    });
  }

  // Health Chart
  const hCtx = document.getElementById('healthChart');
  if (hCtx) {
    healthChart = new Chart(hCtx, {
      type: 'line',
      data: {
        labels: state.healthHistory.labels,
        datasets: [
          createLineDataset('CPU %', state.healthHistory.cpu, 'rgb(0, 240, 255)'),
          createLineDataset('GPU %', state.healthHistory.gpu, 'rgb(188, 19, 254)'),
          createLineDataset('RAM %', state.healthHistory.ram, 'rgb(57, 255, 20)', false)
        ]
      },
      options: chartOptions()
    });
  }
}

function updateAnalyticsChart() {
  if (!analyticsChart) return;
  const t = getFormattedTime().substring(3);
  state.analyticsHistory.labels.push(t);
  state.analyticsHistory.labels.shift();
  state.analyticsHistory.temp.push(state.temperature);
  state.analyticsHistory.temp.shift();
  state.analyticsHistory.gas.push(state.gasMethane);
  state.analyticsHistory.gas.shift();
  state.analyticsHistory.metal.push(state.metalDensity);
  state.analyticsHistory.metal.shift();
  analyticsChart.update('none');

  // Update EMF chart
  if (emfChart) {
    state.emfHistory.push(state.signalIntensity);
    state.emfHistory.shift();
    emfChart.data.datasets[0].data = state.emfHistory;
    emfChart.update('none');
  }

  // Update battery/signal chart
  if (batterySignalChart) {
    state.batteryHistory.push(state.battery);
    state.batteryHistory.shift();
    state.signalHistory.push(state.signalIntensity);
    state.signalHistory.shift();
    batterySignalChart.data.datasets[0].data = state.batteryHistory;
    batterySignalChart.data.datasets[1].data = state.signalHistory;
    batterySignalChart.update('none');
  }
}
