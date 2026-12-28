// KSB Games: ziyaretçide eski sürüm kalmasın. Bütün sayfalar bu dosyayı yükler.
// Sayfanın tarihi sunucudakiyle karşılaştırılır; elle sürüm numarası değiştirmek gerekmez.
(() => {
  if (!/^https?:$/.test(location.protocol)) return; // indirilip çift tıklanan oyunlar
  const kok = new URL('./', document.currentScript.src);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js', kok), { updateViaCache: 'none' }).catch(() => {});
  if (window.top !== window) return; // çerçevedeki oyunu dıştaki sayfa yeniler

  const benim = Date.parse(document.lastModified), adres = location.pathname;
  let son = 0, serit = null;
  async function denetle() {
    if (document.hidden || serit || Date.now() - son < 60000) return;
    son = Date.now();
    let yeni;
    try {
      const c = await fetch(adres, { method: 'HEAD', cache: 'no-store' });
      yeni = c.ok ? Date.parse(c.headers.get('Last-Modified')) : NaN;
    } catch (e) { return; }
    if (!(yeni > benim)) return;
    // Sayfa boştaysa sessizce yenile, oyun açıksa bölmeden haber ver
    let denendi = true;
    try { denendi = sessionStorage.getItem('ksb-guncel') === adres + yeni; sessionStorage.setItem('ksb-guncel', adres + yeni); } catch (e) {}
    if (denendi) return;
    if (window.KSB_BOSTA && window.KSB_BOSTA()) location.reload();
    else goster();
  }
  function goster() {
    serit = document.createElement('div');
    serit.setAttribute('role', 'status');
    serit.style.cssText = 'position:fixed;z-index:2147483647;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:10px;width:max-content;max-width:94vw;box-sizing:border-box;padding:8px 8px 8px 16px;border-radius:14px;background:#14161f;color:#fff;font:600 15px/1.3 system-ui,sans-serif;box-shadow:0 6px 24px #0008';
    const dugme = (t, stil, is) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = t; b.onclick = is;
      b.style.cssText = 'min-height:44px;padding:0 14px;border:0;border-radius:10px;cursor:pointer;font:inherit;' + stil;
      return b;
    };
    serit.append('Yeni sürüm geldi',
      dugme('Yenile', 'background:#ffd23f;color:#14161f', () => location.reload()),
      dugme('Sonra', 'background:transparent;color:#fff', () => serit.remove()));
    document.body.append(serit);
  }
  addEventListener('pageshow', denetle);
  document.addEventListener('visibilitychange', denetle);
  setInterval(denetle, 300000);
})();
