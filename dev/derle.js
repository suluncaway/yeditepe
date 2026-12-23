// Hareket betiklerini geri sarılabilir biçime çevirir:  node dev/derle.js
// js/{chars,ustalar,yetenek,game}.js okunur, js/derli/ altına yazılır; oyun derli olanı yükler. Kaynağı değiştirince yeniden çalıştır.
//  - function* gövdeleri, yerel değişkenleri tek bir nesnede ($1) duran adım makinelerine dönüşür: kaydedilip geri yüklenebilir
//  - dışarıdan değişken yakalayan işlevler Tut(...) ile işaretlenir: çevrimiçi geri sarma o değişkenlere de ulaşır
'use strict';
const fs = require('fs'), path = require('path');
let acorn; try { acorn = require('internal/deps/acorn/acorn/dist/acorn'); } catch (e) { const r = require('child_process').spawnSync(process.execPath, ['--expose-internals', __filename, ...process.argv.slice(2)], { stdio: 'inherit' }); process.exit(r.status); }
const kok = path.join(__dirname, '..', 'js'), DOSYA = ['chars', 'ustalar', 'yetenek', 'game'], ISLEV = /^(FunctionExpression|ArrowFunctionExpression|FunctionDeclaration)$/, DONGU = /^(ForStatement|ForOfStatement|ForInStatement|WhileStatement|DoWhileStatement)$/;
const HEMEN = new Set(['forEach', 'map', 'filter', 'some', 'every', 'find', 'findIndex', 'reduce', 'sort', 'flatMap', 'from']); // hemen çağrılıp biten işlevler

