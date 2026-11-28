# Responsive UI & UX Overhaul Changelog (`femora.`)

Phased responsive architecture, accessibility, performance, and multi-viewport overhaul across `pcos-frontend/`, keeping visual theme tokens, brand copy, API endpoints, PDF generation, and `pcos-backend/` unchanged.

---

## Commit History

1. **`ui(responsive): phase 1 – foundation`**
   - Self-hosted variable font `@fontsource-variable/plus-jakarta-sans` (`latin`, `latin-ext`, `vietnamese`), preloaded the Latin subset via `preloadLatinVariableFont` in `pcos-frontend/vite.config.js`, and added calibrated `'Plus Jakarta Sans Fallback'` `@font-face` metrics (`size-adjust: 92.03%`, `ascent-override: 96.71%`, `descent-override: 23.91%`, `line-gap-override: 0%`) in `pcos-frontend/src/index.css`.
   - Generated local PNG/WebP icon assets (`public/favicon-32.png`, `public/favicon-48.png`, `public/apple-touch-icon.png`, `public/logo-96.webp`, `public/logo-144.webp`) while keeping `public/logo.jpg` intact for `pdfReportGenerator.js`.
   - Updated `index.html` (`viewport-fit=cover`, `theme-color`, `color-scheme`, icon links, `.min-h-app`), `tailwind.config.js` (`hoverOnlyWhenSupported: true`, font stack, `slideInLeft`), and `src/index.css` (CSS custom properties, `overflow-x: clip`, `text-wrap: balance/pretty`, `touch-action: manipulation`, safe-area helpers `.pt-safe`/`.pb-safe`/`.pb-shell`/`.scroll-gutter`, `@media (prefers-reduced-motion: reduce)`, `@media print` `@page A4`).
   - Added shared hooks and layout primitives: `useMediaQuery`, `useDialogA11y`, `useScrollTop`, `useKeyboardOpen`, `Logo`, `PageContainer`, and `Footer`.

2. **`ui(responsive): phase 2 – design system migration`**
   - Added `.femora-btn*`, `.femora-chip`, `.femora-input`, `.femora-select`, `.femora-textarea`, `.femora-label`, `.femora-error` (`16px` base mobile input font-size, `44px` minimum touch target height), and custom `input[type="range"]` `28px` thumb + `touch-action: pan-y` styling.
   - Migrated form controls, buttons, checkbox labels (`min-h-[44px]`), sliders, `inputMode`/`autoComplete`/`enterKeyHint` hints, `Loader2` + `aria-busy` non-shifting buttons, and `aria-invalid`/`aria-describedby` wiring across `QuickLogModal`, public pages, auth pages, and all 9 app pages.
   - Removed legacy patterns (`font-black`, `text-[8|9|10]px`, `active:scale-95`, `min-h-[36|40]px`, `min-w-[36|40]px`, `focus:outline-none`, `overflow-x-hidden`).

3. **`ui(responsive): phase 3 – app shell`**
   - Updated `App.jsx`, `AppHeader.jsx`, `MobileDrawer.jsx`, `MobileBottomNav.jsx`, `Sidebar.jsx`, and `Toast.jsx`.
   - Fixed the 768–1023px tablet navigation dead zone (`MobileBottomNav` changed to `lg:hidden`), prevented `<sm` header title truncation (`Dashboard` visible at `320px`), added bounded full-width mobile notification popover (`z-[55]`) with `Escape` focus restore, kept `MobileDrawer` mounted with `inert` + swipe-to-close + focus trapping + resize auto-close at `1024px`, added keyboard-open `.bottom-nav` hide rules, added `useScrollTop` on desktop inner scroller, and elevated `Toast` to `z-[70]` with pause-on-hover/focus.

