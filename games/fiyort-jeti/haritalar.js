// Haritalar: hem arazi üreticisi (node) hem oyun bu dosyayı okur.
const TAU = Math.PI * 2, L = 12288;
const dalga = (a) => z => { const p = z / L * TAU; let s = 0; for (const [g, k, f] of a) s += g * Math.sin(k * p + f); return s; };
const RAD = Math.PI / 180;
export const HARITA = {
  fiyort: { ad: 'Fiyort', alt: 'Gün batımı, köyler, asma köprüler', tur: 'dag', tohum: 0, merkez: dalga([[330, 1, 0], [170, 2, 1.3], [50, 4, .4]]), yari: dalga([[85, 3, 2], [45, 5, 0]]), yari0: 330, kopru: [2700, 8800], damla: 3e6,
    az: -.16, el: 10 * RAD, gun: [7.4, 3.55, 1.45], ust: [.30, .36, .52], alt_: [.17, .125, .10], sis: [.74, .52, .42], pus: 1, gokT: [1, 1, 1], gece: 0, bulut: 1,
    kaya: [[.115, .098, .085], [.40, .335, .27], [.33, .22, .15]], cim: [[.050, .075, .022], [.135, .125, .045]], cimE: 0, cimY: 340, kar: [470, 700], derin: [.0045, .024, .034], sig: [.035, .24, .23], oyun: [[.17, .60, .13], [.93, .95, .97]], agac: 1, agacR: ['#27451d', '#1f3b1b', '#34501f', '#2b4a2a'], ev: 1 },
  kanyon: { ad: 'Kızıl Kanyon', alt: 'Dar duvarlar, basamaklı kaya, yakıcı güneş', tur: 'kanyon', tohum: 500, merkez: dalga([[300, 1, .8], [230, 3, 2.1], [70, 5, .4]]), yari: dalga([[50, 4, 1], [35, 7, 2]]), yari0: 215, kopru: [6200], damla: 1.1e6,
    az: .34, el: 24 * RAD, gun: [6.6, 4.9, 3.1], ust: [.42, .52, .72], alt_: [.34, .20, .12], sis: [.80, .62, .46], pus: .62, gokT: [1, .97, .92], gece: 0, bulut: .55,
    kaya: [[.21, .075, .035], [.62, .30, .15], [.70, .46, .28]], cim: [[.20, .15, .065], [.34, .25, .12]], cimE: .06, cimY: 900, kar: [5000, 6000], derin: [.014, .035, .030], sig: [.10, .24, .16], oyun: [[.86, .42, .20], [.95, .72, .45]], agac: .16, agacR: ['#4a5128', '#5a5a2c', '#6b5f33'], ev: .35 },
  adalar: { ad: 'Tropik Adalar', alt: 'Turkuaz deniz, sivri kireç taşı kuleler', tur: 'ada', tohum: 900, merkez: dalga([[420, 1, 0], [260, 2, 2]]), yari: dalga([[0, 1, 0]]), yari0: 260, kopru: [], damla: 1.6e6,
    az: .52, el: 33 * RAD, gun: [5.6, 4.9, 3.9], ust: [.42, .58, .82], alt_: [.20, .28, .26], sis: [.58, .72, .84], pus: .42, gokT: [.92, 1, 1.06], gece: 0, bulut: 1.12,
    kaya: [[.10, .10, .08], [.44, .42, .35], [.30, .27, .20]], cim: [[.028, .085, .018], [.10, .19, .040]], cimE: .30, cimY: 900, kar: [5000, 6000], derin: [.004, .050, .085], sig: [.03, .46, .42], oyun: [[.20, .70, .20], [.55, .80, .35]], agac: 1.3, agacR: ['#2f6a1e', '#3a7a24', '#4b8a2c', '#286026'], ev: 1.2 },
  kutup: { ad: 'Kutup Gecesi', alt: 'Kuzey ışıkları, ay ışığı, buz dağları', tur: 'dag', tohum: 1300, merkez: dalga([[360, 1, 2.2], [150, 3, .3], [60, 4, 2]]), yari: dalga([[90, 2, 1], [40, 5, 2]]), yari0: 390, kopru: [4600], damla: 1.6e6,
    az: -.30, el: 17 * RAD, gun: [1.25, 1.6, 2.2], ust: [.13, .22, .30], alt_: [.07, .11, .14], sis: [.085, .17, .20], pus: .75, gokT: [.030, .055, .10], gece: 1, bulut: .5,
    kaya: [[.06, .068, .082], [.26, .29, .33], [.18, .19, .23]], cim: [[.5, .55, .6], [.7, .75, .8]], cimE: 0, cimY: 0, kar: [-60, 90], derin: [.004, .018, .030], sig: [.05, .22, .28], oyun: [[.75, .85, .95], [.95, .97, 1]], agac: .35, agacR: ['#16261d', '#1b2c22'], ev: .9 },
};
export const HARITALAR = Object.keys(HARITA);
