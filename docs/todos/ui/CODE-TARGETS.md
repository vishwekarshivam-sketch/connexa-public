# UI TODO -> Code Targets (Line Anchors)

Source of truth for implementation targeting.
Use this with files in docs/todos/ui/routes and docs/todos/ui/shared.

Each section maps one TODO file to exact source files and line anchors/selectors.

## routes/root-redirect.todo.md

- File: src/app/page.tsx
  - Anchors:
    - 3:export default function Home() {

## routes/welcome.todo.md

- File: src/app/welcome/page.tsx
  - Anchors:
    - 3:export default function WelcomePage() {
- File: src/components/landing/WelcomeHome.tsx
  - Anchors:
    - 23:export function WelcomeHome() {
    - 114:        @keyframes fade-up {
    - 119:        @keyframes button-breathe {
    - 124:        @keyframes ripple-out {
    - 129:        @keyframes fade-in {
    - 236:      <div className="welcome-shell flex flex-col items-center justify-center relative overflow-hidden bg-[#09080c]">
    - 240:        <div className="welcome-bg-layer" style={{ backgroundImage: `url("${lastImage}")` }} />
    - 241:        <div key={fadeKey} className="welcome-bg-layer welcome-bg-layer-fade" style={{ backgroundImage: `url("${activeImage}")` }} />
    - 242:        <div className="ds-overlay" />
    - 243:        <canvas ref={starCanvasRef} className="star-container" />

## routes/login.todo.md

- File: src/app/(auth)/login/page.tsx
  - Anchors:
    - 59:export default function LoginPage() {
    - 526:      <h2 className="t-display-sm" style={{ marginBottom: '6px', transform: 'translateZ(0)', WebkitBackfaceVisibility: 'hidden', backfaceVisibility: 'hidden' }}>
    - 534:      <div className="min-h-screen flex items-center justify-center bg-[#09080c]">
    - 668:        @keyframes connexa-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
    - 671:        @keyframes star-ignite {
    - 678:        @keyframes fade-in-out {
    - 708:        variant="slide-up"
    - 718:          <div className="ds-overlay" />
    - 721:          <Link href="/" className="btn-glass-pill" style={{ position: 'absolute', top: 20, left: 20, zIndex: 10 }} onClick={() => sfx.navigateBack()}>
    - 734:          <span className="t-caption" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(12px)', borderRadius: '100px', padding: '7px 16px', opacity: captionVisible ? 1 : 0, transition: 'opacity 0.7s var(--ease-out)' }}>

## routes/onboarding-details.todo.md

- File: src/app/onboarding/details/page.tsx
  - Anchors:
    - 3:export default function OnboardingDetailsRedirect() {

## routes/onboarding-pool.todo.md

- File: src/app/onboarding/pool/page.tsx
  - Anchors:
    - 27:export default function OnboardingPoolPage() {
    - 156:      <MotionPage className={styles.page} variant="slide-up">
    - 157:        <div className={styles.card}>
    - 158:          <p className={styles.eyebrow}>Connexa</p>
    - 159:          <h1 className={styles.title}>Calibrating your route...</h1>
    - 166:    <MotionPage className={styles.page} variant="slide-up">
    - 167:      <div className={styles.card}>
    - 168:        <p className={styles.eyebrow}>Step 0 · Pool Choice</p>
    - 169:        <h1 className={styles.title}>
    - 172:        <p className={styles.subtitle}>You can switch later. We will calibrate this lane first.</p>
- File: src/app/onboarding/pool/onboarding-pool.module.css
  - Anchors:
    - 7:.page {
    - 21:.card {
    - 36:.eyebrow {
    - 45:.title {
    - 54:.title em {
    - 59:.subtitle {
    - 67:.blendMeta {
    - 75:.metaChip {
    - 87:.metaChipA {
    - 93:.metaChipB {

## routes/onboarding-photos.todo.md

- File: src/app/onboarding/photos/page.tsx
  - Anchors:
    - 67:export default function OnboardingPhotos() {
    - 772:      <MotionPage as="div" className={`onb-identity onb-identity--pool-${activePool} ${styles.scope}`} variant="slide-up">
    - 782:      <MotionPage as="div" className={`onb-identity onb-identity--pool-${activePool} ${styles.scope}`} variant="slide-up">
    - 787:            <button type="button" className="cta-btn ready" onClick={() => setLoadNonce((v) => v + 1)}>
    - 797:    <MotionPage as="div" className={`onb-identity onb-identity--pool-${activePool} ${styles.scope}`} variant="slide-up">
    - 799:      <div className="bg" />
    - 800:      <div className="grain" />
    - 803:        <div className="phone">
    - 804:          <div className="topbar">
    - 806:              className="back-btn"
- File: src/app/onboarding/photos/onboarding-identity.module.css
  - Anchors:
    - 1:.scope {}
    - 484:@keyframes fadeUp { to { opacity: 1; transform: translateY(0); } }
    - 485:@keyframes cardBloom { to { opacity: 1; transform: translateY(0) scale(1); } }
    - 486:@keyframes nextPulse {
    - 490:@keyframes dimPulse {
    - 494:@keyframes flashIn {

## routes/onboarding-prompts.todo.md

- File: src/app/onboarding/prompts/page.tsx
  - Anchors:
    - 115:export default function OnboardingPromptsStep4() {
    - 745:      <MotionPage as="div" className={`onb-prompts ${styles.scope}`} variant="slide-up">
    - 755:      <MotionPage as="div" className={`onb-prompts ${styles.scope}`} variant="slide-up">
    - 767:    <MotionPage as="div" className={`onb-prompts ${styles.scope}`} variant="slide-up">
    - 769:      <div className="bg" />
    - 770:      <div className="grain" />
    - 772:      <div id="app"><div className="phone">
    - 773:        <div className="topbar">
    - 775:            className="back-btn"
    - 790:          <span className="logo">connexa</span>
- File: src/app/onboarding/prompts/onboarding-prompts.module.css
  - Anchors:
    - 1:.scope{}
    - 215:@keyframes fadeUp{to{opacity:1;transform:translateY(0);}}

## routes/onboarding-curriculars.todo.md

- File: src/app/onboarding/curriculars/page.tsx
  - Anchors:
    - 75:export default function OnboardingCurricularsPage() {
    - 552:    <div className={`onb-curriculars ${styles.scope}`}>
    - 554:      <div className="bg" />
    - 555:      <div className="grain" />
    - 557:      <div id="app"><div className="phone">
    - 558:        <div className="topbar">
    - 560:            className="back-btn"
    - 575:          <span className="logo">connexa</span>
    - 578:        <div className="stepbar">
    - 579:          <span className="step-lbl">Step 3 of 5 — Orbits</span>
- File: src/app/onboarding/curriculars/onboarding-curriculars.module.css
  - Anchors:
    - 1:.scope{}
    - 317:@keyframes fadeUp {to{opacity:1;transform:translateY(0);}}
    - 318:@keyframes slotPop {0%{transform:scale(0.7);opacity:0;}60%{transform:scale(1.15);}100%{transform:scale(1);opacity:1;}}

## routes/onboarding-campus.todo.md

- File: src/app/onboarding/campus/page.tsx
  - Anchors:
    - 4:export default function OnboardingCampusPage() {
- File: src/app/onboarding/campus/CampusClient.tsx
  - Anchors:
    - 65:export default function CampusClient() {
    - 246:      <MotionPage as="div" className={`onb-campus onb-campus--pool-${activePool} ${styles.scope}`} variant="slide-up">
    - 256:      <MotionPage as="div" className={`onb-campus onb-campus--pool-${activePool} ${styles.scope}`} variant="slide-up">
    - 261:            <button type="button" className="cta-btn ready" onClick={() => void loadCampus()}>
    - 271:    <MotionPage as="div" className={`onb-campus onb-campus--pool-${activePool} ${styles.scope}`} variant="slide-up">
    - 273:      <div className="bg" />
    - 274:      <div className="grain" />
    - 277:        <div className="phone">
    - 278:          <div className="topbar">
    - 280:              className="back-btn"
- File: src/app/onboarding/campus/onboarding-campus.module.css
  - Anchors:
    - 1:.scope {}
    - 1020:@keyframes fadeUp {
    - 1027:@keyframes deptTap {
    - 1033:@keyframes mapPan {

## routes/corridor-subjects.todo.md

- File: src/app/onboarding/corridor/subjects/page.tsx
  - Anchors:
    - 32:export default function CorridorSubjectsPage() {
    - 150:      <div className={`onb-corridor-subjects ${styles.scope}`}>
    - 151:        <div className="bg" />
    - 152:        <div className="grain" />
    - 154:          <div className="phone">
    - 155:            <section className={styles.card}>
    - 156:              <h2 className={styles.poolTitle}>Pool B Subjects</h2>
    - 157:              <p className={styles.poolTheme}>Loading subject belts…</p>
    - 166:    <div className={`onb-corridor-subjects ${styles.scope}`}>
    - 167:      <div className="bg" />
- File: src/app/onboarding/corridor/corridor-onboarding.module.css
  - Anchors:
    - 1:.scope {
    - 29:.scope :global(#starCanvas) {
    - 36:.scope :global(.bg) {
    - 43:.scope :global(.grain) {
    - 53:.scope :global(#app) {
    - 61:.scope :global(.phone) {
    - 69:.scope :global(.topbar) {
    - 76:.scope :global(.back-btn) {
    - 91:.scope :global(.logo) {
    - 99:.scope :global(.stepbar) {

## routes/corridor-frequency.todo.md

- File: src/app/onboarding/corridor/frequency/page.tsx
  - Anchors:
- File: src/app/onboarding/corridor/corridor-onboarding.module.css
  - Anchors:
    - 1:.scope {
    - 29:.scope :global(#starCanvas) {
    - 36:.scope :global(.bg) {
    - 43:.scope :global(.grain) {
    - 53:.scope :global(#app) {
    - 61:.scope :global(.phone) {
    - 69:.scope :global(.topbar) {
    - 76:.scope :global(.back-btn) {
    - 91:.scope :global(.logo) {
    - 99:.scope :global(.stepbar) {

## routes/corridor-cadence.todo.md

- File: src/app/onboarding/corridor/cadence/page.tsx
  - Anchors:
    - 42:export default function CorridorCadencePage() {
    - 169:      <div className={`onb-corridor-cadence ${styles.scope}`}>
    - 170:        <div className="bg" />
    - 171:        <div className="grain" />
    - 173:          <div className="phone">
    - 174:            <section className={styles.card}>
    - 175:              <h2 className={styles.poolTitle}>Pool B Cadence</h2>
    - 176:              <p className={styles.poolTheme}>Loading orbit cadence…</p>
    - 185:    <div className={`onb-corridor-cadence ${styles.scope}`}>
    - 186:      <div className="bg" />
- File: src/app/onboarding/corridor/corridor-onboarding.module.css
  - Anchors:
    - 1:.scope {
    - 29:.scope :global(#starCanvas) {
    - 36:.scope :global(.bg) {
    - 43:.scope :global(.grain) {
    - 53:.scope :global(#app) {
    - 61:.scope :global(.phone) {
    - 69:.scope :global(.topbar) {
    - 76:.scope :global(.back-btn) {
    - 91:.scope :global(.logo) {
    - 99:.scope :global(.stepbar) {

## routes/corridor-prompts.todo.md

- File: src/app/onboarding/corridor/prompts/page.tsx
  - Anchors:
    - 4:export default function CorridorPromptsPage() {
- File: src/app/onboarding/corridor/prompts/PromptsClient.tsx
  - Anchors:
    - 42:export default function CorridorPromptsClient() {
    - 372:    <div className={`onb-corridor-prompts ${styles.scope}`}>
    - 374:      <div className="bg" />
    - 375:      <div className="grain" />
    - 378:        <div className="phone">
    - 379:          <div className="topbar">
    - 381:              className="back-btn"
    - 386:            <span className="logo">connexa</span>
    - 389:          <div className="stepbar">
    - 390:            <span className="step-lbl">Step 4 of 6 · Prompts</span>
- File: src/app/onboarding/corridor/corridor-onboarding.module.css
  - Anchors:
    - 1:.scope {
    - 29:.scope :global(#starCanvas) {
    - 36:.scope :global(.bg) {
    - 43:.scope :global(.grain) {
    - 53:.scope :global(#app) {
    - 61:.scope :global(.phone) {
    - 69:.scope :global(.topbar) {
    - 76:.scope :global(.back-btn) {
    - 91:.scope :global(.logo) {
    - 99:.scope :global(.stepbar) {

## routes/discover-pool-a.todo.md

- File: src/app/(app)/discover/page.tsx
  - Anchors:
    - 329:export default function DiscoverPage() {
    - 1353:    <MotionPage as="div" className={`discover-deep ${styles.scope}`} variant="fade-up">
    - 1354:      <canvas ref={fieldCanvasRef} className="fieldCanvas" />
    - 1357:        className="topHud"
    - 1363:          className="hudLogo"
    - 1371:          className="hudActions"
    - 1381:            className="hudSignal"
    - 1389:            <div className="hudDot" />
    - 1390:            <span className="hudSignalTxt">{dropState.is_frozen ? 'field frozen' : '24 signals nearby'}</span>
    - 1394:            className="hudSearchBtn"
- File: src/app/(app)/discover/discover-deepfield.module.css
  - Anchors:
    - 1:.scope{}:global(.discover-deep),:global(.discover-deep *){box-sizing:border-box}:global(.discover-deep){--void:#09080c;--base:#0d0c11;--lift:#121118;--raised:#171622;--float:#1d1c2a;--star-gold:#e8c96a;--star-mid:#c9a84c;--star-dim:#8a7040;--filament:#e09030;--ember:#c06820;--t1:#f4f0e8;--t2:#c8c0b0;--t3:#7a7268;--t4:#4a4540;--glass-bg:#ffffff0e;--glass-bg-h:#ffffff17;--glass-bd:#ffffff1a;--glass-bd-h:#ffffff2e;--glass-sh:#ffffff12;--shadow:0 8px 32px #0000008c,0 2px 8px #00000059;--accent-b:#a89fd4;--accent-c:#7ab8c8;--accent-d:#c87878;--accent-e:#8ab87a;--r4:20px;--r5:26px;--r6:100px;--ease-out:cubic-bezier(.16,1,.3,1);--ease-spring:cubic-bezier(.34,1.4,.64,1);--ease-glass:cubic-bezier(.25,.46,.45,.94);background:var(--void);width:100%;height:100dvh;color:var(--t1);-webkit-tap-highlight-color:transparent;touch-action:none;font-family:DM Sans,sans-serif;position:relative;overflow:hidden}:global(.discover-deep .fieldCanvas){z-index:1;cursor:grab;background:radial-gradient(90% 70% at 50% 40%,#14102873 0%,#0000 70%);width:100%;height:100%;position:fixed;inset:0}:global(.discover-deep .fieldCanvas:active){cursor:grabbing}:global(.discover-deep .topHud){z-index:20;pointer-events:none;justify-content:space-between;align-items:flex-start;padding:52px 20px 0;display:flex;position:fixed;top:0;left:0;right:0}:global(.discover-deep .hudLogo){letter-spacing:-.01em;color:#f4f0e8e6;text-transform:lowercase;margin-top:14px;font-family:Cormorant Garamond,serif;font-size:18px;font-style:italic;font-weight:300}:global(.discover-deep .hudActions){pointer-events:all;align-items:flex-start;gap:10px;display:flex}:global(.discover-deep .hudSearchBtn){border:1px solid rgba(255,255,255,0.12);background:rgba(255,255,255,0.055);-webkit-backdrop-filter:blur(20px)saturate(1.4);backdrop-filter:blur(20px)saturate(1.4);cursor:pointer;border-radius:999px;justify-content:center;align-items:center;width:32px;height:32px;margin-top:0;display:inline-flex;box-shadow:0 4px 16px #00000059}.scope :global(.hudSearchBtn:hover){border-color:var(--glass-bd-h);background:var(--glass-bg-h)}:global(.discover-deep .hudSignal){background:var(--glass-bg);-webkit-backdrop-filter:blur(20px)saturate(1.4);backdrop-filter:blur(20px)saturate(1.4);border:1px solid var(--glass-bd);border-radius:999px;pointer-events:all;cursor:pointer;align-items:center;gap:8px;height:32px;margin-top:0;padding:0 14px;display:flex;position:relative;overflow:hidden;box-sizing:border-box}:global(.discover-deep .hudSignal:before){content:"";background:linear-gradient(90deg,transparent,var(--glass-sh)50%,transparent);height:1px;position:absolute;top:0;left:0;right:0}:global(.discover-deep .hudDot){background:#5eb87ae6;border-radius:50%;width:6px;height:6px;animation:2.4s infinite pulse;box-shadow:0 0 8px #5eb87ab3}:global(.discover-deep .hudSignalTxt){letter-spacing:.2em;text-transform:uppercase;color:#e8c96abf;font-family:DM Mono,monospace;font-size:9px}:global(.discover-deep .fieldStats){z-index:20;opacity:0;flex-direction:column;gap:6px;animation:1s .8s forwards fadeIn;display:flex;position:fixed;top:92px;left:20px}:global(.discover-deep .fstat){letter-spacing:.18em;text-transform:uppercase;color:#f4f0e873;font-family:DM Mono,monospace;font-size:8px}:global(.discover-deep .fstat span){color:#e8c96ab3;margin-left:5px}:global(.discover-deep .zoomHint){z-index:19;pointer-events:none;text-align:center;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%)}:global(.discover-deep .zoomHintTxt){letter-spacing:.22em;text-transform:uppercase;color:#f4f0e866;font-family:DM Mono,monospace;font-size:9px;animation:3s 1.5s both fadeHint}:global(.discover-deep .profileScreen){z-index:100;transition:transform .65s var(--ease-out);pointer-events:none;flex-direction:column;display:flex;position:fixed;inset:0;transform:translateY(100%)}:global(.discover-deep .profileScreen.open){pointer-events:all;transform:translateY(0)}:global(.discover-deep .profileLaunchHalo){left:var(--launch-x);top:var(--launch-y);width:var(--launch-size);height:var(--launch-size);pointer-events:none;z-index:101;background:radial-gradient(circle,rgba(var(--launch-rgb),.34)0%,rgba(var(--launch-rgb),.16)34%,rgba(var(--launch-rgb),.06)58%,transparent 76%);box-shadow:0 0 0 1px rgba(var(--launch-rgb),.34),0 0 38px rgba(var(--launch-rgb),.26),0 0 96px rgba(var(--launch-rgb),.16);animation:profileLaunchExpand .72s var(--ease-out)both;border-radius:50%;position:fixed;transform:translate(-50%,-50%)scale(.24)}:global(.discover-deep .profileScreen.open .profileTopHud){animation:profileHudRise .52s var(--ease-out)both}:global(.discover-deep .profileScreen.open .constOverlay){animation:profileOverlayRise .62s var(--ease-out)80ms both}:global(.discover-deep .profileScreen.open .profileBottom){animation:profileBottomRise .62s var(--ease-out).12s both}:global(.discover-deep .profileScreen.open .transmission){animation:profileTransmissionIn .52s var(--ease-out)both}:global(.discover-deep .profileScreen.open .transmission:first-child){animation-delay:.16s}:global(.discover-deep .profileScreen.open .transmission:nth-child(2)){animation-delay:.22s}:global(.discover-deep .profileScreen.open .transmission:nth-child(3)){animation-delay:.28s}:global(.discover-deep .profileScreen.open .profileActions){animation:profileActionsRise .52s var(--ease-out).24s both}:global(.discover-deep .profileTop){background:var(--void);flex:0 0 42%;position:relative;overflow:hidden}:global(.discover-deep .constellationCanvas){width:100%;height:100%;position:absolute;inset:0}:global(.discover-deep .profileTopHud){z-index:5;justify-content:space-between;align-items:center;padding:52px 20px 0;display:flex;position:absolute;top:0;left:0;right:0}:global(.discover-deep .profBack){background:var(--glass-bg);-webkit-backdrop-filter:blur(20px)saturate(1.4);backdrop-filter:blur(20px)saturate(1.4);border:1px solid var(--glass-bd);border-radius:var(--r6);color:var(--t2);letter-spacing:.08em;cursor:pointer;transition:all .22s var(--ease-glass);align-items:center;gap:6px;padding:9px 16px;font-size:12px;font-weight:500;display:flex;position:relative;overflow:hidden}:global(.discover-deep .profBack:before){content:"";background:linear-gradient(90deg,transparent,var(--glass-sh)50%,transparent);height:1px;position:absolute;top:0;left:0;right:0}.scope :global(.profBack:hover){background:var(--glass-bg-h);color:var(--t1)}:global(.discover-deep .profSignalClass){letter-spacing:.26em;text-transform:uppercase;background:var(--glass-bg);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border:1px solid var(--glass-bd);border-radius:var(--r6);color:var(--star-mid);padding:7px 14px;font-family:DM Mono,monospace;font-size:8px}:global(.discover-deep .constOverlay){z-index:5;background:linear-gradient(#0000 0%,#09080ceb 100%);padding:20px 22px 16px;position:absolute;bottom:0;left:0;right:0}:global(.discover-deep .constClassLbl){letter-spacing:.28em;text-transform:uppercase;color:var(--star-dim);font-family:DM Mono,monospace;font-size:8px}:global(.discover-deep .constNameLbl){color:var(--t1);margin-top:3px;font-family:Cormorant Garamond,serif;font-size:22px;font-style:italic;font-weight:300}:global(.discover-deep .profileDivider){background:var(--void);z-index:6;cursor:ns-resize;flex-shrink:0;justify-content:center;align-items:center;height:28px;display:flex;position:relative}:global(.discover-deep .dividerHandle){background:#ffffff1f;border-radius:2px;width:36px;height:3px}:global(.discover-deep .profileBottom){background:var(--base);flex-direction:column;flex:1;min-height:0;display:flex;position:relative;overflow:hidden}:global(.discover-deep .profileBottom:before){content:"";background:linear-gradient(90deg,#0000,#ffffff14 30%,#ffffff1f 50%,#ffffff14 70%,#0000);height:1px;position:absolute;top:0;left:0;right:0}:global(.discover-deep .profTabs){border-bottom:1px solid #ffffff0f;flex-shrink:0;padding:0 20px;display:flex}:global(.discover-deep .profTab){letter-spacing:.2em;text-transform:uppercase;color:var(--t4);cursor:pointer;transition:all .25s var(--ease-glass);border-bottom:1.5px solid #0000;margin-right:22px;padding:13px 0;font-family:DM Mono,monospace;font-size:8.5px}:global(.discover-deep .profTab.active){color:var(--star-gold);border-bottom-color:var(--star-gold)}:global(.discover-deep .profTabContent){scrollbar-width:none;flex:1;min-height:0;overflow-y:auto}:global(.discover-deep .profTabContent::-webkit-scrollbar){display:none}:global(.discover-deep .tabPane){padding:20px 22px 120px;display:none}:global(.discover-deep .tabPane.active){display:block}:global(.discover-deep .transmission){background:var(--glass-bg);border:1px solid var(--glass-bd);border-radius:var(--r5);margin-bottom:22px;padding:18px 20px;position:relative;overflow:hidden}:global(.discover-deep .transmission:before){content:"";background:linear-gradient(90deg,transparent,var(--glass-sh)50%,transparent);height:1px;position:absolute;top:0;left:0;right:0}:global(.discover-deep .txPool){letter-spacing:.22em;text-transform:uppercase;margin-bottom:8px;font-family:DM Mono,monospace;font-size:7.5px}:global(.discover-deep .txQuestion){color:var(--t3);margin-bottom:10px;font-family:DM Sans,sans-serif;font-size:11px;font-weight:300;line-height:1.55}:global(.discover-deep .txAnswer){color:var(--t1);font-family:Cormorant Garamond,serif;font-size:20px;font-style:italic;font-weight:300;line-height:1.4}:global(.discover-deep .photoGrid){grid-template-columns:1fr 1fr;gap:8px;display:grid}:global(.discover-deep .photoSlot){border-radius:var(--r4);background:var(--lift);border:1px solid var(--glass-bd);aspect-ratio:3/4;justify-content:center;align-items:center;display:flex;position:relative;overflow:hidden}:global(.discover-deep .photoSlot:first-child){aspect-ratio:1;grid-column:1/-1}:global(.discover-deep .photoPlaceholder){color:#e8c96a40;font-family:Cormorant Garamond,serif;font-size:48px;font-style:italic;font-weight:300}:global(.discover-deep .infoSection){margin-bottom:20px}:global(.discover-deep .infoLabel){letter-spacing:.25em;text-transform:uppercase;color:var(--t4);margin-bottom:8px;font-family:DM Mono,monospace;font-size:8px}:global(.discover-deep .infoChips){flex-wrap:wrap;gap:6px;display:flex}:global(.discover-deep .infoChip){border-radius:var(--r6);border:1px solid var(--glass-bd);background:var(--glass-bg);color:var(--t3);padding:6px 13px;font-family:DM Sans,sans-serif;font-size:12px}:global(.discover-deep .colA){color:var(--accent-b);background:#a89fd412;border-color:#a89fd44d}:global(.discover-deep .colB){color:var(--filament);background:#e0903012;border-color:#e090304d}:global(.discover-deep .colC){color:var(--accent-c);background:#7ab8c812;border-color:#7ab8c84d}:global(.discover-deep .colD){color:var(--accent-d);background:#c8787812;border-color:#c878784d}:global(.discover-deep .colE){color:var(--accent-e);background:#8ab87a12;border-color:#8ab87a4d}:global(.discover-deep .infoNameRow){align-items:baseline;gap:10px;margin-bottom:4px;display:flex}:global(.discover-deep .infoName){color:var(--t1);font-family:Cormorant Garamond,serif;font-size:32px;font-weight:300}:global(.discover-deep .infoAge){color:var(--t3);font-family:DM Mono,monospace;font-size:11px}:global(.discover-deep .infoHostel){letter-spacing:.18em;text-transform:uppercase;color:var(--star-dim);margin-bottom:18px;font-family:DM Mono,monospace;font-size:9px}:global(.discover-deep .profileActions){background:linear-gradient(0deg,var(--base)50%,transparent 100%);z-index:10;gap:10px;padding:12px 20px 38px;display:flex;position:absolute;bottom:0;left:0;right:0}:global(.discover-deep .actPass){background:var(--glass-bg);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--glass-bd);cursor:pointer;height:52px;transition:all .22s var(--ease-spring);color:var(--t2);border-radius:50%;flex:0 0 52px;justify-content:center;align-items:center;font-size:20px;display:flex}.scope :global(.actPass:hover){background:#c878781a;border-color:#c878784d;transform:scale(1.08)}:global(.discover-deep .actPulse){border-radius:var(--r6);letter-spacing:.14em;text-transform:uppercase;height:52px;color:var(--t1);cursor:pointer;-webkit-backdrop-filter:blur(18px)saturate(1.45);transition:all .25s var(--ease-spring);background:linear-gradient(145deg,#c878783d 0%,#aa70904d 48%,#724e685c 100%);border:1px solid #c8787857;flex:1;justify-content:center;align-items:center;gap:8px;font-family:DM Sans,sans-serif;font-size:12px;font-weight:500;display:flex;position:relative;overflow:hidden;box-shadow:0 0 0 1px #c8787838,0 4px 24px #76446047}.scope :global(.actPulse:before){content:"";pointer-events:none;background:linear-gradient(#ffffff24 0%,#0000 100%);height:50%;position:absolute;top:0;left:0;right:0}.scope :global(.actPulse:hover){background:linear-gradient(145deg,#c878784d 0%,#aa70905c 48%,#724e686b 100%);border-color:#c8787875;transform:translateY(-1px);box-shadow:0 0 0 1px #c878784d,0 8px 28px #7644605c}:global(.discover-deep .actSuper){-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);cursor:pointer;height:52px;transition:all .22s var(--ease-spring);color:var(--accent-b);background:#a89fd41a;border:1px solid #a89fd440;border-radius:50%;flex:0 0 52px;justify-content:center;align-items:center;font-size:20px;display:flex}.scope :global(.actSuper:hover){background:#a89fd42e;transform:scale(1.08);box-shadow:0 0 18px #a89fd433}:global(.discover-deep .pulseRipple){pointer-events:none;z-index:99;opacity:1;animation:rippleOut 1.2s var(--ease-out)forwards;border:1.5px solid #e8c96acc;border-radius:50%;position:fixed;transform:scale(0)}:global(.discover-deep .matchOverlay){z-index:200;opacity:0;pointer-events:none;background:#09080cf5;flex-direction:column;justify-content:center;align-items:center;transition:opacity .6s;display:flex;position:fixed;inset:0}:global(.discover-deep .matchOverlay.show){opacity:1;pointer-events:all}:global(.discover-deep .matchEyebrow){letter-spacing:.35em;text-transform:uppercase;color:var(--star-mid);margin-bottom:12px;font-family:DM Mono,monospace;font-size:9px}:global(.discover-deep .matchTitle){color:var(--star-gold);text-align:center;margin-bottom:6px;font-family:Cormorant Garamond,serif;font-size:48px;font-style:italic;font-weight:300;line-height:1}:global(.discover-deep .matchSub){letter-spacing:.22em;text-transform:uppercase;color:var(--t3);margin-bottom:36px;font-family:DM Mono,monospace;font-size:9px}:global(.discover-deep .matchAvatars){align-items:center;gap:20px;margin-bottom:36px;display:flex}:global(.discover-deep .matchAv){background:var(--glass-bg);border:1.5px solid var(--star-mid);width:72px;height:72px;color:var(--star-gold);border-radius:50%;justify-content:center;align-items:center;font-family:Cormorant Garamond,serif;font-size:28px;font-style:italic;display:flex;overflow:hidden}:global(.discover-deep .matchLine){background:linear-gradient(90deg,var(--star-dim),var(--star-gold),var(--star-dim));width:40px;height:1px}:global(.discover-deep .matchCta){border-radius:var(--r6);color:#1a1510;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;transition:transform .22s var(--ease-spring);background:linear-gradient(145deg,#f0d880,#e8b840,#d49020);border:none;padding:14px 36px;font-family:DM Sans,sans-serif;font-size:12px;font-weight:500;box-shadow:0 4px 24px #c88c1e59}.scope :global(.matchCta:hover){transform:scale(1.04)}:global(.discover-deep .matchDismiss){letter-spacing:.2em;text-transform:uppercase;color:var(--t4);cursor:pointer;margin-top:14px;font-family:DM Mono,monospace;font-size:9px;transition:color .22s}.scope :global(.matchDismiss:hover){color:var(--t2)}:global(.discover-deep .toast){background:var(--raised);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border:1px solid var(--glass-bd);border-radius:var(--r6);letter-spacing:.15em;text-transform:uppercase;width:fit-content;color:var(--t2);white-space:nowrap;z-index:500;transition:transform .4s var(--ease-spring),opacity .35s;opacity:0;margin:0 auto;padding:10px 22px;font-family:DM Mono,monospace;font-size:10px;position:fixed;bottom:110px;left:0;right:0;transform:translateY(60px)}:global(.discover-deep .toast.show){opacity:1;transform:translateY(0)}:global(.discover-deep .toast.gold){color:var(--star-gold);border-color:#e8c96a66}:global(.discover-deep .toast.rose){color:var(--accent-d);border-color:#c8787866}:global(.discover-deep .toast.lavender){color:var(--accent-b);border-color:#a89fd466}:global(.discover-deep .discoverEmptyCard){z-index:320;border-radius:var(--r5);border:1px solid var(--glass-bd);background:var(--glass-bg);-webkit-backdrop-filter:blur(20px)saturate(1.35);text-align:center;width:min(92vw,440px);padding:20px 18px;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);box-shadow:0 20px 40px #00000047}:global(.discover-deep .discoverEmptyEyebrow){letter-spacing:.2em;text-transform:uppercase;color:var(--star-mid);margin:0;font-family:DM Mono,monospace;font-size:8px}:global(.discover-deep .discoverEmptyTitle){color:var(--t1);margin:8px 0 0;font-family:Cormorant Garamond,serif;font-size:clamp(28px,6vw,36px);font-style:italic;font-weight:300;line-height:1.02}:global(.discover-deep .discoverEmptyBody){color:var(--t3);margin:8px 0 0;font-size:12px;line-height:1.6}:global(.discover-deep .discoverEmptyCta){border-radius:var(--r6);color:var(--t2);cursor:pointer;letter-spacing:.13em;text-transform:uppercase;background:#ffffff0f;border:1px solid #ffffff2e;margin-top:14px;padding:8px 12px;font-family:DM Mono,monospace;font-size:8px}:global(.discover-deep .discoverSearchResult){text-align:left;width:100%;color:var(--t1);cursor:pointer;transition:border-color .2s var(--ease-glass),background .2s var(--ease-glass),transform .2s var(--ease-spring);background:#ffffff09;border:1px solid #ffffff14;border-radius:20px;padding:13px 14px}.scope :global(.discoverSearchResult:hover){background:#ffffff0d;border-color:#e8c96a3d;transform:translateY(-1px)}:global(.discover-deep .discoverSearchResultHead){justify-content:space-between;align-items:baseline;gap:10px;display:flex}:global(.discover-deep .discoverSearchResultName){font-family:Cormorant Garamond,serif;font-size:28px;font-weight:300;line-height:1}:global(.discover-deep .discoverSearchResultClass){letter-spacing:.18em;text-transform:uppercase;color:#e8c96ab8;font-family:DM Mono,monospace;font-size:8px}:global(.discover-deep .discoverSearchResultMeta){letter-spacing:.14em;text-transform:uppercase;color:#f4f0e86b;margin-top:6px;font-family:DM Mono,monospace;font-size:8px}:global(.discover-deep .discoverSearchResultHint){color:var(--t3);margin-top:8px;font-size:12px;line-height:1.45}@keyframes pulse{0%,to{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(.7)}}@keyframes fadeIn{to{opacity:1}}@keyframes rippleOut{0%{opacity:.9;transform:scale(0)}to{opacity:0;transform:scale(8)}}@keyframes fadeHint{0%{opacity:0;transform:translateY(4px)}50%{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(-2px)}}@keyframes profileLaunchExpand{0%{opacity:.95;transform:translate(-50%,-50%)scale(.24)}55%{opacity:.72;transform:translate(-50%,-50%)scale(2.4)}to{opacity:0;transform:translate(-50%,-50%)scale(6.4)}}@keyframes profileHudRise{0%{opacity:0;transform:translateY(-18px)}to{opacity:1;transform:translateY(0)}}@keyframes profileOverlayRise{0%{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}@keyframes profileBottomRise{0%{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}@keyframes profileTransmissionIn{0%{opacity:0;filter:blur(8px);transform:translateY(18px)}to{opacity:1;filter:blur();transform:translateY(0)}}@keyframes profileActionsRise{0%{opacity:0;transform:translateY(24px)scale(.985)}to{opacity:1;transform:translateY(0)scale(1)}}@media (max-width:390px){:global(.discover-deep .topHud){padding:46px 12px 0}:global(.discover-deep .hudActions){gap:8px}:global(.discover-deep .hudSearchBtn){width:34px;height:34px;margin-top:10px}:global(.discover-deep .hudSignal){padding:7px 10px}:global(.discover-deep .fieldStats){top:96px;left:12px}:global(.discover-deep .profileTopHud){padding:46px 12px 0}:global(.discover-deep .profileActions){gap:8px;padding:10px 12px 30px}:global(.discover-deep .discoverEmptyCard){width:min(94vw,420px);padding:18px 14px}:global(.discover-deep .toast){max-width:calc(100vw - 24px);padding:10px 14px;bottom:96px}}@media (max-width:360px){:global(.discover-deep .hudSignalTxt){letter-spacing:.14em;font-size:8px}:global(.discover-deep .infoName){font-size:28px}:global(.discover-deep .profileActions){flex-wrap:wrap}:global(.discover-deep .actPulse){letter-spacing:.1em;min-width:0;font-size:11px}:global(.discover-deep .actPass),:global(.discover-deep .actSuper){flex-basis:48px;height:48px}}

## routes/discover-pool-b.todo.md

- File: src/app/(app)/discover-b/page.tsx
  - Anchors:
    - 290:export default function DiscoverBPage() {
    - 908:    return <MotionPage as="main" className={styles.root} variant="fade-up" />
    - 912:    <MotionPage as="main" className={styles.root} variant="fade-up">
    - 913:      <section className={styles.shell}>
    - 914:        <div className={styles.wordmarkRow}>
    - 915:          <span className={styles.wordmark}>connexa</span>
    - 918:            className={styles.searchToggle}
    - 944:        <div className={styles.fieldStats}>
    - 945:          <div className={styles.fstat}>corridor<span>deep · IIT Bombay</span></div>
    - 948:        <header className={styles.ambientBar} aria-live="polite" aria-label={`${corridorCount} people in the corridor`}>
- File: src/app/(app)/discover-b/discover-corridor.module.css
  - Anchors:
    - 1:.root{background:radial-gradient(ellipse 60% 40% at 10% 0%,#8ab87a12 0%,transparent 60%),radial-gradient(ellipse 40% 30% at 90% 10%,#7ab8c80d 0%,transparent 55%),radial-gradient(ellipse 80% 40% at 50% 100%,#508c640f 0%,transparent 50%),var(--void);min-height:100dvh;color:var(--t1);padding:calc(54px + env(safe-area-inset-top))20px 120px}.shell{width:min(1040px,100%);margin:0 auto}.wordmarkRow{justify-content:space-between;align-items:center;gap:12px;margin:0 0 8px;padding-left:3px;display:flex}.wordmark{letter-spacing:-.01em;color:#f4f0e8e6;text-transform:lowercase;font-family:Cormorant Garamond,serif;font-size:18px;font-style:italic;font-weight:300}.searchToggle{cursor:pointer;background:#ffffff0b;border:1px solid #ffffff1f;border-radius:999px;justify-content:center;align-items:center;width:36px;height:36px;display:inline-flex;box-shadow:0 8px 24px #00000047}.searchToggle:hover{background:#8ab87a14;border-color:#8ab87a47}.fieldStats{flex-direction:column;gap:6px;margin:0 0 10px;padding-left:3px;display:flex}.fstat{letter-spacing:.18em;text-transform:uppercase;color:#f4f0e873;font-family:DM Mono,monospace;font-size:8px}.fstat span{color:#8ab87ac2;margin-left:5px}.ambientBar{-webkit-backdrop-filter:blur(14px)saturate(1.1);backdrop-filter:blur(14px)saturate(1.1);background:#8ab87a0d;border:1px solid #8ab87a1f;border-radius:16px;align-items:center;gap:10px;padding:11px 16px;display:flex}.ambientPulse{background:#8ab87af2;border-radius:999px;width:7px;height:7px;animation:2.4s ease-in-out infinite pulseDot;box-shadow:0 0 12px #8ab87a99}.ambientCopy{letter-spacing:.14em;text-transform:uppercase;color:var(--t2);margin:0;font-family:DM Mono,monospace;font-size:9px}.ambientCopy strong{color:var(--sage,#8ab87a);font-weight:500}.ambientSep{background:#ffffff14;align-self:stretch;width:1px}.ambientSub{letter-spacing:.14em;text-transform:uppercase;color:var(--t4);margin:0;font-family:DM Mono,monospace;font-size:8px}.filterBar{background:#ffffff08;border:1px solid #ffffff14;border-radius:16px;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px;padding:10px;display:flex}.filterChip{color:var(--t3);letter-spacing:.14em;text-transform:uppercase;cursor:pointer;background:#ffffff08;border:1px solid #ffffff17;border-radius:999px;align-items:center;gap:6px;padding:7px 12px;font-family:DM Mono,monospace;font-size:8px;transition:background .12s,border-color .12s,color .12s;display:inline-flex}.chipDot{background:#8ab87a66;border-radius:999px;width:5px;height:5px}.filterChip.active{color:var(--sage,#8ab87a);background:#8ab87a1a;border-color:#8ab87a4d}.filterChip.active .chipDot{background:#8ab87a}.flexFill{flex:1}.iconChip{color:var(--t3);letter-spacing:.12em;text-transform:uppercase;cursor:pointer;background:#ffffff08;border:1px solid #ffffff1a;border-radius:999px;align-items:center;gap:6px;padding:7px 11px;font-family:DM Mono,monospace;font-size:8px;display:inline-flex}.sortWrap{position:relative}.sortMenu{-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);z-index:30;background:#141218f5;border:1px solid #ffffff1a;border-radius:12px;min-width:170px;position:absolute;top:calc(100% + 6px);right:0;overflow:hidden;box-shadow:0 14px 30px #00000059}.sortOption{text-align:left;width:100%;color:var(--t2);cursor:pointer;background:0 0;border:0;border-bottom:1px solid #ffffff0f;padding:10px 12px;font-family:DM Sans,sans-serif;font-size:12px}.sortOption:last-child{border-bottom:0}.searchResult{text-align:left;width:100%;color:var(--t1);cursor:pointer;background:#ffffff09;border:1px solid #ffffff14;border-radius:20px;padding:13px 14px;transition:border-color .2s,background .2s,transform .2s}.searchResult:hover{background:#ffffff0d;border-color:#8ab87a3d;transform:translateY(-1px)}.searchResultHead{justify-content:space-between;align-items:baseline;gap:10px;display:flex}.searchResultName{font-family:Cormorant Garamond,serif;font-size:28px;font-weight:300;line-height:1}.searchResultScore{letter-spacing:.16em;text-transform:uppercase;color:#8ab87acc;font-family:DM Mono,monospace;font-size:8px}.searchResultMeta{letter-spacing:.14em;text-transform:uppercase;color:#f4f0e86b;margin-top:6px;font-family:DM Mono,monospace;font-size:8px}.searchResultHint{color:var(--t3);margin-top:8px;font-size:12px;line-height:1.45}.grid{grid-template-columns:repeat(1,minmax(0,1fr));gap:16px;margin-top:16px;display:grid}.card{opacity:0;animation:corridor-card-in .62s var(--ease-out)both;background:#121118e0;border:1px solid #ffffff17;border-radius:20px;transition:border-color .22s,transform .22s,opacity .22s;overflow:hidden;box-shadow:0 8px 20px #0000004d}.card:focus-visible{outline-offset:2px;outline:2px solid #8ab87ad9}.cardKnocked{border-color:#8ab87a57}.cardDismissing{opacity:0;transform:translateY(-6px)scale(.97)}.photoArea{cursor:pointer;background:linear-gradient(160deg,#7ab8c81c,#8ab87a0f,#09080cdb);border:0;width:100%;height:184px;padding:0;position:relative}.photoImg{object-fit:cover;width:100%;height:100%}.photoFallback{color:#8ab87a8c;place-items:center;width:100%;height:100%;font-family:Cormorant Garamond,serif;font-size:56px;display:grid}.deptBadge,.presenceBadge{-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);letter-spacing:.15em;text-transform:uppercase;border:1px solid #ffffff1f;border-radius:999px;padding:5px 9px;font-family:DM Mono,monospace;font-size:7.5px;position:absolute;top:10px}.deptBadge{color:var(--t3);background:#09080c8c;left:10px}.presenceBadge{color:var(--t2);background:#09080c8c;align-items:center;gap:5px;display:inline-flex;right:10px}.presenceDot{background:#c87878b3;border-radius:999px;width:5px;height:5px}.presenceDot.now{background:#8ab87a;box-shadow:0 0 8px #8ab87ab3}.signalRing{background:#e8c96a0f;border:1px solid #e8c96a5c;border-radius:999px;place-items:center;width:28px;height:28px;display:grid;position:absolute;bottom:10px;right:10px;box-shadow:0 0 16px #e8c96a3d}.cardBody{padding:14px 14px 12px}.cardName{color:var(--t1);margin:0;font-family:Cormorant Garamond,serif;font-size:26px;line-height:1}.cardSub{letter-spacing:.14em;text-transform:uppercase;color:var(--t4);margin:4px 0 10px;font-family:DM Mono,monospace;font-size:8px}.tagRow{flex-wrap:wrap;gap:6px;display:flex}.tag{color:var(--t3);background:#ffffff0a;border:1px solid #ffffff14;border-radius:999px;padding:4px 10px;font-size:11px}.tagMatch{color:var(--sage,#8ab87a);background:#8ab87a14;border-color:#8ab87a47}.affinityRow{grid-template-columns:56px 1fr auto;align-items:center;gap:8px;margin-top:10px;display:grid}.affinityLabel{letter-spacing:.12em;text-transform:uppercase;color:var(--t4);font-family:DM Mono,monospace;font-size:8px}.affinityTrack{background:#ffffff1a;border-radius:999px;height:3px;overflow:hidden}.affinityFillSage,.affinityFillAqua{border-radius:999px;height:100%}.affinityFillSage{background:linear-gradient(90deg,#8ab87a73,#8ab87af2)}.affinityFillAqua{background:linear-gradient(90deg,#7ab8c873,#7ab8c8f2)}.affinityValue,.affinityValueAqua{letter-spacing:.08em;font-family:DM Mono,monospace;font-size:9px}.affinityValue{color:var(--sage,#8ab87a)}.affinityValueAqua{color:#7ab8c8}.cardFooter{gap:8px;padding:0 14px 14px;display:flex}.knockBtn,.skipBtn{cursor:pointer;border-radius:999px}.knockBtn{color:var(--sage,#8ab87a);letter-spacing:.16em;text-transform:uppercase;background:linear-gradient(145deg,#8ab87a33,#7ab8c81a);border:1px solid #8ab87a42;flex:1;justify-content:center;align-items:center;gap:7px;height:38px;font-family:DM Mono,monospace;font-size:8px;display:inline-flex}.knockBtn.knocked{background:#8ab87a29;border-color:#8ab87a66}.skipBtn{width:38px;height:38px;color:var(--t3);background:#ffffff0a;border:1px solid #ffffff24;place-items:center;display:grid}.emptyState{text-align:center;background:#ffffff05;border:1px dashed #ffffff1f;border-radius:20px;margin-top:18px;padding:42px 20px}.emptyGlyph{color:#8ab87a6b;font-family:Cormorant Garamond,serif;font-size:46px}.emptyTitle{margin:6px 0 8px;font-family:Cormorant Garamond,serif;font-size:30px;font-weight:300}.emptyText{width:min(420px,100%);color:var(--t3);margin:0 auto;font-size:13px;line-height:1.8}.emptyCtas{flex-wrap:wrap;justify-content:center;gap:10px;margin-top:20px;display:inline-flex}.ghostBtn{color:var(--t3);letter-spacing:.14em;text-transform:uppercase;background:#ffffff08;border:1px solid #ffffff24;border-radius:999px;padding:8px 14px;font-family:DM Mono,monospace;font-size:8px;text-decoration:none}.previewOverlay{z-index:90;background:#09080cc7;place-items:center;padding:16px;animation:.26s both corridor-overlay-fade;display:grid;position:fixed;inset:0}.previewLaunchGhost{left:var(--ghost-x);top:var(--ghost-y);width:var(--ghost-w);height:var(--ghost-h);pointer-events:none;z-index:91;animation:corridor-ghost-expand .56s var(--ease-out)both;background:linear-gradient(160deg,#7ab8c81c,#8ab87a0f,#09080cdb);border:1px solid #ffffff1f;border-radius:22px;position:fixed;overflow:hidden;transform:translate(-50%,-50%);box-shadow:0 10px 28px #00000047}.previewLaunchGhost:before{content:"";background-image:var(--ghost-image);opacity:.92;background-position:50%;background-size:cover;position:absolute;inset:0}.previewCard{width:min(460px,100%);animation:corridor-preview-rise .52s var(--ease-out)both;background:#121118f2;border:1px solid #ffffff1f;border-radius:20px;padding:16px}.previewHead{justify-content:space-between;align-items:center;gap:12px;display:flex}.previewHead h3{margin:0;font-family:Cormorant Garamond,serif;font-size:28px;font-weight:300}.previewHead button{color:var(--t2);letter-spacing:.14em;text-transform:uppercase;cursor:pointer;background:0 0;border:1px solid #ffffff29;border-radius:999px;padding:6px 10px;font-family:DM Mono,monospace;font-size:8px}.previewPrompts{gap:10px;margin-top:12px;display:grid}.previewPrompts article{background:#ffffff05;border:1px solid #ffffff14;border-radius:14px;padding:10px}.previewPrompts h4{color:var(--t3);margin:0 0 4px;font-size:12px}.previewPrompts p{color:var(--t1);margin:0;font-family:Cormorant Garamond,serif;font-size:18px}.toast{opacity:0;pointer-events:none;z-index:95;color:var(--t2);letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;background:#17161eeb;border:1px solid #ffffff24;border-radius:999px;padding:10px 16px;font-family:DM Mono,monospace;font-size:9px;transition:transform .32s,opacity .22s;position:fixed;bottom:102px;left:50%;transform:translate(-50%,56px)}.toastShow{opacity:1;transform:translate(-50%)}.toneGold{color:var(--star-gold);border-color:#e8c96a5c}.toneRose{color:var(--accent-d);border-color:#c8787852}.toneSage{color:var(--sage,#8ab87a);border-color:#8ab87a57}.matchToast{opacity:0;pointer-events:none;z-index:98;background:#131116f5;border:1px solid #8ab87a47;border-radius:18px;width:min(360px,100% - 24px);padding:14px;transition:transform .38s cubic-bezier(.34,1.4,.64,1),opacity .26s;position:fixed;bottom:96px;left:50%;transform:translate(-50%,60px);box-shadow:0 10px 28px #00000059}.matchToastShow{opacity:1;pointer-events:auto;transform:translate(-50%)}.matchTopRow{color:var(--sage,#8ab87a);letter-spacing:.14em;text-transform:uppercase;align-items:center;gap:6px;font-family:DM Mono,monospace;font-size:8px;display:inline-flex}.matchToast h3{margin:10px 0 6px;font-family:Cormorant Garamond,serif;font-size:34px;font-style:italic;line-height:.95}.matchToast p{color:var(--t3);margin:0;font-size:12px;line-height:1.65}.matchStats{grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;display:grid}.matchStats div{background:#ffffff05;border:1px solid #ffffff14;border-radius:12px;padding:8px}.matchStats small{color:var(--t4);letter-spacing:.14em;text-transform:uppercase;font-family:DM Mono,monospace;font-size:8px;display:block}.matchStats strong{color:var(--sage,#8ab87a);font-family:Cormorant Garamond,serif;font-size:22px}.matchPrimary,.matchSecondary{cursor:pointer;border-radius:999px;width:100%;margin-top:10px}.matchPrimary{height:38px;color:var(--sage,#8ab87a);letter-spacing:.16em;text-transform:uppercase;background:linear-gradient(145deg,#8ab87a38,#7ab8c81f);border:1px solid #8ab87a57;font-family:DM Mono,monospace;font-size:8px}.matchSecondary{height:34px;color:var(--t3);letter-spacing:.14em;text-transform:uppercase;background:0 0;border:1px solid #ffffff1f;font-family:DM Mono,monospace;font-size:8px}.skeletonCard{overflow:hidden}.photoSkeleton,.skLine,.skLineSm,.skLineLg,.skChip{background:linear-gradient(90deg,#ffffff0d,#ffffff1c,#ffffff0d) 0 0/200% 100%;animation:1.8s ease-in-out infinite shimmer}.photoSkeleton{height:184px}.bodySkeleton{padding:14px}.skLineLg{border-radius:8px;width:58%;height:20px}.skLineSm{border-radius:6px;width:42%;height:10px;margin-top:8px}.skChipRow{gap:8px;margin-top:12px;display:flex}.skChip{border-radius:999px;width:66px;height:20px}.skLine{border-radius:999px;width:100%;height:8px;margin-top:10px}@media (min-width:640px){.root{padding-left:32px;padding-right:32px}}@media (min-width:1024px){.photoArea{height:164px}}@keyframes pulseDot{0%,to{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(.72)}}@keyframes shimmer{0%{background-position:200% 0}to{background-position:-200% 0}}@keyframes corridor-card-in{0%{opacity:0;filter:blur(10px);transform:translateY(28px)scale(.985)}to{opacity:1;filter:blur();transform:translateY(0)scale(1)}}@keyframes corridor-overlay-fade{0%{opacity:0}to{opacity:1}}@keyframes corridor-preview-rise{0%{opacity:0;transform:translateY(24px)scale(.97)}to{opacity:1;transform:translateY(0)scale(1)}}@keyframes corridor-ghost-expand{0%{opacity:.88;transform:translate(-50%,-50%)scale(1)}70%{opacity:.4;transform:translate(-50%,-50%)scale(1.18)}to{opacity:0;transform:translate(-50%,-50%)scale(1.34)}}
    - 2:.panelOverlay{position:fixed;inset:0;z-index:96;display:grid;place-items:center;padding:12px;background:rgba(7,6,10,.78);backdrop-filter:blur(20px)}.panelShell{width:min(430px,100vw);height:min(100dvh,920px);display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(255,255,255,.14);border-radius:34px;background:linear-gradient(180deg,rgba(255,255,255,.03),rgba(255,255,255,.01) 18%,rgba(9,8,12,.96));box-shadow:0 20px 60px rgba(0,0,0,.62),0 0 48px rgba(122,184,200,.08)}.panelShellDiscover{animation:panel-rise .4s var(--ease-out) both}.panelShellSearch{animation:panel-focus .5s var(--ease-out) both}.panelScroll{flex:1;overflow-y:auto;overflow-x:hidden;scrollbar-width:none}.panelScroll::-webkit-scrollbar{display:none}.panelHero{position:relative;min-height:320px;padding:18px 18px 30px;overflow:hidden;background:radial-gradient(circle at 50% 18%,rgba(122,184,200,.16),transparent 32%),radial-gradient(circle at 50% 78%,rgba(138,184,122,.1),transparent 38%),linear-gradient(180deg,rgba(255,255,255,.04),transparent 26%),#101016}.panelHero::before{content:"";position:absolute;inset:18px 20px 86px;border:1px solid rgba(122,184,200,.14);border-radius:50%;opacity:.5}.panelHero::after{content:"";position:absolute;inset:42px 48px 118px;border:1px dashed rgba(255,255,255,.09);border-radius:50%;opacity:.45}.panelHeroBackdrop{position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,8,12,.08),rgba(9,8,12,.72)),radial-gradient(circle at 50% 18%,rgba(122,184,200,.12),transparent 28%),linear-gradient(180deg,#16141d,#09080c 86%);background-position:center;background-size:cover;opacity:.92;filter:saturate(.94)}.panelTopRow{position:relative;z-index:4;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding-right:18px}.panelBackBtn{display:inline-flex;align-items:center;gap:6px;min-height:0;padding:9px 14px;border-radius:var(--r6);border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.055);color:var(--t1);font-family:DM Mono,monospace;font-size:10px;letter-spacing:.08em;text-transform:uppercase;backdrop-filter:blur(20px) saturate(1.4);-webkit-backdrop-filter:blur(20px) saturate(1.4);box-shadow:0 4px 16px rgba(0,0,0,.35);cursor:pointer;transition:background var(--dur-fast) var(--ease-glass),border-color var(--dur-fast) var(--ease-glass),transform var(--dur-micro) var(--ease-spring)}.panelSignalBadge{display:inline-flex;align-items:center;gap:8px;min-height:38px;padding:0 16px;border-radius:999px;border:1px solid rgba(122,184,200,.28);background:rgba(122,184,200,.1);color:#7ab8c8;font-family:DM Mono,monospace;font-size:8px;letter-spacing:.18em;text-transform:uppercase;backdrop-filter:blur(16px)}.panelSignalDot{width:5px;height:5px;border-radius:999px;background:#7ab8c8;box-shadow:0 0 10px rgba(122,184,200,.72)}.panelAvatarWrap{position:relative;z-index:4;display:grid;place-items:center;margin-top:72px}.panelAvatarRing{width:118px;height:118px;border-radius:50%;overflow:hidden;border:2px solid rgba(122,184,200,.44);box-shadow:0 0 0 6px rgba(122,184,200,.08),0 0 28px rgba(122,184,200,.2);background:linear-gradient(180deg,#171622,#0b0a10)}.panelAvatarImage{width:100%;height:100%;object-fit:cover;display:block}.panelAvatarFallback{display:grid;place-items:center;width:100%;height:100%;color:#7ab8c8;font-family:Cormorant Garamond,serif;font-size:42px;font-style:italic}.panelIdentity{position:relative;z-index:4;display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:18px;text-align:center}.panelEyebrow{margin:0;color:rgba(244,240,232,.4);font-family:DM Mono,monospace;font-size:8px;letter-spacing:.24em;text-transform:uppercase}.panelName{margin:0;color:var(--t1);font-family:Cormorant Garamond,serif;font-size:38px;font-style:italic;font-weight:400;line-height:.95}.panelMetaRow{display:flex;justify-content:center;flex-wrap:wrap;gap:8px}.panelMetaChip{display:inline-flex;align-items:center;min-height:28px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.045);color:var(--t3);font-family:DM Mono,monospace;font-size:8px;letter-spacing:.15em;text-transform:uppercase}.panelBody{padding:18px 18px 112px}.panelHighlightCard,.sectionCard,.noticeCard,.promptCard{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(18px)}.panelHighlightCard{padding:16px 16px 15px;border-radius:22px}.panelHighlightLabel,.sectionEyebrow,.noticeLabel,.promptIndex,.metricLabel{font-family:DM Mono,monospace;text-transform:uppercase}.panelHighlightLabel{margin:0 0 8px;color:#7ab8c8;font-size:8px;letter-spacing:.22em}.panelHighlightText{margin:0;color:var(--t2);font-size:13px;line-height:1.7}.profileSection{margin-top:18px}.sectionHeader{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px}.sectionEyebrow{color:rgba(244,240,232,.54);font-size:8px;letter-spacing:.2em}.sectionTrace{color:rgba(138,184,122,.82);font-family:DM Mono,monospace;font-size:8px;letter-spacing:.18em;text-transform:uppercase}.sectionCard{padding:15px 16px;border-radius:22px}.sectionLead{margin:0 0 8px;color:var(--t1);font-family:Cormorant Garamond,serif;font-size:29px;font-style:italic;line-height:1.02}.sectionText{margin:0;color:var(--t2);font-size:13px;line-height:1.7}.noticeGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.noticeCard{display:flex;flex-direction:column;gap:8px;padding:14px 13px;border-radius:18px}.noticeLabel{color:rgba(244,240,232,.42);font-size:8px;letter-spacing:.18em}.noticeCard strong{color:var(--t1);font-family:Cormorant Garamond,serif;font-size:23px;font-weight:400;line-height:1.05}.metricRow{display:grid;grid-template-columns:60px 1fr auto;align-items:center;gap:10px}.metricRow + .metricRow{margin-top:12px}.metricLabel{color:rgba(244,240,232,.46);font-size:8px;letter-spacing:.16em}.metricTrack{height:4px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden}.metricFillSage,.metricFillAqua{display:block;height:100%;border-radius:999px}.metricFillSage{background:linear-gradient(90deg,rgba(138,184,122,.34),#8ab87a)}.metricFillAqua{background:linear-gradient(90deg,rgba(122,184,200,.34),#7ab8c8)}.metricValue,.metricValueAqua{font-family:DM Mono,monospace;font-size:9px}.metricValue{color:#8ab87a}.metricValueAqua{color:#7ab8c8}.panelTagRow{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.panelTag{display:inline-flex;align-items:center;min-height:28px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.045);color:var(--t3);font-size:11px}.panelTagMatch{border-color:rgba(138,184,122,.42);background:rgba(138,184,122,.12);color:#8ab87a}.promptStack{display:grid;gap:12px}.promptCard{padding:16px 16px 18px;border-radius:22px}.promptIndex{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;margin-bottom:10px;border-radius:999px;border:1px solid rgba(122,184,200,.22);background:rgba(122,184,200,.08);color:#7ab8c8;font-size:8px;letter-spacing:.18em}.promptCard h3{margin:0 0 8px;color:rgba(244,240,232,.46);font-size:13px;font-weight:400;line-height:1.6}.promptCard p{margin:0;color:var(--t1);font-family:Cormorant Garamond,serif;font-size:30px;font-style:italic;line-height:1.18}.panelActionBar{position:absolute;left:12px;right:12px;bottom:12px;z-index:8;display:grid;grid-template-columns:84px minmax(0,1fr) 84px;gap:10px;padding:12px;border-radius:28px;border:1px solid rgba(255,255,255,.14);background:rgba(15,13,20,.9);backdrop-filter:blur(24px);box-shadow:0 14px 34px rgba(0,0,0,.42)}.panelPrimaryAction,.panelSecondaryAction{height:54px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}.panelPrimaryAction{border:1px solid rgba(138,184,122,.45);background:linear-gradient(145deg,rgba(138,184,122,.26),rgba(122,184,200,.18));color:#8ab87a;font-family:DM Mono,monospace;font-size:9px;letter-spacing:.18em;text-transform:uppercase}.panelPrimaryActionSent{border-color:rgba(232,201,106,.5);background:linear-gradient(145deg,rgba(232,201,106,.24),rgba(138,184,122,.18));color:var(--star-gold)}.panelSecondaryAction{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.045);color:var(--t2);font-family:DM Mono,monospace;font-size:8px;letter-spacing:.16em;text-transform:uppercase}.panelSecondaryActionSaved{border-color:rgba(122,184,200,.34);color:#7ab8c8}.frequencyLock{position:fixed;inset:0;z-index:97;display:grid;place-items:center;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 50%,rgba(122,184,200,.12),transparent 24%),rgba(9,8,12,.94)}.frequencyLockActive{animation:lock-flash .95s var(--ease-out) both}.frequencyLockText{color:#7ab8c8;font-family:DM Mono,monospace;font-size:11px;letter-spacing:.28em;text-transform:uppercase}@keyframes panel-rise{0%{opacity:0;transform:translateY(24px)scale(.98)}to{opacity:1;transform:translateY(0)scale(1)}}@keyframes panel-focus{0%{opacity:0;filter:blur(10px);transform:scale(.965)}to{opacity:1;filter:blur(0);transform:scale(1)}}@keyframes lock-flash{0%{opacity:0}18%{opacity:1}70%{opacity:1}to{opacity:0}}@media (max-width:390px){.panelShell{border-radius:28px}.panelHero{min-height:302px;padding-left:14px;padding-right:14px}.panelBody{padding-left:14px;padding-right:14px}.panelActionBar{grid-template-columns:74px minmax(0,1fr) 74px}.noticeGrid{grid-template-columns:1fr}.promptCard p{font-size:26px}}
    - 3:.panelOverlay{z-index:2147483648;align-items:center;justify-items:center}.panelShell{position:relative;width:min(392px,calc(100vw - 24px));height:min(82dvh,760px);max-height:min(82dvh,760px);margin:auto}.frequencyLock{z-index:2147483648}
    - 5:.panelBackBtn{min-height:38px;padding:0 15px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:var(--t2);font-size:7.5px}
    - 6:.panelBackWrap{position:static;z-index:5}
    - 7:.panelSignalBadge{border:1px solid rgba(var(--sage-rgb),.34);background:rgba(var(--sage-rgb),.11);color:var(--sage)}
    - 8:.panelSignalBadgeSearch{border-color:rgba(var(--aqua-rgb),.34);background:rgba(var(--aqua-rgb),.11);color:var(--aqua)}
    - 9:.panelSignalBadgeDiscover{border-color:rgba(var(--sage-rgb),.34);background:rgba(var(--sage-rgb),.11);color:var(--sage)}
    - 10:.panelSignalDot{background:currentColor;box-shadow:0 0 10px currentColor}
    - 11:.panelEyebrow{color:rgba(244,240,232,.34)}

## routes/profile-public.todo.md

- File: src/app/(app)/profile/[id]/page.tsx
  - Anchors:
    - 23:export default function PublicProfilePage() {
    - 50:      <div className="min-h-screen flex items-center justify-center" style={{ color: '#6f4d4d' }}>
    - 58:      <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
    - 59:        <p className="font-display-premium text-4xl leading-none mb-2" style={{ color: '#2d1414' }}>{PROFILE_NOT_FOUND_HEADLINE}</p>
    - 60:        <p className="text-sm mb-6" style={{ color: '#6f4d4d' }}>{PROFILE_NOT_FOUND_BODY}</p>
    - 61:        <Link href="/matches" className="px-5 py-2 rounded-xl no-underline text-sm font-semibold"
    - 74:      className="min-h-screen pb-24"
    - 80:      <div className="px-4 pt-4 pb-3">
    - 81:        <div className="rounded-2xl px-4 py-3 flex items-center justify-between"
    - 84:            className="text-xs font-semibold px-3 py-1.5 rounded-full"

## routes/my-profile.todo.md

- File: src/app/(app)/my-profile/page.tsx
  - Anchors:
    - 78:export default function MySignalPage() {
    - 412:      <div className={`${styles.pageShell} pb-safe`} data-pool={visualPool}>
    - 414:        <header className={styles.pageHead}>
    - 415:          <p className={styles.eyebrow}>My Signal · Live Card</p>
    - 416:          <h1 className={styles.title}>
    - 419:          <p className={styles.subtitle}>Syncing your signal transmission…</p>
    - 421:        <div className={styles.loadingWrap}>
    - 422:          <div className={styles.loadingCard} />
    - 423:          <div className={styles.loadingCard} />
    - 424:          <div className={styles.loadingCard} />
- File: src/app/(app)/my-profile/my-signal.module.css
  - Anchors:
    - 1:.pageShell {
    - 21:.pageShell[data-pool='constellation'] {
    - 36:.pageHead {
    - 40:.eyebrow {
    - 49:.title {
    - 59:.title em {
    - 64:.subtitle {
    - 71:.zone {
    - 79:.zoneVisible {
    - 84:.zoneA {

## routes/matches.todo.md

- File: src/app/(app)/matches/page.tsx
  - Anchors:
    - 149:export default function MatchesPage() {
    - 495:    <div className={styles.page}>
    - 498:      <div className={styles.content}>
    - 500:        <header className={styles.headSticky}>
    - 501:          <PoolBGlassPanel size="md" className={styles.headerPanel}>
    - 502:            <p className={`${styles.eyebrow} ${activePool === 'B' ? styles.eyebrowB : styles.eyebrowA}`}>{headerEyebrow}</p>
    - 507:            <div className={styles.filterRow} role="tablist" aria-label="Subject filters">
    - 518:                  className={`${styles.filterPill} ${activeSubject === subject ? styles.filterPillActive : ''}`}
    - 529:          <div className={styles.skeletonList}>
    - 533:                className={styles.skeletonRow}
- File: src/app/(app)/matches/matches.module.css
  - Anchors:
    - 1:.page {
    - 8:.page::before {
    - 21:.content {
    - 28:.headSticky {
    - 35:.headerPanel {
    - 39:.eyebrow {
    - 47:.eyebrowA {
    - 51:.eyebrowB {
    - 57:.filterRow {
    - 66:.filterRow::-webkit-scrollbar {

## routes/chat-inbox.todo.md

- File: src/app/(app)/chat/page.tsx
  - Anchors:
    - 51:export default function ChatInboxPage() {
    - 260:    <MotionPage className={styles.page} variant="fade-up">
    - 263:      <header className={styles.header}>
    - 264:        <PoolBGlassPanel size="md" className={styles.headerPanel}>
    - 265:          <p className={`${styles.eyebrow} ${activePool === 'B' ? styles.eyebrowB : styles.eyebrowA}`}>{chatEyebrow}</p>
    - 270:      <main className={styles.main}>
    - 272:          <PoolBGlassPanel className={styles.emptyBox}>
    - 273:            <p className={styles.emptyCopy}>{inboxNotice}</p>
    - 277:          <PoolBGlassPanel className={styles.emptyBox}>
    - 278:            <p className={styles.emptyCopy}>Syncing transmissions…</p>
- File: src/app/(app)/chat/chat-inbox.module.css
  - Anchors:
    - 1:.page {
    - 8:.page::before {
    - 21:.page::after {
    - 30:.header {
    - 37:.headerPanel {
    - 43:.eyebrow {
    - 51:.eyebrowA {
    - 55:.eyebrowB {
    - 59:.main {
    - 64:.emptyBox {

## routes/chat-thread.todo.md

- File: src/app/(app)/chat/[matchId]/page.tsx
  - Anchors:
    - 332:export default function ChatPage() {
    - 1790:      <MotionPage className={styles.loaderShell} variant="slide-right">
    - 1791:        <p className={styles.loaderText}>{CHAT_DETAIL_LOADING_COPY}</p>
    - 1798:      <MotionPage className={styles.shell} variant="slide-right">
    - 1803:            <button onClick={() => { sfx.chatThreadClose(); router.replace('/chat?notice=load-failed') }} className={styles.backBtn}>
    - 1814:      className={clsx(
    - 1821:      variant="slide-right"
    - 1824:      <div className={styles.frame}>
    - 1825:        <header className={styles.headerZone}>
    - 1826:          <button onClick={() => { sfx.chatThreadClose(); router.push('/chat') }} className={styles.backBtn}>
- File: src/app/(app)/chat/[matchId]/chat-detail.module.css
  - Anchors:
    - 1:.shell {
    - 8:.shell::before {
    - 16:.corridor::before {
    - 23:.constellation::before {
    - 30:.nightShift::before {
    - 35:.nightShift .signalCard {
    - 39:.nightShift .typingDot,
    - 40:.nightShift .signalBar {
    - 44:.nightShift .signalMetaLine,
    - 45:.nightShift .headerCopy p,

## routes/tea-feed.todo.md

- File: src/app/(app)/tea/page.tsx
  - Anchors:
    - 125:export default function TeaFeedPage() {
    - 614:      className={clsx(styles.feedTab, activeTab === tab && styles.feedTabActive)}
    - 625:    <main className={styles.page}>
    - 626:      <div className={clsx(styles.bgAtmosphere, nightlyMode && styles.bgAtmosphereNightly)} />
    - 627:      <div className={clsx(styles.shootingStar, shootingStar && styles.shootingStarFire)} />
    - 629:        <div className={clsx(styles.toast, toast.kind === 'success' ? styles.toastSuccess : toast.kind === 'error' ? styles.toastError : styles.toastInfo)}>
    - 634:      <div className={styles.appShell}>
    - 635:        <AppTopBack className={styles.teaBackCta} onClick={() => sfx.legalNavigate()} />
    - 636:        <header className={styles.teaHeader}>
    - 637:          <div className={styles.teaHeaderInner}>
- File: src/app/(app)/tea/tea-feed.module.css
  - Anchors:
    - 1:.page {
    - 8:.toast {
    - 24:.toastSuccess {
    - 29:.toastError {
    - 34:.toastInfo {
    - 39:.teaBackCta {
    - 43:.bgAtmosphere {
    - 55:.bgAtmosphereNightly {
    - 62:.shootingStar {
    - 77:.shootingStarFire {

## routes/tea-blueprint.todo.md

- File: src/app/(app)/tea-blueprint/page.tsx
  - Anchors:
    - 161:export default function TeaBlueprintPage() {
    - 178:    <main className={styles.page}>
    - 179:      <AppTopDiscoverCta className={styles.topBack} label="Back to Discover" onClick={() => sfx.legalNavigate()} />
    - 181:      <div className={styles.chrome}>
    - 182:        <div className={styles.compareBadge}>Blueprint comparison build</div>
    - 183:        <Link href="/tea" className={styles.compareLink} onClick={() => sfx.teaComposeOpen()}>
    - 189:      <div className={styles.paperField}>
    - 190:        <div className={styles.paperNoise} aria-hidden="true" />
    - 191:        <div className={styles.paperFoldV} aria-hidden="true" />
    - 192:        <div className={styles.paperFoldH} aria-hidden="true" />
- File: src/app/(app)/tea-blueprint/tea-blueprint.module.css
  - Anchors:
    - 1:.page {
    - 10:.topBack {
    - 14:.chrome {
    - 25:.compareBadge,
    - 26:.compareLink {
    - 40:.compareBadge {
    - 48:.compareLink {
    - 54:.paperField {
    - 66:.paperNoise,
    - 67:.paperFoldV,

## routes/pulse.todo.md

- File: src/app/(app)/pulse/page.tsx
  - Anchors:
    - 44:export default function PulsePage() {
    - 143:    <div className={styles.scope}>
    - 146:      <div className={styles.header}>
    - 147:        <PoolBGlassPanel size="md" className={styles.headerPanel}>
    - 148:          <p className={styles.eyebrow}>PULSE • LIKES</p>
    - 153:      <div className={styles.list}>
    - 155:          <PoolBGlassPanel className={styles.emptyBox}>
    - 156:            <p className={styles.loadingBody}>Reading the field...</p>
    - 159:          <PoolBGlassPanel className={styles.emptyBox}>
    - 160:            <p className={styles.emptyEyebrow}>Likes you received</p>
- File: src/app/(app)/pulse/pulse-inbox.module.css
  - Anchors:
    - 1:.scope {
    - 13:.scope::after {
    - 23:.backCta {
    - 27:.header {
    - 31:.headerPanel {
    - 35:.eyebrow {
    - 44:.list {
    - 53:.card {
    - 66:.card::before {
    - 76:.avatar {

## routes/lens.todo.md

- File: src/app/(app)/lens/page.tsx
  - Anchors:
    - 51:    <div className={styles.toggleRow}>
    - 52:      <div className={styles.toggleMeta}>
    - 53:        <p className={styles.toggleTitle}>{title}</p>
    - 54:        <p className={styles.toggleSubtitle}>{subtitle}</p>
    - 63:        className={`${styles.toggle} ${checked ? styles.toggleOn : ''}`}
    - 65:        <span className={styles.toggleKnob} />
    - 71:export default function LensPage() {
    - 169:      <main className={styles.page}>
    - 170:        <PoolBGlassPanel className={styles.zone}>
    - 171:          <p className={styles.loadingText}>Calibrating lens…</p>
- File: src/app/(app)/lens/lens.module.css
  - Anchors:
    - 1:.page {
    - 8:.zone {
    - 12:.notice {
    - 22:.loadingText {
    - 31:.identityCard {
    - 39:.identityHead {
    - 44:.photoWrap {
    - 54:.photo {
    - 61:.photoFallback {
    - 73:.identityMeta {

## routes/settings.todo.md

- File: src/app/(app)/settings/page.tsx
  - Anchors:
    - 158:    <div className={styles.toggleRow}>
    - 159:      <div className={styles.toggleRowHead}>
    - 160:        <div className={styles.toggleMeta}>
    - 161:          <div className={styles.toggleTitleWrap}>
    - 162:            <span className={styles.iconWrap}>{icon}</span>
    - 163:            <div className={styles.toggleTitleFlow}>
    - 164:              <p className={styles.toggleTitle}>{title}</p>
    - 165:              {localOnly ? <span className={styles.unsyncedTag}>local only</span> : null}
    - 168:          <p className={styles.toggleDescription}>{description}</p>
    - 174:          className={`${styles.toggle} ${checked ? onClass : ''}`}
- File: src/app/(app)/settings/settings.module.css
  - Anchors:
    - 1:.scope {
    - 20:.leftBackCta {
    - 24:.loadingWrap {
    - 32:.loadingText {
    - 40:.content {
    - 47:.heroCard,
    - 48:.sectionCard,
    - 49:.toast,
    - 50:.saveRail {
    - 59:.heroCard {

## routes/contact.todo.md

- File: src/app/(app)/contact/page.tsx
  - Anchors:
    - 22:export default function ContactPage() {
    - 44:    <div className={styles.page}>
    - 47:      <main className={styles.content}>
    - 48:        <header className={styles.header}>
    - 49:          <PoolBGlassPanel size="md" className={styles.headerPanel}>
    - 50:            <p className={styles.eyebrow}>Support • Contact</p>
    - 52:            <p className={styles.intro}>
    - 59:        <section className={styles.stack} aria-label="Support options">
    - 60:          <PoolBGlassPanel className={styles.card}>
    - 61:            <div className={styles.cardTop}>
- File: src/app/(app)/contact/contact.module.css
  - Anchors:
    - 1:.page {
    - 23:.page::before {
    - 36:.page::after {
    - 46:.content {
    - 54:.header {
    - 59:.headerPanel {
    - 65:.eyebrow {
    - 74:.intro {
    - 82:.stack {
    - 87:.card {

## routes/faq.todo.md

- File: src/app/(app)/faq/page.tsx
  - Anchors:
    - 6:export default function FaqPage() {

## routes/terms.todo.md

- File: src/app/(app)/terms/page.tsx
  - Anchors:
    - 6:export default function TermsPage() {

## routes/privacy.todo.md

- File: src/app/(app)/privacy/page.tsx
  - Anchors:
    - 6:export default function PrivacyPage() {

## routes/pool-b-room.todo.md

- File: src/app/(app)/pool-b/page.tsx
  - Anchors:
    - 151:export default function PoolBRoomPage() {
    - 757:      <main className={styles.scope}>
    - 759:        <PoolBGlassPanel className={styles.card}>
    - 760:          <p className={styles.eyebrow}>Pool B V2</p>
    - 761:          <h1 className={styles.title}>Corridor Room is not enabled</h1>
    - 762:          <p className={styles.body}>Your account is still on the legacy pair-orbit flow. Continue in transmissions while rollout opens.</p>
    - 763:          <Link href="/chat" className={styles.primaryBtn} onClick={() => sfx.poolRoomNavigate()}>Open Transmissions</Link>
    - 771:      <main className={styles.scope}>
    - 773:        <PoolBGlassPanel className={styles.card}>
    - 774:          <p className={styles.eyebrow}>Pool B</p>
- File: src/app/(app)/pool-b/pool-b-room.module.css
  - Anchors:
    - 1:.scope {
    - 8:.card {
    - 13:.eyebrow {
    - 22:.title {
    - 32:.body {
    - 39:.notice {
    - 51:.scope > *:nth-child(1) { animation-delay: 0ms; }
    - 52:.scope > *:nth-child(2) { animation-delay: 40ms; }
    - 53:.scope > *:nth-child(3) { animation-delay: 80ms; }
    - 54:.scope > *:nth-child(4) { animation-delay: 120ms; }

## shared/layout-globals.todo.md

- File: src/app/(app)/layout.tsx
  - Anchors:
    - 7:export default function AppLayout({ children }: { children: React.ReactNode }) {
    - 15:    <div className="app-shell min-h-screen" style={{ background: 'var(--void)' }}>
    - 17:        <div className="top-mute-wrap" style={{ position: 'fixed', top: 'calc(16px + env(safe-area-inset-top))', right: 16, zIndex: 50 }}>
- File: src/app/globals.css
  - Anchors:
    - 193:.global-starfield {
    - 243:.app-shell {
    - 274:.font-serif           { font-family: 'DM Serif Display', serif; }
    - 275:.font-display-premium { font-family: 'Cormorant Garamond', serif; }
    - 276:.font-handwritten     { font-family: 'Caveat', cursive; }
    - 279:.font-mono { font-family: 'DM Mono', monospace; }
    - 281:.route-motion {
    - 285:.route-motion--fade-up {
    - 289:.route-motion--slide-up {
    - 293:.route-motion--slide-right {

## shared/motion-page.todo.md

- File: src/components/animation/MotionPage.tsx
  - Anchors:
    - 15:export function MotionPage({

## shared/bottom-nav.todo.md

- File: src/components/BottomNav.tsx
  - Anchors:
    - 47:export default function BottomNav() {
    - 215:      <Link key={href} href={href} className={`bottom-nav-item ${toneClass} ${active ? 'is-active' : ''}`} onClick={() => {
    - 218:        <span className="bottom-nav-icon-wrap">
    - 219:          <Icon size={NAV_ICON_SIZE} active={active} className="bottom-nav-icon" />
    - 221:        <span className="bottom-nav-label">{label}</span>
    - 230:        className={`bottom-nav-pool-switch ${switching ? 'is-switching' : ''}`}
    - 235:        <span className="bottom-nav-switch-halo" />
    - 236:        <span className="bottom-nav-astrolabe" aria-hidden="true">
    - 237:          <span className="bottom-nav-ring bottom-nav-ring-outer lit" />
    - 238:          <span className="bottom-nav-ring bottom-nav-ring-mid lit" />

## shared/side-nav.todo.md

- File: src/components/SideNav.tsx
  - Anchors:
    - 12:export default function SideNav() {
    - 110:      <div ref={notifRef} className={`side-notif-wrap ${open ? 'is-hidden' : ''}`}>
    - 113:          className={`side-notif-toggle ${notifOpen ? 'is-active' : ''}`}
    - 127:            <path className="side-notif-icon-path" d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    - 128:            <path className="side-notif-icon-path" d="M13.73 21a2 2 0 0 1-3.46 0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    - 130:          {unreadCount > 0 ? <span className="side-notif-badge" aria-hidden="true">{Math.min(unreadCount, 9)}</span> : null}
    - 137:        className={`side-menu-toggle ${open ? 'is-active' : ''}`}
    - 148:        className={`side-menu-overlay ${open ? 'open' : ''}`}
    - 157:          className={`side-menu-drawer ${open ? 'open' : ''}`}
    - 161:          <div className="side-menu-head">

## shared/top-controls.todo.md

- File: src/components/AppTopBack.tsx
  - Anchors:
    - 12:export default function AppTopBack({ className = '', label = 'Return to the Field', onClick }: AppTopBackProps) {
    - 14:    <div className={`app-top-back-wrap ${className}`.trim()}>
    - 15:      <Link href="/discover" className="app-top-back-cta" onClick={onClick}>
- File: src/components/AppTopDiscoverCta.tsx
  - Anchors:
    - 13:export default function AppTopDiscoverCta({ className = '', label = 'Back to Discover', onClick }: AppTopDiscoverCtaProps) {
    - 30:    <div className={`app-top-back-wrap ${className}`.trim()}>
    - 31:      <Link href={target} className="app-top-back-cta" onClick={onClick}>

## shared/notifications-dropdown.todo.md

- File: src/components/notifications/NotificationDropdown.tsx
  - Anchors:
    - 17:export default function NotificationDropdown({ id, onUnreadCountChange, onItemNavigate, onFooterNavigate, onRetry }: NotificationDropdownProps) {
    - 78:    <section id={id} className={styles.panel} role="dialog" aria-label="Notifications">
    - 79:      <header className={styles.head}>
    - 80:        <h3 className={styles.title}>Notifications</h3>
    - 81:        <span className={styles.badge}>{unreadCount} unread</span>
    - 85:        <p className={styles.statusCopy}>Loading signal feed…</p>
    - 89:        <div className={styles.errorCard}>
    - 90:          <p className={styles.statusCopy}>{error}</p>
    - 91:          <button type="button" className={styles.retryButton} onClick={() => {
    - 101:        <ul className={styles.list}>
- File: src/components/notifications/notification-dropdown.module.css
  - Anchors:
    - 1:.panel {
    - 21:.head {
    - 28:.title {
    - 36:.badge {
    - 48:.list {
    - 56:.item {
    - 62:.itemUnread {
    - 67:.itemButton {
    - 78:.itemTop {
    - 85:.itemTitle {

## shared/discover-search-sheet.todo.md

- File: src/components/discover/DiscoverSearchSheet.tsx
  - Anchors:
    - 22:export default function DiscoverSearchSheet({
    - 64:      className={styles.overlay}
    - 71:      <section className={styles.sheet} onClick={(event) => event.stopPropagation()}>
    - 72:        <div className={styles.header}>
    - 74:            <p className={styles.eyebrow}>{eyebrow}</p>
    - 75:            <h2 className={styles.title}>{title}</h2>
    - 77:          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close search">
    - 82:        <label className={styles.searchField}>
    - 90:            className={styles.input}
    - 97:              className={styles.clearBtn}
- File: src/components/discover/discover-search-sheet.module.css
  - Anchors:
    - 1:.overlay {
    - 17:.sheet {
    - 31:.sheet::-webkit-scrollbar {
    - 35:.header {
    - 42:.eyebrow {
    - 51:.title {
    - 60:.closeBtn {
    - 74:.closeBtn:hover {
    - 79:.searchField {
    - 91:.input {

## shared/night-mode-provider.todo.md

- File: src/components/night-mode-provider.tsx
  - Anchors:
    - 4:export function NightModeProvider() {

## shared/poolb-primitives.todo.md

- File: src/components/poolb/primitives.tsx
  - Anchors:
    - 8:export function PoolBGlassPanel({
    - 19:      className={clsx(
    - 32:export function PoolBSectionHeader({
    - 42:    <header className={clsx(styles.sectionHead, className)}>
    - 43:      <h2 className={styles.sectionTitle}>{title}</h2>
    - 44:      {meta ? <p className={styles.sectionMeta}>{meta}</p> : null}
    - 49:export function PoolBAccentChip({
    - 58:  return <span className={clsx(styles.chip, styles[tone], className)}>{children}</span>
    - 61:export function PoolBPillButton({
    - 71:    <button type={type} className={clsx(styles.pillButton, ghost && styles.ghost, className)} {...props}>
- File: src/components/poolb/poolb-primitives.module.css
  - Anchors:
    - 1:.glassPanel {
    - 11:.glassPanel::before {
    - 20:.glassPadSm {
    - 24:.glassPadMd {
    - 28:.glassPadLg {
    - 32:.sectionHead {
    - 39:.sectionTitle {
    - 49:.sectionMeta {
    - 58:.chip {
    - 74:.chip.sage {

## shared/hostel-map.todo.md

- File: src/components/ui/HostelMap.tsx
  - Anchors:
    - 76:    <div className="min-h-screen bg-[#0a0a0f] text-white font-sans overflow-hidden relative">
    - 78:      <div className="absolute inset-0 bg-[radial-gradient(#ffffff10_1px,transparent_1px)] bg-[length:4px_4px] pointer-events-none" />
    - 81:      <div className="pt-8 pb-4 text-center">
    - 82:        <div className="text-3xl font-bold tracking-[4px] text-white/90">HOSTEL</div>
    - 83:        <div className="text-xs uppercase tracking-[3px] text-white/40 mt-1">TAP A ZONE, THEN YOUR CLUSTER</div>
    - 87:      <div className="relative mx-auto max-w-[420px] h-[520px] bg-[#111118] rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
    - 91:          <div className="relative w-full h-full">
    - 93:            <div className="absolute inset-4 border border-white/5 rounded-2xl" />
    - 99:                className="absolute cursor-pointer transition-all hover:scale-105 active:scale-95 group"
    - 110:                  className="absolute inset-0 rounded-full border-2 border-transparent group-hover:border-white/30 transition-all"

## shared/icons.todo.md

- File: src/components/icons/index.tsx
  - Anchors:
    - 25:      className={className}
    - 66:  <svg {...navSvg(size)} className={className}>
    - 75:  <svg {...navSvg(size)} className={className}>
    - 99:  <svg {...navSvg(size)} className={className}>
    - 108:  <svg {...navSvg(size)} className={className}>
    - 137:  <svg {...navSvg(size)} className={className}>
    - 158:  <svg {...navSvg(size)} className={className} viewBox="0 0 14 14">
    - 171:  <svg {...navSvg(size)} className={className} viewBox="0 0 12 12">
    - 184:  <svg {...navSvg(size)} className={className} viewBox="0 0 12 12">
    - 197:  <svg {...navSvg(size)} className={className} viewBox="0 0 14 14">
- File: src/components/icons/nav-icons.tsx
  - Anchors:
    - 15:  <svg {...d(size)} className={className}>
    - 39:  <svg {...d(size)} className={className}>
    - 55:  <svg {...d(size)} className={className}>
    - 73:  <svg {...d(size)} className={className}>
    - 95:  <svg {...d(size)} className={className}>
    - 126:  <svg {...d(size)} className={className}>
    - 142:  <svg {...d(size)} className={className}>
    - 163:  <svg {...d(size)} className={className}>
    - 178:  <svg {...d(size)} className={className}>
    - 197:  <svg {...d(size)} className={className}>
- File: src/components/icons/discover-b-icons.tsx
  - Anchors:
    - 16:  <svg {...d(size)} className={className}>
    - 29:  <svg {...d(size)} className={className}>
    - 44:  <svg {...d(size)} className={className}>
    - 58:  <svg {...d(size)} className={className}>
    - 74:  <svg {...d(size)} className={className}>
    - 88:  <svg {...d(size)} className={className}>
    - 102:  <svg {...d(size)} className={className}>
    - 120:  <svg {...d(size)} className={className}>