4. **`ui(responsive): phase 4 – public shell and auth`**
   - Refined `Navbar.jsx` (safe-area height, `<360px` tagline collapse, smooth `grid-rows-[0fr/1fr]` mobile drawer menu with `inert` and `Escape` restore), `LandingPage.jsx` (`min-[420px]:grid-cols-2`, responsive sample calendar sizing, balanced heading wrap), `AboutPage.jsx`, `ContactPage.jsx` (`Footer` added), and compact above-the-fold `<lg` headers on `LoginPage.jsx` and `SignupPage.jsx` with `420px+` 3-column biometrics.

5. **`ui(responsive): phase 5 – overlays and sticky actions`**
   - Added `Sheet.jsx` (bottom-sheet on mobile, centered modal on `sm+`, single internal scroll area, swipe-down-to-close handle, `useDialogA11y`) and `StickyActionBar.jsx` (`card` and `page` variants pinned above `.bottom-nav` on `<1280px`, static at `xl:` and when `data-kbd="1"`).
   - Refactored `QuickLogModal.jsx` onto `<Sheet>` and wrapped primary form submit rows across `CycleTrackerPage`, `SymptomTrackerPage`, `LifestyleTrackerPage`, `RiskAssessmentPage`, `ProfilePage`, and `ContactPage`.

6. **`ui(responsive): phase 6 – app pages`**
   - Standardized all 9 app pages on `PageContainer` and `xl:` (`1280px`) grid split breakpoints alongside the `256px` sidebar, added `min-w-0` shrink guards, upgraded `CycleTrackerPage` calendar day cells & legend + log-form scroll/focus, converted `SymptomTrackerPage` and `PersonalizedPathPage` category/section tab bars into horizontal snap scrollers with roving `tabIndex` + arrow-key navigation + `tabpanel` ARIA wiring, adapted `AnalyticsPage` Chart.js legends/ticks dynamically via `useMediaQuery` with `role="img"` and screen-reader data tables, improved `RiskAssessmentPage` mobile scroll-to-result focus, and updated `ReportsPage` and `ProfilePage` action grids and text truncation.

7. **`ui(responsive): phase 7 – cls and measured skeletons`**
   - Implemented `src/components/PageSkeleton.jsx` (`F-37, F-38, F-40, F-42`) using Chromium-measured container dimensions across `375px`, `768px`, and `1280px` viewports for all 9 app routes.
   - Wired `<PageSkeleton variant={currentRoute} />` into `App.jsx`'s `React.lazy` `<Suspense>` fallback and replaced per-page `animate-pulse` blocks across all 9 app pages so Suspense and data-loading states match final layout geometry without layout shift.

8. **`ui(responsive): phase 8 – hash history routing`**
   - Added hash routing (`#/<route>`) in `App.jsx` with `parse` on initial mount, `history.pushState` on navigation, `popstate`/`hashchange` listeners, `history.replaceState` on auth guards/login/logout/401 redirects (avoiding Back loops), and reload persistence for deep-linked authenticated routes.

9. **`ui(responsive): phase 9 – qa and changelog`**
   - Fixed three issues uncovered during Playwright QA:
     - `AnalyticsPage.jsx`: Wrapped all 3 `<table>` screen-reader fallbacks inside `<div className="sr-only">` so `display: table` no longer expands min-content width at `320px`.
     - `MobileDrawer.jsx`: Moved `inert` sync to `useLayoutEffect` and removed open-phase `transition-[visibility]` delay so initial `requestAnimationFrame` focus moves cleanly onto `"Close navigation menu"`.
     - `SymptomTrackerPage.jsx` & `SignupPage.jsx`: Enlarged recent-history item buttons (`min-h-[44px] py-1`) and inline `"Log In"` switch button (`min-w-[44px] px-1.5`) to meet `44×44px` minimum touch targets.

---

## Finding Coverage (`F-01` – `F-45`)

