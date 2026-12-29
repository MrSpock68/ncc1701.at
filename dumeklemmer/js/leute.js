// Passanten: dieselbe Figur wie die eigene, in ein einziges Netz gebacken. Gelenkwinkel, Kleidung, Frisur und Hautton kommen je Exemplar dazu.
import * as THREE from 'three';
import { mensch, fahrrad, STOFFE as S } from './figuren.js';

const { sin, cos, min, max, abs, acos, atan2, PI, hypot } = Math;
/** Farbart im Netz: 1 Jacke, 2 Hose, 3 Haar, 4 Haut, 5 Fahrradrahmen oder Tasche, 7 Scheinwerfer, 8 Rücklicht. Wert: Grundton, der mit der Farbe des Exemplars malgenommen wird */
const FARBART = new Map([[S.JACKE, [1, '#ffffff']], [S.SAUM, [1, '#c9c9c9']], [S.HOSE, [2, '#ffffff']], [S.HAAR, [3, '#ffffff']], [S.HAUT, [4]], [S.WANGE, [4]], [S.RUCK, [0, '#4d473c']], [S.RUCK2, [0, '#35302a']], [S.RAHMEN, [1, '#ffffff']], [S.SCHEINWERFER, [7]], [S.RUECKLICHT, [8]]]);
/** Teile, die nicht jeder trägt: 1 kurzes Haar, 2 langes Haar, 3 Mütze, 4 Helm, 5 Rucksack, 6 Brille, 8 Schirm */
class Netz {
  constructor() { this.p = []; this.n = []; this.f = []; this.t = []; }
  /** Dreiecke einer Geometrie übernehmen; teil = [Glied, Seite oder Achse y, Farbart, Zubehör] */
  dazu(g, M, farbe, teil) {
    g = g.index ? g.toNonIndexed() : g; const a = g.attributes.position, b = g.attributes.normal, v = new THREE.Vector3(), N = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(N).normalize(); this.n.push(v.x, v.y, v.z); this.f.push(farbe.r, farbe.g, farbe.b); this.t.push(...teil); }
  }
  fertig() { const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.f, 3], ['teil', this.t, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); return g; }
  /** Für die Ferne: Ecken auf ein Gitter ziehen, zusammengefallene Dreiecke weglassen */
  grob(w) {
    const { p, n, f, t } = this, o = new Netz(), q = (v) => Math.round(v / w), mitte = new Map(), k = []; for (let i = 0; i < p.length / 3; i++) { const s = [q(p[i * 3]), q(p[i * 3 + 1]), q(p[i * 3 + 2]), t[i * 4], t[i * 4 + 1], t[i * 4 + 3]].join(); k.push(s); const m = mitte.get(s) ?? [0, 0, 0, 0, 0, 0, 0]; for (let j = 0; j < 3; j++) { m[j] += p[i * 3 + j]; m[j + 3] += n[i * 3 + j]; } m[6]++; mitte.set(s, m); }
    const da = new Set(); for (let i = 0; i < k.length; i += 3) { const [a, b, c] = [k[i], k[i + 1], k[i + 2]]; if (a === b || b === c || a === c) continue; const s = [a, b, c].sort().join('|'); if (da.has(s)) continue; da.add(s); for (let j = i; j < i + 3; j++) { const m = mitte.get(k[j]), l = hypot(m[3], m[4], m[5]) || 1; o.p.push(m[0] / m[6], m[1] / m[6], m[2] / m[6]); o.n.push(m[3] / l, m[4] / l, m[5] / l); o.f.push(...f.slice(j * 3, j * 3 + 3)); o.t.push(...t.slice(j * 4, j * 4 + 4)); } } return o;
  }
}
/** alle Netze eines Modells einsammeln; art(gruppe) nennt Glied und Zubehör */
function backe(o, glieder, extras) {
  const n = new Netz(); o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh) return; let g = null, x = 0; for (let e = m; e; e = e.parent) { g ??= glieder.get(e) ?? null; x ||= extras?.get(e) ?? 0; } const [art, ton] = FARBART.get(m.material) ?? [0]; n.dazu(m.geometry, m.matrixWorld, new THREE.Color(ton ?? m.material.color), [...(g ?? [0, 0]), art, x]); }); return n;
}
/** Regenschirm: gewölbte Bahnen zwischen acht Speichen, bogenförmiger Saum, Spitze und Griff */
function schirm(n) {
  const M = new THREE.Matrix4(), I = new THREE.Matrix4(), X = .2, Z = .2, OBEN = 2.3, R = .58, T = [5, 0, 5, 8], F = [5, 0, 0, 8], W = new THREE.Color('#ffffff'), INNEN = new THREE.Color('#8c8c8c'), METALL = new THREE.Color('#4a4c50'), P = (a, u, innen) => { const s = Math.abs(sin(a * 4)), r = R * u * (1 - .045 * s * u * u), h = .3 * (1 - cos(u * 1.32)) / (1 - cos(1.32)); return [X + cos(a) * r, OBEN - h - .035 * u * u * (1 - s) * 1.0 + .028 * s * u - (innen ? .006 : 0), Z + sin(a) * r]; };
  const flaeche = (innen) => { const p = [], N = 32, K = 7; for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i / N * 2 * PI, b = (i + 1) / N * 2 * PI, u = k / K, v = (k + 1) / K, q = [P(a, u, innen), P(b, u, innen), P(b, v, innen), P(a, v, innen)]; for (const j of innen ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) p.push(...q[j]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
  n.dazu(flaeche(false), I, W, T); n.dazu(flaeche(true), I, INNEN, T); const stange = (x, y, z, l, r) => n.dazu(new THREE.CylinderGeometry(r, r, l, 7), M.makeTranslation(x, y, z), METALL, F); stange(X, OBEN + .03, Z, .09, .006); stange(X, OBEN - .52, Z, 1.02, .008);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, q = P(a, 1, true), v = new THREE.Vector3(...q).sub(new THREE.Vector3(X, OBEN - .02, Z)), g = new THREE.CylinderGeometry(.0035, .0035, v.length(), 4); n.dazu(g, M.compose(new THREE.Vector3(X, OBEN - .035, Z).addScaledVector(v, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()), new THREE.Vector3(1, 1, 1)), METALL, F); }
  const griff = new THREE.TorusGeometry(.036, .012, 7, 14, PI); n.dazu(griff, M.makeRotationZ(PI).setPosition(X - .036, OBEN - 1.03, Z), new THREE.Color('#5a3a22'), F);
}
function person() {
  const f = mensch(), { t, k, beine, arme, helm, haar, brille, ruck } = f.teile, G = new Map([[t, [9, 0]], [k, [10, 0]]]), X = new Map([[haar, 1], [helm, 4], [ruck, 5], [brille, 6]]); beine.forEach(([a, b], i) => { G.set(a, [1, i ? 1 : -1]); G.set(b, [2, i ? 1 : -1]); }); arme.forEach(([a, b], i) => { G.set(a, [3, i ? 1 : -1]); G.set(b, [4, i ? 1 : -1]); });
  const n = backe(f.o, G, X), W = new THREE.Color('#ffffff'), E = new THREE.Euler(), kugel = (x, y, z, a, b, c, rx, teil, farbe = W, bis = PI) => n.dazu(new THREE.SphereGeometry(1, 18, 12, 0, 6.2832, 0, bis), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E.set(rx, 0, 0)), new THREE.Vector3(a, b, c)), farbe, teil);
  // langes Haar: Kappe, Seiten, Nacken; Mütze mit Umschlag
  kugel(0, 1.775, -.014, .14, .15, .146, -.42, [10, 0, 3, 2], W, 1.62); kugel(0, 1.655, -.075, .128, .175, .062, .1, [10, 0, 3, 2]); for (const s of [-1, 1]) kugel(s * .112, 1.69, -.012, .034, .14, .058, 0, [10, 0, 3, 2]); kugel(0, 1.858, .082, .088, .024, .046, .55, [10, 0, 3, 2]);
  kugel(0, 1.79, -.01, .139, .15, .146, -.12, [10, 0, 5, 3], W, 1.6); n.dazu(new THREE.TorusGeometry(.13, .02, 8, 24), new THREE.Matrix4().compose(new THREE.Vector3(0, 1.8, -.006), new THREE.Quaternion().setFromEuler(E.set(PI / 2 - .12, 0, 0)), new THREE.Vector3(1, 1.06, 1.35)), new THREE.Color('#c4c4c4'), [10, 0, 5, 3]); kugel(0, 1.95, -.03, .03, .03, .03, 0, [10, 0, 5, 3]); kugel(0, 1.72, -.07, .118, .07, .066, 0, [10, 0, 3, 3]);
  schirm(n); return n;
}
function rad() { const f = fahrrad(), G = new Map([[f.raeder[0], [6, .35, -.52]], [f.raeder[1], [6, .35, .55]], [f.kurbel, [7, .3, -.05]]]); f.staender.rotation.set(1.75, 0, .26); const n = backe(f.o, new Map([...G].map(([k, v]) => [k, [v[0], v[2]]]))); return n; }

