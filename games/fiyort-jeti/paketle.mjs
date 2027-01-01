// Oyunu tek dosyalık indirilebilir HTML yapar: node paketle.mjs → indir.html
// Kod veya arazi değişince yeniden çalıştır.
import { readFileSync as oku, writeFileSync as yaz } from 'node:fs';
import { createHash } from 'node:crypto';
const D = new URL('./', import.meta.url), o = (a, k = 'utf8') => oku(new URL(a, D), k);
const guvenli = x => JSON.stringify(x).replace(/</g, '\\u003c');
// Bağımlılık sırası: her modül yalnızca kendinden öncekileri içe aktarabilir.
const SIRA = ['lib/three.core.js', 'lib/three.module.js', 'haritalar.js', 'ucaklar.js', 'sehir.js', 'dunya.js', 'efekt.js', 'deniz-trafik.js', 'goruntu.js', 'jet.js', 'carpisma.js', 'ses.js', 'ag.js', 'oyun.js'];
const mod = SIRA.map(a => [a.split('/').pop(), o(a)]);
const gorulen = new Set();
for (const [a, s] of mod) { for (const m of s.matchAll(/^(?:import|export)[^;'"]*?from\s*['"]([^'"]+)['"]/gm)) { const h = m[1] === 'three' ? 'three.module.js' : m[1].replace('./', ''); if (!gorulen.has(h)) throw new Error(`${a}: ${m[1]} sırada önce değil`); } gorulen.add(a); }
const arazi = Object.fromEntries(['fiyort', 'kanyon', 'adalar', 'kutup', 'bogaz', 'metropol', 'col', 'volkan', 'karst', 'alp', 'sonbahar', 'colsehir', 'istanbul'].map(h => [h, o(`arazi-${h}.bin`, 'base64')]));
const acilis = `
const MOD=${guvenli(mod)},ARAZI=${guvenli(arazi)},PEER=${guvenli(o('lib/peerjs.min.js'))};
const bl=(x,t)=>URL.createObjectURL(new Blob([x],{type:t})),ham=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
window.FJ_ARAZI={};for(const h in ARAZI)FJ_ARAZI[h]=bl(ham(ARAZI[h]),'application/octet-stream');window.FJ_PEER=bl(PEER,'text/javascript');
const url={};let son;for(const [a,s] of MOD){son=url[a]=bl(s.replace(/(from\\s*)(['"])([^'"]+)\\2/g,(t,f,q,y)=>{const h=url[y==='three'?'three.module.js':y.replace('./','')];return h?f+q+h+q:t}),'text/javascript')}
import(son).catch(e=>{console.error(e);document.getElementById('yukS').textContent='Oyun açılamadı: '+e.message});
`;
const degis = (s, a, b) => { if (!s.includes(a)) throw new Error('bulunamadı: ' + a); return s.replace(a, () => b); };
// Site sayfası: her modülün adresine kodun özetinden sürüm eklenir; tarayıcı yeni sayfayı sakladığı eski kodla karıştıramaz.
const yol = '../fiyort-jeti.html', ham0 = o(yol), oz = createHash('sha256'); for (const [a, s] of mod) oz.update(a + s.replace(/\r/g, '')); const surum = oz.digest('hex').slice(0, 10);
const harita = { three: './fiyort-jeti/lib/three.module.js' }; for (const a of SIRA) if (!a.startsWith('lib/')) harita[`./fiyort-jeti/${a}`] = `./fiyort-jeti/${a}?v=${surum}`;
const im = `<script type="importmap">${JSON.stringify({ imports: harita })}</script>`, giris = `<script type="module" src="./fiyort-jeti/oyun.js?v=${surum}"></script>`, tek = (s, r, b) => { if (!r.test(s)) throw new Error('bulunamadı: ' + r); return s.replace(r, () => b); };
const sayfa = tek(tek(ham0, /<script type="importmap">.*?<\/script>/, im), /<script type="module" src="\.\/fiyort-jeti\/oyun\.js[^"]*"><\/script>/, giris); if (sayfa !== ham0) yaz(new URL(yol, D), sayfa); console.log('sürüm', surum);
let h = sayfa.replace(/\r/g, '');
h = degis(h, im + '\n', '<meta name="robots" content="noindex">\n');
h = degis(h, 'href="../favicon.svg"', 'href="https://keremsarpb-web.github.io/favicon.svg"');
h = degis(h, giris, `<script>${acilis}</script>`);
h = degis(h, '<script src="../guncel.js"></script>\n', '');
yaz(new URL('indir.html', D), h);
console.log('indir.html', (h.length / 1048576).toFixed(1), 'MB');