function derle(ad, src) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' }), uyar = [], yer = n => ad + ':' + (src.slice(0, n.start).split('\n').length);
  const cocuk = n => { const L = []; for (const k in n) { if (k[0] === '$' || k === 'ust') continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && x.type) L.push(x); } else if (v && v.type) L.push(v); } return L.sort((a, b) => a.start - b.start); };
  // ---- kapsam çözümü ----
  let nk = 0; class Kapsam { constructor(dugum, ust, islev) { this.d = dugum; this.ust = ust; this.islev = islev || (ust && ust.islev); this.v = new Map(); this.no = nk++; } }
  const tanim = (k, id, tur) => { const b = { ad: id.name, k, tur, d: id, yaz: [], oku: [], yakala: new Set() }; k.v.set(id.name, b); id.$b = b; return b; };
  const desen = (p, f) => { if (!p) return; if (p.type === 'Identifier') f(p); else if (p.type === 'ObjectPattern') p.properties.forEach(q => desen(q.type === 'RestElement' ? q.argument : q.value, f)); else if (p.type === 'ArrayPattern') p.elements.forEach(q => desen(q, f)); else if (p.type === 'AssignmentPattern') desen(p.left, f); else if (p.type === 'RestElement') desen(p.argument, f); };
  const bildir = (k, L) => { for (const s of L) { if (s.type === 'VariableDeclaration') s.declarations.forEach(d => desen(d.id, i => { const b = tanim(k, i, s.kind); b.bil = d; })); else if (s.type === 'FunctionDeclaration') tanim(k, s.id, 'function'); else if (s.type === 'ClassDeclaration') tanim(k, s.id, 'class'); } };
  const bul = (k, ad) => { for (; k; k = k.ust) if (k.v.has(ad)) return k.v.get(ad); return null; };
  const KOK = new Kapsam(ast, null, null);
  const basvur = (id, k, yaz) => { const b = id.$b || bul(k, id.name); if (!b) return; id.$b = b; (yaz ? b.yaz : b.oku).push(id); id.$islev = k.islev; if (b.k.islev !== k.islev && b.k !== KOK) { for (let q = k; q && q.islev !== b.k.islev; q = q.islev.$k.ust) b.yakala.add(q.islev); } };
  const gez = (n, k, ust) => {
    n.ust = ust; const alt = (x, q = k) => { if (x) gez(x, q, n); };
    if (ISLEV.test(n.type)) { const q = n.$k = new Kapsam(n, k, null); q.islev = n; n.$ek = []; n.params.forEach(p => { desen(p, i => tanim(q, i, 'param')); gez(p, q, n); }); if (n.type === 'FunctionExpression' && n.id) tanim(q, n.id, 'ad'); if (n.body.type === 'BlockStatement') { n.body.ust = n; bildir(q, n.body.body); n.body.$k = q; n.body.body.forEach(s => gez(s, q, n.body)); } else gez(n.body, q, n); return; }
    switch (n.type) {
      case 'BlockStatement': { const q = n.$k = new Kapsam(n, k); bildir(q, n.body); n.body.forEach(s => alt(s, q)); return; }
      case 'ForStatement': { const q = n.$k = new Kapsam(n, k); if (n.init && n.init.type === 'VariableDeclaration') bildir(q, [n.init]);['init', 'test', 'update', 'body'].forEach(x => alt(n[x], q)); return; }
      case 'ForOfStatement': case 'ForInStatement': { alt(n.right); const q = n.$k = new Kapsam(n, k); if (n.left.type === 'VariableDeclaration') { bildir(q, [n.left]); n.left.ust = n; n.left.declarations[0].ust = n.left; gez(n.left.declarations[0].id, q, n.left.declarations[0]); } else desen(n.left, i => basvur(i, k, 1)); alt(n.body, q); return; }
      case 'SwitchStatement': case 'CatchClause': case 'TryStatement': case 'LabeledStatement': uyar.push(yer(n) + ' desteklenmeyen yapı ' + n.type); break;
      case 'MemberExpression': alt(n.object); if (n.computed) alt(n.property); return;
      case 'Property': if (n.computed) alt(n.key); alt(n.value); return;
      case 'MethodDefinition': case 'PropertyDefinition': if (n.computed) alt(n.key); alt(n.value); return;
      case 'AssignmentExpression': desen(n.left, i => { basvur(i, k, 1); if (n.operator !== '=') basvur(i, k, 0); }); if (n.left.type === 'MemberExpression') alt(n.left); else if (n.left.type !== 'Identifier') { n.left.ust = n; cocuk(n.left).forEach(x => gez(x, k, n.left)); } else n.left.ust = n; alt(n.right); return;
      case 'UpdateExpression': if (n.argument.type === 'Identifier') { n.argument.ust = n; basvur(n.argument, k, 1); basvur(n.argument, k, 0); return; } break;
      case 'Identifier': if (!n.$b || n.$b.d !== n) basvur(n, k, 0); return;
      case 'YieldExpression': { for (let p = n; p && p !== k.islev; p = p.ust || ust) { p.$y = 1; if (p.$k) p.$k.y = 1; } k.islev.$k.y = 1; break; }
      case 'BreakStatement': case 'ContinueStatement': { let p = ust; while (p && !DONGU.test(p.type) && !(n.type === 'BreakStatement' && p.type === 'SwitchStatement')) p = p.ust; n.$hedef = p; return; }
    }
    cocuk(n).forEach(x => gez(x, k, n));
  };
  bildir(KOK, ast.body); ast.body.forEach(s => gez(s, KOK, ast));
  // switch yalnız düz işlevlerde (game.js) serbest
  for (let i = uyar.length - 1; i >= 0; i--) if (/SwitchStatement/.test(uyar[i])) uyar.splice(i, 1);

  // ---- üreteç yerelleri: içinden yield geçen kapsamdaysa $n nesnesine taşınır ----
  let no = 0; const hepsi = []; const topla = n => { if (ISLEV.test(n.type)) hepsi.push(n); cocuk(n).forEach(topla); }; topla(ast);
  for (const F of hepsi) if (F.generator) {
    F.$no = ++no; const adlar = new Set(['pc', 'd', 'v', 'son']); const kap = []; const topK = n => { if (n !== F && ISLEV.test(n.type)) return; if (n.$k && !kap.includes(n.$k)) kap.push(n.$k); cocuk(n).forEach(topK); }; topK(F);
    for (const k of kap) if (k.y) for (const b of k.v.values()) { let a = b.ad; for (let i = 2; adlar.has(a); i++) a = b.ad + '_' + i; adlar.add(a); b.kare = '$' + F.$no + '.' + a; b.F = F; let p = k.d; b.don = 0; for (; p && p !== F; p = p.ust) if (DONGU.test(p.type) && p.$y) { b.don = 1; break; } }
  }
  // işlevin dışarıdan yakaladığı değişkenler
  const yakalanan = F => { const S = new Set(); const y = (n, ic) => { if (n.type === 'Identifier' && n.$b && n.$b.d !== n && n.$b.k !== KOK && n.$b.tur !== 'ad') { let d = 1; for (let k = n.$b.k; k; k = k.islev && k.islev.$k ? k.islev.$k.ust : null) if (k.islev === F || k === F.$k) { d = 0; break; } if (d) S.add(n.$b); } if (n.type === 'MemberExpression') { y(n.object); if (n.computed) y(n.property); return; } if (n.type === 'Property') { if (n.computed) y(n.key); y(n.value); return; } cocuk(n).forEach(x => y(x)); }; F.params.forEach(p => y(p)); y(F.body); return [...S]; };

  // ---- yazım ----
  const DEGER = []; // değerle yakalanan (döngü içi) değişkenler: bu işlevin içinde kendi adıyla kalır
  const adi = b => b.kare && !DEGER.some(s => s.has(b)) ? b.kare : b.ad;
  const yaz = n => {
    if (n.type === 'Identifier') return n.$b ? adi(n.$b) : n.name;
    if (n.type === 'Property' && n.shorthand) { const v = n.value.type === 'AssignmentPattern' ? n.value.left : n.value, t = yaz(n.value); return t === v.name || n.value.type === 'AssignmentPattern' && t.startsWith(v.name + ' ') ? t : v.name + ': ' + t; }
    if (ISLEV.test(n.type)) return islev(n);
    if (n.type === 'YieldExpression') throw Error(yer(n) + ' yield beklenmeyen yerde');
    if (n.$gen !== undefined) { if (n.type === 'ReturnStatement') return `{ $${n.$gen}.v = ${n.argument ? yaz(n.argument) : 'undefined'}; return false; }`; if (n.$hedef && n.$hedef.$dur) return `{ $${n.$gen}.pc = ${n.type === 'BreakStatement' ? n.$hedef.$dur : n.$hedef.$devam}; continue Y${n.$gen}; }`; }
    return ham(n);
  };
  const ham = n => { let s = '', p = n.start; for (const c of cocuk(n)) { if (n.type === 'Property' && !n.shorthand && c === n.key && !n.computed) { continue; } if (n.type === 'MemberExpression' && c === n.property && !n.computed) continue; if ((n.type === 'MethodDefinition' || n.type === 'PropertyDefinition') && c === n.key && !n.computed) continue; if (n.type === 'MethodDefinition' && c === n.value) { const bas = src.slice(p, c.start); s += (c.generator ? bas.replace('*', '') : bas) + yontem(n, c); p = c.end; continue; } s += src.slice(p, c.start) + yaz(c); p = c.end; } return s + src.slice(p, n.end); };
  // sınıf yöntemi: "*ad(…) { … }" üreteci düz yönteme döner
  const yontem = (m, F) => { if (!F.generator) return ham(F); const p = F.params.map(x => yaz2(x)).join(', '); return `(${p}) ${uretec(F)}`; };
  const yaz2 = x => { if (x.type !== 'Identifier') throw Error(yer(x) + ' üreteç parametresi düz ad olmalı'); return x.name; };
  function islev(F) {
    const nesneYontem = F.ust && F.ust.type === 'Property' && F.ust.method; const Y = F.type === 'FunctionDeclaration' ? [] : yakalanan(F), dis = Y.filter(b => !b.kare), kar = Y.filter(b => b.kare); let S = null, giris = '', cikis = '';
    const deg = kar.filter(b => b.don && b.F !== F && !DEGER.some(s => s.has(b)));
    if (deg.length) { for (const b of deg) { const izin = x => x.ust && (x.ust.type === 'UpdateExpression' || x.ust.type === 'AssignmentExpression') && b.k.d.type === 'ForStatement' && x.start >= (b.k.d.update || { start: 1e9 }).start && x.end <= b.k.d.update.end; const kotu = b.yaz.filter(x => !izin(x)); if (kotu.length) uyar.push(yer(F) + ` döngü içindeki "${b.ad}" sonradan değişiyor, değerle yakalanamaz`); if (b.bil && F.start > b.bil.start && F.end <= b.bil.end) uyar.push(yer(F) + ` "${b.ad}" kendi başlangıcında yakalanıyor`); } S = new Set(deg); giris = `((${deg.map(b => b.ad).join(', ')}) => `; cikis = `)(${deg.map(b => adi(b)).join(', ')})`; DEGER.push(S); }
    let t = F.generator ? `function ${F.id ? F.id.name : ''}(${F.params.map(yaz2).join(', ')}) ${uretec(F)}` : ham(F);
    const cagri = F.ust && F.ust.type === 'CallExpression' && F.ust.arguments.includes(F) && F.ust.callee.type === 'MemberExpression' && HEMEN.has(F.ust.callee.property.name), kendi = F.ust && F.ust.type === 'CallExpression' && F.ust.callee === F;
    if (!cagri && !kendi && !nesneYontem && F.type !== 'FunctionDeclaration' && Y.length) {
      const ref = [...new Set(kar.filter(b => !DEGER.some(s => s.has(b))).map(b => '$' + b.F.$no))], degerli = [...dis, ...kar.filter(b => DEGER.some(s => s.has(b)))].filter(b => b.tur !== 'function'), degisen = degerli.filter(b => (b.tur === 'let' || b.tur === 'param' || b.tur === 'var') && b.yaz.length && !(b.k.d.type === 'ForStatement' && b.yaz.every(x => b.k.d.update && x.start >= b.k.d.update.start && x.end <= b.k.d.update.end)));
      const al = [...ref, ...degerli.map(b => b.ad)]; if (F.type === 'ArrowFunctionExpression') t = '(' + t + ')'; t = `Tut(${t}, () => [${al.join(', ')}]${degisen.length ? `, v => { [${al.map(a => degisen.some(b => b.ad === a) ? a : '').join(', ')}] = v; }` : ''})`;
      if (degisen.length) derle.degisen.push(yer(F) + ' ' + degisen.map(b => b.ad).join(','));
    }
    if (S) DEGER.pop(); return giris + t + cikis;
  }
  // ---- üreteç gövdesi: adım makinesi ----
  function uretec(F) {
    const g = F.$no, $ = '$' + g, C = []; let et = 0, sat = []; const D = () => ++et, durak = k => { sat.push(`case ${k}:`); }, git = k => `$${g}.pc = ${k}; continue Y${g};`;
    const isaretle = n => { if (ISLEV.test(n.type)) return; if (['ReturnStatement', 'BreakStatement', 'ContinueStatement'].includes(n.type)) n.$gen = g; cocuk(n).forEach(isaretle); }; F.body.body.forEach(isaretle);
    const blok = L => { for (const s of L) st(s); }, ic = s => s.type === 'BlockStatement' ? blok(s.body) : st(s);
    const ver = (y, son) => { const k = D(); if (y.delegate) { sat.push(`${$}.d = ${yaz(y.argument)}; ${$}.pc = ${k};`); durak(k); sat.push(`{ const r = ${$}.d.next(); if (!r.done) { ${$}.v = r.value; return true; } ${$}.d = null; ${son ? son('r.value') : ''} }`); } else { sat.push(`${$}.v = ${y.argument ? yaz(y.argument) : 'undefined'}; ${$}.pc = ${k}; return true;`); durak(k); } };
    const bild = n => { for (const d of n.declarations) { if (d.init && d.init.type === 'YieldExpression') { ver(d.init, v => `${yaz(d.id)} = ${v};`); continue; } if (d.init && d.init.$y) throw Error(yer(d) + ' yield ifade içinde'); const h = yaz(d.id), i = d.init ? yaz(d.init) : 'undefined'; sat.push(d.id.type === 'ObjectPattern' ? `(${h} = ${i});` : `;${h} = ${i};`); } };
    const st = n => {
      if (n.type === 'VariableDeclaration') return bild(n);
      if (!n.$y) { let t = yaz(n); if (!/[;}]\s*$/.test(t)) t += ';'; sat.push(t); return; }
      switch (n.type) {
        case 'ExpressionStatement': if (n.expression.type !== 'YieldExpression') throw Error(yer(n) + ' yield ifade içinde'); return ver(n.expression);
        case 'BlockStatement': return blok(n.body);
        case 'IfStatement': { const a = D(), b = n.alternate ? D() : 0; sat.push(`if (!(${yaz(n.test)})) { ${git(a)} }`); ic(n.consequent); if (b) sat.push(git(b)); durak(a); if (b) { ic(n.alternate); durak(b); } return; }
        case 'WhileStatement': { const a = D(); n.$dur = D(); n.$devam = a; durak(a); sat.push(`if (!(${yaz(n.test)})) { ${git(n.$dur)} }`); ic(n.body); sat.push(git(a)); durak(n.$dur); return; }
        case 'ForStatement': { const a = D(); n.$devam = D(); n.$dur = D(); if (n.init) { if (n.init.type === 'VariableDeclaration') bild(n.init); else sat.push(yaz(n.init) + ';'); } durak(a); if (n.test) sat.push(`if (!(${yaz(n.test)})) { ${git(n.$dur)} }`); ic(n.body); durak(n.$devam); if (n.update) sat.push(yaz(n.update) + ';'); sat.push(git(a)); durak(n.$dur); return; }
        case 'ForOfStatement': { const a = D(), L = `${$}._a${a}`, j = `${$}._j${a}`; n.$devam = a; n.$dur = D(); sat.push(`${L} = [...${yaz(n.right)}]; ${j} = 0;`); durak(a); sat.push(`if (${j} >= ${L}.length) { ${git(n.$dur)} }`); const h = yaz(n.left.declarations[0].id); sat.push(`;${h} = ${L}[${j}++];`); ic(n.body); sat.push(git(a)); durak(n.$dur); return; }
        default: throw Error(yer(n) + ' yield desteklenmeyen yapıda: ' + n.type);
      }
    };
    blok(F.body.body); const par = F.params.map(p => { const k = p.$b.kare.split('.')[1]; return k === p.name ? k : `${k}: ${p.name}`; });
    return `{ const ${$} = { pc: 0, d: null, v: undefined, son: 0${par.length ? ', ' + par.join(', ') : ''} }; return new Uretec(${$}, () => { Y${g}: for (;;) switch (${$}.pc) { case 0: ${sat.join(' ')} ${$}.v = undefined; return false; } }); }`;
  }
  const cikti = ham(ast); if (uyar.length) { console.log(uyar.join('\n')); process.exitCode = 1; } return { cikti, uretec: no };
}
derle.degisen = [];
if (require.main === module || process.argv[1] === __filename) {
  const hedef = path.join(kok, 'derli'); fs.mkdirSync(hedef, { recursive: true });
  for (const f of DOSYA) { const src = fs.readFileSync(path.join(kok, f + '.js'), 'utf8'), { cikti, uretec } = derle(f, src); acorn.parse(cikti, { ecmaVersion: 'latest', sourceType: 'script' }); fs.writeFileSync(path.join(hedef, f + '.js'), `// js/${f}.js dosyasından dev/derle.js ile üretildi: elle değiştirme.\n` + cikti); console.log(f.padEnd(8), 'üreteç', uretec, 'boyut', src.length, '→', cikti.length); }
  if (process.argv.includes('-v')) console.log('sonradan değişen yakalamalar:\n  ' + derle.degisen.join('\n  '));
}
