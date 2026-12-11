This is an Expo/React Native mobile application (**FitPlan**). Prioritize mobile-first patterns, performance, cross-platform compatibility, and **Portuguese (PT-PT)** for all user-facing UI text.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json` (currently SDK 58).
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

This project uses **npm** (`package-lock.json` present). Use `bunx` instead of `npx` only if `bun.lock` is present.

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server (use -c to clear Metro cache)
npx expo lint               # lint (ESLint + React Compiler rules)
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Architecture, Navigation & UI (`'use dom'`)

- **Expo Router** handles root navigation in `src/app/`:
  - `src/app/_layout.tsx` sets up a headerless `Stack` navigator and renders `AnimatedSplashOverlay` (which calls `SplashScreen.hideAsync()` on native). Keep `src/components/animated-icon.tsx` and `src/components/animated-icon.web.tsx` in sync.
  - `src/app/index.tsx` renders the app inside `SafeAreaView` and passes the native `Alert` bridge (`confirmAction`) to the DOM component.
  - Keep non-route code (components, constants, helpers) outside `src/app/`.
- **Main UI (`src/components/fitplan-mobile.tsx`)**:
  - Built as an Expo DOM component (`'use dom'`) using HTML/CSS, inline SVG icons, and `localStorage` persistence (with an in-memory fallback).
  - Internal navigation (tabs, day detail, live workout player, GPS run tracker, onboarding, coach screens) is managed via React state inside `fitplan-mobile.tsx` rather than separate Expo Router screens.
  - Visual assets used inside the DOM component are stored in `src/constants/logo.ts` (`LOGO_FULL`) and `src/constants/images.ts` (`IMG_BASKET`, `IMG_GYM`, `IMG_ATHLETE`).
- **React Compiler (`experiments.reactCompiler: true` in `app.json`)**:
  - `npx expo lint` enforces `react-hooks/refs` and `react-hooks/purity`. Never read/write `ref.current` inside helper functions invoked from JSX handlers (use `useEffect` for scroll/timer side effects), and keep impure ID helpers (like `Date.now()`) outside component render scope.

## FitPlan Domain Rules

- **Two user roles (`role`):**
  - **Atleta:** guided onboarding, personalized weekly plan, live workout player (sets, load, reps, rest timer, summary), GPS run tracker (Running mode via Geolocation API + simulation), league rank + read-only team view, predefined assistant chat, and settings.
  - **Coach:** coach onboarding (name, team name, sport, team size for team sports), invite code (`FP-XXXX`, plus `DEMO` read-only sample team), daily workout assignment, attendance session logging, athlete roster management, and combined-score ranking (30% workouts, 30% attendance, 25% OVR, 15% streak).
- **Dynamic plan filtering:** For athletes, `Musculação` (and `Fortalecimento de pernas` in Running) only appear if strength/muscle gain was chosen (`Ganho de força` / `Ganhar força` / `Ganhar massa muscular`), and `Salto e pliometria` only appears if jump improvement was chosen (`Melhoria de salto` / `Melhorar o salto`). Keep `done` keyed by section name (`${s.n}-${j}`) and clamp `sec` to `D.length` so toggling options never breaks state. Coach mode keeps all sport sections available.
- **Persistence & Backend:** The app currently runs offline with on-device `localStorage` and simulated coach/assistant data. The planned microservices architecture (`api-gateway`, `auth-service`, `plan-service`, `run-service` with REST + GraphQL, `social-service`, RabbitMQ) is documented in `docs/Relatorio_Primeira_Entrega.md` and `docs/Relatorio_Primeira_Entrega.docx`.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run `npx eas-cli@latest <command>` in place of bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- `ios/` and `android/` directories are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins (such as `expo-location` permissions).
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