| ID | Summary | Files Touched | Verification |
|---|---|---|---|
| **F-01** | `viewport-fit=cover` safe areas | `index.html`, `src/index.css` | Inspected `<meta viewport>` and safe-area utility variables (`--safe-top/bottom/left/right`) in build output |
| **F-02** | Replace `100vh` with `100dvh` (`min-h-app`/`h-app`) | `src/index.css`, `index.html`, `App.jsx`, `Sidebar.jsx`, `MobileDrawer.jsx`, `Sheet.jsx`, auth/public pages | Grep + Playwright across portrait `390×844` and landscape `844×390` |
| **F-03** | Auth `calc(100dvh - var(--nav-h) - var(--safe-top))` height match | `LoginPage.jsx`, `SignupPage.jsx` | Playwright `login`/`signup` at `390×844` & `844×390`, `overflow: false` |
| **F-04** | Safe bottom clearance (`pb-shell` = `--bottom-offset + 1.5rem`) | `src/index.css`, `App.jsx` | Playwright inspection across all 9 app pages |
| **F-05** | `theme-color`, `color-scheme`, PNG/Apple-touch icons | `index.html`, `public/{favicon-32,favicon-48,apple-touch-icon}.png` | Built and verified assets in `dist/` |
| **F-06** | Desktop inner scroller scroll-to-top + focus `#main-content` | `src/hooks/useScrollTop.js`, `App.jsx` | Playwright `desktop_scroll_top`: `scrollTop === 0`, `activeElementId === 'main-content'` |
| **F-07** | Bounded notification popover (`fixed inset-x-3` `<sm`, `sm:w-80`) | `AppHeader.jsx` | Playwright `header_320`: popover box `left: 12..right: 308` at `320px` |
| **F-08** | Uncluttered `<sm` header (hide logo `<sm`, move avatar to drawer `<sm`) | `AppHeader.jsx`, `MobileDrawer.jsx` | Playwright `header_320`: full `"Dashboard"` title rendered untruncated |
| **F-09** | Fix `768–1023px` bottom nav dead zone + Toast bottom offset | `MobileBottomNav.jsx`, `Toast.jsx`, `App.jsx` | Playwright: bottom nav `block` at `768px`, `none` at `1024px` |
| **F-10** | Always-mounted `MobileDrawer` (slide, swipe, trap, restore, inert, auto-close) | `MobileDrawer.jsx`, `src/hooks/useDialogA11y.js` | Playwright: initial focus inside drawer, `Esc` focus restore, auto-close at `1024px` |
| **F-11** | Public `Navbar` CTA visible (`min-[400px]`), `Esc`/outside/resize close | `Navbar.jsx` | Playwright across `320–1920px` public routes |
| **F-12** | Remove blanket `overflow-x: hidden`; use `overflow-x: clip` & fix sources | `src/index.css`, `App.jsx`, `AnalyticsPage.jsx` | Code audit (`overflow-x-hidden => 0`) + 168 Playwright overflow checks (`scrollW === clientW`) |
| **F-13** | Hash history sync (`#/<route>`) + Back/Forward + auth `replaceState` | `App.jsx` | `test_hash_history.py` passed Back/Forward, reload persistence, logout redirect guard |
| **F-14** | `aria-expanded` & `aria-controls` on hamburger & "More" trigger | `AppHeader.jsx`, `MobileBottomNav.jsx`, `MobileDrawer.jsx` | Playwright: `ariaExpanded === "true"` when drawer open |
| **F-15** | Compact landscape `844×390` header/bottom nav & auth alignment | `src/index.css`, `LoginPage.jsx`, `SignupPage.jsx` | Playwright `844×390` landscape checks across all 14 routes (`overflow: false`) |
| **F-16** | Hide fixed bottom nav & un-sticky bars when mobile keyboard opens | `src/hooks/useKeyboardOpen.js`, `src/index.css`, `MobileBottomNav.jsx` | Playwright `keyboard_open_css`: `pointer-events: none`, `.sticky-actions` `position: static` |
| **F-17** | Elevate Toast (`z-[70]`) above Sheet/QuickLog/Drawer (`z-50`/`z-60`) | `Toast.jsx`, `Sheet.jsx`, `MobileDrawer.jsx` | Playwright `quick_log_and_toast`: Toast `zIndex: "70"` visible on submission |
| **F-18** | Persistent Toast live regions (`role="status"` / `role="alert"`) + hover/focus pause | `Toast.jsx`, `App.jsx` | Inspected persistent DOM live regions & timer pause wiring |
| **F-19** | `<Sheet>` modal with single internal scroll, sticky footer, focus trap, swipe-down | `Sheet.jsx`, `QuickLogModal.jsx`, `src/hooks/useDialogA11y.js` | Playwright `quick_log_and_toast`: `focusInside: true`, screenshot inspected |
| **F-20** | `16px` mobile input font size (`sm:text-sm`) to prevent iOS focus-zoom | `src/index.css` (`.femora-input/.femora-select/.femora-textarea`) | Form migration across all modals and pages |
| **F-21** | Unified accessible `.femora-input/.femora-select/.femora-textarea` focus rings | `src/index.css`, all form pages | Code audit (`focus:outline-none => 0`) |
| **F-22** | Enforce text legibility floor (remove `text-[8|9|10]px`) | `CycleTrackerPage.jsx` & all pages | Code audit (`text-[8\|9\|10] => 0`) |
| **F-23** | Accessible 28px slider thumb & `touch-action: pan-y` | `src/index.css`, `SymptomTrackerPage.jsx`, `LifestyleTrackerPage.jsx`, `QuickLogModal.jsx` | Computed slider CSS & `symptoms_390.png` inspection |
| **F-24** | `inputMode`, `autoComplete`, `enterKeyHint`, and `44px` date inputs | `src/index.css`, all forms | Verified `0` touch target warnings at `390×844` |
| **F-25** | Raise secondary icons/chips/retry/delete controls to `>= 44×44px` | `src/index.css` (`.femora-chip`, `.femora-btn-*`), `SignupPage.jsx`, `SymptomTrackerPage.jsx` | Playwright `TOUCH_TARGET_JS`: `0` warnings across all 14 routes at `390×844` |
| **F-26** | Disable sticky touch hover via `future: { hoverOnlyWhenSupported: true }` | `tailwind.config.js` | Build verified with `tailwind.config.js` |
| **F-27** | Standardize shared `.femora-btn-*` system, remove `active:scale-95` | `src/index.css`, all components & pages | Code audit (`active:scale-95 => 0`) |
| **F-28** | Shift sidebar-adjacent dense grids from `lg:` to `xl:` (`1280px`) | All 9 app pages | Zero `lg:` layout classes remaining across `src/pages/*` app modules |
| **F-29** | Increase calendar cell tap size on `320–375px` (`p-3 sm:p-6`, `gap-1`) | `CycleTrackerPage.jsx` | Playwright `cycle_390.png` & `320×568` overflow check |
| **F-30** | Compact `<lg` teal header on `LoginPage`/`SignupPage` + mobile demo placement | `LoginPage.jsx`, `SignupPage.jsx` | Playwright `login_390.png` shows form above the fold |
| **F-31** | Add `min-w-0` / `truncate` / `break-words` guards across flex/grid children | All public, auth, shell, and app pages | Playwright overflow check across all 12 viewports (`overflow: false`) |
| **F-32** | Clean `grid-cols-2 sm:flex` action bar in `ReportsPage` | `ReportsPage.jsx` | Playwright `reports_390.png` action button alignment |
| **F-33** | Unlock `@media print` height/overflow (`print:h-auto`, `@page A4`) | `src/index.css`, `App.jsx` | Playwright `print_media`: `aside/header: none`, `shellDisplay: block` (`1906.75px`) |
| **F-34** | Shared `<Footer />` component replacing duplicated footers | `Footer.jsx`, `LandingPage.jsx`, `AboutPage.jsx`, `ContactPage.jsx` | Inspected in `landing_390.png` & `vite build` |
| **F-35** | Balanced hero heading (`text-balance`, removed hard `<br />`) | `LandingPage.jsx` | Visual inspection in `landing_390.png` |
| **F-36** | Auto-scroll/focus Cycle day inspector / form & Risk result below `xl:` | `CycleTrackerPage.jsx`, `RiskAssessmentPage.jsx` | Verified click/submit focus refs cleanly |
| **F-37** | Unified `<PageContainer>` wrapper across Suspense, skeletons, and pages | `PageContainer.jsx`, `PageSkeleton.jsx`, `App.jsx`, all 9 app pages | Cold CLS `0` across all 14 routes |
| **F-38** | Measured `<PageSkeleton>` variants (`dashboard`..`profile`) at 375/768/1280px | `PageSkeleton.jsx`, all 9 app pages | Measured `heights_p6.json`; cold reload CLS `0` across all 9 app routes |
| **F-39** | Drop Inter; self-host preloaded variable Plus Jakarta Sans + fallback metrics | `vite.config.js`, `index.html`, `src/main.jsx`, `src/index.css`, `package.json` | `document.fonts.check('16px "Plus Jakarta Sans Variable"') === true` |
| **F-40** | Prevent async banners pushing forms down (relocate below `StickyActionBar` / reserve) | `SymptomTrackerPage.jsx`, `LoginPage.jsx`, `SignupPage.jsx` | Cold & interaction CLS checks (`0` CLS) |
| **F-41** | Preserve label + `Loader2` + `aria-busy` during loading instead of text swap | All async submit buttons (`Reports`, `Risk`, `Profile`, `Cycle`, `Symptom`, `Lifestyle`, `Auth`, `QuickLog`) | Verified width-stable loading buttons in build & source |
| **F-42** | Add `scrollbar-gutter: stable` (`.scroll-gutter`) on desktop scroller | `src/index.css`, `App.jsx` | Desktop scroll container verified cleanly |
| **F-43** | Shared `<Logo />` with WebP `96`/`144` assets + explicit `width`/`height`/`decoding`/`loading` | `Logo.jsx`, `public/logo-{96,144}.webp`, `ReportsPage.jsx` | Verified `reports_390` LCP `384 ms` & CLS `0` |
| **F-44** | Responsive Chart.js options via `useMediaQuery`, `intersect: false`, & `sr-only` tables | `AnalyticsPage.jsx` | `analytics_1280.png`, `sr-only` tables wrapped in `<div className="sr-only">` (`scrollW === 320`) |
| **F-45** | Global `@media (prefers-reduced-motion: reduce)` animation/transition clamp | `src/index.css` | Playwright `reduced_motion_duration`: `1e-05s` |

