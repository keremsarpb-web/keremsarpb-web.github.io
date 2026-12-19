// Gökyüzü NYC – telefon ve tablet için dokunmatik kontroller
export const isTouch = (() => {
  let pref = 'auto'; try { pref = localStorage.getItem('gnyc-touchui') || 'auto'; } catch (e) {}
  if (pref === 'on') return true; if (pref === 'off') return false;
  try { return matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 1; } catch (e) { return 'ontouchstart' in window; }
})();

// Sol joystick: yukarı/aşağı gaz, sağ/sol dümen. Sağ alan: fare modunda kaydırarak nişan, manuel modda lövye.
export const tc = { lx: 0, ly: 0, rx: 0, ry: 0, fire: false, brake: false, active: false };

const CSS = `
#touch { position:fixed; inset:0; z-index:6; pointer-events:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; touch-action:none; }
#touch.hidden { display:none; }
#touch .z { position:absolute; pointer-events:auto; touch-action:none; }
#tAim { right:0; top:0; width:58%; height:100%; }
.tStick { width:132px; height:132px; border-radius:50%; background:rgba(255,255,255,.07); border:2px solid rgba(255,255,255,.28); }
.tKnob { position:absolute; left:50%; top:50%; width:58px; height:58px; margin:-29px 0 0 -29px; border-radius:50%; background:rgba(255,255,255,.28); border:2px solid rgba(255,255,255,.6); pointer-events:none; }
#tStickL { left:max(18px, env(safe-area-inset-left)); bottom:18px; }
#tStickL .lbl { position:absolute; left:0; right:0; top:-20px; text-align:center; font:700 12px Rajdhani, sans-serif; color:rgba(255,255,255,.75); letter-spacing:1px; }
#tStickR { display:none; position:absolute; pointer-events:none; }
.tb { position:absolute; pointer-events:auto; touch-action:none; width:60px; height:60px; border-radius:50%; background:rgba(5,12,20,.45); border:2px solid rgba(255,255,255,.4);
      color:#fff; font:700 12px Rajdhani, sans-serif; letter-spacing:.5px; display:flex; align-items:center; justify-content:center; text-align:center; line-height:1.05; backdrop-filter:blur(2px); }
.tb.on, .tb:active { background:rgba(79,195,255,.55); border-color:#9be7ff; }
.tb.big { width:86px; height:86px; font-size:16px; background:rgba(180,30,30,.45); border-color:rgba(255,140,140,.7); }
.tb.sq { width:48px; height:40px; border-radius:10px; font-size:11px; }
#tTop { position:absolute; top:48px; right:max(10px, env(safe-area-inset-right)); display:flex; gap:6px; pointer-events:none; }
#tTop .tb { position:static; }
#rotateHint { position:fixed; inset:0; z-index:50; display:none; align-items:center; justify-content:center; flex-direction:column; gap:14px; background:#071018; color:#e6f0f8; font:700 22px Rajdhani, sans-serif; text-align:center; padding:20px; }
#rotateHint .ph { width:70px; height:120px; border:4px solid #4fc3ff; border-radius:14px; animation:rot 1.6s ease-in-out infinite; }
@keyframes rot { 0%,30% { transform:rotate(0); } 60%,100% { transform:rotate(-90deg); } }
@media (orientation: portrait) { body.playing-touch #rotateHint { display:flex; } }
@media (max-height: 430px) { .tStick { width:112px; height:112px; } .tb { width:52px; height:52px; } .tb.big { width:74px; height:74px; } }
`;

