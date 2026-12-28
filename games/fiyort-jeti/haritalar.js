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
  bogaz: { ad: 'Boğaz Şehri', alt: 'Gün batımında gökdelenler, camiler, iki köprü', tur: 'sehir', tohum: 1700, merkez: dalga([[250, 1, .5], [130, 2, 2.2]]), yari: dalga([[50, 3, 1], [25, 5, 2]]), yari0: 330, kopru: [3936, 8640], damla: 0, tepe: 1,
    taban: .30, enYuksek: 290, cami: 1, pano: .15, merkezler: [{ z: 1900, s: 1, x: 850, r: 720, h: 1 }, { z: 6300, s: -1, x: 850, r: 820 }, { z: 10700, s: 1, x: 800, r: 760 }],
    az: -.22, el: 13 * RAD, gun: [7.2, 3.9, 1.75], ust: [.34, .40, .56], alt_: [.20, .15, .12], sis: [.78, .56, .44], pus: .8, gokT: [1, 1, 1], gece: 0, bulut: .9,
    kaya: [[.115, .098, .085], [.40, .335, .27], [.33, .22, .15]], cim: [[.045, .075, .022], [.115, .125, .045]], cimE: .25, cimY: 900, kar: [5000, 6000], derin: [.004, .028, .045], sig: [.03, .22, .24], oyun: [[.30, .62, .28], [.7, .7, .68]], agac: 1, agacR: ['#27451d', '#1f3b1b', '#34501f', '#2b4a2a'], ev: 0 },
  metropol: { ad: 'Gece Metropolü', alt: 'Işıl ışıl gökdelen ormanı, akan trafik, üç köprü', tur: 'sehir', tohum: 2100, merkez: dalga([[170, 1, 1.4], [70, 2, .3]]), yari: dalga([[30, 3, 1]]), yari0: 265, kopru: [2688, 5856, 9216], damla: 0, tepe: 0,
    taban: .56, enYuksek: 430, cami: 0, pano: .7, merkezler: [{ z: 1450, s: -1, x: 620, r: 950 }, { z: 4300, s: 1, x: 600, r: 1050 }, { z: 7500, s: -1, x: 680, r: 1150 }, { z: 10700, s: 1, x: 620, r: 1050 }],
    az: -.35, el: 24 * RAD, gun: [.62, .74, 1.0], ust: [.15, .18, .28], alt_: [.17, .125, .095], sis: [.115, .095, .115], pus: .62, gokT: [.045, .045, .075], gece: 1, bulut: .45,
    kaya: [[.10, .095, .09], [.34, .31, .28], [.26, .22, .19]], cim: [[.040, .065, .022], [.10, .11, .045]], cimE: .25, cimY: 900, kar: [5000, 6000], derin: [.003, .010, .018], sig: [.03, .10, .13], oyun: [[.35, .5, .4], [.6, .62, .7]], agac: 1, agacR: ['#22361c', '#1c2f19', '#2b4020'], ev: 0 },
};
export const HARITALAR = Object.keys(HARITA);
