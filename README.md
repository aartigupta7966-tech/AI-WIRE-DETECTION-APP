# ANUBIS AI — Underground Wire Detection System v5.0

## How to Run in VS Code

### Option 1: Live Server (Recommended)
1. Open VS Code
2. Install the **Live Server** extension (by Ritwick Dey)
3. Open this project folder in VS Code
4. Right-click `index.html` → click **"Open with Live Server"**
5. App opens automatically in your browser at `http://127.0.0.1:5500`

### Option 2: Open Directly
1. Just double-click `index.html` — opens in your default browser immediately
   (Some features like camera stream need a server, so Live Server is better)

## Project Structure
```
ANUBIS_Project/
├── index.html     ← Main app UI (open this)
├── styles.css     ← All styling & animations
├── app.js         ← All JavaScript logic
└── README.md      ← This file
```

## Tech Stack
- HTML5 + CSS3 + Vanilla JavaScript
- Chart.js 4.4.1 (loaded from CDN — needs internet first time)
- Canvas API for radar, oscilloscope, map, camera overlay
- Google Fonts: Orbitron + Outfit (loaded from CDN)

## Features
- 🤖 Robot telemetry dashboard
- 📷 Live camera feed (connect your ESP32-CAM / IP camera)
- 🗺️ Underground corridor map
- ⚡ EM field oscilloscope
- 🔔 Real-time alert system
- 📊 AI analytics & charts
- 🎮 Robot D-pad controls (WASD / Arrow keys)
- ⚙️ System health monitor

## Camera Setup
- Default IP: `http://10.10.162.217:4747/video`
- Change it in Settings tab or the camera URL input box
- Uses DroidCam / ESP32-CAM stream

## Controls
| Key | Action |
|-----|--------|
| W / ↑ | Forward |
| S / ↓ | Reverse |
| A / ← | Turn Left |
| D / → | Turn Right |
| Space | Emergency Stop |

> Enable Manual Mode toggle first to use keyboard controls