let actions = {};
export function setupTouch(act) {
  if (!isTouch) return;
  actions = act;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'touch'; root.className = 'hidden';
  root.innerHTML = `
    <div class="z" id="tAim"></div>
    <div class="z tStick" id="tStickL"><div class="lbl">GAZ · DÜMEN</div><div class="tKnob" id="tKnobL"></div></div>
    <div class="tStick" id="tStickR"><div class="tKnob" id="tKnobR"></div></div>
    <div class="tb big" id="tFire" style="right:max(18px, env(safe-area-inset-right)); bottom:22px">ATEŞ</div>
    <div class="tb" id="tMsl" style="right:max(116px, calc(env(safe-area-inset-right) + 98px)); bottom:22px">FÜZE</div>
    <div class="tb" id="tBomb" style="right:max(24px, env(safe-area-inset-right)); bottom:120px">BOMBA</div>
    <div class="tb" id="tFlare" style="right:max(116px, calc(env(safe-area-inset-right) + 98px)); bottom:96px">FİŞEK</div>
    <div id="tTop">
      <div class="tb sq" id="tThr">GAZ</div><div class="tb sq" id="tGear">TAKIM</div><div class="tb sq" id="tFlap">FLAP</div><div class="tb sq" id="tBrake">FREN</div>
      <div class="tb sq" id="tCam">KAMERA</div><div class="tb sq" id="tSmoke">DUMAN</div><div class="tb sq" id="tMenu">MENÜ</div>
    </div>`;
  document.body.appendChild(root);
  const hint = document.createElement('div'); hint.id = 'rotateHint'; hint.innerHTML = '<div class="ph"></div>Telefonu yan çevir<br><small style="font-size:14px;opacity:.7">Uçuş yatay ekranda oynanır</small>'; document.body.appendChild(hint);
  const $ = (id) => document.getElementById(id);

  // sol joystick
  const stick = (el, knob, onMove) => {
    let id = null, cx = 0, cy = 0;
    const R = () => el.getBoundingClientRect().width / 2;
    const set = (x, y) => { const r = R(), d = Math.hypot(x, y), k = d > r ? r / d : 1; x *= k; y *= k; knob.style.transform = `translate(${x}px,${y}px)`; onMove(x / r, y / r); };
    el.addEventListener('pointerdown', (e) => { id = e.pointerId; try { el.setPointerCapture(id); } catch (_) {} const b = el.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; set(e.clientX - cx, e.clientY - cy); e.preventDefault(); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e.clientX - cx, e.clientY - cy); });
    const end = (e) => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; onMove(0, 0); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };
  stick($('tStickL'), $('tKnobL'), (x, y) => { tc.lx = Math.abs(x) < 0.15 ? 0 : x; tc.ly = Math.abs(y) < 0.15 ? 0 : y; });

  // sağ alan: kaydırarak nişan ya da sanal lövye
  const aimEl = $('tAim'), rs = $('tStickR'), rk = $('tKnobR');
  let aid = null, lx = 0, ly = 0, sx = 0, sy = 0;
  aimEl.addEventListener('contextmenu', (e) => e.preventDefault());
  aimEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { actions.mouseDown(e); return; } // tablette fare: nişan ve ateş
    if (aid !== null) return; aid = e.pointerId; try { aimEl.setPointerCapture(aid); } catch (_) {} lx = sx = e.clientX; ly = sy = e.clientY; e.preventDefault();
    if (!actions.mouseMode()) { rs.style.display = 'block'; rs.style.left = (sx - 66) + 'px'; rs.style.top = (sy - 66) + 'px'; }
  });
  aimEl.addEventListener('pointermove', (e) => {
    if (e.pointerId !== aid) return;
    if (actions.mouseMode()) { actions.aim((e.clientX - lx) * 1.7, (e.clientY - ly) * 1.7); lx = e.clientX; ly = e.clientY; }
    else { let x = e.clientX - sx, y = e.clientY - sy; const d = Math.hypot(x, y), r = 66, k = d > r ? r / d : 1; x *= k; y *= k; rk.style.transform = `translate(${x}px,${y}px)`; tc.rx = x / r; tc.ry = y / r; }
  });
  const aend = (e) => { if (e.pointerId !== aid) return; aid = null; tc.rx = tc.ry = 0; rs.style.display = 'none'; rk.style.transform = ''; };
  aimEl.addEventListener('pointerup', aend); aimEl.addEventListener('pointercancel', aend);

  // düğmeler
  const btn = (id, down, up) => { const el = $(id); el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('on'); down(); });
    const u = () => { el.classList.remove('on'); up && up(); }; el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); };
  btn('tFire', () => { tc.fire = true; }, () => { tc.fire = false; });
  btn('tBrake', () => { tc.brake = true; }, () => { tc.brake = false; });
  btn('tMsl', () => actions.missile()); btn('tBomb', () => actions.bomb()); btn('tFlare', () => actions.flare());
  btn('tGear', () => actions.key('KeyG')); btn('tFlap', () => actions.key('KeyF')); btn('tCam', () => actions.key('KeyC'));
  btn('tThr', () => actions.key('KeyR'));
  btn('tSmoke', () => actions.key('KeyK')); btn('tMenu', () => actions.menu());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}

export function showTouch(on) {
  if (!isTouch) return;
  const el = document.getElementById('touch'); if (el) el.classList.toggle('hidden', !on);
  document.body.classList.toggle('playing-touch', on);
  tc.active = on; if (!on) { tc.lx = tc.ly = tc.rx = tc.ry = 0; tc.fire = tc.brake = false; }
}
// silah durumuna göre düğmeleri göster
export function updateTouchButtons(st) {
  if (!isTouch) return;
  const vis = (id, v) => { const el = document.getElementById(id); if (el) el.style.display = v ? '' : 'none'; };
  vis('tFire', st.guns); vis('tMsl', st.msl > 0); vis('tBomb', st.bombs > 0); vis('tFlare', st.flares > 0);
  vis('tGear', st.gear); vis('tFlap', st.flaps);
  const th = document.getElementById('tThr'); if (th) { th.classList.toggle('on', st.thr > 0.05); th.textContent = st.thr > 0.05 ? `GAZ ${Math.round(st.thr * 100)}` : 'GAZ'; }
}
export function goFullscreenLandscape() {
  if (!isTouch) return;
  try { const d = document.documentElement; const p = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : null;
    if (p && p.then) p.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch (e) {}
}
