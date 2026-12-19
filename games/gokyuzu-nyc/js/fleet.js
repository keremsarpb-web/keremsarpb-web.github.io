// Gökyüzü NYC – filo: 20 sivil uçak, 40 savaş uçağı, 3 helikopter
// Değerler gerçek uçaklara yakındır: boy/açıklık (m), kütle (kg), kanat alanı (m²), itki (kN), güç (kW)
const FAM = 'https://cdn.jsdelivr.net/gh/Ysurac/FlightAirMap-3dmodels@master/';
const AMV = 'https://cdn.jsdelivr.net/gh/amvlab/aircraft-models@main/models/';
const PI = Math.PI;
const CR_FAM = 'FlightAirMap 3D models', CR_AMV = 'amvlab/aircraft-models (CC BY 4.0)';

// ---------------- Sivil sınıflar ----------------
const CIV = {
  light: { kind: 'prop', rates: [1.0, 0.6, 1.5], kA: 2.2, kB: 2.5, resp: 4, qRef: 1500, structG: 5.7, mcrit: 0.7, wave: 0.1, maxSink: 3.5, CL0: 0.3, CLa: 5.0, stall: 16, flapCL: 0.6, CD0: 0.031, K: 0.05, gearCD: 0, CY: 0.8, fixedGear: true, hp: 60, tail: 14 },
  glider: { kind: 'prop', rates: [0.8, 0.5, 1.0], kA: 2.0, kB: 2.4, resp: 3.5, qRef: 1200, structG: 5.3, mcrit: 0.6, wave: 0.1, maxSink: 3, CL0: 0.4, CLa: 5.5, stall: 14, flapCL: 0.3, CD0: 0.011, K: 0.022, gearCD: 0, CY: 0.8, fixedGear: true, hp: 50, tail: 12 },
  tprop: { kind: 'prop', rates: [0.8, 0.4, 1.1], kA: 2.0, kB: 2.0, resp: 3.4, qRef: 2600, structG: 4.4, mcrit: 0.68, wave: 0.12, maxSink: 3.5, CL0: 0.3, CLa: 5.0, stall: 15, flapCL: 0.7, CD0: 0.028, K: 0.045, gearCD: 0.015, CY: 0.7, hp: 90, tail: 12 },
  biz: { kind: 'jet', rates: [0.8, 0.3, 1.3], kA: 2.0, kB: 1.8, resp: 3.2, qRef: 4000, structG: 4.4, mcrit: 0.78, wave: 0.25, maxSink: 3.5, CL0: 0.25, CLa: 5.0, stall: 15, flapCL: 0.8, CD0: 0.022, K: 0.05, gearCD: 0.02, CY: 0.6, hp: 90, tail: 12 },
  regional: { kind: 'jet', rates: [0.55, 0.22, 0.9], kA: 1.9, kB: 1.7, resp: 2.7, qRef: 4200, structG: 3.8, mcrit: 0.78, wave: 0.3, maxSink: 3.5, CL0: 0.25, CLa: 5.1, stall: 15, flapCL: 0.9, CD0: 0.025, K: 0.045, gearCD: 0.02, CY: 0.5, hp: 130, tail: 11 },
  narrow: { kind: 'jet', rates: [0.45, 0.18, 0.75], kA: 1.8, kB: 1.6, resp: 2.5, qRef: 4500, structG: 3.8, mcrit: 0.8, wave: 0.3, maxSink: 3.5, CL0: 0.25, CLa: 5.2, stall: 15, flapCL: 0.9, CD0: 0.024, K: 0.045, gearCD: 0.02, CY: 0.5, hp: 150, tail: 11 },
  wide: { kind: 'jet', rates: [0.38, 0.15, 0.6], kA: 1.6, kB: 1.4, resp: 2.2, qRef: 5000, structG: 3.8, mcrit: 0.82, wave: 0.3, maxSink: 3.5, CL0: 0.25, CLa: 5.3, stall: 15, flapCL: 0.9, CD0: 0.022, K: 0.04, gearCD: 0.02, CY: 0.5, hp: 200, tail: 10 },
  jumbo: { kind: 'jet', rates: [0.32, 0.12, 0.5], kA: 1.4, kB: 1.2, resp: 2.0, qRef: 5500, structG: 3.8, mcrit: 0.82, wave: 0.3, maxSink: 3.5, CL0: 0.25, CLa: 5.3, stall: 15, flapCL: 0.9, CD0: 0.022, K: 0.04, gearCD: 0.02, CY: 0.5, hp: 250, tail: 11 },
};
// [id, ad, açıklama, sınıf, model, rotY, boy, açıklık, kütle, alan, itki kN | güç kW, vne m/s, ek]
const CIVIL = [
  ['c182', 'Cessna 182 Skylane', 'Tek motorlu pervaneli · öğrenmesi en kolay', 'light', FAM + 'c182/glTF2/C182.glb', PI, 8.84, 11.0, 1150, 16.2, 171, 90],
  ['sr22', 'Cirrus SR22', 'Hızlı pervaneli · modern kokpit', 'light', FAM + 'sr22/glTF2/SR22.glb', PI, 7.92, 11.68, 1450, 13.5, 231, 103],
  ['pa28', 'Piper PA-28 Cherokee', 'Klasik eğitim uçağı', 'light', FAM + 'pa28/glTF2/PA28.glb', PI, 7.25, 10.67, 1050, 15.8, 134, 82],
  ['pa18', 'Piper PA-18 Super Cub', 'Kuyruk tekerli çalı uçağı · çok kısa kalkış', 'light', FAM + 'pa18/glTF2/PA18.glb', PI, 6.88, 10.73, 800, 16.6, 112, 68, { stall: 15, flapCL: 0.5 }],
  ['ask21', 'Schleicher ASK 21 Planör', 'Motorlu planör · motoru kapatıp süzül', 'glider', FAM + 'ask21/glTF2/AS21.glb', PI, 8.35, 17.0, 520, 17.95, 38, 78],
  ['c208', 'Cessna 208 Caravan', 'Turboprop iş atı · 9 yolcu', 'tprop', FAM + 'c208/glTF2/C208.glb', PI, 11.46, 15.88, 3600, 25.96, 503, 90, { fixedGear: true }],
  ['pc12', 'Pilatus PC-12', 'Tek motorlu turboprop · basınçlı kabin', 'tprop', FAM + 'pc12/glTF2/PC12.glb', PI, 14.4, 16.28, 4740, 25.8, 895, 120],
  ['dhc4', 'de Havilland DHC-4 Caribou', 'Çift motorlu STOL kargo uçağı', 'tprop', FAM + 'dhc4/glTF2/DHC4.glb', PI, 22.1, 29.15, 12900, 84.8, 2160, 97, { flapCL: 0.9 }],
  ['c550', 'Cessna Citation II', 'İş jeti · 2 motor', 'biz', FAM + 'c550/glTF2/C550.glb', PI, 14.4, 15.9, 6800, 31.8, 22.2, 135],
  ['atr72', 'ATR 72', 'Bölgesel turboprop · 70 yolcu', 'regional', FAM + 'atr72/glTF2/AT75.glb', PI, 27.17, 27.05, 21000, 61, 4100, 128, { kind: 'prop', mcrit: 0.68, wave: 0.12 }],
  ['crj9', 'Bombardier CRJ900', 'Bölgesel jet · arkada 2 motor', 'regional', FAM + 'crj9/glTF2/CRJ9.glb', PI, 36.2, 24.9, 34000, 71, 129, 170],
  ['e190', 'Embraer E190', 'Bölgesel jet · 100 yolcu', 'regional', FAM + 'e190/glTF2/E190.glb', PI, 36.24, 28.72, 42000, 92.5, 164, 170],
  ['a220', 'Airbus A220-300', 'Yeni nesil dar gövde', 'regional', FAM + 'bcs1/glTF2/BCS3.glb', PI, 38.7, 35.1, 52000, 112.3, 208, 175],
  ['a320', 'Airbus A320', 'Dar gövdeli yolcu uçağı · 2 motor', 'narrow', AMV + 'A320.glb', PI / 2, 37.57, 35.8, 64000, 122.6, 240, 180],
  ['b737', 'Boeing 737-800', 'Dünyanın en çok uçan jeti', 'narrow', AMV + 'B737.glb', PI / 2, 39.5, 35.9, 62000, 124.6, 242, 180],
  ['b757', 'Boeing 757-200', 'Güçlü dar gövde · kısa pistten kalkar', 'narrow', FAM + 'b752/glTF2/B752.glb', PI / 2, 47.3, 38.05, 90000, 185.25, 356, 180],
  ['a350', 'Airbus A350-900', 'Geniş gövdeli uzun menzil', 'wide', AMV + 'A350.glb', PI / 2, 66.8, 64.75, 230000, 442, 748, 185],
  ['b787', 'Boeing 787-9 Dreamliner', 'Geniş gövdeli · kompozit gövde', 'wide', AMV + 'B787.glb', PI / 2, 62.8, 60.1, 190000, 360, 640, 185],
  ['b747', 'Boeing 747-400', 'Gökyüzünün kraliçesi · 4 motor', 'jumbo', FAM + 'b744/glTF2/B747.glb', PI, 70.6, 64.4, 330000, 525, 1008, 185],
  ['a380', 'Airbus A380', 'Dünyanın en büyük yolcu uçağı · 4 motor', 'jumbo', AMV + 'A380.glb', PI / 2, 72.7, 79.8, 430000, 845, 1240, 185],
];
const HELI = [
  ['ec135', 'Eurocopter EC135', 'Ambulans/polis helikopteri · çatılara in', FAM + 'ec35/glTF2/EC35.glb', 12.16, 10.2, 2900, 70],
  ['b407', 'Bell 407', 'Tek motorlu hafif helikopter', FAM + 'b407/glTF2/B407.glb', 12.7, 10.67, 2200, 60],
  ['gazl', 'Aérospatiale Gazelle', 'Hızlı keşif helikopteri · 4 füze', FAM + 'gazl/glTF2/GAZL.glb', 11.97, 10.5, 1800, 70, { missiles: 4, guns: true, gunDmg: 4 }],
];

