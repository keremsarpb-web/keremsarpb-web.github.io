// WebGL2 boru hattı: ışın izle → zamanla biriktir → gürültüyü temizle → HDR birleştir → kenar yumuşat → parlama → ton eşle
import * as K from './golge.js';
import { N, SEVIYE } from './arazi.js';
const PN = K.PARCA * K.GRUP;

export class Cizer {
  constructor(tuval) {
    const g = this.g = tuval.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.tuval = tuval; if (!g || !g.getExtension('EXT_color_buffer_float')) throw new Error('webgl2');
    const bi = g.getExtension('WEBGL_debug_renderer_info'); this.kart = bi ? String(g.getParameter(bi.UNMASKED_RENDERER_WEBGL)) : ''; this.dahili = /Intel|UHD|Iris|Radeon\(TM\) Graphics|Mali|Adreno|SwiftShader|Basic Render/i.test(this.kart) && !/Arc/i.test(this.kart);
    g.getExtension('OES_texture_float_linear'); this.vao = g.createVertexArray(); g.bindVertexArray(this.vao);
    const p = (f, v = K.KOSE) => this.prog(v, f);
    this.P = { ilk: p(K.ILK), sekme: p(K.SEKME), parlak: p(K.PARLAK), zaman: p(K.ZAMAN), temiz: p(K.TEMIZ), birles: p(K.BIRLES), taa: p(K.TAA), asagi: p(K.ASAGI), yukari: p(K.YUKARI), poz: p(K.POZ), son: p(K.SON), toz: p(K.TOZ_P, K.TOZ_K) };
    this.TA = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.TA); g.texStorage2D(g.TEXTURE_2D, SEVIYE, g.RG32F, N, N); this.suz(g.NEAREST_MIPMAP_NEAREST, g.NEAREST); 
    this.TP = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.TP); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, 3, PN); this.suz(g.NEAREST); this.parcalar = new Float32Array(PN * 12);
    this.pz = [0, 1].map(() => this.hedef(1, 1, [g.R16F])); this.kare = 0; this.sifir = 1; this.onceki = null; this.kalite = 1;
    this.tv = new Float32Array(8 * 700); this.tb = g.createBuffer(); this.tvao = g.createVertexArray(); g.bindVertexArray(this.tvao); g.bindBuffer(g.ARRAY_BUFFER, this.tb); g.bufferData(g.ARRAY_BUFFER, this.tv.byteLength, g.DYNAMIC_DRAW);
    for (let i = 0; i < 2; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i * 16); } g.bindVertexArray(this.vao);
  }
  hazirMi() {   // gölgelendiriciler arka planda derlenir; sayfa donmaz
    const g = this.g, e = this.kh; if (e) for (const k in this.P) if (!g.getProgramParameter(this.P[k].p, e.COMPLETION_STATUS_KHR)) return false;
    for (const k in this.P) { const o = this.P[k]; if (o.u) continue; if (!g.getProgramParameter(o.p, g.LINK_STATUS)) throw new Error(k + ': ' + o.s.map(s => g.getShaderInfoLog(s)).join('\n') + g.getProgramInfoLog(o.p));
      o.u = {}; const n = g.getProgramParameter(o.p, g.ACTIVE_UNIFORMS); let b = 0; g.useProgram(o.p); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(o.p, i), ad = a.name.replace('[0]', ''), y = g.getUniformLocation(o.p, a.name); o.u[ad] = { y, t: a.type, b }; if (a.type === g.SAMPLER_2D) g.uniform1i(y, b++); } }
    return true;
  }
  prog(v, f) { const g = this.g; if (this.kh === undefined) this.kh = g.getExtension('KHR_parallel_shader_compile'); const p = g.createProgram(), s = [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].map(([t, k]) => { const s = g.createShader(t); g.shaderSource(s, k); g.compileShader(s); g.attachShader(p, s); return s; }); g.linkProgram(p); return { p, s }; }
  suz(a, b = a) { const g = this.g; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, a); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, b); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); }
  hedef(w, h, f) {
    const g = this.g, fb = g.createFramebuffer(), t = f.map(k => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, k, w, h); this.suz(k === g.RGBA32F ? g.NEAREST : g.LINEAR); return t; });
    g.bindFramebuffer(g.FRAMEBUFFER, fb); t.forEach((x, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, x, 0)); g.drawBuffers(t.map((_, i) => g.COLOR_ATTACHMENT0 + i)); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); return { fb, t, w, h };
  }
  sil(o) { if (!o) return; o.t.forEach(t => this.g.deleteTexture(t)); this.g.deleteFramebuffer(o.fb); }
  boyut(w, h, cw, ch) {
    if (this.tuval.width !== cw || this.tuval.height !== ch) { this.tuval.width = cw; this.tuval.height = ch; }
    if (this.w === w && this.h === h && this.bk === this.kalite) return; this.bk = this.kalite; const g = this.g, F = g.RGBA16F; this.w = w; this.h = h;
    [...(this.gb || []), ...(this.za || []), ...(this.te || []), ...(this.ta || []), ...(this.pr || []), this.hd, this.sk, ...(this.gb || []).map(o => o.ek)].forEach(o => this.sil(o));
    // G-tamponu iki takım: önceki karenin derinliği de gerekir
    this.gb = [0, 1].map(() => this.hedef(w, h, [F, g.RGBA32F, F, F])); for (const o of this.gb) { const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, o.t[3], 0); o.ek = { fb, t: [], w, h }; }
    this.sk = this.hedef(w, h, [F]); this.za = [0, 1].map(() => this.hedef(w, h, [F, g.R16F])); this.te = [0, 1].map(() => this.hedef(w, h, [F])); this.ta = [0, 1].map(() => this.hedef(w, h, [F])); this.hd = this.hedef(w, h, [F]);
    this.pr = []; const b = this.kalite ? 1 : 2; for (let i = b; i < 7; i++) this.pr.push(this.hedef(Math.max(2, w >> i), Math.max(2, h >> i), [F])); this.sifir = 1;
  }
  parca(s, x, z, n, v) { const g = this.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.TA); g.texSubImage2D(g.TEXTURE_2D, s, x, z, n, n, g.RG, g.FLOAT, v); }
  gec(ad, hedef, dokular, deg) {
    const g = this.g, P = this.P[ad]; g.useProgram(P.p); g.bindFramebuffer(g.FRAMEBUFFER, hedef ? hedef.fb : null); g.viewport(0, 0, hedef ? hedef.w : this.tuval.width, hedef ? hedef.h : this.tuval.height);
    for (const k in dokular) if (P.u[k]) { g.activeTexture(g.TEXTURE0 + P.u[k].b); g.bindTexture(g.TEXTURE_2D, dokular[k]); }
    for (const d of deg) for (const k in d) { const u = P.u[k]; if (!u) continue; const v = d[k]; switch (u.t) { case g.FLOAT: g.uniform1f(u.y, v); break; case g.FLOAT_VEC2: g.uniform2fv(u.y, v); break; case g.FLOAT_VEC3: g.uniform3fv(u.y, v); break; case g.FLOAT_VEC4: g.uniform4fv(u.y, v); break; case g.INT: g.uniform1i(u.y, v); break; case g.INT_VEC2: g.uniform2iv(u.y, v); } }
    if (ad !== 'toz') g.drawArrays(g.TRIANGLES, 0, 3);
  }
  // S: sahne { kok:[x,z], kam:{p,x,y,z,tan}, robot:{p,q}, isin:{…uniformlar}, toz:n, … } — bütün yerler kok'a göre
  ciz(S, dt) {
    const g = this.g, i = this.kare & 1, e = 1 - i, k = this.kare % 8 + 1, hl = (n, b) => { let f = 1, r = 0; while (n) { f /= b; r += f * (n % b); n = n / b | 0; } return r; };
    const kay = [(hl(k, 2) - .5) * 2 / this.w, (hl(k, 3) - .5) * 2 / this.h], C = S.kam, R = S.robot, o = this.onceki || { kok: S.kok, kam: C, robot: R, kay }, dx = o.kok[0] - S.kok[0], dz = o.kok[1] - S.kok[1], kd = p => [p[0] + dx, p[1], p[2] + dz];
    if (Math.hypot(o.kam.p[0] + dx - C.p[0], o.kam.p[2] + dz - C.p[2]) > 25) this.sifir = 1;
    const kam = { uKP: C.p, uKX: C.x, uKY: C.y, uKZ: C.z, uTan: C.tan, uKay: kay, uOP: kd(o.kam.p), uOX: o.kam.x, uOY: o.kam.y, uOZ: o.kam.z, uOTan: o.kam.tan, uOKay: o.kay, uRP: R.p, uRQ: R.q, uRPe: kd(o.robot.p), uRQe: o.robot.q, uSifir: this.sifir, uBoy: [this.w, this.h] };
    const G = this.gb[i], Z = this.za[i]; g.disable(g.BLEND);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.TP); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 3, Math.max(1, S.np), g.RGBA, g.FLOAT, this.parcalar);
    const ort = [kam, S.isin, { uKare: this.kare % 65536, uKalite: this.kalite, uBir: 1 }];
    this.gec('ilk', G, { Pt: this.TP, T: this.TA }, ort); this.gec('sekme', this.sk, { Pt: this.TP, T: this.TA, G: G.t[1] }, ort);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); this.gec('parlak', G.ek, { Pt: this.TP, T: this.TA, G: G.t[1], Y: G.t[0], R: G.t[2] }, ort); g.disable(g.BLEND);
    this.gec('zaman', Z, { A: this.sk.t[0], G: G.t[1], EA: this.za[e].t[0], EN: this.za[e].t[1], EG: this.gb[e].t[1] }, [kam]);
    let a = Z.t[0]; (this.kalite ? [1, 2, 4, 8] : [1, 3]).forEach((ad, n) => { this.gec('temiz', this.te[n & 1], { A: a, G: G.t[1], Nn: Z.t[1] }, [kam, { uAd: ad }]); a = this.te[n & 1].t[0]; });
    this.gec('birles', this.hd, { A: a, G: G.t[1], R: G.t[2], E: G.t[3] }, [S.isin]);
    if (S.toz) {
      this.gec('toz', this.hd, { G: G.t[1] }, [kam]); g.bindVertexArray(this.tvao); g.bindBuffer(g.ARRAY_BUFFER, this.tb); g.bufferSubData(g.ARRAY_BUFFER, 0, this.tv.subarray(0, S.toz * 8));
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.drawArrays(g.POINTS, 0, S.toz); g.disable(g.BLEND); g.bindVertexArray(this.vao);
    }
    this.gec('taa', this.ta[i], { A: this.hd.t[0], G: G.t[1], EA: this.ta[e].t[0] }, [kam]);
    let s = this.ta[i].t[0]; this.pr.forEach((p, n) => { this.gec('asagi', p, { A: s }, [{ uIlk: n ? 0 : 1 }]); s = p.t[0]; });
    this.gec('poz', this.pz[i], { A: this.pr[this.pr.length - 1].t[0], E: this.pz[e].t[0] }, [{ uHiz: this.sifir ? 1 : Math.min(1, dt * 1.6) }]);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); for (let n = this.pr.length - 1; n > 0; n--) this.gec('yukari', this.pr[n - 1], { A: this.pr[n].t[0] }, []); g.disable(g.BLEND);
    this.gec('son', null, { A: this.ta[i].t[0], B: this.pr[0].t[0], P: this.pz[i].t[0] }, [{ uZ: this.kare % 61, uVur: S.vur || 0, uPil: S.pil || 0 }]);
    this.onceki = { kok: S.kok, kam: C, robot: R, kay }; this.sifir = 0; this.kare++;
  }
}