const KOPF = `attribute vec4 teil,bein,arm,rumpf,dinge;attribute vec3 hose,haar;varying float vLeucht;
void dreh(inout vec2 p,float w){float c=cos(w),s=sin(w);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void um(inout vec3 p,inout vec3 n,vec2 m,float w){p.yz-=m;dreh(p.yz,w);p.yz+=m;dreh(n.yz,w);}
`;
const MENSCH = KOPF + `void glied(inout vec3 p,inout vec3 n){int k=int(teil.x+.5),x=int(teil.w+.5);bool r=teil.y>0.;
  if(x>0&&!(x<5&&abs(dinge.x-teil.w)<.5||x==5&&dinge.y>.5||x==6&&dinge.w>1.5||x==8&&mod(dinge.w,2.)>.5)){p=vec3(0.,1.2,0.);return;}
  if(k==1||k==2){if(k==2)um(p,n,vec2(.47,0.),r?bein.w:bein.y);um(p,n,vec2(.89,0.),r?bein.z:bein.x);}
  else{if(k==3||k==4){if(k==4)um(p,n,vec2(1.16,0.),r?arm.w:arm.y);um(p,n,vec2(1.44,0.),r?arm.z:arm.x);float s=(r?1.:-1.)*.1*(1.-smoothstep(.2,.45,rumpf.x)),X=(r?1.:-1.)*.245;p.xy-=vec2(X,1.44);dreh(p.xy,s);p.xy+=vec2(X,1.44);dreh(n.xy,s);}
    if(k==10){dreh(p.xz,rumpf.w);dreh(n.xz,rumpf.w);um(p,n,vec2(1.62,0.),rumpf.y);}um(p,n,vec2(.96,0.),rumpf.x);}
  if(k!=5||true)p.y+=rumpf.z;}
`;
const RAD = KOPF + `void glied(inout vec3 p,inout vec3 n){if(teil.x>5.5&&teil.x<6.5)um(p,n,vec2(.35,teil.y),bein.x);else if(teil.x>6.5&&teil.x<7.5)um(p,n,vec2(.3,-.05),bein.y);}
`;
const FELDER = { bein: 4, arm: 4, rumpf: 4, dinge: 4, hose: 3, haar: 3 };
function stoffe(kopf, name) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.customProgramCacheKey = () => name;
  m.onBeforeCompile = (s) => { THREE.Material.prototype.onBeforeCompile.call(m, s);
    s.vertexShader = kopf + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal,ganz=position;glied(ganz,objectNormal);').replace('#include <color_vertex>', 'float fa=teil.z;vColor=vec4(1.);vColor.rgb=color;if(fa>.5&&fa<1.5)vColor.rgb*=instanceColor;else if(fa>1.5&&fa<2.5)vColor.rgb*=hose;else if(fa>2.5&&fa<3.5)vColor.rgb*=haar;else if(fa>3.5&&fa<4.5)vColor.rgb*=mix(vec3(1.),vec3(.3,.22,.17),dinge.z);else if(fa>4.5&&fa<5.5)vColor.rgb*=hose*.6+instanceColor*.5;vLeucht=fa>7.5?-1.:fa>6.5?1.:0.;').replace('#include <begin_vertex>', 'vec3 transformed=ganz;');
    s.fragmentShader = 'varying float vLeucht;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'if(vLeucht>.5)totalEmissiveRadiance+=vec3(1.,.95,.8)*nacht*1.8;if(vLeucht<-.5)totalEmissiveRadiance+=vec3(1.,.03,.01)*(.25+nacht*1.4);'); };
  const t = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); t.customProgramCacheKey = () => name + 'schatten'; t.onBeforeCompile = (s) => { s.vertexShader = kopf.replace('varying float vLeucht;', '') + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position,leer=vec3(0.,1.,0.);glied(transformed,leer);'); }; return [m, t];
}
/** Reihen für Menschen und Räder, je einmal fein für die Nähe und grob für die Ferne */
export function leuteReihen(szene, Reihe, nah, fern) {
  const p = person(), r = rad(), a = stoffe(MENSCH, 'mensch'), b = stoffe(RAD, 'rad'), neu = (n, [m, t], zahl, schatten) => new Reihe(szene, n.fertig(), m, zahl, FELDER, schatten, t);
  return { mensch: [neu(p, a, nah, true), neu(p.grob(.034), a, fern, true)], rad: [neu(r, b, nah, true), neu(r.grob(.021), b, fern, true)] };
}

