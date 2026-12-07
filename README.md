<p align="center">
  <strong>⚡ FitPlan — Mobile Fitness Coach, Team Manager &amp; GPS Run Tracker</strong>
</p>

<p align="center">
  A cross-platform mobile app (Expo / React Native) with personalized weekly training plans, live workout tracking, a coach &amp; team management mode, GPS run tracking with per-km splits, an assistant chat, and profile rankings. Works offline, with all data stored on the device.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black" alt="React Native" />
  <img src="https://img.shields.io/badge/TypeScript-6.x-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Expo_Router-File--based-000020?logo=expo&logoColor=white" alt="Expo Router" />
  <img src="https://img.shields.io/badge/License-MIT-blue" alt="License" />
</p>

---

## ✨ Features

- **📅 Weekly Training Plan** — Day-by-day plan with gym work, sport-specific drills, jump/plyometrics, recovery, meals and supplements, adapted to your sport, level and equipment.
- **🏋️ Live Workout Player** — Track sets, adjust load (kg) and reps, use the rest countdown ring (`-15s`, `+15s`, skip), preview upcoming exercises and view a workout summary with duration, sets, volume and XP.
- **👟 Coach & Team Mode** — Register as a coach, select sport and team size, get an invite code (`FP-XXXX`), assign daily team workouts, mark attendance and rank athletes by combined score (completed workouts, attendance, OVR and streak). Athletes can join a team in read-only mode (including `DEMO`).
- **🏃 Running Mode & GPS Tracker** — Dedicated running plan and tracker with distance, moving time, pace, elevation gain, calories, per-km splits, run history, PRs and a **simulation mode** for indoor testing.
- **📋 Exercise Checklists** — Mark exercises as done per day and category; progress rings show weekly completion.
- **🏆 Profile & League** — Overall rating (OVR), attribute radar chart, league standings and optional read-only team ranking tab.
- **💬 Virtual Assistant Chat** — Chat screen with quick-reply suggestions about training, running, nutrition and recovery (predefined responses, no AI backend).
- **🏀 Multi-Sport Support & Guided Onboarding** — Step-by-step setup for athletes (name, body metrics, sports, improvement focus, level, availability, equipment, injuries, optional team code) and coaches.
- **🔒 Background Location Permissions** — Configured for foreground/background location on iOS and Android foreground service.
- **🌙 Dark UI** — Dark theme (`#0A1128` / `#C6F432` lime / `#FF6B5B` coral) with floating bottom tab navigation.

---

## 🏗️ Architecture

The app uses **Expo Router** (file-based routing) with a Stack navigator in `_layout.tsx`. The interactive FitPlan UI lives in a `'use dom'` component rendered inside `SafeAreaView` in `src/app/index.tsx`, with state persisted on-device via `localStorage` (with an in-memory fallback).

```
FitPlan/
├── app.json                               # Expo config (permissions, plugins, icons, splash)
├── package.json                           # Dependencies and scripts
├── tsconfig.json                          # TypeScript config
├── eslint.config.js                       # ESLint config (eslint-config-expo)
├── assets/
│   └── images/                            # App icon, adaptive icons, splash icon, favicon
├── docs/
│   ├── Relatorio_Primeira_Entrega.md      # Microservices architecture report (Markdown)
│   └── Relatorio_Primeira_Entrega.docx    # Microservices architecture report (Word)
└── src/
    ├── app/                               # Routes (Expo Router)
    │   ├── _layout.tsx                    # Root Stack layout + AnimatedSplashOverlay
    │   └── index.tsx                      # Entry screen rendering FitPlanMobile
    ├── components/
    │   ├── animated-icon.tsx              # Native splash overlay (hides native SplashScreen)
    │   ├── animated-icon.web.tsx          # Web stub for splash overlay
    │   └── fitplan-mobile.tsx             # Main FitPlan UI (athlete + coach modes)
    └── constants/
        ├── images.ts                      # Compressed card/banner photos
        └── logo.ts                        # FitPlan logo asset
```

---

## 🚀 Getting Started

### Prerequisites

- **[Node.js](https://nodejs.org/)** (LTS) and **npm**
- **[Expo Go](https://expo.dev/go)**, an Android/iOS emulator, or a [development build](https://docs.expo.dev/develop/development-builds/introduction/)

### Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Start the Expo dev server
npx expo start
```

Other scripts:

```bash
npm start        # Expo dev server
npm run android  # Android
npm run ios      # iOS
npm run web      # Web
```

> Background location plugins require a development build if you build natively:
> `npx expo run:android` / `npx expo run:ios`, or `eas build --profile development`.

### Lint & Typecheck

```bash
npx expo lint
npx tsc --noEmit
```

---

## 🧰 Tech Stack

| Layer       | Technology                                                  |
| ----------- | ----------------------------------------------------------- |
| Framework   | Expo SDK 58, React 19, React Native 0.88                    |
| Navigation  | Expo Router (typed routes)                                  |
| Language    | TypeScript, React Compiler enabled                          |
| UI Runtime  | Expo DOM (`'use dom'`) + `@expo/dom-webview`                |
| Storage     | On-device `localStorage` (with in-memory fallback)          |
| Location    | Browser Geolocation API + `expo-location` plugin permissions |
| Animations  | `react-native-reanimated`, `react-native-worklets`          |
| Splash/Img  | `expo-splash-screen`, `expo-image`, `expo-status-bar`       |
| Fonts       | Orbitron, Lexend, Sora (Google Fonts)                       |
| Tooling     | ESLint (`eslint-config-expo`), TypeScript                   |

---

## 🔐 Permissions

- **Location (when in use)** — to record the route and distance of your runs.
- **Background location (iOS)** / **Foreground service (Android)** — configured in `app.json` for run tracking with the screen locked.

---

## 📄 Documentation & License

- Architecture report: [`docs/Relatorio_Primeira_Entrega.md`](docs/Relatorio_Primeira_Entrega.md) / [`docs/Relatorio_Primeira_Entrega.docx`](docs/Relatorio_Primeira_Entrega.docx)
- Licensed under the [MIT License](LICENSE).