// ---------------- Savaş uçağı sınıfları ----------------
const MIL = {
  f: { kind: 'jet', rates: [1.25, 0.45, 4.8], kA: 3.0, kB: 2.4, resp: 7, qRef: 9000, maxG: 9, mcrit: 0.92, wave: 0.04, vne: 420, hp: 100, maxSink: 5, CD0: 0.021 },
  h: { kind: 'jet', rates: [1.1, 0.4, 4.0], kA: 2.8, kB: 2.2, resp: 6, qRef: 9500, maxG: 8, mcrit: 0.92, wave: 0.04, vne: 420, hp: 140, maxSink: 5, CD0: 0.022 },
  o: { kind: 'jet', rates: [1.0, 0.35, 3.4], kA: 2.6, kB: 2.2, resp: 5.5, qRef: 8000, maxG: 7.5, mcrit: 0.9, wave: 0.05, vne: 380, hp: 100, maxSink: 5, CD0: 0.023 },
  a: { kind: 'jet', rates: [0.9, 0.35, 2.6], kA: 2.5, kB: 2.0, resp: 5, qRef: 6000, maxG: 7, mcrit: 0.75, wave: 0.2, vne: 230, hp: 210, maxSink: 5, CD0: 0.032 },
  b: { kind: 'jet', rates: [0.35, 0.12, 0.6], kA: 1.5, kB: 1.2, resp: 2, qRef: 7500, maxG: 2.5, mcrit: 0.82, wave: 0.3, vne: 280, hp: 320, maxSink: 3.5, CD0: 0.019 },
  bs: { kind: 'jet', rates: [0.45, 0.15, 0.9], kA: 1.7, kB: 1.4, resp: 2.4, qRef: 8000, maxG: 3, mcrit: 0.9, wave: 0.05, vne: 360, hp: 300, maxSink: 3.5, CD0: 0.02 },
  w: { kind: 'prop', rates: [1.0, 0.5, 2.6], kA: 2.4, kB: 2.5, resp: 4.5, qRef: 3200, maxG: 7, mcrit: 0.72, wave: 0.15, vne: 230, hp: 70, maxSink: 4, CD0: 0.024 },
  r: { kind: 'jet', rates: [0.45, 0.18, 1.2], kA: 2.0, kB: 1.6, resp: 3, qRef: 9000, maxG: 3, mcrit: 0.92, wave: 0.012, vne: 330, hp: 120, maxSink: 4, CD0: 0.02 },
};
const WING = { delta: { CLa: 3.2, stall: 30, K: 0.13 }, swept: { CLa: 4.0, stall: 24, K: 0.11 }, straight: { CLa: 5.0, stall: 16, K: 0.06 }, fwd: { CLa: 4.3, stall: 28, K: 0.1 } };
// lv: varsayılan boya [desen, renk1, renk2, renk3]
const W = (id, name, tag, cls, wt, len, span, mass, S, thr, ab, shape, extra = {}) => ({ id, name, tag, cls, wt, len, span, mass, S, thr, ab, shape, ...extra });
const GREY = ['iki', '#8d969e', '#b5bcc2', '#6f767c'], DGREY = ['duz', '#5d646b', '#5d646b', '#5d646b'], BLACK = ['duz', '#1d1f23', '#1d1f23', '#1d1f23'];
const MILITARY = [
  W('f16', 'F-16 Fighting Falcon', 'Çok rollü savaş jeti · top, füze, bomba', 'f', 'swept', 15.0, 9.96, 12000, 27.9, 76, 127, { fus: 'round', spine: 1, ventral: 1, tipMsl: 1, cockpitT: 0.27, canopyL: 0.2, lexL: 0.2, R: 0.95, wx: 1.15, nose: 0.3, wing: [40, 5.2, 1.1, 0.08, -0.05], lex: 1, ht: [6.0, 2.2, 0.9, 40, 0.44], vt: [1, 3.4, 3.0, 1.2, 45, 0, 0], eng: [1, 0.55], intake: 'chin' }, { pyl: 8, lv: GREY }),
  W('f15c', 'F-15C Eagle', 'Hava üstünlüğü avcısı · 104-0 zafer', 'h', 'swept', 19.43, 13.05, 20000, 56.5, 130, 211, { fus: 'twin', hy: 0.85, cockpitT: 0.25, dih: -1, R: 1.25, wx: 1.4, nose: 0.26, wing: [45, 6.8, 1.8, 0.12, 0.1], ht: [8.6, 3.0, 1.2, 45, 0.42], vt: [2, 3.4, 3.0, 1.3, 40, 0, 1.4], eng: [2, 0.6, 0.75], intake: 'side' }, { pyl: 8, lv: GREY }),
  W('f15e', 'F-15E Strike Eagle', 'Ağır taarruz uçağı · çok bomba', 'h', 'swept', 19.43, 13.05, 26000, 56.5, 158, 258, { fus: 'twin', hy: 0.85, cockpitT: 0.25, canopyL: 0.24, dih: -1, blend: 0.15, R: 1.25, wx: 1.45, nose: 0.26, wing: [45, 6.8, 1.8, 0.12, 0.1], ht: [8.6, 3.0, 1.2, 45, 0.42], vt: [2, 3.4, 3.0, 1.3, 40, 0, 1.4], eng: [2, 0.6, 0.75], intake: 'side' }, { pyl: 10, lv: DGREY }),
  W('fa18e', 'F/A-18E Super Hornet', 'Uçak gemisi avcısı', 'f', 'swept', 18.31, 13.62, 21000, 46.5, 124, 196, { fus: 'twin', hy: 0.9, cockpitT: 0.26, lexL: 0.24, lexW: 0.95, R: 1.05, wx: 1.3, nose: 0.3, wing: [28, 5.0, 1.6, 0.1, 0], lex: 1, ht: [8.6, 2.6, 1.1, 40, 0.42], vt: [2, 3.2, 3.0, 1.2, 38, 20, 1.2], eng: [2, 0.55, 0.6], intake: 'side' }, { pyl: 10, lv: GREY }),
  W('f14', 'F-14 Tomcat', 'Değişken kanatlı efsane', 'h', 'swept', 19.1, 19.55, 27000, 52.5, 148, 249, { fus: 'twin', hy: 0.8, nac: [1.55, -0.3, 1.5, 1.55, 0.05, 0.5], cockpitT: 0.22, canopyL: 0.22, ventral: 1, R: 1.3, wx: 1.7, nose: 0.25, wing: [35, 4.6, 1.5, 0.05, 0.2], ht: [10, 3.0, 1.2, 45, 0.42], vt: [2, 3.3, 3.0, 1.3, 40, 5, 1.5], eng: [2, 0.6, 1.4], intake: 'side' }, { pyl: 8, lv: ['iki', '#a8b0b6', '#cfd4d8', '#8c949a'] }),
  W('f22', 'F-22 Raptor', 'Hayalet hava üstünlüğü · süper seyir', 'f', 'swept', 18.92, 13.56, 29000, 78, 232, 312, { sqNoz: 1, fus: 'stealth', cockpitT: 0.25, crank: [0.55, 42], R: 1.2, wx: 1.6, flat: 1, nose: 0.25, wing: [42, 7.5, 1.4, 0.1, 0], ht: [8.8, 3.0, 1.0, 42, 0.44], vt: [2, 3.2, 3.0, 1.4, 42, 28, 1.5], eng: [2, 0.55, 0.7], intake: 'side' }, { pyl: 8, lv: ['iki', '#6b737b', '#585f66', '#7b838a'] }),
  W('f35a', 'F-35A Lightning II', 'Hayalet çok rollü jet', 'f', 'swept', 15.7, 10.7, 22000, 42.7, 125, 191, { fus: 'stealth', hy: 1.05, cockpitT: 0.27, R: 1.15, wx: 1.5, flat: 1, nose: 0.28, wing: [34, 5.6, 1.4, 0.1, 0], ht: [6.6, 2.4, 1.0, 34, 0.42], vt: [2, 2.6, 2.6, 1.2, 35, 22, 1.1], eng: [1, 0.65], intake: 'side' }, { pyl: 6, lv: DGREY }),
  W('f117', 'F-117 Nighthawk', 'İlk hayalet uçak · köşeli gövde', 'o', 'delta', 20.09, 13.2, 18000, 84.8, 96, 0, { fus: 'stealth', facet: 1, hy: 0.7, cockpitT: 0.3, R: 1.3, wx: 1.6, flat: 1, nose: 0.45, wing: [67, 12, 1.0, 0.15, 0], vt: [2, 3.2, 3.0, 1.6, 45, 50, 0.9], eng: [2, 0.4, 0.8], intake: 'none' }, { pyl: 0, bay: 2, guns: false, maxG: 6, lv: BLACK }),
  W('f4', 'F-4 Phantom II', 'Soğuk Savaş efsanesi', 'o', 'swept', 19.2, 11.7, 18800, 49.2, 106, 159, { fus: 'round', spine: 1, dih: 0, dih2: 12, crank: [0.62, 45], hdih: -23, cockpitT: 0.24, canopyL: 0.24, R: 1.1, wx: 1.4, nose: 0.3, wing: [45, 6.0, 1.8, 0.08, -0.1], ht: [5.4, 2.4, 1.0, 43, 0.44], vt: [1, 3.6, 3.6, 1.2, 50, 0, 0], eng: [2, 0.55, 0.6], intake: 'side' }, { pyl: 8, lv: ['kamo', '#4f5b3c', '#7a6b4b', '#2f3a2a'] }),
  W('f5', 'F-5E Tiger II', 'Küçük ve çevik avcı', 'o', 'swept', 14.45, 8.13, 7000, 17.3, 31, 44, { fus: 'round', cockpitT: 0.27, nose: 0.32, R: 0.8, wx: 1.25, nose: 0.3, wing: [32, 3.4, 1.1, 0.1, -0.1], lex: 1, ht: [4.3, 1.6, 0.7, 35, 0.42], vt: [1, 2.6, 2.6, 1.0, 45, 0, 0], eng: [2, 0.38, 0.4], intake: 'side' }, { pyl: 4, lv: ['kamo', '#c9b089', '#a8875c', '#7a6a4c'] }),
  W('f86', 'F-86 Sabre', 'Kore Savaşı jeti', 'o', 'swept', 11.4, 11.3, 6800, 26.8, 26, 0, { fus: 'round', cockpitT: 0.3, dih: 3, R: 0.8, nose: 0.15, intake: 'nose', wing: [35, 3.2, 1.5, 0.0, -0.15], ht: [4.4, 1.5, 0.8, 35, 0.44], vt: [1, 2.4, 2.4, 1.0, 40, 0, 0], eng: [1, 0.5] }, { pyl: 2, mcrit: 0.85, wave: 0.12, vne: 300, lv: ['duz', '#c9ced3', '#c9ced3', '#c9ced3'], metal: 1 }),
  W('a10', 'A-10 Thunderbolt II', 'Tank avcısı · dev 30 mm top · zırhlı', 'a', 'straight', 16.26, 17.53, 16000, 47, 81, 0, { fus: 'round', gun: 1, straight: 1, cockpitT: 0.2, nose: 0.16, dih: 0, crank: [0.3, 5], dih2: 7, R: 0.95, nose: 0.2, wing: [5, 3.6, 2.0, 0.0, -0.4], ht: [5.4, 1.9, 1.6, 0, 0.43], vt: [2, 2.6, 2.1, 1.6, 10, 0, 2.7, 0.33], pods: [[1.5, 1.4, 0.65, 4, 1, 0.12]], intake: 'none' }, { pyl: 10, gunDmg: 22, rof: 65, lv: ['duz', '#5f6b63', '#5f6b63', '#5f6b63'] }),
  W('sr71', 'SR-71 Blackbird', 'Mach 3.2 keşif uçağı · silahsız', 'r', 'delta', 32.74, 16.94, 50000, 170, 220, 302, { fus: 'sr71', cockpitT: 0.2, R: 1.0, wx: 1.3, nose: 0.35, wing: [55, 14, 1.5, 0.18, 0], vt: [2, 3.4, 4.0, 1.8, 40, -15, 4.6, 0.3], pods: [[4.6, 0, 1.25, 17, 1]], spike: 1, intake: 'none', finY: 0.6 }, { pyl: 0, guns: false, noLapse: 1, lv: BLACK }),
  W('kaan', 'TF KAAN', 'Türk milli muharip uçağı · hayalet', 'f', 'swept', 21, 14, 27000, 80, 160, 258, { fus: 'stealth', cockpitT: 0.25, crank: [0.6, 40], R: 1.3, wx: 1.6, flat: 1, nose: 0.25, wing: [40, 7.8, 1.5, 0.1, 0], ht: [9, 3.2, 1.2, 40, 0.44], vt: [2, 3.3, 3.2, 1.4, 40, 25, 1.6], eng: [2, 0.6, 0.8], intake: 'side' }, { pyl: 8, lv: ['iki', '#7e878f', '#9aa3aa', '#656d74'] }),
  W('hurjet', 'Hürjet', 'Türk jet eğitim ve hafif taarruz uçağı', 'f', 'swept', 13, 9.8, 5500, 24, 49, 79, { fus: 'round', cockpitT: 0.27, canopyL: 0.26, R: 0.85, wx: 1.2, nose: 0.3, wing: [30, 3.6, 1.3, 0.08, -0.1], ht: [4.6, 1.8, 0.9, 35, 0.42], vt: [1, 2.6, 2.6, 1.1, 40, 0, 0], eng: [1, 0.5], intake: 'side' }, { pyl: 6, maxG: 8, lv: ['serit', '#f4f4f4', '#d62828', '#1d3557'] }),
  W('mig15', 'MiG-15', 'Kore Savaşı Sovyet avcısı', 'o', 'swept', 10.1, 10.08, 5000, 20.6, 26.5, 0, { fus: 'round', wx: 1.0, hy: 1.1, cockpitT: 0.3, dih: -2, R: 0.75, nose: 0.12, intake: 'nose', wing: [35, 3.0, 1.6, 0.02, -0.05], ht: [3.4, 1.2, 0.7, 40, 0.42, 2.2], vt: [1, 2.4, 2.4, 1.2, 50, 0, 0], eng: [1, 0.5] }, { pyl: 2, mcrit: 0.85, wave: 0.12, vne: 300, lv: ['duz', '#c6ccd0', '#c6ccd0', '#c6ccd0'], metal: 1 }),
  W('mig21', 'MiG-21 Fishbed', 'En çok üretilen süpersonik jet', 'o', 'delta', 14.5, 7.15, 8000, 23, 40, 70, { fus: 'round', spine: 1, cockpitT: 0.25, R: 0.75, nose: 0.15, intake: 'nose', cone: 1, wing: [57, 5.2, 0.5, 0.12, -0.05], ht: [3.8, 1.6, 0.6, 55, 0.42], vt: [1, 2.6, 3.0, 1.0, 60, 0, 0], eng: [1, 0.5] }, { pyl: 4, lv: ['duz', '#aab3b8', '#aab3b8', '#aab3b8'], metal: 1 }),
  W('mig29', 'MiG-29 Fulcrum', 'Çevik Sovyet avcısı', 'f', 'swept', 17.37, 11.4, 15000, 38, 100, 163, { fus: 'twin', hy: 0.72, blend: 0.25, nac: [1.15, -0.5, 1.2, 1.25, 0.08, 0.5], cockpitT: 0.22, lexL: 0.22, R: 1.0, wx: 1.5, nose: 0.3, wing: [42, 5.4, 1.4, 0.1, 0], lex: 1, ht: [7.8, 2.6, 1.0, 45, 0.44], vt: [2, 3.2, 2.8, 1.2, 45, 6, 1.4], eng: [2, 0.55, 0.95], intake: 'side' }, { pyl: 6, lv: ['kamo', '#9aa59c', '#6f7d76', '#c2c9c2'] }),
  W('mig31', 'MiG-31 Foxhound', 'Mach 2.8 önleyici', 'h', 'swept', 22.69, 13.46, 41000, 61.6, 186, 304, { fus: 'twin', hy: 0.95, cockpitT: 0.24, canopyL: 0.22, R: 1.3, wx: 1.6, nose: 0.25, wing: [40, 6.4, 2.0, 0.12, 0.1], ht: [8.8, 3.0, 1.2, 45, 0.43], vt: [2, 3.6, 3.8, 1.4, 50, 8, 1.4], eng: [2, 0.7, 0.8], intake: 'side' }, { pyl: 6, maxG: 5, lv: GREY }),
  W('su25', 'Su-25 Frogfoot', 'Zırhlı yakın hava desteği', 'a', 'swept', 15.53, 14.36, 14600, 33.7, 88, 0, { fus: 'round', straight: 1, cockpitT: 0.18, nose: 0.2, dih: -2.5, R: 0.95, wx: 1.3, nose: 0.25, wing: [20, 3.8, 1.6, 0.05, -0.1], ht: [6, 2.0, 1.0, 25, 0.44], vt: [1, 3.0, 3.0, 1.2, 40, 0, 0], pods: [[1.4, -0.2, 0.7, 5, 1, 0.05]], intake: 'none' }, { pyl: 10, gunDmg: 14, lv: ['kamo', '#c9b089', '#8a7a52', '#5e6a46'] }),
  W('su27', 'Su-27 Flanker', 'Uzun menzilli Rus avcısı', 'h', 'swept', 21.9, 14.7, 23000, 62, 150, 246, { fus: 'twin', hy: 0.72, blend: 0.3, nac: [1.25, -0.55, 1.3, 1.3, 0.05, 0.5], boom: 1, ventral: 1, cockpitT: 0.2, lexL: 0.24, R: 1.15, wx: 1.6, nose: 0.28, wing: [42, 6.2, 1.6, 0.1, 0], lex: 1, ht: [9.9, 3.0, 1.2, 45, 0.44], vt: [2, 3.6, 3.2, 1.3, 45, 0, 1.6], eng: [2, 0.6, 1.0], intake: 'side' }, { pyl: 10, maxG: 9, lv: ['kamo', '#a9c4d8', '#7fa1bd', '#5a7f9f'] }),
  W('su30', 'Su-30 Flanker-C', 'Kanardlı çok rollü Flanker', 'h', 'swept', 21.9, 14.7, 26000, 62, 160, 262, { fus: 'twin', hy: 0.72, blend: 0.3, nac: [1.25, -0.55, 1.3, 1.3, 0.05, 0.5], boom: 1, ventral: 1, cockpitT: 0.2, canopyL: 0.22, lexL: 0.24, R: 1.15, wx: 1.6, nose: 0.28, wing: [42, 6.2, 1.6, 0.1, 0], lex: 1, can: [6.4, 1.6, -0.22], ht: [9.9, 3.0, 1.2, 45, 0.44], vt: [2, 3.6, 3.2, 1.3, 45, 0, 1.6], eng: [2, 0.6, 1.0], intake: 'side' }, { pyl: 12, maxG: 9, lv: ['dijital', '#7f9bb4', '#a8bfd1', '#536f87'] }),
  W('su35', 'Su-35 Flanker-E', 'İtki vektörlü süper manevra', 'h', 'swept', 21.9, 15.3, 25000, 62, 172, 284, { fus: 'twin', hy: 0.72, blend: 0.3, nac: [1.25, -0.55, 1.3, 1.3, 0.05, 0.5], boom: 1, ventral: 1, cockpitT: 0.2, lexL: 0.24, R: 1.15, wx: 1.6, nose: 0.28, wing: [42, 6.2, 1.6, 0.1, 0], lex: 1, ht: [9.9, 3.0, 1.2, 45, 0.44], vt: [2, 3.6, 3.2, 1.3, 45, 0, 1.6], eng: [2, 0.6, 1.0], intake: 'side' }, { pyl: 12, maxG: 9, rates: [1.6, 0.6, 4.6], lv: ['iki', '#8aa0b4', '#b9c7d2', '#5a6f82'] }),
  W('su47', 'Su-47 Berkut', 'İleri ok açılı kanat · deneysel', 'h', 'fwd', 22.6, 16.7, 25000, 61.9, 166, 284, { fus: 'twin', hy: 0.74, blend: 0.25, nac: [1.25, -0.55, 1.3, 1.25, 0.08, 0.5], boom: 1, cockpitT: 0.2, R: 1.15, wx: 1.6, nose: 0.28, wing: [-20, 6.2, 2.0, 0.15, 0], can: [7, 1.8, -0.2], ht: [8, 2.6, 1.0, 40, 0.44], vt: [2, 3.4, 3.0, 1.3, 40, 0, 1.6], eng: [2, 0.6, 1.0], intake: 'side' }, { pyl: 8, rates: [1.4, 0.5, 4.6], lv: ['iki', '#3a3f44', '#2a2e32', '#5a6068'] }),
  W('su57', 'Su-57 Felon', 'Rus hayalet avcısı', 'f', 'swept', 20.1, 14.1, 25000, 78.8, 176, 294, { fus: 'stealth', hy: 0.72, blend: 0.3, nac: [1.55, -0.5, 1.35, 1.1, 0.06, 0.5], cockpitT: 0.22, lexL: 0.22, lexW: 0.9, R: 1.2, wx: 1.7, flat: 1, nose: 0.27, wing: [48, 7.6, 1.6, 0.1, 0], lex: 1, ht: [9.2, 2.8, 1.1, 45, 0.44], vt: [2, 2.8, 2.8, 1.2, 40, 26, 1.6], eng: [2, 0.6, 1.2], intake: 'side' }, { pyl: 8, rates: [1.5, 0.55, 4.8], lv: ['dijital', '#7d8790', '#a3abb2', '#555e66'] }),
  W('j10', 'Chengdu J-10', 'Kanardlı delta Çin avcısı', 'f', 'delta', 16.9, 9.75, 14000, 39, 79, 123, { fus: 'round', ventral: 1, cockpitT: 0.24, R: 1.0, wx: 1.2, nose: 0.3, wing: [55, 7.0, 0.6, 0.15, 0], can: [5.4, 1.6, -0.15], vt: [1, 3.4, 3.6, 1.2, 50, 0, 0], eng: [1, 0.6], intake: 'chin' }, { pyl: 8, lv: GREY }),
  W('j20', 'Chengdu J-20', 'Kanardlı Çin hayalet avcısı', 'h', 'delta', 20.4, 13.5, 28000, 73, 200, 294, { fus: 'stealth', cockpitT: 0.22, nose: 0.24, R: 1.15, wx: 1.5, flat: 1, nose: 0.25, wing: [48, 8.4, 1.0, 0.18, 0], can: [6.6, 2.0, -0.12], vt: [2, 2.8, 2.8, 1.3, 45, 28, 1.3], eng: [2, 0.6, 0.7], intake: 'side' }, { pyl: 6, lv: DGREY }),
  W('jf17', 'JF-17 Thunder', 'Hafif çok rollü avcı', 'f', 'swept', 14.93, 9.45, 9000, 24.4, 49, 84, { fus: 'round', cockpitT: 0.26, R: 0.9, wx: 1.2, nose: 0.3, wing: [40, 4.2, 1.2, 0.1, 0], lex: 1, ht: [5.6, 2.0, 0.9, 40, 0.44], vt: [1, 3.0, 3.0, 1.2, 45, 0, 0], eng: [1, 0.55], intake: 'side' }, { pyl: 7, lv: ['iki', '#86918f', '#a9b2af', '#64706d'] }),
  W('typhoon', 'Eurofighter Typhoon', 'Kanardlı delta Avrupa avcısı', 'f', 'delta', 15.96, 10.95, 16000, 51.2, 120, 180, { fus: 'round', cockpitT: 0.22, crank: [0.35, 53], R: 1.0, wx: 1.2, nose: 0.3, wing: [53, 7.2, 0.8, 0.15, -0.05], can: [5.2, 1.4, -0.25], vt: [1, 3.4, 3.6, 1.2, 50, 0, 0], eng: [2, 0.5, 0.55], intake: 'chin' }, { pyl: 12, lv: GREY }),
  W('rafale', 'Dassault Rafale', 'Fransız çok rollü avcı', 'f', 'delta', 15.27, 10.8, 15000, 45.7, 100, 150, { fus: 'round', probe: 1, cockpitT: 0.24, R: 0.95, wx: 1.3, nose: 0.3, wing: [48, 7.0, 0.8, 0.15, 0], can: [5.6, 1.5, -0.17], vt: [1, 3.2, 3.6, 1.2, 50, 0, 0], eng: [2, 0.48, 0.55], intake: 'side' }, { pyl: 12, lv: DGREY }),
  W('gripen', 'Saab JAS 39 Gripen', 'Hafif kanardlı delta', 'f', 'delta', 15.2, 8.6, 9000, 30, 54, 80, { fus: 'round', cockpitT: 0.25, R: 0.9, wx: 1.2, nose: 0.3, wing: [45, 5.8, 0.8, 0.15, 0], can: [5.0, 1.4, -0.12], vt: [1, 3.0, 3.2, 1.1, 50, 0, 0], eng: [1, 0.5], intake: 'side' }, { pyl: 8, lv: GREY }),
  W('m2000', 'Mirage 2000', 'Kuyruksuz delta kanat', 'f', 'delta', 14.36, 9.13, 10500, 41, 64, 95, { fus: 'round', cockpitT: 0.26, R: 0.95, wx: 1.2, nose: 0.3, wing: [58, 8.2, 0.4, 0.15, -0.05], vt: [1, 3.4, 3.8, 1.1, 55, 0, 0], eng: [1, 0.55], intake: 'side' }, { pyl: 9, lv: ['kamo', '#8ba3b8', '#5e7a91', '#b5c6d3'] }),
  W('p40', 'Curtiss P-40 Warhawk', 'İkinci Dünya Savaşı avcısı · gerçek model', 'w', 'straight', 9.66, 11.38, 3700, 21.92, 858, 0, null, { url: FAM + 'p40/glTF2/P40.glb', rotY: PI, pyl: 0, bay: 2, gunDmg: 4, rof: 60, credit: CR_FAM, lv: ['orig'] }),
  W('b52', 'B-52 Stratofortress', '8 motorlu dev bombardıman · 30 bomba', 'b', 'swept', 48.5, 56.4, 180000, 370, 488, 0, { fus: 'bomber', dih: -2.5, tw: 0.12, cockpitT: 0.1, R: 2.2, wx: 1.05, nose: 0.1, bomber: 1, wing: [36, 11, 4.5, 0.0, 1.6], ht: [16, 5, 2.4, 35, 0.44], vt: [1, 10, 8, 3.5, 30, 0, 0], pods: [[7, -1.6, 1.0, 6], [13.5, -1.4, 1.0, 6]], intake: 'none' }, { pyl: 0, bay: 30, guns: false, lv: ['kamo', '#6e7568', '#56604f', '#8a8f80'] }),
  W('b1b', 'B-1B Lancer', 'Süpersonik bombardıman · 24 bomba', 'bs', 'swept', 44.5, 33, 150000, 181, 260, 548, { fus: 'bomber', blend: 0.9, tw: 0.08, cockpitT: 0.12, R: 2.0, wx: 1.4, nose: 0.18, bomber: 1, wing: [40, 9, 2.5, 0.0, 0.3], ht: [13.6, 4, 2, 40, 0.45], vt: [1, 6.5, 7, 3, 45, 0, 0], pods: [[4.6, -1.2, 1.3, 9, 1]], intake: 'none' }, { pyl: 0, bay: 24, guns: false, lv: DGREY }),
  W('b2', 'B-2 Spirit', 'Uçan kanat hayalet bombardıman', 'b', 'delta', 21, 52.4, 150000, 478, 308, 0, { fus: 'bomber', flyingWing: 1, tw: 0.12, cockpitT: 0.2, R: 2.2, wx: 2.0, hy: 0.55, flat: 1, nose: 0.3, bomber: 1, wing: [33, 19, 2.5, 0.05, 0], intake: 'none', cockpit: true }, { pyl: 0, bay: 16, guns: false, CD0: 0.011, lv: ['duz', '#3d4247', '#3d4247', '#3d4247'] }),
  W('tu160', 'Tu-160 Blackjack', 'Dünyanın en büyük süpersonik uçağı', 'bs', 'swept', 54.1, 45, 240000, 400, 548, 980, { fus: 'bomber', blend: 0.8, tw: 0.08, cockpitT: 0.12, R: 2.4, wx: 1.4, nose: 0.15, bomber: 1, wing: [45, 10, 3, 0.02, 0.3], ht: [13.3, 5, 2.4, 45, 0.45], vt: [1, 8, 8, 3.5, 45, 0, 0], pods: [[5.2, -1.4, 1.4, 12, 1]], intake: 'none' }, { pyl: 0, bay: 24, guns: false, lv: ['duz', '#e8eaec', '#e8eaec', '#e8eaec'] }),
  W('spitfire', 'Supermarine Spitfire', 'Britanya Muharebesi avcısı', 'w', 'straight', 9.12, 11.23, 3000, 22.48, 1096, 0, { fus: 'ww2', ell: 1, dih: 6, cockpitT: 0.42, canopyL: 0.17, R: 0.7, nose: 0.08, prop: 1, blades: 4, wing: [3, 2.5, 0.9, -0.1, -0.35], ht: [3.3, 1.1, 0.5, 10, 0.43], vt: [1, 1.5, 1.4, 0.6, 20, 0, 0, 0.36] }, { pyl: 0, bay: 2, gunDmg: 4, rof: 70, lv: ['kamo', '#5b5a3b', '#6f7a5b', '#8a8a76'] }),
  W('p51', 'P-51 Mustang', 'Uzun menzilli eskort avcısı', 'w', 'straight', 9.83, 11.28, 4200, 21.83, 1111, 0, { fus: 'ww2', scoop: 1, dih: 5, cockpitT: 0.4, canopyL: 0.18, R: 0.75, nose: 0.08, prop: 1, blades: 4, wing: [5, 2.6, 1.2, -0.08, -0.4], ht: [4.1, 1.2, 0.7, 10, 0.44], vt: [1, 1.6, 1.6, 0.7, 25, 0, 0, 0.36] }, { pyl: 0, bay: 2, gunDmg: 4, rof: 70, lv: ['duz', '#c3c8cc', '#c3c8cc', '#c3c8cc'], metal: 1 }),
  W('bf109', 'Messerschmitt Bf 109', 'Alman İkinci Dünya Savaşı avcısı', 'w', 'straight', 8.95, 9.92, 3200, 16.05, 1100, 0, { fus: 'ww2', dih: 6, cockpitT: 0.42, canopyL: 0.18, R: 0.65, nose: 0.08, prop: 1, blades: 3, wing: [5, 2.1, 1.0, -0.12, -0.35], ht: [3.0, 1.0, 0.5, 10, 0.42, 0.5], vt: [1, 1.4, 1.3, 0.7, 15, 0, 0, 0.36] }, { pyl: 0, bay: 2, gunDmg: 4, rof: 70, lv: ['kamo', '#7d8580', '#5c6660', '#3f4743'] }),
];

