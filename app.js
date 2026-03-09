/* ═══════════════════════════════════════════════════════════════
   Baby Sleep & Feed Tracker
   - Works offline (localStorage) — tracking continues when app is closed
   - Syncs in real-time via Firebase Firestore when configured
   - Voice commands via Web Speech API
═══════════════════════════════════════════════════════════════ */

'use strict';

// ─── Schedule definitions ─────────────────────────────────────────
// Sources: AAP, Huckleberry, Taking Cara Babies, Precious Little Sleep
const SCHEDULES = {
  '0-3mo': [
    { time: '07:00', label: 'Wake + Feed',      type: 'wake'  },
    { time: '08:15', label: 'Nap',              type: 'nap',  end: '09:15' },
    { time: '09:15', label: 'Feed',             type: 'feed'  },
    { time: '10:30', label: 'Nap',              type: 'nap',  end: '11:30' },
    { time: '11:30', label: 'Feed',             type: 'feed'  },
    { time: '13:00', label: 'Nap',              type: 'nap',  end: '14:00' },
    { time: '14:00', label: 'Feed',             type: 'feed'  },
    { time: '15:30', label: 'Nap',              type: 'nap',  end: '16:15' },
    { time: '16:30', label: 'Feed',             type: 'feed'  },
    { time: '17:30', label: 'Catnap',           type: 'nap',  end: '18:00' },
    { time: '19:00', label: 'Feed',             type: 'feed'  },
    { time: '19:30', label: 'Bedtime',          type: 'night' },
  ],
  '3-4mo': [
    { time: '07:00', label: 'Wake + Feed',      type: 'wake'  },
    { time: '09:00', label: 'Nap',              type: 'nap',  end: '09:50' },
    { time: '10:00', label: 'Feed',             type: 'feed'  },
    { time: '12:00', label: 'Nap',              type: 'nap',  end: '13:15' },
    { time: '13:15', label: 'Feed',             type: 'feed'  },
    { time: '15:15', label: 'Nap',              type: 'nap',  end: '16:00' },
    { time: '16:15', label: 'Feed',             type: 'feed'  },
    { time: '17:30', label: 'Catnap',           type: 'nap',  end: '18:00' },
    { time: '19:00', label: 'Feed',             type: 'feed'  },
    { time: '19:30', label: 'Bedtime',          type: 'night' },
  ],
  '4-6mo': [
    { time: '07:00', label: 'Wake + Feed',      type: 'wake'  },
    { time: '09:00', label: 'Nap',              type: 'nap',  end: '10:15' },
    { time: '10:15', label: 'Feed',             type: 'feed'  },
    { time: '12:30', label: 'Nap',              type: 'nap',  end: '14:00' },
    { time: '14:00', label: 'Feed',             type: 'feed'  },
    { time: '16:00', label: 'Nap',              type: 'nap',  end: '16:45' },
    { time: '17:00', label: 'Feed',             type: 'feed'  },
    { time: '19:00', label: 'Bedtime Feed',     type: 'feed'  },
    { time: '19:30', label: 'Bedtime',          type: 'night' },
  ],
  '6-8mo': [
    { time: '07:00', label: 'Wake',             type: 'wake'  },
    { time: '07:15', label: 'Feed',             type: 'feed'  },
    { time: '09:00', label: 'Nap',              type: 'nap',  end: '10:30' },
    { time: '10:30', label: 'Feed',             type: 'feed'  },
    { time: '12:30', label: 'Lunch',            type: 'meal'  },
    { time: '13:00', label: 'Nap',              type: 'nap',  end: '14:30' },
    { time: '14:30', label: 'Feed',             type: 'feed'  },
    { time: '17:00', label: 'Dinner',           type: 'meal'  },
    { time: '18:30', label: 'Feed / Bath',      type: 'feed'  },
    { time: '19:00', label: 'Bedtime',          type: 'night' },
  ],
  '8-10mo': [
    { time: '07:00', label: 'Wake',             type: 'wake'  },
    { time: '07:10', label: 'Feed',             type: 'feed'  },
    { time: '08:30', label: 'Breakfast',        type: 'meal'  },
    { time: '09:45', label: 'Nap',              type: 'nap',  end: '11:15' },
    { time: '11:25', label: 'Feed',             type: 'feed'  },
    { time: '12:45', label: 'Lunch',            type: 'meal'  },
    { time: '13:45', label: 'Top Off Feed',     type: 'feed'  },
    { time: '14:30', label: 'Nap',              type: 'nap',  end: '16:00' },
    { time: '16:10', label: 'Feed',             type: 'feed'  },
    { time: '17:30', label: 'Dinner',           type: 'meal'  },
    { time: '19:15', label: 'Feed / Bath / Book', type: 'feed' },
    { time: '19:45', label: 'Bedtime',          type: 'night' },
  ],
  '10-12mo': [
    { time: '07:00', label: 'Wake',             type: 'wake'  },
    { time: '07:15', label: 'Milk Feed',        type: 'feed'  },
    { time: '08:00', label: 'Breakfast',        type: 'meal'  },
    { time: '09:30', label: 'Nap',              type: 'nap',  end: '11:00' },
    { time: '11:15', label: 'Feed',             type: 'feed'  },
    { time: '12:00', label: 'Lunch',            type: 'meal'  },
    { time: '13:30', label: 'Nap',              type: 'nap',  end: '15:00' },
    { time: '15:00', label: 'Feed + Snack',     type: 'feed'  },
    { time: '17:00', label: 'Dinner',           type: 'meal'  },
    { time: '19:00', label: 'Bedtime Feed',     type: 'feed'  },
    { time: '19:30', label: 'Bedtime',          type: 'night' },
  ],
  '12-18mo': [
    { time: '07:00', label: 'Wake',             type: 'wake'  },
    { time: '07:30', label: 'Breakfast',        type: 'meal'  },
    { time: '08:00', label: 'Milk',             type: 'feed'  },
    { time: '10:00', label: 'Snack',            type: 'meal'  },
    { time: '12:00', label: 'Lunch',            type: 'meal'  },
    { time: '12:30', label: 'Nap',              type: 'nap',  end: '14:30' },
    { time: '14:30', label: 'Milk',             type: 'feed'  },
    { time: '15:00', label: 'Snack',            type: 'meal'  },
    { time: '17:30', label: 'Dinner',           type: 'meal'  },
    { time: '19:00', label: 'Milk + Routine',   type: 'feed'  },
    { time: '19:30', label: 'Bedtime',          type: 'night' },
  ],
  '18-24mo': [
    { time: '07:00', label: 'Wake',             type: 'wake'  },
    { time: '07:30', label: 'Breakfast',        type: 'meal'  },
    { time: '10:00', label: 'Snack',            type: 'meal'  },
    { time: '12:00', label: 'Lunch',            type: 'meal'  },
    { time: '12:30', label: 'Nap',              type: 'nap',  end: '14:30' },
    { time: '15:00', label: 'Snack',            type: 'meal'  },
    { time: '17:30', label: 'Dinner',           type: 'meal'  },
    { time: '19:00', label: 'Bedtime Routine',  type: 'feed'  },
    { time: '19:30', label: 'Bedtime',          type: 'night' },
  ],
};

