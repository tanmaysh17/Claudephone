/* ═══════════════════════════════════════════════════════════════
   Baby Sleep & Feed Tracker
   - Works offline (localStorage)
   - Syncs in real-time via Firebase Firestore when configured
   - Voice commands via Web Speech API
═══════════════════════════════════════════════════════════════ */

'use strict';

// ─── Schedule definitions ────────────────────────────────────────
const SCHEDULES = {
  '9-10mo': [
    { time: '07:00', label: 'Wake',              type: 'wake'  },
    { time: '07:10', label: 'Feed',              type: 'feed'  },
    { time: '08:30', label: 'Breakfast',         type: 'meal'  },
    { time: '09:45', label: 'Nap',               type: 'nap',  end: '11:15' },
    { time: '11:25', label: 'Feed',              type: 'feed'  },
    { time: '12:45', label: 'Lunch',             type: 'meal'  },
    { time: '13:45', label: 'Top Off Feed',      type: 'feed'  },
    { time: '14:30', label: 'Nap',               type: 'nap',  end: '16:00' },
    { time: '16:10', label: 'Feed',              type: 'feed'  },
    { time: '17:30', label: 'Dinner',            type: 'meal'  },
    { time: '19:15', label: 'Feed / Bath / Book',type: 'feed'  },
    { time: '19:45', label: 'Bedtime',           type: 'night' },
  ],
  '6-8mo': [
    { time: '07:00', label: 'Wake',              type: 'wake'  },
    { time: '07:15', label: 'Feed',              type: 'feed'  },
    { time: '09:00', label: 'Nap',               type: 'nap',  end: '10:30' },
    { time: '10:30', label: 'Feed',              type: 'feed'  },
    { time: '12:30', label: 'Lunch',             type: 'meal'  },
    { time: '13:00', label: 'Nap',               type: 'nap',  end: '14:30' },
    { time: '14:30', label: 'Feed',              type: 'feed'  },
    { time: '17:00', label: 'Dinner',            type: 'meal'  },
    { time: '18:30', label: 'Feed / Bath',       type: 'feed'  },
    { time: '19:00', label: 'Bedtime',           type: 'night' },
  ],
};

// ─── State ───────────────────────────────────────────────────────
let state = {
  babyName:   'Baby',
  schedule:   '9-10mo',
  useFirebase: false,
  firebaseConfig: null,
  entries:    [],           // { id, type, startTs, endTs, note, oz, feedType, mealType }
  activeNap:  null,         // { id, startTs }
  activeNight: null,        // { id, startTs }
};

let db = null;             // Firestore instance
let unsubscribe = null;    // Firestore listener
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
    // Dynamically load Firebase SDKs
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
    const { getFirestore, collection, onSnapshot, addDoc, deleteDoc, doc, setDoc, getDoc }
      = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');

    const app = initializeApp(config);
    db = getFirestore(app);

    // Store references for later use
    window._fb = { collection, onSnapshot, addDoc, deleteDoc, doc, setDoc, getDoc };

    // Listen to entries collection
    const entriesRef = collection(db, 'entries');
    if (unsubscribe) unsubscribe();
    unsubscribe = onSnapshot(entriesRef, (snap) => {
      state.entries = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      saveLocal();
      renderAll();
    });

    // Listen to meta (active nap/night, settings)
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
  const { setDoc } = window._fb;
  await setDoc(window._fb.metaRef, {
    activeNap:   state.activeNap   || null,
    activeNight: state.activeNight || null,
    babyName:    state.babyName,
    schedule:    state.schedule,
  });
}

async function fbAddEntry(entry) {
  if (!db || !window._fb) return;
  const { collection, addDoc } = window._fb;
  const ref = collection(db, 'entries');
  const docRef = await addDoc(ref, entry);
  entry.id = docRef.id;
}

async function fbDeleteEntry(id) {
  if (!db || !window._fb) return;
  const { doc, deleteDoc } = window._fb;
  await deleteDoc(doc(db, 'entries', id));
}