// ---------------- Birleştir ----------------
export function buildFleet() {
  const T = {};
  for (const [id, name, tag, cls, url, rotY, len, span, mass, S, pw, vne, ex = {}] of CIVIL) {
    const c = { ...CIV[cls], ...ex };
    const t = { id, name, tag, cat: 'sivil', url, rotY, len, span, mass, S, vne, credit: url.startsWith(AMV) ? CR_AMV : CR_FAM, ...c, lv: ['orig'] };
    if (t.kind === 'jet') t.thrust = pw * 1000; else { t.power = pw * 1000 * 0.8; t.static = Math.min(pw * 1000 * 0.8 / 40, mass * 9.81 * 0.45); }
    t.vr = 1.15 * Math.sqrt(2 * mass * 9.81 / (1.225 * S * (t.CL0 + t.CLa * t.stall * Math.PI / 180 + t.flapCL * 0.5)));
    T[id] = t;
  }
  for (const [id, name, tag, url, len, span, mass, hp, ex = {}] of HELI)
    T[id] = { id, name, tag, cat: 'heli', kind: 'heli', url, rotY: PI, len, span, mass, structG: 3.5, maxSink: 3, vne: 80, hp, credit: CR_FAM, lv: ['orig'], ...ex };
  for (const m of MILITARY) {
    const c = MIL[m.cls], w = WING[m.wt];
    const t = { id: m.id, name: m.name, tag: m.tag, cat: 'savas', mil: true, shape: m.shape, url: m.url || null, rotY: m.rotY, len: m.len, span: m.span, mass: m.mass, S: m.S,
      ...c, CL0: m.wt === 'straight' ? 0.15 : 0.05, CLa: w.CLa, stall: m.cls === 'w' ? 17 : w.stall, K: w.K, flapCL: m.cls === 'b' || m.cls === 'bs' ? 0.7 : (m.cls === 'w' ? 0.5 : 0.25),
      gearCD: 0.015, CY: 0.6, structG: (m.maxG || c.maxG) * 1.45, tail: 12, guns: true, gunDmg: 7, rof: 100, ammo: 511, credit: m.credit || 'Oyun içinde üretilen model' };
    Object.assign(t, m);
    if (t.kind === 'jet') { t.thrust = m.thr * 1000; if (m.ab) t.ab = m.ab * 1000; else delete t.ab; }
    else { t.power = m.thr * 1000 * 0.8; t.static = m.thr * 1000 * 0.8 / 75; }
    t.structG = (t.maxG || c.maxG) * 1.45;
    if (m.cls === 'b' || m.cls === 'bs') { t.CLa = 4.8; t.flapCL = 0.9; t.tail = m.id === 'b2' ? 15 : 10; t.K = 0.05; }
    if (t.rof < 100) t.ammo = 1200;
    if (t.cls === 'a') t.ammo = 1150;
    t.vr = 1.15 * Math.sqrt(2 * t.mass * 9.81 / (1.225 * t.S * (t.CL0 + t.CLa * t.stall * Math.PI / 180 + t.flapCL * 0.5)));
    T[m.id] = t;
  }
  return T;
}
export const CATS = [['sivil', 'Sivil uçaklar'], ['savas', 'Savaş uçakları'], ['heli', 'Helikopterler']];