// ─── State ───────────────────────────────────────────────────────
let state = {
  babyName:    'Baby',
  schedule:    '8-10mo',
  useFirebase:  false,
  firebaseConfig: null,
  entries:     [],    // { id, type, startTs, endTs, note, oz, feedType, mealType }
  activeNap:   null,  // { id, startTs }
  activeNight: null,  // { id, startTs }
};

let db = null;
let unsubscribe = null;
let timerInterval = null;
let historyDate = todayStr();

// ─── Helpers ─────────────────────────────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function nowHHMM() {
  const d = new Date();
  return d.toTimeString().slice(0, 5);
}

function fmtTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  let h = d.getHours(), m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2,'0')} ${ampm}`;
}

function fmtDuration(ms) {
  if (!ms || ms < 0) return '';
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function elapsedStr(startTs) {
  const ms = Date.now() - startTs;
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  return `${m}:${String(s).padStart(2,'0')}`;
}

function dateStr(ts) {
  return new Date(ts).toISOString().slice(0, 10);
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ─── Persistence (localStorage) ──────────────────────────────────
function loadLocal() {
  try {
    const s = localStorage.getItem('babyTrackerState');
    if (s) Object.assign(state, JSON.parse(s));
  } catch(e) {}
}

function saveLocal() {
  try {
    localStorage.setItem('babyTrackerState', JSON.stringify(state));
  } catch(e) {}
}

// ─── Firebase ────────────────────────────────────────────────────
async function initFirebase(config) {
  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
    const { getFirestore, collection, onSnapshot, addDoc, deleteDoc, doc, setDoc, getDoc }
      = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');

    const app = initializeApp(config);
    db = getFirestore(app);
    window._fb = { collection, onSnapshot, addDoc, deleteDoc, doc, setDoc, getDoc };

    const entriesRef = collection(db, 'entries');
    if (unsubscribe) unsubscribe();
    unsubscribe = onSnapshot(entriesRef, (snap) => {
      state.entries = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      saveLocal();
      renderAll();
    });

    const metaRef = doc(db, 'meta', 'main');
    window._fb.metaRef = metaRef;
    onSnapshot(metaRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        state.activeNap   = data.activeNap   || null;
        state.activeNight = data.activeNight || null;
        state.babyName    = data.babyName    || state.babyName;
        state.schedule    = data.schedule    || state.schedule;
        saveLocal();
        renderAll();
      }
    });

    state.useFirebase = true;
    return true;
  } catch(err) {
    console.error('Firebase init failed:', err);
    return false;
  }
}

async function fbSaveMeta() {
  if (!db || !window._fb) return;
  await window._fb.setDoc(window._fb.metaRef, {
    activeNap:   state.activeNap   || null,
    activeNight: state.activeNight || null,
    babyName:    state.babyName,
    schedule:    state.schedule,
  });
}

async function fbAddEntry(entry) {
  if (!db || !window._fb) return;
  const ref = window._fb.collection(db, 'entries');
  const docRef = await window._fb.addDoc(ref, entry);
  entry.id = docRef.id;
}

async function fbDeleteEntry(id) {
  if (!db || !window._fb) return;
  await window._fb.deleteDoc(window._fb.doc(db, 'entries', id));
}

// ─── Entry CRUD ───────────────────────────────────────────────────
async function addEntry(entry) {
  entry.id = uid();
  entry.createdAt = Date.now();
  if (state.useFirebase) {
    await fbAddEntry(entry);
  } else {
    state.entries.push(entry);
    saveLocal();
    renderAll();
  }
}

async function deleteEntry(id) {
  if (state.useFirebase) {
    await fbDeleteEntry(id);
  } else {
    state.entries = state.entries.filter(e => e.id !== id);
    saveLocal();
    renderAll();
  }
}

// ─── Nap / Night sleep control ────────────────────────────────────
async function startNap() {
  if (state.activeNap) return;
  state.activeNap = { id: uid(), startTs: Date.now() };
  saveLocal();
  if (state.useFirebase) await fbSaveMeta();
  renderAll();
  toast('Nap started 😴');
}

async function endNap() {
  if (!state.activeNap) return;
  const entry = {
    type: 'nap',
    startTs: state.activeNap.startTs,
    endTs: Date.now(),
    note: '',
  };
  state.activeNap = null;
  saveLocal();
  await addEntry(entry);
  if (state.useFirebase) await fbSaveMeta();
  renderAll();
  toast(`Nap done! ${fmtDuration(entry.endTs - entry.startTs)} 🌸`);
}

async function startNight() {
  if (state.activeNight) return;
  state.activeNight = { id: uid(), startTs: Date.now() };
  saveLocal();
  if (state.useFirebase) await fbSaveMeta();
  renderAll();
  toast('Goodnight! 🌙 Tracking continues if you close the app.');
}

async function endNight() {
  if (!state.activeNight) return;
  const entry = {
    type: 'night',
    startTs: state.activeNight.startTs,
    endTs: Date.now(),
    note: '',
  };
  state.activeNight = null;
  saveLocal();
  await addEntry(entry);
  if (state.useFirebase) await fbSaveMeta();
  renderAll();
  toast(`Good morning! 🌸 ${fmtDuration(entry.endTs - entry.startTs)} of sleep`);
}

// ─── Render ───────────────────────────────────────────────────────
function renderAll() {
  renderHeader();
  renderScheduleStrip();
  renderTrackingBanner();
  renderActiveCards();
  renderHistory();
  renderStats();
}

function renderHeader() {
  document.getElementById('babyNameDisplay').textContent = state.babyName;
}

function renderTrackingBanner() {
  const banner = document.getElementById('trackingBanner');
  if (state.activeNap || state.activeNight) {
    const what = state.activeNap ? 'Nap' : 'Night sleep';
    const since = state.activeNap
      ? fmtTime(state.activeNap.startTs)
      : fmtTime(state.activeNight.startTs);
    banner.querySelector('#trackingBannerText').textContent =
      `${what} tracking since ${since} — keeps running if you close the app`;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

function renderScheduleStrip() {
  const sched = SCHEDULES[state.schedule] || SCHEDULES['8-10mo'];
  const nowMin = (() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  })();

  const container = document.getElementById('scheduleItems');
  container.innerHTML = '';

  let nextIdx = -1;
  sched.forEach((item, i) => {
    const [h, m] = item.time.split(':').map(Number);
    const itemMin = h * 60 + m;
    const isDone = itemMin < nowMin;
    const isNext = !isDone && nextIdx === -1;
    if (isNext) nextIdx = i;

    const el = document.createElement('div');
    el.className = 'strip-item' + (isNext ? ' next' : '') + (isDone ? ' done' : '');
    el.dataset.idx = i;

    const ampm = h >= 12 ? 'p' : 'a';
    const h12 = h % 12 || 12;
    const timeStr = `${h12}:${String(m).padStart(2,'0')}${ampm}`;

    el.innerHTML = `<span class="strip-time">${timeStr}</span><span class="strip-name">${item.label}</span>`;
    container.appendChild(el);
  });

  // Auto-scroll to "next" item
  if (nextIdx > 0) {
    const scrollContainer = document.querySelector('.strip-scroll');
    const items = container.querySelectorAll('.strip-item');
    if (items[nextIdx]) {
      requestAnimationFrame(() => {
        const item = items[nextIdx];
        const offset = item.offsetLeft - 16;
        scrollContainer.scrollTo({ left: Math.max(0, offset - 8), behavior: 'smooth' });
      });
    }
  }
}

function renderActiveCards() {
  const napCard   = document.getElementById('activeNapCard');
  const nightCard = document.getElementById('activeNightCard');
  const napBtn    = document.getElementById('napToggleBtn');
  const nightBtn  = document.getElementById('nightToggleBtn');

  if (state.activeNap) {
    napCard.classList.remove('hidden');
    napBtn.classList.add('active');
    document.getElementById('napBtnLabel').textContent = 'End Nap';
    document.getElementById('napSince').textContent = `Started at ${fmtTime(state.activeNap.startTs)}`;
  } else {
    napCard.classList.add('hidden');
    napBtn.classList.remove('active');
    document.getElementById('napBtnLabel').textContent = 'Start Nap';
  }

  if (state.activeNight) {
    nightCard.classList.remove('hidden');
    nightBtn.classList.add('active');
    document.getElementById('nightBtnLabel').textContent = 'Wake Up';
    document.getElementById('nightSince').textContent = `Started at ${fmtTime(state.activeNight.startTs)}`;
  } else {
    nightCard.classList.add('hidden');
    nightBtn.classList.remove('active');
    document.getElementById('nightBtnLabel').textContent = 'Bedtime';
  }
}

function renderHistory() {
  const label = document.getElementById('historyDateLabel');
  const list  = document.getElementById('historyList');

  const d = new Date(historyDate + 'T12:00:00');
  label.textContent = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const dayEntries = state.entries
    .filter(e => dateStr(e.startTs) === historyDate)
    .sort((a, b) => a.startTs - b.startTs);

  if (!dayEntries.length) {
    list.innerHTML = '<div class="empty-state"><span class="empty-icon">📋</span>No entries for this day</div>';
    return;
  }

  const typeEmoji = {
    nap: '😴', night: '🌙', feed: '🍼',
    breakfast: '🥞', lunch: '🥗', dinner: '🍽️',
    topoff: '🍼', snack: '🍎',
  };
  const typeLabel = {
    nap: 'Nap', night: 'Night Sleep', feed: 'Feed',
    breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner',
    topoff: 'Top Off Feed', snack: 'Snack',
  };
  const typeClass = {
    nap: 'type-nap', night: 'type-night', feed: 'type-feed',
    breakfast: 'type-meal', lunch: 'type-meal', dinner: 'type-meal',
    topoff: 'type-feed', snack: 'type-meal',
  };

  list.innerHTML = '';
  dayEntries.forEach(entry => {
    const el = document.createElement('div');
    el.className = `history-item ${typeClass[entry.type] || ''}`;

    let meta = '';
    if (entry.endTs)    meta = fmtDuration(entry.endTs - entry.startTs);
    if (entry.oz)       meta += (meta ? ' · ' : '') + `${entry.oz} oz`;
    if (entry.feedType) meta += (meta ? ' · ' : '') + entry.feedType;
    if (entry.note)     meta += (meta ? ' · ' : '') + entry.note;

    el.innerHTML = `
      <div class="hi-icon">${typeEmoji[entry.type] || '•'}</div>
      <div class="hi-main">
        <div class="hi-type">${typeLabel[entry.type] || entry.type}</div>
        ${meta ? `<div class="hi-meta">${meta}</div>` : ''}
      </div>
      <div class="hi-right">
        <div class="hi-time">${fmtTime(entry.startTs)}</div>
        <button class="hi-delete" data-id="${entry.id}" title="Delete entry">×</button>
      </div>
    `;
    list.appendChild(el);
  });

  list.querySelectorAll('.hi-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (confirm('Delete this entry?')) await deleteEntry(btn.dataset.id);
    });
  });
}

function renderStats() {
  const grid = document.getElementById('statsGrid');
  const today = todayStr();
  const todayEntries = state.entries.filter(e => dateStr(e.startTs) === today);

  const naps   = todayEntries.filter(e => e.type === 'nap');
  const nights = state.entries.filter(e => e.type === 'night' && dateStr(e.startTs) === today);
  const feeds  = todayEntries.filter(e => e.type === 'feed' || e.type === 'topoff');
  const meals  = todayEntries.filter(e => ['breakfast','lunch','dinner','snack'].includes(e.type));

  const napTotal   = naps.reduce((s, e) => s + (e.endTs ? e.endTs - e.startTs : 0), 0);
  const nightTotal = nights.reduce((s, e) => s + (e.endTs ? e.endTs - e.startTs : 0), 0);
  const totalOz    = feeds.reduce((s, e) => s + (parseFloat(e.oz) || 0), 0);

  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0,10);
    const dayNaps = state.entries.filter(e => e.type === 'nap' && dateStr(e.startTs) === ds);
    const ms = dayNaps.reduce((s, e) => s + (e.endTs ? e.endTs - e.startTs : 0), 0);
    week.push(ms > 0 ? Math.round(ms / 60000) : null);
  }
  const validWeek = week.filter(v => v !== null);
  const avgNapMin = validWeek.length ? Math.round(validWeek.reduce((a,b)=>a+b,0) / validWeek.length) : 0;

  grid.innerHTML = `
    <div class="stat-row">
      <div class="stat-card stat-accent-nap">
        <div class="stat-title">Naps Today</div>
        <div class="stat-value">${naps.length}</div>
        <div class="stat-sub">${fmtDuration(napTotal) || 'none logged'}</div>
      </div>
      <div class="stat-card stat-accent-feed">
        <div class="stat-title">Feeds Today</div>
        <div class="stat-value">${feeds.length}</div>
        <div class="stat-sub">${totalOz > 0 ? totalOz + ' oz' : meals.length + ' meals'}</div>
      </div>
    </div>
    <div class="stat-card stat-accent-night">
      <div class="stat-title">Night Sleep</div>
      <div class="stat-value">${fmtDuration(nightTotal) || '—'}</div>
      <div class="stat-sub">${nightTotal ? 'Last night' : 'Not logged yet'}</div>
    </div>
    <div class="stat-card stat-accent-rose">
      <div class="stat-title">Avg Nap (7 days)</div>
      <div class="stat-value">${avgNapMin ? fmtDuration(avgNapMin * 60000) : '—'}</div>
      <div class="stat-sub">Per nap session · ${validWeek.length} days with data</div>
    </div>
    <div class="stat-card">
      <div class="stat-title">Next on Schedule</div>
      <div class="stat-value" style="font-size:17px;line-height:1.4">${getNextScheduleItem()}</div>
    </div>
  `;
}

function getNextScheduleItem() {
  const sched = SCHEDULES[state.schedule] || SCHEDULES['8-10mo'];
  const d = new Date();
  const nowMin = d.getHours() * 60 + d.getMinutes();
  const next = sched.find(item => {
    const [h, m] = item.time.split(':').map(Number);
    return h * 60 + m > nowMin;
  });
  if (!next) return 'All done for today! 🌸';
  return `${next.label} at ${formatTime12(next.time)}`;
}

function formatTime12(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${ampm}`;
}