---

## Bundle & Performance Comparison

### Production Build (`vite build`)

| Asset | Baseline (`pre-Phase 1`) | Final (`Phase 9`) | Delta |
|---|---:|---:|---:|
| `dist/index.html` | `1.04 kB` (`0.57 kB` gzip) | `1.20 kB` (`0.60 kB` gzip) | `+0.16 kB` (`+0.03 kB` gzip) |
| Main CSS (`index-*.css`) | `52.97 kB` (`9.47 kB` gzip) | `77.59 kB` (`15.49 kB` gzip) | `+24.62 kB` (`+6.02 kB` gzip) |
| Main JS (`index-*.js`) | `274.70 kB` (`74.16 kB` gzip) | `291.01 kB` (`79.58 kB` gzip) | `+16.31 kB` (`+5.42 kB` gzip) |
| Self-hosted Font (`latin` woff2) | External CDN (blocked offline) | `27.35 kB` (local preloaded) | Self-hosted zero-FOIT |

Lazy route chunks in final build: `AnalyticsPage` `183.00 kB`, `CycleTrackerPage` `28.67 kB`, `PersonalizedPathPage` `23.35 kB`, `ReportsPage` `19.36 kB`, `LifestyleTrackerPage` `18.75 kB`, `SymptomTrackerPage` `14.50 kB`, `RiskAssessmentPage` `14.14 kB`, `ProfilePage` `13.42 kB`, `pdfReportGenerator` `442.24 kB`.

