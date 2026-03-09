# Baby Sleep & Feed Tracker — Setup Guide

## Quick Start (No Firebase — local only)

1. Open `index.html` in a browser (or host it — see below)
2. Tap **"Use Local Only"** on first launch
3. Start tracking!

> ⚠️ Local-only mode saves data to **this device only**. Both parents won't see each other's entries.

---

## Recommended: Firebase Sync (free, real-time, both parents)

### Step 1 — Create a Firebase project (2 min)

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → name it "Baby Tracker" → Continue
3. Disable Google Analytics (optional) → **Create project**

### Step 2 — Enable Firestore

1. In the left sidebar: **Build → Firestore Database**
2. Click **Create database**
3. Choose **Start in test mode** (fine for family use) → **Next** → **Enable**

### Step 3 — Get your config

1. Click the ⚙️ gear icon → **Project settings**
2. Scroll to **Your apps** → click `</>` (web)
3. Name it "Baby Tracker" → **Register app**
4. Copy the three values you need:
   - `apiKey`
   - `projectId`
   - `appId`

### Step 4 — Host the app (free options)

**Option A — Netlify (easiest, drag-and-drop)**
1. Go to [netlify.com](https://netlify.com) → sign up free
2. Drag this whole folder onto the Netlify dashboard
3. You get a URL like `https://amazing-baby-123.netlify.app`

**Option B — Firebase Hosting**
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # select your project, public dir = .
firebase deploy
```

**Option C — GitHub Pages**
1. Push this repo to GitHub
2. Settings → Pages → Deploy from branch (main)

### Step 5 — Connect

1. Open the app URL on your phone
2. Enter the three Firebase values
3. Tap **Connect & Start**
4. Share the same URL with your wife — you'll both see live updates!

### Step 6 — Add to Home Screen

**iPhone (Safari):**  Share → Add to Home Screen

**Android (Chrome):**  Menu (⋮) → Add to Home screen

---

## Voice Commands

Tap 🎤 and say:

| Say                          | Action            |
|------------------------------|-------------------|
| "Start nap" / "She's sleeping" | Start nap timer |
| "End nap" / "She woke up"    | End nap, log it   |
| "Bedtime"                    | Start night sleep |
| "Wake up" / "Morning"        | End night sleep   |
| "Log feed" / "Bottle"        | Log a feed        |
| "Breakfast" / "Lunch" / "Dinner" | Log meal      |

---

## Schedule

Built-in schedules:
- **9-10 Month** (from your REM Sleep Wise chart)
- **6-8 Month**

Change in ⚙️ Settings.