// ─── Timers ───────────────────────────────────────────────────────
function startTimers() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    const now = new Date();
    document.getElementById('liveClock').textContent = now.toLocaleTimeString('en-US', {
      hour: 'numeric', minute: '2-digit', hour12: true,
    });

    if (state.activeNap) {
      document.getElementById('napTimer').textContent = elapsedStr(state.activeNap.startTs);
    }
    if (state.activeNight) {
      document.getElementById('nightTimer').textContent = elapsedStr(state.activeNight.startTs);
    }

    if (now.getSeconds() === 0) renderScheduleStrip();
  }, 1000);
}

// ─── Voice Commands ───────────────────────────────────────────────
let recognition = null;

function initVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    const btn = document.getElementById('voiceBtn');
    btn.style.opacity = '0.4';
    btn.title = 'Voice not supported in this browser';
    return;
  }
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'en-US';

  recognition.onresult = (e) => {
    const transcript = e.results[0][0].transcript.toLowerCase().trim();
    handleVoiceCommand(transcript);
  };
  recognition.onend = () => hideBanner();
  recognition.onerror = (e) => {
    hideBanner();
    if (e.error !== 'no-speech') toast('Voice error: ' + e.error);
  };
}

function handleVoiceCommand(text) {
  document.getElementById('voiceText').textContent = `"${text}"`;

  if (/start\s*nap|nap\s*start|she.s\s*sleeping|fell\s*asleep|going\s*down/i.test(text)) {
    endBanner(); startNap(); return;
  }
  if (/end\s*nap|nap\s*(over|done|ended|finished)|woke\s*up\s*from\s*nap|she.s\s*up/i.test(text)) {
    endBanner(); endNap(); return;
  }
  if (/bedtime|bed\s*time|going\s*to\s*bed|night\s*sleep|start\s*night/i.test(text)) {
    endBanner(); startNight(); return;
  }
  if (/wake\s*up|woke\s*up|morning|she.s\s*awake|night\s*(over|done)/i.test(text)) {
    endBanner(); endNight(); return;
  }
  if (/log\s*feed|had\s*a\s*feed|bottle|feeding/i.test(text)) {
    endBanner();
    addEntry({ type: 'feed', startTs: Date.now(), note: text });
    toast('Feed logged 🍼');
    return;
  }
  if (/breakfast/i.test(text)) { endBanner(); addEntry({ type: 'breakfast', startTs: Date.now() }); toast('Breakfast logged 🥞'); return; }
  if (/lunch/i.test(text))     { endBanner(); addEntry({ type: 'lunch',     startTs: Date.now() }); toast('Lunch logged 🥗'); return; }
  if (/dinner/i.test(text))    { endBanner(); addEntry({ type: 'dinner',    startTs: Date.now() }); toast('Dinner logged 🍽️'); return; }

  toast(`Didn't understand: "${text}"`);
  endBanner();
}

