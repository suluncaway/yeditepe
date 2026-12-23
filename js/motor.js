// YEDİTEPE — çizim motoru (Three.js): fiziksel malzemeler, ortam yansıması, yumuşak gölge, ıslak zemin, bokeh, parıltı, renk
'use strict';
const R = {
  gl: null, cv: null, w: 0, h: 0, q: { scale: 1, msaa: 4, refl: .5, shadow: 2048, rays: 1, ao: 12, fiz: 1, bok: 28 },
  init(cv) {
    const T = window.THREE; if (!T) return false; let r; try { r = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); } catch (e) { return false; }
    T.ColorManagement.enabled = false; this.r = r; this.cv = cv; r.autoClear = false; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.sortObjects = true; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.setPixelRatio(1); r.debug.checkShaderErrors = /^(localhost|127\.)/.test(location.hostname);
    const g = r.getContext(); this.lowp = !g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float'); g.getExtension('OES_texture_float_linear'); this.gl = { deleteTexture: t => t && t.dispose && t.dispose() }; this.ty = this.lowp ? T.UnsignedByteType : T.HalfFloatType;
    // ortak değerler: bütün malzemeler aynı nesneleri paylaşır
    const U = this.U = {}; for (const [k, v] of Object.entries({ uEye: [0, 0, 0], uSunDir: [0, 1, 0], uSunCol: [1, 1, 1], uSkyCol: [1, 1, 1], uGndCol: [0, 0, 0], uRimCol: [0, 0, 0], uRimDir: [0, 0, -1], uFogCol: [0, 0, 0], uFogSun: [0, 0, 0], uFogP: [0, 0, 0, 0], uPL: new Float32Array(40), uPC: new Float32Array(30), uNPL: 0, uTime: 0, uIsRefl: 0, uReflOn: 0, uWet: 0, uClipY: 0, uSnow: 0, uStorm: 0, uFar: 1, uCoc: .8, uWaterCol: [0, .1, .12], uWaterDeep: [0, .03, .05], uBlob: new Float32Array(8), uRefl: null, uSign: null, uVP: new Float32Array(16), uCR: [1, 0, 0], uCU: [0, 1, 0] })) U[k] = { value: v };
    U.uN3 = { value: this.noise3() }; this.white = this.data(1, 1, new Uint8Array([0, 0, 0, 0]), T.UnsignedByteType); U.uRefl.value = U.uSign.value = this.white; this.idBones = this.bonesTex(1); this.setBones(this.idBones, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), 1);
    const S = this.sc = new T.Scene(); S.matrixWorldAutoUpdate = false; this.gW = this.grp(); this.gC = this.grp(); this.gX = this.grp(); S.add(this.gW, this.gC, this.gX);
    const cam = () => { const c = new T.Camera(); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; return c; }; this.cam = cam(); this.cam2 = cam(); this.camF = cam();
    const L = this.sun = new T.DirectionalLight(0xffffff, 1); L.castShadow = true; Object.assign(L.shadow.camera, { left: -6.4, right: 6.4, top: 6.4, bottom: -6.4, near: 1, far: 34 }); L.shadow.camera.updateProjectionMatrix(); L.shadow.bias = -.0006; L.shadow.normalBias = .018; L.shadow.radius = 2.2; const K = this.rim = new T.DirectionalLight(0xffffff, 1); S.add(L, L.target, K, K.target);
    // tam ekran geçişleri
    this.tri = new T.BufferGeometry(); this.tri.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); this.fs = new T.Mesh(this.tri); this.fs.frustumCulled = false; this.fsc = new T.Scene(); this.fsc.add(this.fs); this.P = {}; const mk = (n, f, u) => this.P[n] = this.raw(SH.fsVS, f, u, { depthTest: false, depthWrite: false, blending: T.NoBlending });
    mk('down', SH.downFS, 't px uFirst'); mk('up', SH.upFS, 't t2 px k'); mk('ray', SH.rayFS, 't sun k'); mk('dof', SH.dofFS, 't px uR uN'); mk('comp', SH.compFS, 't tB tD tR tA uKes px uG1 uG2 uG3 uTintS uTintH uTime uAsp uImp uImpC uRad'); if (!this.lowp) { mk('ao', SH.aoFS, 'tZ uPr px uNS'); mk('aob', SH.aobFS, 't px'); }
    // gökyüzü, parçacık, iz
    const sky = this.sky = new T.Mesh(this.tri, this.raw(SH.fsVS, SH.skyFS, 'uIVP uTop uHor uLow uSunC uCloudC uCloudD uSkyP uFlash', { depthWrite: false, side: T.DoubleSide }, ['uEye', 'uTime', 'uCoc'])); sky.material.uniforms.uSunDir = { value: [0, 1, 0] }; sky.frustumCulled = false; sky.renderOrder = 10;
    const bl = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
    const pg = new T.InstancedBufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.pB = new T.InstancedInterleavedBuffer(new Float32Array(4000 * 12), 12); this.pB.setUsage(T.DynamicDrawUsage); ['iP', 'iC', 'iV'].forEach((n, i) => pg.setAttribute(n, new T.InterleavedBufferAttribute(this.pB, 4, i * 4))); const pm = this.part = new T.Mesh(pg, this.raw(SH.partVS, SH.partFS, '', bl, ['uVP', 'uTime', 'uCR', 'uCU'])); pm.frustumCulled = false; pm.renderOrder = 21; this.trs = []; this.trM = bl;
    // ortam küresi
    this.pm = new T.PMREMGenerator(r); this.pmc = new Map(); this.eS = new T.Scene(); const em = this.eM = this.raw('precision highp float;in vec3 position;uniform mat4 modelViewMatrix,projectionMatrix;out vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', SH.envFS, '', { side: T.BackSide, depthWrite: false }, ['uSunDir', 'uSunCol', 'uSkyCol', 'uGndCol', 'uRimCol', 'uRimDir', 'uPL', 'uPC', 'uNPL']); this.eS.add(new T.Mesh(new T.SphereGeometry(10, 48, 32), em));
    this.slots = []; this.mats(); this.makeShadow(); return true;
  },
  grp() { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrixWorldAutoUpdate = false; return g; },
  raw(vs, fs, own, o = {}, shared = []) { const u = {}; for (const k of own ? own.split(' ') : []) u[k] = { value: null }; for (const k of shared) u[k] = this.U[k]; return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: u, ...o }); },
  data(w, h, arr, type) { const T = THREE, t = new T.DataTexture(arr, w, h, T.RGBAFormat, type); t.minFilter = t.magFilter = T.NearestFilter; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t; },
  noise3() { const T = THREE, n = 64, a = new Uint8Array(n * n * n * 4); let s = 1234567; for (let i = 0; i < a.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; a[i] = s >>> 9; } const t = new T.Data3DTexture(a, n, n, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t; },
  canvasTex(cv, premul) { const T = THREE, t = new T.CanvasTexture(cv); t.flipY = false; t.premultiplyAlpha = !!premul; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; return t; },
  bonesTex(n) { return { t: this.data(3, Math.max(n, 1), new Float32Array(Math.max(n, 1) * 12), THREE.FloatType), n }; },
  setBones(b, arr) { b.t.image.data.set(arr.length > b.t.image.data.length ? arr.subarray(0, b.t.image.data.length) : arr); b.t.needsUpdate = true; },
  // ---- malzemeler ----
  mats() {
    const T = THREE, me = this, C = T.ShaderChunk, fiz = !!this.q.fiz;
    // Three.js'in ışık denklemine cilt yayılımı ve saç parlaması eklenir
    const re = C.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', 'float ytN=dot(geometryNormal,directLight.direction);if(ytSss>0.)irradiance=mix(irradiance,ytCilt(ytN)*directLight.color,ytSss);if(ytSac>0.){vec3 hh=normalize(directLight.direction+geometryViewDir);float t1=dot(normalize(ytT+geometryNormal*.10),hh),t2=dot(normalize(ytT-geometryNormal*.12),hh);float s1=pow(sqrt(max(1.-t1*t1,0.)),120.),s2=pow(sqrt(max(1.-t2*t2,0.)),34.);reflectedLight.directSpecular+=directLight.color*smoothstep(-.15,.45,ytN)*(vec3(.050)*s1+ytSacC*.20*s2)*ytSac;}\n\treflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );');
    if (re === C.lights_physical_pars_fragment) throw Error('Three.js ışık denklemi bulunamadı');
    const pars = 'float ytSss=0.,ytSac=0.;vec3 ytT=vec3(0.,1.,0.),ytSacC=vec3(0.);vec3 ytCilt(float n){vec3 w=vec3(.46,.17,.09);return pow(clamp((n+w)/(1.+w),0.,1.),vec3(1.35,1.18,1.08));}\n' + re;
    // nokta ışıkları elle dönülür: sayı değişince gölgelendirici yeniden derlenmez
    const pl = '#include <lights_fragment_begin>\nfor(int i=0;i<uNPL;i++){vec3 l=uPL[i].xyz-vP;float d=length(l);l/=d;float at=1.-smoothstep(0.,uPL[i].w,d);at*=at;if(at>.001){directLight.direction=(viewMatrix*vec4(l,0.)).xyz;directLight.color=uPC[i]*at*3.14159*mix(.45,1.,ao);directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}\n';
    const son = f => f.replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '').replace('#include <fog_fragment>', '').replace('#include <premultiplied_alpha_fragment>', '').replace('#include <dithering_fragment>', '');
    const shared = s => Object.assign(s.uniforms, this.U); const V = 'varying vec3 vP,vN,vR,vRN;varying vec4 vC,vC2,vM;\n', GL = 'vec3 a,N,V,emC;float rough,spec,ao,metal,sss,hair,wr,islak=0.;int pat;bool ink=false;\n';
    this.charPatch = (s, own) => {
      shared(s); Object.assign(s.uniforms, own);
      s.vertexShader = V + SH.bone + 'attribute vec4 aCol,aCol2,aMat;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 ytP,objectNormal;ytBone(ytP,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=ytP;').replace('#include <project_vertex>', '#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xyz;vN=normalize(mat3(modelMatrix)*objectNormal);vR=position;vRN=normal;vC=aCol;vC2=aCol2;vM=vec4(floor(aMat.x*255.+.5),aMat.y,aMat.z,aMat.w*8.);');
      s.fragmentShader = son(s.fragmentShader).replace('#include <common>', '#include <common>\n' + V + 'uniform sampler2D uFace;uniform vec4 uFaceP;uniform vec2 uExpr;uniform vec4 uFxA,uFxB;uniform float uIsRefl,uOil;\n' + SH.noiseT + SH.light + GL).replace('#include <lights_physical_pars_fragment>', pars)
        .replace('#include <emissivemap_fragment>', 'if(uIsRefl>.5&&vP.y<uFxB.w)discard;\n{' + SH.charPat + `if(pat!=17)emC+=a*emi;}
vec3 a0=a;if(ink){a=vec3(1.);metal=0.;}
diffuseColor=vec4(a,1.);roughnessFactor=clamp(rough,.05,1.);metalnessFactor=metal;normal=normalize((viewMatrix*vec4(N,0.)).xyz);totalEmissiveRadiance=emC;
ytSss=sss*.92;ytSac=hair*ao;ytSacC=a*1.6+.03;ytT=normalize((viewMatrix*vec4(vec3(.001,1.,.001)-N*N.y,0.)).xyz);
if(wr>0.)roughnessFactor=max(roughnessFactor,.62);if(hair>.5)roughnessFactor=max(roughnessFactor,.42);
#ifdef USE_CLEARCOAT
clearcoatNormal=normalize(mix(normal,normalize((viewMatrix*vec4(vN,0.)).xyz),.6));
#endif
`)
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
{float sp=sss>0.?.72:mix(.35,1.35,spec);if(ink)sp=0.;material.specularColor*=sp;material.specularColorBlended=mix(material.specularColor,material.diffuseColor,material.metalness);
#ifdef USE_CLEARCOAT
material.clearcoat=ink?0.:max(max(islak,sss*.16),(pat==0||pat==8)?spec*.35:0.);material.clearcoatRoughness=mix(.38,.13,islak);
#endif
#ifdef USE_SHEEN
material.sheenColor=ink?vec3(0.):wr>0.?mix(a,vec3(.8,.82,.9),.30)*wr*.42:sss>0.?vec3(.10,.055,.04):vec3(0.);material.sheenRoughness=wr>0.?.55:.42;
#endif
}`)
        .replace('#include <lights_fragment_begin>', pl).replace('#include <aomap_fragment>', `{float s2=ao*ao;reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.10,.90,.84),sss*(1.-ao))*(s2*.55+ao*.45);reflectedLight.indirectSpecular*=s2*(.25+.75*ao);reflectedLight.directDiffuse*=mix(.60,1.,ao);reflectedLight.directSpecular*=mix(.35,1.,ao);
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=s2;
#endif
}`)
        .replace('#include <opaque_fragment>', `{vec3 col=outgoingLight*1.16;float ndv=clamp(dot(N,V),0.,.9999);
if(ink){vec3 R=vR,dif=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;a=a0;float ps=vC2.a*8.,rim=smoothstep(.12,.5,pow(1.-ndv,2.6)*smoothstep(-.45,.45,dot(N,uRimDir)));{` + SH.ink + `}
col=mix(col,uFxA.rgb*(1.+1.5*pow(1.-ndv,1.5)),uFxA.a*.8);col+=uFxB.z*vec3(1.,.72,.2)*pow(1.-ndv,2.6)*1.5;
col=fogIt(col,vP);if(!(col.r+col.g+col.b<9e4))col=vec3(0.);gl_FragColor=vec4(clamp(col,0.,60.),0.);}`);
      };
    const wPatch = s => {
      shared(s); s.vertexShader = 'varying vec3 vP,vN;varying vec4 vC,vC2,vM,vS;varying vec2 vU;attribute vec4 aCol,aCol2,aMat;attribute vec2 aUV;uniform float uTime,uStorm;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + SH.worldV);
      s.fragmentShader = son(s.fragmentShader).replace('#include <common>', '#include <common>\nvarying vec3 vP,vN;varying vec4 vC,vC2,vM,vS;varying vec2 vU;uniform sampler2D uRefl,uSign;uniform float uReflOn,uWet,uClipY,uIsRefl,uCoc;uniform vec4 uBlob[2];uniform vec3 uWaterCol,uWaterDeep;uniform float uSnow,uStorm,uFar;\nvec3 a,N,V,em;float rough,spec,ao,metal,refl;int mm;\n' + SH.noiseT + SH.light + SH.worldFn).replace('#include <lights_physical_pars_fragment>', pars)
        .replace('#include <emissivemap_fragment>', 'if(uIsRefl>.5&&vP.y<uClipY)discard;\n{' + SH.worldPat + '}\ndiffuseColor=vec4(a,1.);roughnessFactor=clamp(rough,.06,1.);metalnessFactor=metal;normal=normalize((viewMatrix*vec4(N,0.)).xyz);totalEmissiveRadiance=em;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=mix(.25,1.2,spec);material.specularColorBlended=mix(material.specularColor,material.diffuseColor,material.metalness);')
        .replace('#include <lights_fragment_begin>', pl).replace('#include <aomap_fragment>', `{float dist=distance(uEye,vP),k=mix(1.,uFar,smoothstep(14.,70.,dist)),bl=1.;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(.6,1.,ao)*k;reflectedLight.directSpecular*=ao*k;
if(N.y>.6&&vP.y<.08&&vP.y>-.08)for(int i=0;i<2;i++){vec2 d=(vP.xz-uBlob[i].xy)/vec2(.46,.34);bl*=1.-uBlob[i].z*.66*exp(-dot(d,d)*1.3);}reflectedLight.indirectDiffuse*=bl;reflectedLight.directDiffuse*=mix(1.,bl,.7);reflectedLight.indirectSpecular*=bl;
if(uFar<1.)reflectedLight.indirectDiffuse+=a*uRimCol*max(dot(N,uRimDir),0.)*.35*smoothstep(14.,70.,dist);}`)
        .replace('#include <opaque_fragment>', `{vec3 c=outgoingLight;float dist=distance(uEye,vP),ndv=clamp(dot(N,V),0.,.9999);
if(refl>0.&&uReflOn>.5&&N.y>.7&&uIsRefl<.5){vec2 s=vS.xy/vS.w*.5+.5;s.x=1.-s.x;vec2 q=clamp(s+N.xz*vec2(-.10,.22),.002,.998);float fr=.06+.94*pow(1.-ndv,4.);vec3 r=mix(textureLod(uRefl,q,1.2).rgb,textureLod(uRefl,q,3.8).rgb,clamp(rough*2.+.15,0.,1.));c=mix(c,r,clamp(fr*refl*1.35,0.,.92));}
c=fogIt(c,vP);if(!(c.r+c.g+c.b<9e4))c=vec3(0.);gl_FragColor=vec4(clamp(c,0.,60.),uCoc*smoothstep(4.,34.,dist-6.));}`);
    };
    for (const m of [this.mW, this.mW2]) if (m) m.dispose(); const w = side => { const m = new T.MeshStandardMaterial({ side, roughness: 1, metalness: 0 }); m.shadowSide = T.DoubleSide; m.onBeforeCompile = wPatch; m.customProgramCacheKey = () => 'yt-w' + side; return m; }; this.mW = w(T.FrontSide); this.mW2 = w(T.DoubleSide);
    for (const s of this.slots) s.free(); this.slots = []; this.fizK = fiz;
  },
  slot(i) { // i. dövüşçü/eşya için ağ kabı: malzeme ayrı, program ortak
    if (this.slots[i]) return this.slots[i]; const T = THREE, me = this, fiz = this.fizK, u = { uBones: { value: this.idBones.t }, uRigid: { value: 0 }, uDrb: { value: [0, 0, 0, 0] }, uDrbV: { value: [0, 0, 0] }, uSway: { value: 0 }, uFace: { value: this.white }, uFaceP: { value: [0, -99, .1, 0] }, uExpr: { value: [0, 0] }, uFxA: { value: [0, 0, 0, 0] }, uFxB: { value: [0, 0, 0, 0] }, uOil: { value: 0 } };
    const m = fiz ? new T.MeshPhysicalMaterial({ roughness: 1, metalness: 0, clearcoat: 1, clearcoatRoughness: .2, sheen: 1, sheenRoughness: .5 }) : new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }); if (fiz) m.sheenColor.setRGB(1, 1, 1); m.onBeforeCompile = s => me.charPatch(s, u); m.customProgramCacheKey = () => 'yt-c' + (fiz ? 1 : 0);
    const d = new T.MeshDepthMaterial(); d.onBeforeCompile = s => { s.uniforms.uTime = me.U.uTime; Object.assign(s.uniforms, u); s.vertexShader = SH.bone + s.vertexShader.replace('#include <begin_vertex>', 'vec3 ytP,ytN;ytBone(ytP,ytN);vec3 transformed=ytP;'); }; d.customProgramCacheKey = () => 'yt-d';
    const o = new T.Mesh(this.tri, m); o.customDepthMaterial = d; o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; o.frustumCulled = false; o.receiveShadow = true;
    return this.slots[i] = { o, u, line: null, free() { m.dispose(); d.dispose(); } };
  },
  // yalnız mürekkep çizimli karakter (Piksel) dış çizgi alır
  line(s, c) {
    const T = THREE; if (!s.line) { const m = this.raw('precision highp float;precision highp int;in vec3 position,normal;in vec4 aCol;' + SH.bone.replace('attribute vec4', 'in vec4') + 'uniform mat4 modelMatrix;uniform mat4 uVP;uniform vec3 uEye;uniform float uOut;void main(){vec3 p,n;ytBone(p,n);vec4 w=modelMatrix*vec4(p,1.);vec3 N=normalize(mat3(modelMatrix)*n);float d=distance(uEye,w.xyz);w.xyz+=N*uOut*clamp(d*.17,.35,2.2)*(.35+.65*aCol.a);gl_Position=uVP*w;}', 'precision highp float;out vec4 o;void main(){o=vec4(.0137,.0056,.0018,0.);}', 'uOut', { side: T.BackSide }, ['uVP', 'uEye', 'uTime']); Object.assign(m.uniforms, s.u); s.line = new T.Mesh(this.tri, m); Object.assign(s.line, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false, frustumCulled: false }); }
    s.line.geometry = c.mesh.geo; s.line.matrixWorld.copy(s.o.matrixWorld); s.line.material.uniforms.uOut.value = .0052 * c.out; return s.line;
  },
  geo(d, at) { const T = THREE, g = new T.BufferGeometry(); for (const [n, arr, k, norm] of at) g.setAttribute(n, new T.BufferAttribute(arr, k, norm)); g.setIndex(new T.BufferAttribute(d.idx instanceof Uint32Array ? d.idx : new Uint32Array(d.idx), 1)); return g; },
  charMesh(d) { return { geo: this.geo(d, [['position', d.pos, 3], ['normal', d.nrm, 3], ['aCol', d.col, 4, true], ['aCol2', d.col2, 4, true], ['aMat', d.mat, 4, true], ['aBone', d.bi, 4, false], ['aWgt', d.bw, 4, true]]), n: d.idx.length }; },
  worldMesh(d) { const g = this.geo(d, [['position', new Float32Array(d.pos), 3], ['normal', new Float32Array(d.nrm), 3], ['aCol', new Uint8Array(d.col), 4, true], ['aUV', new Float32Array(d.uv), 2], ['aMat', new Uint8Array(d.mat), 4, true], ['aCol2', new Uint8Array(d.col2), 4, true]]); g.computeBoundingSphere(); g.boundingSphere.radius = g.boundingSphere.radius * 1.1 + 2.5; return { geo: g, n: d.idx.length, world: M4.id() }; },
  freeWorld(m) { m.geo.dispose(); },
  // ---- hedefler ----
  rt(w, h, o = {}) { const T = THREE; return new T.WebGLRenderTarget(w, h, { type: this.ty, format: T.RGBAFormat, colorSpace: T.NoColorSpace, minFilter: o.mips ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: !!o.mips, depthBuffer: !!o.depth, samples: o.ms || 0, depthTexture: o.z ? new T.DepthTexture(w, h, T.UnsignedIntType) : null }); },
  makeShadow() { const s = this.sun.shadow, n = this.q.shadow; s.mapSize.set(n, n); if (s.map) { s.map.dispose(); s.map = null; } if (this.fizK !== !!this.q.fiz) this.mats(); },
  resize(force) {
    const c = this.cv, dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr || 1.5) * this.q.scale, W = this.fix ? this.fix[0] : Math.max(320, Math.round(c.clientWidth * dpr)), H = this.fix ? this.fix[1] : Math.max(180, Math.round(c.clientHeight * dpr)); if (!force && W === this.w && H === this.h) return; this.w = W; this.h = H; this.r.setSize(W, H, false);
    [this.main, this.refl, this.ray, this.dof, this.ao1, this.ao2, ...(this.chain || []), ...(this.ups || [])].forEach(f => { if (f) { if (f.depthTexture) f.depthTexture.dispose(); f.dispose(); } }); const ms = this.q.msaa > 1 ? this.q.msaa : 0, ao = this.q.ao && !this.lowp;
    this.main = this.rt(W, H, { ms, depth: 1, z: ao }); this.refl = this.rt(Math.max(64, W * (this.q.refl || .1) | 0), Math.max(64, H * (this.q.refl || .1) | 0), { depth: 1, mips: 1 }); this.dof = this.rt(Math.max(2, W >> 1), Math.max(2, H >> 1));
    this.chain = []; this.ups = []; let w = W, h = H; for (let i = 0; i < 6; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.chain.push(this.rt(w, h)); if (i < 5) this.ups.push(this.rt(w, h)); } this.ray = this.rt(Math.max(2, W >> 2), Math.max(2, H >> 2)); this.ao1 = ao ? this.rt(W >> 1, H >> 1) : null; this.ao2 = ao ? this.rt(W >> 1, H >> 1) : null;
  },
  pass(n, to, v) { const m = this.P[n]; for (const k in v) m.uniforms[k].value = v[k]; this.fs.material = m; this.r.setRenderTarget(to); this.r.render(this.fsc, this.camF); },
  envOf(E) { // mekânın ışığından ortam yansıması; bir kere üretilir
    const k = JSON.stringify([E.skyCol, E.gndCol, E.rimCol, E.sunCol, E.sunDir, E.rimDir, E.lights.length > 8 ? 0 : E.lights.map(l => l.p)]); if (this.eK === E && this.eT) return this.eT; let t = this.pmc.get(k); if (!t) { t = this.pm.fromScene(this.eS, 0, .1, 100).texture; this.pmc.set(k, t); } this.eK = E; return this.eT = t;
  },
  // ---- sahne ----
  sync(S) {
    const T = THREE, E = S.env, U = this.U; const V3 = ['sunDir', 'sunCol', 'skyCol', 'gndCol', 'rimCol', 'rimDir', 'fogCol', 'fogSun', 'fogP']; for (const k of V3) U['u' + k[0].toUpperCase() + k.slice(1)].value = E[k]; const X_ = S.vurI, n = Math.min(10, E.lights.length + (X_ ? 1 : 0)); U.uNPL.value = n; for (let i = 0; i < n; i++) { const l = X_ && i === n - 1 ? X_ : E.lights[i]; U.uPL.value.set([l.p[0], l.p[1], l.p[2], l.r], i * 4); U.uPC.value.set(l.c, i * 3); }
    U.uTime.value = S.time; U.uWet.value = E.wet || 0; U.uSnow.value = E.snow || 0; U.uStorm.value = E.storm || 0; U.uCoc.value = S.dof ?? .8; U.uFar.value = E.far ?? 1; U.uWaterCol.value = E.waterCol || [0, .1, .12]; U.uWaterDeep.value = E.waterDeep || [0, .03, .05]; U.uSign.value = S.signTex || this.white; U.uBlob.value.set(S.blobs || [0, 0, 0, 0, 0, 0, 0, 0]);
    this.sc.environment = this.envOf(E);
    const PI_ = Math.PI, cx = S.shX || 0, L = this.sun, d = E.sunDir; L.color.setRGB(...E.sunCol); L.intensity = PI_ * 1.18; L.target.position.set(cx, .9, 0); L.position.set(cx + d[0] * 14, .9 + d[1] * 14, d[2] * 14); L.shadow.intensity = E.shadow === 0 ? 0 : .96; const K = this.rim, r = E.rimDir; K.color.setRGB(...E.rimCol); K.intensity = PI_ * (E.kenar ?? .62); K.target.position.set(0, 0, 0); K.position.set(r[0] * 1.3 + (d[0] > 0 ? -.42 : .42), Math.max(r[1], .2) + .22, r[2] * .86); for (const o of [L, L.target, K, K.target]) { o.updateMatrix(); o.matrixWorld.copy(o.matrix); }
    // dünya
    const W = this.gW.children; W.length = 0; for (const m of S.world) { if (m.hide) continue; let o = m._o; if (!o) { o = m._o = new T.Mesh(m.geo, m.twoSided ? this.mW2 : this.mW); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; o.receiveShadow = true; o.parent = this.gW; } o.material = m.twoSided ? this.mW2 : this.mW; o.castShadow = !!m.shadow; o.matrixWorld.fromArray(m.wr || m.world); o.noRefl = !!m.noRefl; W.push(o); }
    // karakterler
    const C = this.gC.children; C.length = 0; let k = 0; for (const c of S.chars) { if (c.hide) continue; const s = this.slot(k++), u = s.u, o = s.o; o.geometry = c.mesh.geo; o.matrixWorld.fromArray(c.world); o.castShadow = !c.noShadow; o.noRefl = !!c.noRefl; o.parent = this.gC; u.uBones.value = (c.bones || this.idBones).t; u.uRigid.value = c.rigid ? 1 : 0; u.uDrb.value = c.drb || [0, 0, 0, 0]; if (c.drb) u.uDrbV.value = c.drbV; u.uSway.value = c.sway || 0; u.uFace.value = c.face || this.white; u.uFaceP.value = c.faceP || [0, -99, .1, 0]; u.uExpr.value = [c.expr || 0, 0]; u.uFxA.value = c.fxA || [0, 0, 0, 0]; const b = c.fxB || [0, 0, 0, 0]; u.uFxB.value = [b[0], b[1], b[2], E.reflY]; u.uOil.value = c.oil || 0; C.push(o); if (c.out > 1.5) { const l = this.line(s, c); l.noRefl = true; l.parent = this.gC; C.push(l); } }
    // gök, iz, parçacık
    const X = this.gX.children; X.length = 0; const add = o => { o.parent = this.gX; X.push(o); }; if (!E.noSky) { const u = this.sky.material.uniforms, s = E.sky; u.uTop.value = s.top; u.uHor.value = s.hor; u.uLow.value = s.low; u.uSunDir.value = E.visDir || E.rimDir; u.uSunC.value = s.sun; u.uCloudC.value = s.cloudC; u.uCloudD.value = s.cloudD; u.uSkyP.value = s.p; u.uFlash.value = E.flash || 0; add(this.sky); }
    let q = 0; for (const t of S.trails || []) if (t.n > 2) { let m = this.trs[q]; if (!m) { const g = new T.BufferGeometry(), B = m = {}; B.b = new T.InterleavedBuffer(new Float32Array(400 * 7), 7); B.b.setUsage(T.DynamicDrawUsage); g.setAttribute('position', new T.InterleavedBufferAttribute(B.b, 3, 0)); g.setAttribute('aT', new T.InterleavedBufferAttribute(B.b, 4, 3)); const ix = []; for (let i = 0; i < 398; i++) i % 2 ? ix.push(i + 1, i, i + 2) : ix.push(i, i + 1, i + 2); g.setIndex(ix); B.o = new T.Mesh(g, this.raw(SH.trailVS, SH.trailFS, 'uC', this.trM, ['uVP', 'uTime'])); B.o.frustumCulled = false; B.o.renderOrder = 20; this.trs[q] = m; } q++; const nn = Math.min(t.n, 400); m.b.array.set(t.buf.subarray(0, nn * 7)); m.b.needsUpdate = true; m.o.geometry.setDrawRange(0, (nn - 2) * 3); m.o.material.uniforms.uC.value = t.col; add(m.o); }
    if (S.partN) { const nP = Math.min(S.partN, 4000); this.pB.array.set(S.partBuf.subarray(0, nP * 12)); this.pB.clearUpdateRanges(); this.pB.addUpdateRange(0, nP * 12); this.pB.needsUpdate = true; this.part.geometry.instanceCount = nP; add(this.part); }
  },
  setCam(c, PR, V) { c.projectionMatrix.fromArray(PR); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.matrixWorldInverse.fromArray(V); c.matrixWorld.copy(c.matrixWorldInverse).invert(); c.matrix.copy(c.matrixWorld); },
  render(S) {
    const T = THREE, r = this.r, E = S.env, C = S.cam, U = this.U; this.resize();
    const asp = this.w / this.h, near = .1, V0 = M4.look(C.eye, C.at, C.up || [0, 1, 0]), PR = M4.persp(C.fov, asp, near, 900); if (C.roll) { const c = Math.cos(C.roll), s = Math.sin(C.roll), q = M4.id(); q[0] = c; q[1] = s; q[4] = -s; q[5] = c; S.view = M4.mul(q, V0); } else S.view = V0;
    const VP = S.VP = M4.mul(PR, S.view); U.uCR.value = S.camR = [S.view[0], S.view[4], S.view[8]]; U.uCU.value = S.camU = [S.view[1], S.view[5], S.view[9]];
    // ortam küresi ışık değerlerini paylaştığı için önce değerler, sonra küre
    this.sync(S); const cc = this.cc || (this.cc = new T.Color()); r.setClearColor(cc.setRGB(...E.fogCol), 0); this.setCam(this.cam, PR, S.view); r.shadowMap.needsUpdate = true;
    S.reflOn = this.q.refl > 0 && (E.wet > 0 || E.water); U.uClipY.value = E.reflY;
    if (S.reflOn) { // yansıma: aynalanmış ikinci kamera; el yönü korunsun diye x de çevrilir
      const m = M4.id(); m[5] = -1; m[13] = 2 * E.reflY; const F = M4.id(); F[0] = -1; const V2 = M4.mul(F, M4.mul(S.view, m)); this.setCam(this.cam2, PR, V2); U.uIsRefl.value = 1; U.uReflOn.value = 0; U.uRefl.value = this.white; U.uClipY.value = E.reflY + .004; U.uEye.value = [C.eye[0], 2 * E.reflY - C.eye[1], C.eye[2]]; U.uVP.value = M4.mul(PR, V2); U.uCR.value = [V2[0], V2[4], V2[8]]; U.uCU.value = [V2[1], V2[5], V2[9]]; this.sky.material.uniforms.uIVP.value = M4.inv(U.uVP.value);
      const hid = []; for (const g of [this.gW, this.gC]) for (const o of g.children) if (o.noRefl) { o.visible = false; hid.push(o); } r.setRenderTarget(this.refl); r.clear(); r.render(this.sc, this.cam2); for (const o of hid) o.visible = true;
    }
    U.uIsRefl.value = 0; U.uReflOn.value = S.reflOn ? 1 : 0; U.uRefl.value = S.reflOn ? this.refl.texture : this.white; U.uClipY.value = E.reflY; U.uEye.value = C.eye; U.uVP.value = VP; U.uCR.value = S.camR; U.uCU.value = S.camU; this.sky.material.uniforms.uIVP.value = M4.inv(VP);
    r.setRenderTarget(this.main); r.clear(); r.render(this.sc, this.cam);
    const res = this.main.texture, W = this.w, H = this.h; let ao = null; if (this.ao1) { this.pass('ao', this.ao1, { tZ: this.main.depthTexture, uPr: [1 / PR[0], 1 / PR[5], PR[14], -PR[10]], px: [1 / W, 1 / H], uNS: this.q.ao }); this.pass('aob', this.ao2, { t: this.ao1.texture, px: [1 / this.ao1.width, 0] }); this.pass('aob', this.ao1, { t: this.ao2.texture, px: [0, 1 / this.ao1.height] }); ao = this.ao1.texture; }
    let src = res, sw = W, sh = H; this.chain.forEach((c, i) => { this.pass('down', c, { t: src, px: [.9 / sw, .9 / sh], uFirst: i === 0 ? 1 : 0 }); src = c.texture; sw = c.width; sh = c.height; }); let up = this.chain[5]; for (let i = 4; i >= 0; i--) { this.pass('up', this.ups[i], { t: up.texture, t2: this.chain[i].texture, px: [1 / up.width, 1 / up.height], k: .62 }); up = this.ups[i]; }
    this.pass('dof', this.dof, { t: this.chain[0].texture, px: [2 / W, 2 / H], uR: H * .0058 * (S.bokeh || 1), uN: this.q.bok || 24 });
    const G = E.grade; let rk = 0; if (this.q.rays && G.rays > 0) { const d = E.visDir || E.rimDir, s = M4.pt(VP, v3.mad(C.eye, d, 400)); if (s[3] > 0) { rk = G.rays * sstep(1.9, .7, Math.max(Math.abs(s[0]), Math.abs(s[1]))); if (rk > .01) this.pass('ray', this.ray, { t: this.chain[1].texture, sun: [s[0] * .5 + .5, s[1] * .5 + .5], k: 1 }); } }
    const X = S.post; this.pass('comp', null, { t: res, tB: this.ups[0].texture, tD: this.dof.texture, tR: this.ray.texture, tA: ao || this.white, uKes: [this.q.kes ?? .35, ao ? .9 : 0], px: [1 / W, 1 / H], uG1: [G.bloom, rk, 0, .0007 + (X.ca || 0)], uG2: [G.exp * (X.exp || 1), (1 + (G.sat - 1) * .3) * (X.sat ?? 1), 1 + (G.con - 1) * .6, G.vig], uG3: [.02, 0, 0, 0], uTintS: G.tintS, uTintH: G.tintH, uTime: S.time, uAsp: asp, uImp: [X.lines || 0, X.impact || 0, X.flash || 0, X.inv || 0], uImpC: X.impC || [1, .3, .1], uRad: [X.cx ?? .5, X.cy ?? .5, X.radial || 0, X.fade || 0] });
  },
};