// ---- Haltungen: Winkel wie in figuren.js, alles in der Ebene des Körpers
export function geht(ph, v, schirm) {
  const a = min(1, v / 1.45), s = sin(ph), B = [], A = []; for (const i of [0, 1]) { const q = i ? s : -s, c = cos(ph) * (i ? 1 : -1); B.push(-q * .5 * a, max(0, c) * .92 * a + .04); A.push(q * .42 * a, -.16 - .28 * a); } if (schirm) { A[2] = -.5; A[3] = -1.5; }
  return { bein: B, arm: A, rumpf: [.03 + .03 * a, -.03, (abs(cos(ph)) - 1) * .028 * a, 0] };
}
/** zwei Glieder zum Ziel (dy, dz ab Gelenk) beugen: knick 1 Ellbogen, -1 Knie */
function beuge(dy, dz, l1, l2, knick) { const d = min(hypot(dy, dz), (l1 + l2) * .998), b = PI - acos(max(-1, min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)))), ry = -l1 - l2 * cos(b), rz = knick * l2 * sin(b); let o = atan2(dz, dy) - atan2(rz, ry); if (o > PI) o -= 2 * PI; if (o < -PI) o += 2 * PI; return [o, -knick * b]; }
export const SATTEL = -.24;
export function radelt(kurbel) { // Hüfte 1,06 m hoch und 24 cm hinter der Radmitte, Füße auf den Pedalen, Hände am Lenker
  const hub = .14, w = .62, B = []; for (const q of [-1, 1]) { const y = .3 + q * .16 * cos(kurbel) + .075, z = -.05 + q * .16 * sin(kurbel) - .05; B.push(...beuge(y - (.89 + hub), z - SATTEL, .42, .42, -1)); }
  const sy = .96 + hub + cos(w) * .48, sz = SATTEL + sin(w) * .48, dy = 1.1 - sy, dz = .29 - sz, A = beuge(dy * cos(w) + dz * sin(w), -dy * sin(w) + dz * cos(w), .28, .27, 1); return { bein: B, arm: [...A, ...A], rumpf: [w, -.5, hub, 0] };
}
