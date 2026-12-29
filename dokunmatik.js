// KSB Games ortak dokunmatik kontrol katmanı.
// Klavye + fare ile oynanan oyunlara telefon ve tablette joystick, bakış ve tuşlar ekler.
// Oyun koduna dokunmaz: dokunuşları oyunun zaten dinlediği klavye ve fare olaylarına çevirir.
// Kullanım (oyun sayfasında, oyun betiğinden ÖNCE):
//   <script>window.KSB_DOKUNMATIK = { tuslar: [['Zıpla', 'Space'], ['Ateş', 'fare0'], ...] };</script>
//   <script src="../dokunmatik.js"></script>
// Ayarlar: yon (joystick tuşları [ileri, sol, geri, sag]), kos (sonuna kadar itince basılan tuş),
//   tuslar [[yazı, eylem, {tik:true}]] eylem: 'KeyE' gibi tuş kodu, 'fare0' sol tık, 'fare2' sağ tık,
//   'teker+' / 'teker-' fare tekerleği, hassas (bakış hassasiyeti), dokunAtes (ekrana kısa dokunmak = eylem),
//   hemen (oyun fare kilidi istemiyorsa: ekrana ilk dokunuşta kontroller açılır).
(() => {
  const dokunmatik = matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  if (!dokunmatik || /[?&]dokunmatik=0/.test(location.search)) return;
  const A = Object.assign({ yon: ['KeyW', 'KeyA', 'KeyS', 'KeyD'], kos: 'ShiftLeft', tuslar: [], hassas: 1, dokunAtes: null }, window.KSB_DOKUNMATIK || {});

  // ---- sahte fare kilidi: telefonda gerçek kilit yok, oyun kilitli sansın ----
  let kilitli = null;
  const kilitOlay = (ad) => document.dispatchEvent(new Event(ad));
  try {
    Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get() { return kilitli; } });
    Element.prototype.requestPointerLock = function () {
      kilitli = this; setTimeout(() => { kilitOlay('pointerlockchange'); guncelle(); });
      return Promise.resolve();
    };
    Document.prototype.exitPointerLock = function () {
      if (!kilitli) return; kilitli = null; birak(); setTimeout(() => { kilitOlay('pointerlockchange'); guncelle(); });
    };
  } catch (e) {}

  // ---- sahte olaylar ----
  const KOD = { Space: [' ', 32], ShiftLeft: ['Shift', 16], ShiftRight: ['Shift', 16], Escape: ['Escape', 27], Enter: ['Enter', 13], Tab: ['Tab', 9],
    ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39] };
  const tusBilgi = (code) => {
    if (KOD[code]) return KOD[code];
    let m = /^Key([A-Z])$/.exec(code); if (m) return [m[1].toLowerCase(), m[1].charCodeAt(0)];
    m = /^Digit(\d)$/.exec(code); if (m) return [m[1], 48 + +m[1]];
    return [code, 0];
  };
  const basik = new Set();
  function tus(code, asagi) {
    if (asagi ? basik.has(code) : !basik.has(code)) return;
    asagi ? basik.add(code) : basik.delete(code);
    const [key, kc] = tusBilgi(code);
    const ev = new KeyboardEvent(asagi ? 'keydown' : 'keyup', { code, key, bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'keyCode', { get: () => kc }); Object.defineProperty(ev, 'which', { get: () => kc });
    (document.activeElement && document.activeElement !== document.body && document.activeElement.tagName !== 'IFRAME' ? document.activeElement : document.body).dispatchEvent(ev);
  }
  const hedef = () => kilitli || enBuyukTuval() || document.body;
  function enBuyukTuval() { let b = null, s = 0; for (const c of document.querySelectorAll('canvas')) { const r = c.getBoundingClientRect(), a = r.width * r.height; if (a > s) { s = a; b = c; } } return b; }
  const cx = () => innerWidth / 2, cy = () => innerHeight / 2;
  function fare(tur, dugme, dx = 0, dy = 0) {
    const t = hedef(), btns = tur.endsWith('up') ? 0 : (dugme === 2 ? 2 : 1);
    const o = { bubbles: true, cancelable: true, clientX: cx(), clientY: cy(), button: dugme, buttons: btns, view: window };
    if (tur === 'mousedown' || tur === 'mouseup' || tur === 'mousemove') {
      const pt = tur.replace('mouse', 'pointer');
      try { const p = new PointerEvent(pt, { ...o, pointerId: 77, pointerType: 'mouse', isPrimary: true }); if (tur === 'mousemove') { Object.defineProperty(p, 'movementX', { get: () => dx }); Object.defineProperty(p, 'movementY', { get: () => dy }); } t.dispatchEvent(p); } catch (e) {}
    }
    const ev = new MouseEvent(tur, o);
    Object.defineProperty(ev, 'movementX', { get: () => dx }); Object.defineProperty(ev, 'movementY', { get: () => dy });
    t.dispatchEvent(ev);
    if (tur === 'mouseup' && dugme === 0) t.dispatchEvent(new MouseEvent('click', o));
  }
  const fareBasik = new Set();
  function fareDugme(d, asagi) { if (asagi === fareBasik.has(d)) return; asagi ? fareBasik.add(d) : fareBasik.delete(d); fare(asagi ? 'mousedown' : 'mouseup', d); }
  function teker(y) { const ev = new WheelEvent('wheel', { deltaY: y, deltaMode: 0, bubbles: true, cancelable: true, clientX: cx(), clientY: cy() }); hedef().dispatchEvent(ev); }
  function eylem(e, asagi) {
    if (!e) return;
    if (e === 'fare0') return fareDugme(0, asagi);
    if (e === 'fare2') return fareDugme(2, asagi);
    if (e === 'teker+') return asagi && teker(120);
    if (e === 'teker-') return asagi && teker(-120);
    if (e === 'durdur') return asagi && (tus('Escape', true), tus('Escape', false), document.exitPointerLock());
    tus(e, asagi);
  }
  function birak() { for (const k of [...basik]) tus(k, false); for (const d of [...fareBasik]) fareDugme(d, false); }

  // ---- arayüz ----
  const st = document.createElement('style');
  st.textContent = `
  #ksbT{position:fixed;inset:0;z-index:2147483600;pointer-events:none;font:700 14px/1.1 system-ui,sans-serif;color:#fff;-webkit-user-select:none;user-select:none;touch-action:none}
  #ksbT[hidden]{display:none!important}
  #ksbT,#ksbT *{letter-spacing:0;text-transform:none;font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box}
  #ksbT .joy{position:absolute;width:128px;height:128px;margin:-64px 0 0 -64px;border-radius:50%;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.35);display:none}
  #ksbT .joy i{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px;border-radius:50%;background:rgba(255,255,255,.55)}
  #ksbT .ipucu{position:absolute;left:max(14px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));width:120px;height:120px;border-radius:50%;border:2px dashed rgba(255,255,255,.28);display:grid;place-items:center;font-size:12px;opacity:.8;text-align:center}
  #ksbT .tk{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(3,64px);gap:9px;direction:rtl;pointer-events:none}
  #ksbT button{pointer-events:auto;direction:ltr;width:64px;height:64px;border-radius:50%;border:2px solid rgba(255,255,255,.45);background:rgba(20,20,28,.45);color:#fff;font:inherit;font-size:13px;padding:2px;touch-action:none;-webkit-tap-highlight-color:transparent;backdrop-filter:blur(3px)}
  #ksbT button.ana{width:82px;height:82px;font-size:16px;background:rgba(230,70,50,.55);grid-row:span 2;align-self:end}
  #ksbT button.on{background:rgba(255,210,63,.7);color:#111}
  #ksbT .ust{position:absolute;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:10px;opacity:.75}
  #ksbT .ust button{width:40px;height:40px;font-size:16px}
  @media (max-height:430px){#ksbT .tk{grid-template-columns:repeat(3,54px);gap:7px}#ksbT button{width:54px;height:54px;font-size:12px}#ksbT button.ana{width:70px;height:70px}}`;
  const kok = document.createElement('div'); kok.id = 'ksbT'; kok.hidden = true;
  kok.innerHTML = '<div class="ipucu">Sürükle:<br>yürü</div><div class="joy"><i></i></div><div class="tk"></div><div class="ust"></div>';
  const joy = kok.querySelector('.joy'), top_ = joy.firstChild, tk = kok.querySelector('.tk'), ust = kok.querySelector('.ust'), ipucu = kok.querySelector('.ipucu');
  function dugme(yer, yazi, e, sec = {}) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = yazi; if (sec.ana) b.className = 'ana';
    let acik = false;
    const bas = (ev) => { ev.preventDefault(); ev.stopPropagation(); if (sec.tik) { acik = !acik; b.classList.toggle('on', acik); eylem(e, acik); return; } b.classList.add('on'); eylem(e, true); if (sec.anlik) setTimeout(() => eylem(e, false), 60); };
    const kalk = (ev) => { ev.preventDefault(); ev.stopPropagation(); if (sec.tik) return; b.classList.remove('on'); if (!sec.anlik) eylem(e, false); };
    b.addEventListener('touchstart', bas, { passive: false }); b.addEventListener('touchend', kalk, { passive: false }); b.addEventListener('touchcancel', kalk, { passive: false });
    b.addEventListener('contextmenu', (ev) => ev.preventDefault());
    yer.appendChild(b); return b;
  }
  A.tuslar.forEach(([y, e, s], i) => dugme(tk, y, e, { ...(s || {}), ana: i === 0 && !(s && s.kucuk) }));
  dugme(ust, '⏸', 'durdur', { anlik: true });
  const tam = dugme(ust, '⛶', null);
  tam.addEventListener('touchend', () => { const d = document.documentElement; try { document.fullscreenElement ? document.exitFullscreen() : (d.requestFullscreen || d.webkitRequestFullscreen).call(d); screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) {} });
  if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) tam.remove();
  const ekle = () => { document.head.appendChild(st); document.body.appendChild(kok); };
  document.body ? ekle() : addEventListener('DOMContentLoaded', ekle);

  let ipucuT = 0;
  function guncelle() { kok.hidden = !kilitli; if (kilitli && !ipucuT) ipucuT = setTimeout(() => ipucu.style.display = 'none', 6000); if (!kilitli) { birak(); joyBit(); bakId = null; } }

  // ---- joystick ve bakış: oyun tuvaline gelen dokunuşlar ----
  let joyId = null, jx = 0, jy = 0, bakId = null, bx = 0, by = 0, bakT = 0, bakYol = 0;
  const R = 56;
  function joyBit() { joyId = null; joy.style.display = 'none'; for (const k of A.yon) tus(k, false); if (A.kos) tus(A.kos, false); }
  function joyYon(dx, dy) {
    const m = Math.hypot(dx, dy), k = Math.min(1, m / R), a = Math.atan2(dy, dx), x = Math.cos(a) * k, y = Math.sin(a) * k;
    top_.style.transform = `translate(${x * R}px,${y * R}px)`;
    const [i, s, g, sg] = A.yon, e = .32;
    tus(i, y < -e); tus(g, y > e); tus(s, x < -e); tus(sg, x > e);
    if (A.kos) tus(A.kos, k > .92 && y < -.5);
  }
  const oyunDokunusu = (t) => kilitli && !kok.contains(t.target) && !(t.target.closest && t.target.closest('button,input,a,select,textarea,[role=button]'));
  addEventListener('touchstart', (e) => {
    if (!kilitli && A.hemen) { const t = e.changedTouches[0], c = enBuyukTuval(); if (c && t.target === c) { e.preventDefault(); c.requestPointerLock(); return; } }
    if (!kilitli) return;
    for (const t of e.changedTouches) {
      if (!oyunDokunusu(t)) continue;
      e.preventDefault();
      if (t.clientX < innerWidth * .42 && joyId === null) { joyId = t.identifier; jx = t.clientX; jy = t.clientY; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; joy.style.display = 'block'; top_.style.transform = ''; ipucu.style.display = 'none'; }
      else if (bakId === null) { bakId = t.identifier; bx = t.clientX; by = t.clientY; bakT = performance.now(); bakYol = 0; }
    }
  }, { passive: false, capture: true });
  addEventListener('touchmove', (e) => {
    if (!kilitli) return;
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) { e.preventDefault(); joyYon(t.clientX - jx, t.clientY - jy); }
      else if (t.identifier === bakId) {
        e.preventDefault();
        const dx = (t.clientX - bx) * 1.6 * A.hassas, dy = (t.clientY - by) * 1.6 * A.hassas; bx = t.clientX; by = t.clientY; bakYol += Math.abs(dx) + Math.abs(dy);
        if (dx || dy) fare('mousemove', 0, dx, dy);
      }
    }
  }, { passive: false, capture: true });
  const son = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) joyBit();
      else if (t.identifier === bakId) {
        bakId = null;
        if (A.dokunAtes && performance.now() - bakT < 220 && bakYol < 14) { eylem(A.dokunAtes, true); setTimeout(() => eylem(A.dokunAtes, false), 80); }
      }
    }
  };
  addEventListener('touchend', son, { capture: true }); addEventListener('touchcancel', son, { capture: true });
  // kilitliyken dokunuşun tarayıcı tarafından fareye çevrilmesini (çift tık, yanlış tık) engelle
  for (const ad of ['mousedown', 'mouseup', 'click']) addEventListener(ad, (e) => { if (kilitli && e.isTrusted && e.sourceCapabilities?.firesTouchEvents) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  addEventListener('blur', birak);
  document.addEventListener('visibilitychange', () => { if (document.hidden) birak(); });
})();
