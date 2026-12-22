// YEDİTEPE — WebGL2 çizim motoru: gölge haritası, yansıma, HDR+MSAA ana geçiş, parıltı, ışık huzmesi, renk
'use strict';
const R = {
  gl: null, cv: null, w: 0, h: 0, q: { scale: 1, msaa: 4, refl: .5, shadow: 2048, rays: 1 }, white: null,
  init(cv) {
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return false; this.gl = gl; this.cv = cv;
    if (!gl.getExtension('EXT_color_buffer_float')) { this.lowp = true; gl.getExtension('EXT_color_buffer_half_float'); }
    gl.getExtension('OES_texture_float_linear');
    this.maxMS = Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || [0]));
    const P = this.P = {}; const mk = (n, v, f) => P[n] = this.prog(v, f, n);
    mk('char', SH.charVS, SH.charFS); mk('charOut', SH.charVS, SH.outFS); mk('charSh', SH.charVS, SH.shadowFS);
    mk('world', SH.worldVS, SH.worldFS); mk('worldSh', SH.worldVS, SH.shadowFS); mk('sky', SH.fsVS, SH.skyFS); mk('part', SH.partVS, SH.partFS); mk('trail', SH.trailVS, SH.trailFS);
    mk('down', SH.fsVS, SH.downFS); mk('up', SH.fsVS, SH.upFS); mk('ray', SH.fsVS, SH.rayFS); mk('comp', SH.fsVS, SH.compFS);
    this.nullVAO = gl.createVertexArray();
    this.partBuf = gl.createBuffer(); this.partVAO = gl.createVertexArray(); gl.bindVertexArray(this.partVAO); gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf); gl.bufferData(gl.ARRAY_BUFFER, 4000 * 48, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    this.trBuf = gl.createBuffer(); this.trVAO = gl.createVertexArray(); gl.bindVertexArray(this.trVAO); gl.bindBuffer(gl.ARRAY_BUFFER, this.trBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.bindVertexArray(null);
    this.white = this.tex2D(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); this.idBones = this.bonesTex(1); this.setBones(this.idBones, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), 1);
    this.makeShadow(); return true;
  },
  prog(vs, fs, name) {
    const gl = this.gl, c = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const p = gl.createProgram(), a = c(gl.VERTEX_SHADER, vs), b = c(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const m = (gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + gl.getProgramInfoLog(p); console.error('SHADER ' + name + ': ' + m); throw Error('Gölgelendirici derlenemedi: ' + name); }
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const f = gl.getActiveUniform(p, i); u[f.name.replace('[0]', '')] = gl.getUniformLocation(p, f.name); }
    return { p, u };
  },
  use(P) { this.gl.useProgram(P.p); this.cur = P; return P; },
  f(n, ...v) { const l = this.cur.u[n]; if (l) this.gl['uniform' + v.length + 'f'](l, ...v); },
  fv(n, a) { const l = this.cur.u[n]; if (l) this.gl['uniform' + a.length + 'fv'](l, a); },
  i(n, v) { const l = this.cur.u[n]; if (l) this.gl.uniform1i(l, v); },
  m(n, v) { const l = this.cur.u[n]; if (l) this.gl.uniformMatrix4fv(l, false, v); },
  t(n, unit, tex, target) { const gl = this.gl, l = this.cur.u[n]; if (!l) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target || gl.TEXTURE_2D, tex); gl.uniform1i(l, unit); },
  tex2D(w, h, int, fmt, type, data, filt, wrap) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, data || null); const f = filt || gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f === gl.NEAREST ? f : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE); return t; },
  canvasTex(cv, premul) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!premul); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; },
  bonesTex(n) { const gl = this.gl; return { t: this.tex2D(3, Math.max(n, 1), gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.NEAREST), n }; },
  setBones(b, arr, n) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, b.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, n, gl.RGBA, gl.FLOAT, arr); },
  fbo(w, h, o = {}) {
    const gl = this.gl, f = { w, h, f: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, f.f);
    const it = this.lowp ? gl.RGBA8 : gl.RGBA16F, ty = this.lowp ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT;
    if (o.ms) { f.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, f.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, o.ms, it, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, f.rb); }
    else { f.t = this.tex2D(w, h, it, gl.RGBA, ty); if (o.mips) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.t, 0); }
    if (o.depth) { f.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, f.d); if (o.ms) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, o.ms, gl.DEPTH_COMPONENT24, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, f.d); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return f;
  },
  delF(f) { if (!f) return; const gl = this.gl; gl.deleteFramebuffer(f.f); f.t && gl.deleteTexture(f.t); f.rb && gl.deleteRenderbuffer(f.rb); f.d && gl.deleteRenderbuffer(f.d); },
  makeShadow() { const gl = this.gl, s = this.q.shadow; if (this.sh) { gl.deleteTexture(this.sh.t); gl.deleteFramebuffer(this.sh.f); } const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, s, s); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.sh = { t, f, s }; },
  resize(force) {
    const c = this.cv, dpr = Math.min(window.devicePixelRatio || 1, 1.5) * this.q.scale, W = this.fix ? this.fix[0] : Math.max(320, Math.round(c.clientWidth * dpr)), H = this.fix ? this.fix[1] : Math.max(180, Math.round(c.clientHeight * dpr)); if (!force && W === this.w && H === this.h) return; this.w = W; this.h = H; c.width = W; c.height = H;
    const ms = Math.min(this.q.msaa, this.maxMS); [this.main, this.res, this.refl, this.ray, ...(this.chain || []), ...(this.ups || [])].forEach(f => this.delF(f));
    this.main = this.fbo(W, H, { ms: ms > 1 ? ms : 0, depth: 1 }); this.res = ms > 1 ? this.fbo(W, H) : this.main;
    this.refl = this.fbo(Math.max(64, W * this.q.refl | 0), Math.max(64, H * this.q.refl | 0), { depth: 1, mips: 1 });
    this.chain = []; this.ups = []; let w = W, h = H; for (let i = 0; i < 6; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.chain.push(this.fbo(w, h)); if (i < 5) this.ups.push(this.fbo(w, h)); }
    this.ray = this.fbo(Math.max(2, W >> 2), Math.max(2, H >> 2));
  },
  // iskeletli/heykel ağı
  charMesh(d) {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v);
    const b = (loc, arr, n, type, norm, int) => { const o = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); if (int) gl.vertexAttribIPointer(loc, n, type, 0, 0); else gl.vertexAttribPointer(loc, n, type, norm, 0, 0); };
    b(0, d.pos, 3, gl.FLOAT); b(1, d.nrm, 3, gl.FLOAT); b(2, d.col, 4, gl.UNSIGNED_BYTE, true); b(3, d.col2, 4, gl.UNSIGNED_BYTE, true); b(4, d.mat, 4, gl.UNSIGNED_BYTE, true); b(5, d.bi, 4, gl.UNSIGNED_BYTE, false, true); b(6, d.bw, 4, gl.UNSIGNED_BYTE, true);
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.idx, gl.STATIC_DRAW); gl.bindVertexArray(null); return { v, n: d.idx.length };
  },
  worldMesh(d) { // pos3 nrm3 uv2 col4 mat4 col24
    const gl = this.gl, v = gl.createVertexArray(), bufs = []; gl.bindVertexArray(v); const b = (loc, arr, n, type, norm) => { const o = gl.createBuffer(); bufs.push(o); gl.bindBuffer(gl.ARRAY_BUFFER, o); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, 0, 0); };
    b(0, new Float32Array(d.pos), 3, gl.FLOAT); b(1, new Float32Array(d.nrm), 3, gl.FLOAT); b(2, new Uint8Array(d.col), 4, gl.UNSIGNED_BYTE, true); b(3, new Float32Array(d.uv), 2, gl.FLOAT); b(4, new Uint8Array(d.mat), 4, gl.UNSIGNED_BYTE, true); b(5, new Uint8Array(d.col2), 4, gl.UNSIGNED_BYTE, true);
    const e = gl.createBuffer(); bufs.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(d.idx), gl.STATIC_DRAW); gl.bindVertexArray(null); return { v, n: d.idx.length, bufs, world: M4.id() };
  },
  freeWorld(m) { const gl = this.gl; m.bufs.forEach(b => gl.deleteBuffer(b)); gl.deleteVertexArray(m.v); },

  light(E) {
    this.fv('uSunDir', E.sunDir); this.fv('uSunCol', E.sunCol); this.fv('uSkyCol', E.skyCol); this.fv('uGndCol', E.gndCol); this.fv('uRimCol', E.rimCol); this.fv('uRimDir', E.rimDir); this.fv('uFogCol', E.fogCol); this.fv('uFogSun', E.fogSun); this.fv('uFogP', E.fogP);
    const n = Math.min(10, E.lights.length); this.i('uNPL', n); if (n) { const a = new Float32Array(n * 4), b = new Float32Array(n * 3); E.lights.slice(0, n).forEach((l, i) => { a.set([l.p[0], l.p[1], l.p[2], l.r], i * 4); b.set(l.c, i * 3); }); if (this.cur.u.uPL) this.gl.uniform4fv(this.cur.u.uPL, a); if (this.cur.u.uPC) this.gl.uniform3fv(this.cur.u.uPC, b); }
    this.f('uShOn', this.shOn ? 1 : 0); this.t('uShadow', 7, this.sh.t); this.m('uShVP', this.shVP);
  },
  drawChar(c) {
    const gl = this.gl; this.m('uWorld', c.world); this.f('uRigid', c.rigid ? 1 : 0); this.f('uSway', c.sway || 0); this.t('uBones', 1, (c.bones || this.idBones).t);
    this.t('uFace', 2, c.face || this.white); this.fv('uFaceP', c.faceP || [0, -99, .1, 0]); this.f('uExpr', c.expr || 0, 0); this.fv('uFxA', c.fxA || [0, 0, 0, 0]); this.fv('uFxB', c.fxB || [0, 0, 0, -9]); this.f('uOil', c.oil || 0);
    gl.frontFace((!!c.mirror) !== (!!this.flip) ? gl.CW : gl.CCW); gl.bindVertexArray(c.mesh.v); gl.drawElements(gl.TRIANGLES, c.mesh.n, gl.UNSIGNED_INT, 0);
  },
  scenePass(S, VP, eye, refl) {
    const gl = this.gl, E = S.env, T = S.time; this.flip = refl; gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
    this.use(this.P.world); this.light(E); this.fv('uEye', eye); this.m('uVP', VP); this.f('uTime', T); this.f('uIsRefl', refl ? 1 : 0); this.f('uClipY', E.reflY + (refl ? .004 : 0)); this.f('uReflOn', !refl && S.reflOn ? 1 : 0); this.f('uWet', E.wet || 0); this.f('uSnow', E.snow || 0); this.f('uStorm', E.storm || 0); this.f('uCoc', S.dof ?? .8); this.f('uFar', E.far ?? 1); this.fv('uWaterCol', E.waterCol || [0, .1, .12]); this.fv('uWaterDeep', E.waterDeep || [0, .03, .05]);
    this.t('uRefl', 3, refl ? this.white : this.refl.t); this.t('uSign', 4, S.signTex || this.white); if (this.cur.u.uBlob) gl.uniform4fv(this.cur.u.uBlob, S.blobs || [0, 0, 0, 0, 0, 0, 0, 0]);
    for (const m of S.world) { if (refl && m.noRefl) continue; if (m.hide) continue; this.m('uWorld', m.world); const mir = m.mirror ? 1 : 0; gl.frontFace((!!mir) !== (!!refl) ? gl.CW : gl.CCW); if (m.twoSided) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
    gl.enable(gl.CULL_FACE); this.use(this.P.char); this.light(E); this.fv('uEye', eye); this.m('uVP', VP); this.f('uTime', T); this.f('uOut', 0); this.f('uIsRefl', refl ? 1 : 0);
    for (const c of S.chars) if (!c.hide && !(refl && c.noRefl)) { if (refl) { const b = c.fxB || [0, 0, 0, 0]; c.fxB = [b[0], b[1], b[2], E.reflY]; } this.drawChar(c); }
    if (!refl) { this.use(this.P.charOut); this.m('uVP', VP); this.fv('uEye', eye); this.f('uTime', T); this.fv('uOutCol', E.outCol || [.01, .008, .015]); gl.cullFace(gl.FRONT); for (const c of S.chars) if (!c.hide && c.out !== 0) { this.f('uOut', .0052 * (c.out || 1)); this.drawChar(c); } gl.cullFace(gl.BACK); }
    // gökyüzü en son (derinlik testiyle)
    gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE); if (!E.noSky) { this.use(this.P.sky); this.m('uIVP', M4.inv(VP)); this.fv('uEye', eye); const s = E.sky; this.fv('uTop', s.top); this.fv('uHor', s.hor); this.fv('uLow', s.low); this.fv('uSunDir', E.visDir || E.rimDir); this.fv('uSunC', s.sun); this.fv('uCloudC', s.cloudC); this.fv('uCloudD', s.cloudD); this.fv('uSkyP', s.p); this.f('uTime', T); this.f('uCoc', S.dof ?? .8); this.f('uFlash', E.flash || 0); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(this.nullVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); }
    // saydamlar
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    if (S.trails && S.trails.length) { this.use(this.P.trail); this.m('uVP', VP); this.f('uTime', T); gl.bindVertexArray(this.trVAO); for (const t of S.trails) if (t.n > 2) { gl.bindBuffer(gl.ARRAY_BUFFER, this.trBuf); gl.bufferData(gl.ARRAY_BUFFER, t.buf.subarray(0, t.n * 7), gl.DYNAMIC_DRAW); this.fv('uC', t.col); gl.drawArrays(gl.TRIANGLE_STRIP, 0, t.n); } }
    if (S.partN) { this.use(this.P.part); this.m('uVP', VP); this.f('uTime', T); this.fv('uCR', S.camR); this.fv('uCU', refl ? [S.camU[0], S.camU[1], S.camU[2]] : S.camU); gl.bindVertexArray(this.partVAO); if (!refl || !this._pUp) { gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.partBuf.subarray(0, S.partN * 12)); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, S.partN); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  },
  fsq(f) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); gl.viewport(0, 0, f ? f.w : this.w, f ? f.h : this.h); gl.bindVertexArray(this.nullVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  render(S) {
    const gl = this.gl, E = S.env, C = S.cam; this.resize();
    const asp = this.w / this.h, near = .1, V0 = M4.look(C.eye, C.at, C.up || [0, 1, 0]), PR = M4.persp(C.fov, asp, near, 900); if (C.roll) { const c = Math.cos(C.roll), s = Math.sin(C.roll), r = M4.id(); r[0] = c; r[1] = s; r[4] = -s; r[5] = c; S.view = M4.mul(r, V0); } else S.view = V0;
    const VP = S.VP = M4.mul(PR, S.view); S.camR = [S.view[0], S.view[4], S.view[8]]; S.camU = [S.view[1], S.view[5], S.view[9]];
    // gölge
    this.shOn = E.shadow !== 0; const cx = S.shX || 0, L = E.sunDir, ce = [cx, .9, 0], ext = 6.4; const lv = M4.look(v3.mad(ce, L, 14), ce, Math.abs(L[1]) > .95 ? [1, 0, 0] : [0, 1, 0]); this.shVP = M4.mul(M4.ortho(-ext, ext, -ext, ext, 1, 34), lv);
    if (this.shOn) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sh.f); gl.viewport(0, 0, this.sh.s, this.sh.s); gl.drawBuffers([gl.NONE]); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.disable(gl.BLEND); this.flip = false;
      this.use(this.P.charSh); this.m('uVP', this.shVP); this.f('uTime', S.time); this.f('uOut', 0); for (const c of S.chars) if (!c.hide && !c.noShadow) this.drawChar(c);
      this.use(this.P.worldSh); this.m('uVP', this.shVP); this.f('uTime', S.time); gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE); for (const m of S.world) if (m.shadow && !m.hide) { this.m('uWorld', m.world); gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.clearColor(E.fogCol[0], E.fogCol[1], E.fogCol[2], 0);
    // yansıma
    S.reflOn = this.q.refl > 0 && (E.wet > 0 || E.water);
    if (S.reflOn) { const h = E.reflY, m = M4.id(); m[5] = -1; m[13] = 2 * h; const f = this.refl; gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.w, f.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.scenePass(S, M4.mul(VP, m), [C.eye[0], 2 * h - C.eye[1], C.eye[2]], true); gl.bindTexture(gl.TEXTURE_2D, f.t); gl.generateMipmap(gl.TEXTURE_2D); }
    // ana
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f); gl.viewport(0, 0, this.w, this.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.scenePass(S, VP, C.eye, false);
    if (this.main !== this.res) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.main.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.res.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    // parıltı zinciri
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); let src = this.res; this.use(this.P.down);
    this.chain.forEach((c, i) => { this.t('t', 0, src.t); this.f('px', .9 / src.w, .9 / src.h); this.f('uFirst', i === 0 ? 1 : 0); this.fsq(c); src = c; });
    this.use(this.P.up); let up = this.chain[5]; for (let i = 4; i >= 0; i--) { this.t('t', 0, up.t); this.t('t2', 1, this.chain[i].t); this.f('px', 1 / up.w, 1 / up.h); this.f('k', .62); this.fsq(this.ups[i]); up = this.ups[i]; }
    // ışık huzmeleri
    const G = E.grade; let rk = 0; if (this.q.rays && G.rays > 0) { const d = E.visDir || E.rimDir, s = M4.pt(VP, v3.mad(C.eye, d, 400)); if (s[3] > 0) { const sx = s[0] * .5 + .5, sy = s[1] * .5 + .5; rk = G.rays * sstep(1.9, .7, Math.max(Math.abs(s[0]), Math.abs(s[1]))); if (rk > .01) { this.use(this.P.ray); this.t('t', 0, this.chain[1].t); this.f('sun', sx, sy); this.f('k', 1); this.fsq(this.ray); } } }
    const X = S.post; this.use(this.P.comp); this.t('t', 0, this.res.t); this.t('tB', 1, this.ups[0].t); this.t('tD', 2, this.chain[0].t); this.t('tR', 3, this.ray.t);
    this.f('uG1', G.bloom, rk, 0, .0011 + (X.ca || 0)); this.f('uG2', G.exp * (X.exp || 1), G.sat * (X.sat ?? 1), G.con, G.vig); this.f('uG3', .022, 0, 0, 0); this.fv('uTintS', G.tintS); this.fv('uTintH', G.tintH); this.f('uTime', S.time); this.f('uAsp', asp);
    this.f('uImp', X.lines || 0, X.impact || 0, X.flash || 0, X.inv || 0); this.fv('uImpC', X.impC || [1, .3, .1]); this.f('uRad', X.cx ?? .5, X.cy ?? .5, X.radial || 0, X.fade || 0); this.fsq(null);
  },
};
