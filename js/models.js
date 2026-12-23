// YEDİTEPE — heykelleri arka planda (Web Worker) üretip ekran kartına yükler
'use strict';
const Models = {
  chars: {}, props: {}, crowd: [],
  async load(jobs, onP) {
    const src = '(' + SculptCore.toString() + ')(self);(' + SculptRoster.toString() + ')(self);(' + SculptUstalar.toString() + ')(self);onmessage=e=>{const{k,i,lod,n}=e.data;try{const S=(k==="c"?self.RS[i]:k==="p"?self.PR[i]:self.CR[i])();const r=S.build(lod);postMessage({n,r},[r.pos.buffer,r.nrm.buffer,r.col.buffer,r.col2.buffer,r.mat.buffer,r.bi.buffer,r.bw.buffer,r.idx.buffer])}catch(x){postMessage({n,err:String(x&&x.stack||x)})}};';
    let done = 0; const fin = (j, r) => { this.put(j, r); done++; onP && onP(done / jobs.length, j); };
    const local = async js => { if (!window.RS) { SculptCore(window); SculptRoster(window); SculptUstalar(window); } for (const j of js) { const S = (j.k === 'c' ? window.RS[j.i] : j.k === 'p' ? window.PR[j.i] : window.CR[j.i])(); fin(j, S.build(j.lod || 1)); await new Promise(r => setTimeout(r)); } };
    let ws = []; try { const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); const n = clamp((navigator.hardwareConcurrency || 4) - 1, 1, 8); for (let i = 0; i < n; i++) ws.push(new Worker(url)); } catch (e) { ws = []; }
    if (!ws.length) return local(jobs);
    const q = jobs.map((j, n) => ({ ...j, n })), bad = []; await new Promise(res => {
      let live = ws.length; const next = w => { const j = q.shift(); if (!j) { w.terminate(); if (--live === 0) res(); return; } w.cur = j; w.postMessage({ k: j.k, i: j.i, lod: j.lod || 1, n: j.n }); };
      for (const w of ws) { w.onmessage = e => { const j = w.cur; w.cur = null; if (e.data.err) { console.error(j.i, e.data.err); done++; } else fin(j, e.data.r); next(w); }; w.onerror = e => { e.preventDefault && e.preventDefault(); if (w.cur) bad.push(w.cur); w.cur = null; if (--live === 0) res(); }; next(w); }
    });
    if (bad.length || q.length) await local(bad.concat(q));
  },
  put(j, r) {
    const m = { id: j.i, mesh: R.charMesh(r), bones: r.bones, chains: r.chains, meta: r.meta, out: r.meta && r.meta.ink ? 2.3 : 1, nv: r.pos.length / 3 };
    for (const s of ['R', 'L']) { const hi = r.bones.findIndex(b => b.n === 'hand' + s); if (hi < 0) continue; const h = r.bones[hi].pos; let bd = 0, bp = h; for (let i = 0; i < r.pos.length; i += 3) { const v = i / 3 * 4; if (r.bi[v] !== hi || r.bw[v] < 200) continue; const dx = r.pos[i] - h[0], dy = r.pos[i + 1] - h[1], dz = r.pos[i + 2] - h[2], dd = dx * dx + dy * dy + dz * dz; if (dd > bd) { bd = dd; bp = [r.pos[i], r.pos[i + 1], r.pos[i + 2]]; } } m['tip' + s] = bp; }
    if (j.k === 'c') { const kal = (ad, y0, y1) => { const S = ad.map(n => r.bones.findIndex(b => b.n === n)), L = []; for (let i = 0; i < r.pos.length; i += 9) { const v = i / 3 * 4; if (S.includes(r.bi[v]) && r.pos[i + 1] > y0 && r.pos[i + 1] < y1) L.push(Math.abs(r.pos[i + 2])); } L.sort((a, b) => a - b); return L.length ? L[L.length * .8 | 0] : 0; }; m.rad = { govde: clamp(kal(['chest', 'spine', 'root'], .7, 1.5) * .92, .1, .24), kafa: clamp(kal(['head'], 1.3, 2.4) * .95, .09, .18) }; }
    if (j.k === 'c') { const f = Faces.make(j.i); if (f) { m.face = R.canvasTex(f, true); const a = r.meta.face; m.faceP = [a[0], a[1], a[2], FACES[j.i].led ? 2.6 : FACES[j.i].glow ? .8 : 0]; } this.chars[j.i] = m; }
    else if (j.k === 'p') this.props[j.i] = m; else { const a = r.meta && r.meta.face; if (a) { m.face = R.canvasTex(Faces.make('q' + j.i), true); m.faceP = [a[0], a[1], a[2], 0]; } this.crowd[j.i] = m; }
  },
};