### Web Vitals & Font Metrics (`390×844` cold reload per route, `vite preview` + FastAPI)

| Route | Cold CLS | FCP (ms) | LCP (ms) |
|---|---:|---:|---:|
| `landing` | `0` | `0` | `0` |
| `about` | `0` | `340` | `340` |
| `contact` | `0` | `168` | `168` |
| `login` | `0` | `96` | `96` |
| `signup` | `0` | `92` | `92` |
| `dashboard` | `0` | `140` | `140` |
| `cycle` | `0` | `168` | `168` |
| `symptoms` | `0` | `136` | `136` |
| `lifestyle` | `0` | `120` | `120` |
| `analytics` | `0` | `144` | `144` |
| `risk` | `0` | `136` | `136` |
| `personalized` | `0` | `176` | `176` |
| `reports` | `0` | `116` | `384` |
| `profile` | `0` | `132` | `380` |

- Font verification (`390×844`): `document.fonts.check('16px "Plus Jakarta Sans Variable"') === true` (`status: "loaded"`).

---

## QA Verification Summary (`after_qa.py` & `test_hash_history.py`)

- **Viewports covered (12):** `320×568`, `360×740`, `390×844`, `430×932`, `844×390`, `768×1024`, `820×1180`, `1024×768`, `1180×820`, `1280×800`, `1440×900`, `1920×1080` across all **14 routes** (`168` checks).
- **Horizontal overflow:** `scrollWidth === clientWidth` (`overflow: false`) on all `168` checks and all `6` tested routes under `640×400` 200%-zoom simulation. (Note: the Playwright bounding-box walker still flags inner `<table>` descendants inside `<div className="sr-only">` at `320×568` on `analytics`, while `.sr-only` clips them to `1×1px` so `scrollWidth` remains `320`.)
- **Console / Runtime / Touch targets:** `0` console errors, `0` page errors, `0` touch-target warnings at `390×844`.
- **Behavioral assertions passed:**
  - `320×568` `AppHeader`: `"Dashboard"` title rendered untruncated, notification popover bounded `12..308px`, `Escape` restores focus to bell button.
  - `MobileDrawer`: opens with focus inside dialog on `"Close navigation menu"`, `Escape` restores focus to hamburger button, auto-closes at `1024px`.
  - `MobileBottomNav`: visible (`block`) at `768px`, hidden (`none`) at `1024px`.
  - `QuickLogModal`: `Sheet` dialog focuses inside, toast alert renders above modals at `z-index: 70`.
  - Keyboard tablist (`ArrowRight` moves focus/selection to `tab-fitness`), desktop `scrollRef` scroll-to-top + `#main-content` focus, `@media print` shell/sidebar/header hiding, `@media (prefers-reduced-motion: reduce)` (`0.01ms` / `1e-05s`), `data-kbd="1"` keyboard-open rules (`pointer-events: none` on `.bottom-nav`, `position: static` on `.sticky-actions`), and hash history navigation/Back/Forward/reload persistence (`test_hash_history.py`).

### Screenshot Artifacts

- **Before (28 PNGs):** `C:\Users\Dell\.gemini\antigravity\brain\1861e08e-a9f4-4c09-b392-e6cf446e6314\scratch\baseline\screenshots\{route}_{390,1280}.png`
- **After (30 PNGs):** `C:\Users\Dell\.gemini\antigravity\brain\1861e08e-a9f4-4c09-b392-e6cf446e6314\scratch\after\screenshots\` (28 route captures plus `mobile_drawer_390.png` and `quick_log_sheet_390.png`)

---

## Skipped / Alternative Verification Notes

- **Lighthouse CLI audit:** Skipped because `lighthouse` is not installed locally (`where.exe lighthouse` / `npx --no-install lighthouse` unavailable) and runtime dev-tool installs were avoided per repository constraints; equivalent Chromium `PerformanceObserver` FCP/LCP/CLS, computed-style, touch-target, overflow, and accessibility checks were run directly against the production preview build.