function showBanner(text) {
  const b = document.getElementById('voiceBanner');
  document.getElementById('voiceText').textContent = text;
  b.classList.remove('hidden');
}
function hideBanner() {
  setTimeout(() => document.getElementById('voiceBanner').classList.add('hidden'), 1200);
}
function endBanner() {
  document.getElementById('voiceBanner').classList.add('hidden');
}

// ─── Toast ────────────────────────────────────────────────────────
let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('visible');
    el.classList.add('hidden');
  }, 3000);
}

// ─── Button save feedback ─────────────────────────────────────────
function flashSaved(btnEl) {
  const original = btnEl.textContent;
  btnEl.textContent = 'Saved ✓';
  btnEl.classList.add('saved');
  setTimeout(() => {
    btnEl.textContent = original;
    btnEl.classList.remove('saved');
  }, 1800);
}

// ─── Modal helpers ────────────────────────────────────────────────
function openModal(id)  { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

// ─── Event wiring ─────────────────────────────────────────────────
function wireEvents() {

  // Nap toggle
  document.getElementById('napToggleBtn').addEventListener('click', () => {
    if (state.activeNap) endNap(); else startNap();
  });
  document.getElementById('endNapBtn').addEventListener('click', endNap);

  // Night toggle
  document.getElementById('nightToggleBtn').addEventListener('click', () => {
    if (state.activeNight) endNight(); else startNight();
  });
  document.getElementById('endNightBtn').addEventListener('click', endNight);

  // Feed modal
  document.getElementById('feedBtn').addEventListener('click', () => {
    document.getElementById('feedTime').value = nowHHMM();
    openModal('feedModal');
  });
  document.getElementById('feedCancelBtn').addEventListener('click', () => closeModal('feedModal'));
  document.getElementById('feedSaveBtn').addEventListener('click', async (e) => {
    const oz       = parseFloat(document.getElementById('feedOz').value) || 0;
    const feedType = document.getElementById('feedType').value;
    const timeVal  = document.getElementById('feedTime').value;
    const [h, m]   = timeVal.split(':').map(Number);
    const ts = new Date(); ts.setHours(h, m, 0, 0);
    await addEntry({ type: 'feed', startTs: ts.getTime(), oz, feedType });
    flashSaved(e.currentTarget);
    setTimeout(() => closeModal('feedModal'), 600);
    toast('Feed logged 🍼');
  });

  // Meal modal
  document.getElementById('mealBtn').addEventListener('click', () => {
    document.getElementById('mealTime').value = nowHHMM();
    openModal('mealModal');
  });
  document.getElementById('mealCancelBtn').addEventListener('click', () => closeModal('mealModal'));
  document.getElementById('mealSaveBtn').addEventListener('click', async (e) => {
    const mealType = document.getElementById('mealType').value;
    const note     = document.getElementById('mealNote').value;
    const timeVal  = document.getElementById('mealTime').value;
    const [h, m]   = timeVal.split(':').map(Number);
    const ts = new Date(); ts.setHours(h, m, 0, 0);
    await addEntry({ type: mealType, startTs: ts.getTime(), note });
    flashSaved(e.currentTarget);
    setTimeout(() => closeModal('mealModal'), 600);
    toast('Meal logged 🥗');
  });

  // Manual entry
  const manualType = document.getElementById('manualType');
  const endTimeField = document.getElementById('endTimeField');
  manualType.addEventListener('change', () => {
    const needsEnd = ['nap','night'].includes(manualType.value);
    endTimeField.style.display = needsEnd ? '' : 'none';
  });
  manualType.dispatchEvent(new Event('change'));

  document.getElementById('manualSaveBtn').addEventListener('click', async (e) => {
    const type  = document.getElementById('manualType').value;
    const start = document.getElementById('manualStart').value;
    const end   = document.getElementById('manualEnd').value;
    const note  = document.getElementById('manualNote').value;
    if (!start) { toast('Please set a start time'); return; }

    const [sh, sm] = start.split(':').map(Number);
    const startTs = new Date(); startTs.setHours(sh, sm, 0, 0);
    const entry = { type, startTs: startTs.getTime(), note };

    if (end && ['nap','night'].includes(type)) {
      const [eh, em] = end.split(':').map(Number);
      const endTs = new Date(); endTs.setHours(eh, em, 0, 0);
      if (endTs <= startTs) endTs.setDate(endTs.getDate() + 1);
      entry.endTs = endTs.getTime();
    }

    await addEntry(entry);
    document.getElementById('manualStart').value = '';
    document.getElementById('manualEnd').value   = '';
    document.getElementById('manualNote').value  = '';
    flashSaved(e.currentTarget);
    toast('Entry added ✓');
  });

  // Tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      const id = 'tab' + tab.dataset.tab.charAt(0).toUpperCase() + tab.dataset.tab.slice(1);
      document.getElementById(id).classList.add('active');
    });
  });

  // History nav
  document.getElementById('histPrev').addEventListener('click', () => {
    const d = new Date(historyDate + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    historyDate = d.toISOString().slice(0, 10);
    renderHistory();
  });
  document.getElementById('histNext').addEventListener('click', () => {
    const d = new Date(historyDate + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    historyDate = d.toISOString().slice(0, 10);
    renderHistory();
  });

  // Voice
  document.getElementById('voiceBtn').addEventListener('click', () => {
    if (!recognition) { toast('Voice not supported in this browser'); return; }
    showBanner('Listening…');
    recognition.start();
  });

  // Settings modal
  document.getElementById('settingsBtn').addEventListener('click', () => {
    document.getElementById('settingName').value     = state.babyName;
    document.getElementById('settingSchedule').value = state.schedule;
    openModal('settingsModal');
  });
  document.getElementById('settingsCancelBtn').addEventListener('click', () => closeModal('settingsModal'));
  document.getElementById('settingsSaveBtn').addEventListener('click', async (e) => {
    const newName = document.getElementById('settingName').value.trim() || 'Baby';
    state.babyName = newName;
    state.schedule = document.getElementById('settingSchedule').value;
    saveLocal();
    if (state.useFirebase) await fbSaveMeta();
    flashSaved(e.currentTarget);
    renderAll();
    setTimeout(() => closeModal('settingsModal'), 800);
  });
  document.getElementById('reconfigFirebaseBtn').addEventListener('click', () => {
    closeModal('settingsModal');
    showSetup();
  });

  // Setup screen
  document.getElementById('saveConfigBtn').addEventListener('click', async () => {
    const apiKey    = document.getElementById('cfgApiKey').value.trim();
    const projectId = document.getElementById('cfgProjectId').value.trim();
    const appId     = document.getElementById('cfgAppId').value.trim();
    if (!apiKey || !projectId || !appId) { toast('Please fill all three fields'); return; }
    const config = { apiKey, projectId, appId, authDomain: `${projectId}.firebaseapp.com` };
    toast('Connecting…');
    const ok = await initFirebase(config);
    if (ok) {
      state.firebaseConfig = config;
      saveLocal();
      showApp();
      toast('Connected! Syncing across devices 🔄');
    } else {
      toast('Connection failed — check your config');
    }
  });

  document.getElementById('localModeBtn').addEventListener('click', () => {
    state.useFirebase = false;
    saveLocal();
    showApp();
  });

  // Close modals on backdrop click
  ['feedModal','mealModal','settingsModal'].forEach(id => {
    document.getElementById(id).addEventListener('click', (e) => {
      if (e.target === document.getElementById(id)) closeModal(id);
    });
  });
}

// ─── App flow ─────────────────────────────────────────────────────
function showSetup() {
  document.getElementById('setupScreen').classList.remove('hidden');
  document.getElementById('app').classList.add('hidden');
}

function showApp() {
  document.getElementById('setupScreen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  renderAll();
  startTimers();
}

async function boot() {
  loadLocal();
  wireEvents();
  initVoice();

  if (state.firebaseConfig) {
    toast('Reconnecting…');
    const ok = await initFirebase(state.firebaseConfig);
    if (!ok) toast('Offline — using saved data');
    showApp();
    return;
  }

  if (!state.useFirebase && state.entries.length === 0 && !state.activeNap && !state.activeNight) {
    showSetup();
  } else {
    showApp();
  }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

document.addEventListener('DOMContentLoaded', boot);