// ─── Entry CRUD ───────────────────────────────────────────────────
async function addEntry(entry) {
  entry.id = uid();
  entry.createdAt = Date.now();
  if (state.useFirebase) {
    await fbAddEntry(entry);
    // onSnapshot will update state.entries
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
  toast(`Nap logged: ${fmtDuration(entry.endTs - entry.startTs)}`);
}

async function startNight() {
  if (state.activeNight) return;
  state.activeNight = { id: uid(), startTs: Date.now() };
  saveLocal();
  if (state.useFirebase) await fbSaveMeta();
  renderAll();
  toast('Bedtime started 🌙');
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
  toast(`Night sleep logged: ${fmtDuration(entry.endTs - entry.startTs)}`);
}

// ─── Render ───────────────────────────────────────────────────────
function renderAll() {
  renderHeader();
  renderScheduleStrip();
  renderActiveCards();
  renderHistory();
  renderStats();
}

function renderHeader() {
  document.getElementById('babyNameDisplay').textContent = state.babyName;
}

function renderScheduleStrip() {
  const sched = SCHEDULES[state.schedule] || SCHEDULES['9-10mo'];
  const nowMin = (() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  })();

  const container = document.getElementById('scheduleItems');
  container.innerHTML = '';

  let nextFound = false;
  sched.forEach(item => {
    const [h, m] = item.time.split(':').map(Number);
    const itemMin = h * 60 + m;
    const isDone = itemMin < nowMin;
    const isNext = !nextFound && !isDone;
    if (isNext) nextFound = true;

    const el = document.createElement('div');
    el.className = 'strip-item' + (isNext ? ' next' : '') + (isDone ? ' done' : '');

    // Format time to 12h
    const ampm = h >= 12 ? 'p' : 'a';
    const h12 = h % 12 || 12;
    const timeStr = `${h12}:${String(m).padStart(2,'0')}${ampm}`;

    el.innerHTML = `<span class="strip-time">${timeStr}</span><span class="strip-name">${item.label}</span>`;
    container.appendChild(el);
  });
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
    document.getElementById('napSince').textContent = `Started ${fmtTime(state.activeNap.startTs)}`;
  } else {
    napCard.classList.add('hidden');
    napBtn.classList.remove('active');
    document.getElementById('napBtnLabel').textContent = 'Start Nap';
  }

  if (state.activeNight) {
    nightCard.classList.remove('hidden');
    nightBtn.classList.add('active');
    document.getElementById('nightBtnLabel').textContent = 'Wake Up';
    document.getElementById('nightSince').textContent = `Started ${fmtTime(state.activeNight.startTs)}`;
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
    list.innerHTML = '<div class="empty-state">No entries for this day</div>';
    return;
  }

  list.innerHTML = '';
  dayEntries.forEach(entry => {
    const el = document.createElement('div');
    el.className = 'history-item';

    const dotClass = entry.type === 'nap' ? 'dot-nap'
                   : entry.type === 'night' ? 'dot-night'
                   : entry.type === 'feed' ? 'dot-feed' : 'dot-meal';

    const typeLabel = {
      nap: 'Nap', night: 'Night Sleep', feed: 'Feed',
      breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner',
      topoff: 'Top Off Feed', snack: 'Snack',
    }[entry.type] || entry.type;

    let meta = '';
    if (entry.endTs) meta = fmtDuration(entry.endTs - entry.startTs);
    if (entry.oz)    meta += (meta ? ' · ' : '') + `${entry.oz}oz`;
    if (entry.feedType) meta += (meta ? ' · ' : '') + entry.feedType;
    if (entry.note)  meta += (meta ? ' · ' : '') + entry.note;

    el.innerHTML = `
      <div class="dot ${dotClass}"></div>
      <div class="hi-main">
        <div class="hi-type">${typeLabel}</div>
        ${meta ? `<div class="hi-meta">${meta}</div>` : ''}
      </div>
      <div class="hi-time">${fmtTime(entry.startTs)}</div>
      <button class="hi-delete" data-id="${entry.id}" title="Delete">×</button>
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
  const feeds  = todayEntries.filter(e => e.type === 'feed');
  const meals  = todayEntries.filter(e => ['breakfast','lunch','dinner','topoff','snack'].includes(e.type));

  const napTotal   = naps.reduce((s, e) => s + (e.endTs ? e.endTs - e.startTs : 0), 0);
  const nightTotal = nights.reduce((s, e) => s + (e.endTs ? e.endTs - e.startTs : 0), 0);
  const totalOz    = feeds.reduce((s, e) => s + (parseFloat(e.oz) || 0), 0);

  // Last 7 days nap total
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0,10);
    const dayNaps = state.entries.filter(e => e.type === 'nap' && dateStr(e.startTs) === ds);
    const ms = dayNaps.reduce((s, e) => s + (e.endTs ? e.endTs - e.startTs : 0), 0);
    week.push(Math.round(ms / 60000));
  }
  const avgNapMin = week.length ? Math.round(week.reduce((a,b)=>a+b,0) / week.filter(Boolean).length) || 0 : 0;

  grid.innerHTML = `
    <div class="stat-row">
      <div class="stat-card">
        <div class="stat-title">Naps Today</div>
        <div class="stat-value">${naps.length}</div>
        <div class="stat-sub">${fmtDuration(napTotal) || '—'} total</div>
      </div>
      <div class="stat-card">
        <div class="stat-title">Feeds Today</div>
        <div class="stat-value">${feeds.length}</div>
        <div class="stat-sub">${totalOz > 0 ? totalOz + ' oz total' : meals.length + ' meals'}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-title">Night Sleep</div>
      <div class="stat-value">${fmtDuration(nightTotal) || '—'}</div>
      <div class="stat-sub">Last night</div>
    </div>
    <div class="stat-card">
      <div class="stat-title">Avg Nap (7 days)</div>
      <div class="stat-value">${avgNapMin ? fmtDuration(avgNapMin * 60000) : '—'}</div>
      <div class="stat-sub">Per nap session</div>
    </div>
    <div class="stat-card">
      <div class="stat-title">Next on Schedule</div>
      <div class="stat-value" style="font-size:16px">${getNextScheduleItem()}</div>
    </div>
  `;
}

function getNextScheduleItem() {
  const sched = SCHEDULES[state.schedule] || SCHEDULES['9-10mo'];
  const d = new Date();
  const nowMin = d.getHours() * 60 + d.getMinutes();
  const next = sched.find(item => {
    const [h, m] = item.time.split(':').map(Number);
    return h * 60 + m > nowMin;
  });
  if (!next) return 'All done for today!';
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
    // Live clock
    const now = new Date();
    document.getElementById('liveClock').textContent = now.toLocaleTimeString('en-US', {
      hour: 'numeric', minute: '2-digit', hour12: true,
    });

    // Nap timer
    if (state.activeNap) {
      document.getElementById('napTimer').textContent = elapsedStr(state.activeNap.startTs);
    }
    // Night timer
    if (state.activeNight) {
      document.getElementById('nightTimer').textContent = elapsedStr(state.activeNight.startTs);
    }

    // Refresh schedule strip every minute
    if (now.getSeconds() === 0) renderScheduleStrip();
  }, 1000);
}

// ─── Voice Commands ───────────────────────────────────────────────
let recognition = null;

function initVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    document.getElementById('voiceBtn').style.opacity = '0.4';
    document.getElementById('voiceBtn').title = 'Voice not supported in this browser';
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
  recognition.onend = () => {
    hideBanner();
  };
  recognition.onerror = (e) => {
    hideBanner();
    if (e.error !== 'no-speech') toast('Voice error: ' + e.error);
  };
}

function handleVoiceCommand(text) {
  document.getElementById('voiceText').textContent = `"${text}"`;

  // Nap
  if (/start\s*nap|nap\s*start|she.s\s*sleeping|fell\s*asleep|going\s*down/i.test(text)) {
    endBanner(); startNap(); return;
  }
  if (/end\s*nap|nap\s*(over|done|ended|finished)|woke\s*up\s*from\s*nap|she.s\s*up/i.test(text)) {
    endBanner(); endNap(); return;
  }

  // Night
  if (/bedtime|bed\s*time|going\s*to\s*bed|night\s*sleep|start\s*night/i.test(text)) {
    endBanner(); startNight(); return;
  }
  if (/wake\s*up|woke\s*up|morning|she.s\s*awake|night\s*(over|done)/i.test(text)) {
    endBanner(); endNight(); return;
  }

  // Feed
  if (/log\s*feed|had\s*a\s*feed|bottle|feeding|feed/i.test(text)) {
    endBanner();
    addEntry({ type: 'feed', startTs: Date.now(), note: text });
    toast('Feed logged 🍼');
    return;
  }

  // Meals
  if (/breakfast/i.test(text)) { endBanner(); addEntry({ type: 'breakfast', startTs: Date.now() }); toast('Breakfast logged 🥣'); return; }
  if (/lunch/i.test(text))     { endBanner(); addEntry({ type: 'lunch',     startTs: Date.now() }); toast('Lunch logged 🍽'); return; }
  if (/dinner/i.test(text))    { endBanner(); addEntry({ type: 'dinner',    startTs: Date.now() }); toast('Dinner logged 🍽'); return; }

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
  }, 2500);
}

// ─── Modal helpers ────────────────────────────────────────────────
function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

// ─── Event wiring ─────────────────────────────────────────────────
function wireEvents() {

  // ── Nap toggle ──
  document.getElementById('napToggleBtn').addEventListener('click', () => {
    if (state.activeNap) endNap(); else startNap();
  });
  document.getElementById('endNapBtn').addEventListener('click', endNap);

  // ── Night toggle ──
  document.getElementById('nightToggleBtn').addEventListener('click', () => {
    if (state.activeNight) endNight(); else startNight();
  });
  document.getElementById('endNightBtn').addEventListener('click', endNight);

  // ── Feed modal ──
  document.getElementById('feedBtn').addEventListener('click', () => {
    document.getElementById('feedTime').value = nowHHMM();
    openModal('feedModal');
  });
  document.getElementById('feedCancelBtn').addEventListener('click', () => closeModal('feedModal'));
  document.getElementById('feedSaveBtn').addEventListener('click', async () => {
    const oz       = parseFloat(document.getElementById('feedOz').value) || 0;
    const feedType = document.getElementById('feedType').value;
    const timeVal  = document.getElementById('feedTime').value;
    const [h, m]   = timeVal.split(':').map(Number);
    const ts = new Date(); ts.setHours(h, m, 0, 0);
    await addEntry({ type: 'feed', startTs: ts.getTime(), oz, feedType });
    closeModal('feedModal');
    toast('Feed logged 🍼');
  });

  // ── Meal modal ──
  document.getElementById('mealBtn').addEventListener('click', () => {
    document.getElementById('mealTime').value = nowHHMM();
    openModal('mealModal');
  });
  document.getElementById('mealCancelBtn').addEventListener('click', () => closeModal('mealModal'));
  document.getElementById('mealSaveBtn').addEventListener('click', async () => {
    const mealType = document.getElementById('mealType').value;
    const note     = document.getElementById('mealNote').value;
    const timeVal  = document.getElementById('mealTime').value;
    const [h, m]   = timeVal.split(':').map(Number);
    const ts = new Date(); ts.setHours(h, m, 0, 0);
    await addEntry({ type: mealType, startTs: ts.getTime(), note });
    closeModal('mealModal');
    toast('Meal logged 🥣');
  });

  // ── Manual entry ──
  const manualType = document.getElementById('manualType');
  const endTimeField = document.getElementById('endTimeField');
  manualType.addEventListener('change', () => {
    const needsEnd = ['nap','night'].includes(manualType.value);
    endTimeField.style.display = needsEnd ? '' : 'none';
  });
  manualType.dispatchEvent(new Event('change'));

  document.getElementById('manualSaveBtn').addEventListener('click', async () => {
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
      if (endTs <= startTs) endTs.setDate(endTs.getDate() + 1); // overnight
      entry.endTs = endTs.getTime();
    }

    await addEntry(entry);
    document.getElementById('manualStart').value = '';
    document.getElementById('manualEnd').value   = '';
    document.getElementById('manualNote').value  = '';
    toast('Entry added');
  });

  // ── Tabs ──
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('tab' + tab.dataset.tab.charAt(0).toUpperCase() + tab.dataset.tab.slice(1)).classList.add('active');
    });
  });

  // ── History navigation ──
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

  // ── Voice ──
  document.getElementById('voiceBtn').addEventListener('click', () => {
    if (!recognition) { toast('Voice not supported'); return; }
    showBanner('Listening…');
    recognition.start();
  });

  // ── Settings modal ──
  document.getElementById('settingsBtn').addEventListener('click', () => {
    document.getElementById('settingName').value     = state.babyName;
    document.getElementById('settingSchedule').value = state.schedule;
    openModal('settingsModal');
  });
  document.getElementById('settingsCancelBtn').addEventListener('click', () => closeModal('settingsModal'));
  document.getElementById('settingsSaveBtn').addEventListener('click', async () => {
    state.babyName = document.getElementById('settingName').value.trim() || 'Baby';
    state.schedule = document.getElementById('settingSchedule').value;
    saveLocal();
    if (state.useFirebase) await fbSaveMeta();
    closeModal('settingsModal');
    renderAll();
    toast('Settings saved');
  });
  document.getElementById('reconfigFirebaseBtn').addEventListener('click', () => {
    closeModal('settingsModal');
    showSetup();
  });

  // ── Setup screen ──
  document.getElementById('saveConfigBtn').addEventListener('click', async () => {
    const apiKey    = document.getElementById('cfgApiKey').value.trim();
    const projectId = document.getElementById('cfgProjectId').value.trim();
    const appId     = document.getElementById('cfgAppId').value.trim();
    if (!apiKey || !projectId || !appId) { toast('Please fill all fields'); return; }
    const config = { apiKey, projectId, appId, authDomain: `${projectId}.firebaseapp.com` };
    toast('Connecting…');
    const ok = await initFirebase(config);
    if (ok) {
      state.firebaseConfig = config;
      saveLocal();
      showApp();
      toast('Connected & syncing! 🔄');
    } else {
      toast('Connection failed — check config');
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

  // If we have a saved Firebase config, auto-connect
  if (state.firebaseConfig) {
    toast('Reconnecting…');
    const ok = await initFirebase(state.firebaseConfig);
    if (!ok) toast('Offline — using local data');
    showApp();
    return;
  }

  // If no firebase config and no entries yet, show setup
  if (!state.useFirebase && state.entries.length === 0) {
    showSetup();
  } else {
    showApp();
  }
}

// ─── Service Worker registration ──────────────────────────────────
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

document.addEventListener('DOMContentLoaded', boot);
