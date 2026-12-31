// Online: oda kuran kişi merkezdir, katılanların iletilerini diğerlerine dağıtır (PeerJS, oda kodu).
const ON = 'fiyortjeti-ksb-', EN_COK = 8;
const kodUret = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPRSTUVYZ23456789'[Math.random() * 28 | 0]).join('');
const temiz = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
function peerYukle() { return window.Peer ? Promise.resolve() : new Promise((ok, h) => { const s = document.createElement('script'); s.src = window.FJ_PEER || new URL('./lib/peerjs.min.js', import.meta.url).href; s.onload = ok; s.onerror = () => h(new Error('Online kütüphanesi yüklenemedi.')); document.head.append(s); }); }
export class Ag {
  constructor(olay) { this.olay = olay; this.id = null; this.kod = ''; this.b = new Map(); this.peer = null; this.evSahibi = false; this.sira = 1; }
  get acik() { return !!this.peer && this.id !== null; }
  async kur(ben, harita) { this.kapat(); await peerYukle(); this.evSahibi = true; this.ben = ben; this.harita = harita; this.kisi = new Map([['0', ben]]);
    return new Promise((ok, h) => { const dene = k => { const kod = kodUret(), p = this.peer = new Peer(ON + kod, { debug: 0 }); let acildi = false; const sure = setTimeout(() => { if (!acildi) { this.kapat(); h(new Error('Sunucuya bağlanılamadı. İnternetini kontrol et.')); } }, 15000);
      p.on('open', () => { if (acildi) return; acildi = true; clearTimeout(sure); this.id = '0'; this.kod = kod; ok(kod); }); p.on('connection', c => this.yeni(c)); p.on('disconnected', () => { if (this.peer === p && !p.destroyed) try { p.reconnect(); } catch (e) {} });
      p.on('error', e => { if (acildi) return; clearTimeout(sure); p.destroy(); if (e.type === 'unavailable-id' && k < 4) dene(k + 1); else { this.kapat(); h(new Error('Oda kurulamadı. İnternetini kontrol et.')); } }); }; dene(0); }); }
  yeni(c) { let id = null; const cik = () => { if (id && this.b.delete(id)) { this.kisi.delete(id); this.dagit({ y: 'cik', i: id }); this.olay({ y: 'cik', i: id }); } };
    c.on('data', d => { if (!d || typeof d !== 'object') return; if (!id) { if (d.y !== 'gel') return; if (this.b.size >= EN_COK - 1) { c.send({ y: 'dolu' }); setTimeout(() => c.close(), 500); return; } id = String(this.sira++); const k = { ad: temiz(d.ad, 14) || 'Pilot', tip: temiz(d.tip, 12), boya: temiz(d.boya, 12) }; this.b.set(id, c); c.send({ y: 'hos', i: id, harita: this.harita, kisiler: [...this.kisi] }); this.kisi.set(id, k); this.dagit({ y: 'yeni', i: id, k }, id); this.olay({ y: 'yeni', i: id, k }); return; }
      if (!['s', 'vur', 'fuze', 'oldu', 'fisek', 'k', 'sin'].includes(d.y)) return; d.i = id; if (d.y === 'k') { d.k = { ad: temiz(d.k?.ad, 14) || 'Pilot', tip: temiz(d.k?.tip, 12), boya: temiz(d.k?.boya, 12) }; this.kisi.set(id, d.k); } this.dagit(d, id); this.olay(d); }); c.on('close', cik); c.on('error', cik); }
  async katil(kod, ben) { this.kapat(); await peerYukle(); this.evSahibi = false; kod = kod.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return new Promise((ok, h) => { const p = this.peer = new Peer({ debug: 0 }); let bitti = false; const hata = m => { if (bitti) return; bitti = true; clearTimeout(sure); this.kapat(); h(new Error(m)); }; const sure = setTimeout(() => hata('Odaya bağlanılamadı. Kodu ve interneti kontrol et.'), 18000);
      p.on('error', e => hata(e.type === 'peer-unavailable' ? 'Bu kodla açık oda bulunamadı.' : 'Bağlantı kurulamadı.')); p.on('open', () => { const c = this.c = p.connect(ON + kod, { reliable: true, serialization: 'json' }); c.on('open', () => c.send({ y: 'gel', ...ben })); c.on('close', () => { if (bitti && this.c === c) { this.kapat(); this.olay({ y: 'koptu' }); } else hata('Oda kapandı.'); });
        c.on('data', d => { if (!d || typeof d !== 'object') return; if (d.y === 'dolu') return hata('Oda dolu (en çok 8 kişi).'); if (d.y === 'hos') { bitti = true; clearTimeout(sure); this.id = String(d.i); this.kod = kod; ok(d); return; } this.olay(d); }); }); }); }
  dagit(d, haric) { for (const [i, c] of this.b) if (i !== haric && c.open) c.send(d); }
  yolla(d) { if (!this.acik) return; if (this.evSahibi) { d.i = '0'; if (d.y === 'k') this.kisi.set('0', d.k); this.dagit(d); } else if (this.c?.open) this.c.send(d); }
  kapat() { const p = this.peer; this.peer = null; this.c = null; this.id = null; this.kod = ''; this.b = new Map(); if (p) try { p.destroy(); } catch (e) {} }
}
