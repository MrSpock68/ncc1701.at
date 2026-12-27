// Wald: nahe Bäume als Modell in zwei Stufen, ferne als Bild. Die Bilder fotografiert das Spiel selbst, passend zur Jahreszeit.
import * as THREE from 'three';
import { ARTEN, STURM, bodenstand, TAFEL, atlas, baum, baumstoff, blattform } from './natur.js';

/** Blickrichtung auf den Baum: welche der vier Aufnahmen passt */
const ANSICHT = `float art=floor(wesen.x+.5),seite=mod(floor((atan(hin.x,hin.y)-wesen.y*6.283185)/1.5707963+.5),4.),zelle=art*4.+seite;vF=vec2(mod(zelle,8.),floor(zelle/8.));`;
export const NAMEN = Object.keys(ARTEN), VAR = 2, SPALTEN = 8, ZEILEN = 9, SEITEN = 4, BREIT = .92, HOCH = 1.12, FUSS = .03;
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const rausch = (x, z) => { const a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), l = (i, j, t) => i + (j - i) * t; return l(l(hash(a, b), hash(a + 1, b), p), l(hash(a, b + 1), hash(a + 1, b + 1), p), q); };
const N = Object.fromEntries(NAMEN.map((n, i) => [n, i]));
// Junge Fichten und Weihnachtsbäume sind buschig, erst ab 7 m werden sie schlank; nah und fern dieselbe Kurve
const buschig = (g) => { const t = Math.min(1, Math.max(0, (g - 3) / 4)); return 2.1 - 1.1 * t * t * (3 - 2 * t); }, BUSCHIG = `(abs(wesen.x-${N.fichte * VAR + .5})<1.?mix(2.1,1.,smoothstep(3.,7.,ort.w)):1.)`;
/** Art eines Baums: ab 10 aus den Daten, sonst nach Laub, Nadel und Größe in natürlich wirkenden Gruppen */
export function artVon(x, z, a, g) {
  if (a >= 10) return Math.min(NAMEN.length - 1, a - 10); const h = hash(x, z), s = rausch(x / 130, z / 130), q = h * .5 + s * .5;
  if (a === 2) return N.busch; if (a === 1) return q < .5 ? N.fichte : q < .66 ? N.laerche : N.kiefer; if (g < 4.5) return h < .75 ? N.busch : N.birke;
  return q < .43 ? N.buche : q < .61 ? N.eiche : q < .73 ? N.ahorn : q < .88 ? N.birke : N.pappel;
}
/** Tag im Jahr; auf Wunsch eine feste Jahreszeit */
export const jahrestag = (wahl, d = new Date()) => ({ winter: 20, fruehling: 124, sommer: 190, herbst: 303 }[wahl] ?? Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5));

export class Wald {
  constructor(szene, renderer) {
    Object.assign(this, { szene, renderer }); this.nah = 45; this.mitte = 120; this.bloecke = new Set(); this.neu = true; this.x = this.z = 1e9; this.becken = new Map(); this.kreis = { value: new THREE.Vector4(0, 0, 0, 1) }; this.blenden = [0, 1].map(() => ({ value: new THREE.Vector4() })); this.kahl = { value: 0 };
    this.tafel = atlas(512); this.stoffe = NAMEN.map((a) => baumstoff(a, this.tafel)); for (const s of this.stoffe) s.stufen = this.blenden.map((b) => s.neu(b)); this.formen = NAMEN.map((a, i) => Array.from({ length: VAR }, (_, v) => [0, 1].map((g) => baum(a, i + 1 + v * 5, !!g))));
    this.bilder = new THREE.WebGLRenderTarget(2048, 3456, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); this.fernStoff = this.fern(); this.schatten = this.schattenbild();
    const g = blattform(), m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); this.streu = new THREE.InstancedMesh(g, m, 4000); this.flug = new THREE.InstancedMesh(g, m, 220); for (const n of [this.streu, this.flug]) { n.frustumCulled = false; n.receiveShadow = true; n.count = 0; n.setColorAt(0, new THREE.Color()); szene.add(n); } this.quellen = []; this.t = 0;
  }
  fern() {
    const m = new THREE.MeshLambertMaterial({ alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.customProgramCacheKey = () => 'fernbaum';
    m.onBeforeCompile = (s) => { THREE.Material.prototype.onBeforeCompile.call(m, s); s.uniforms.bilder = { value: this.bilder.texture }; s.uniforms.kreis = this.kreis; s.uniforms.kahl = this.kahl;
      s.vertexShader = 'attribute vec4 ort;attribute vec2 wesen;attribute vec3 ton;varying vec3 vTon;varying vec2 vP;varying vec2 vF;varying float vEin;uniform vec4 kreis;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `vec2 hin=cameraPosition.xz-ort.xz;hin/=max(length(hin),.01);vec3 quer=vec3(hin.y,0.,-hin.x);vec3 objectNormal=normalize(quer*position.x*1.7+vec3(hin.x,0.,hin.y)*.55+vec3(0.,position.y*1.3-.35,0.));`).replace('#include <begin_vertex>', `${ANSICHT}vTon=ton;vP=vec2(position.x+.5,position.y);vEin=clamp((distance(ort.xz,kreis.xy)-kreis.z)/kreis.w,0.,1.);
vec3 transformed=ort.xyz+(quer*position.x*${BREIT}*(.88+.24*fract(wesen.y*7.))*${BUSCHIG}+vec3(0.,position.y*${HOCH}-${FUSS},0.))*ort.w;if(vEin<=0.)transformed=ort.xyz;`);
      s.fragmentShader = 'uniform sampler2D bilder;uniform float kahl;varying vec3 vTon;varying vec2 vP;varying vec2 vF;varying float vEin;\n' + s.fragmentShader.replace('#include <map_fragment>', `{if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=vEin)discard;vec2 g=vP*vec2(256.,384.),q=fwidth(g);float mip=clamp(log2(max(max(q.x,q.y),1.)),0.,4.);vec4 t=texture2D(bilder,(floor(vF+.5)+clamp(vP,.004,.996))/vec2(${SPALTEN}.,${ZEILEN}.));float a=t.a*(1.+mip*.16),da=clamp((a-.42)/max(fwidth(a),.06)+.5,0.,1.);da=mix(da,clamp(t.a*1.15,0.,1.),kahl);if(da<.12)discard;vec3 f=t.rgb/max(t.a,.05);diffuseColor.rgb*=f*f*vTon;diffuseColor.a=da;}`); };
    return m;
  }
  /** Schatten der mittleren Bäume: ihr Fernbild, zur Sonne gedreht. Im Bild selbst unsichtbar */
  schattenbild() {
    const g = new THREE.InstancedBufferGeometry(), n = 2500; g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ort', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('wesen', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.instanceCount = 0;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false })), t = m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.frustumCulled = false; m.castShadow = true; t.customProgramCacheKey = () => 'schattenbild'; this.sonne = { value: new THREE.Vector2(1, 0) };
    t.onBeforeCompile = (s) => { s.uniforms.bilder = { value: this.bilder.texture }; s.uniforms.sonne = this.sonne; s.uniforms.kahl = this.kahl; s.vertexShader = 'attribute vec4 ort;attribute vec2 wesen;varying vec2 vP;varying vec2 vF;uniform vec2 sonne;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec2 hin=sonne;${ANSICHT}vP=vec2(position.x+.5,position.y);vec3 transformed=ort.xyz+(vec3(sonne.y,0.,-sonne.x)*position.x*${BREIT}*${BUSCHIG}+vec3(0.,position.y*${HOCH}-${FUSS},0.))*ort.w;`);
      s.fragmentShader = 'uniform sampler2D bilder;uniform float kahl;varying vec2 vP;varying vec2 vF;\n' + s.fragmentShader.replace('#include <map_fragment>', `if(texture2D(bilder,(floor(vF+.5)+clamp(vP,.004,.996))/vec2(${SPALTEN}.,${ZEILEN}.)).a<mix(.45,.3,kahl))discard;`); };
    this.szene.add(m); return m;
  }
  /** Laub, Farben und Fernbilder auf einen Tag im Jahr stellen */
  jahr(tag) {
    this.tag = tag; bodenstand(tag); this.staende = this.stoffe.map((s) => s.stelle(tag)); this.kahl.value = 1 - this.staende[0].menge; /* kahle Kronen lassen in der Ferne den Himmel durch */ const r = this.renderer, rt = this.bilder, szene = new THREE.Scene(), k = new THREE.OrthographicCamera(-BREIT / 2, BREIT / 2, HOCH - FUSS, -FUSS, .1, 10), W = rt.width / SPALTEN, H = rt.height / ZEILEN, alt = r.getRenderTarget(), farbe = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), auto = r.autoClear; 
    r.setClearColor(0, 0); rt.scissorTest = false; rt.viewport.set(0, 0, rt.width, rt.height); r.setRenderTarget(rt); r.clear(); r.autoClear = false; rt.scissorTest = true;
    NAMEN.forEach((n, i) => { const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.stoffe[i].u, vertexShader: 'attribute vec3 teil;varying vec2 vB;varying vec3 vT;varying vec2 vBl;varying float vH;void main(){vB=uv;vT=teil;vBl=vec2(1.,0.);vH=normal.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float vH;' + TAFEL + 'void main(){vec4 b=pflanze();if(b.a<.45)discard;gl_FragColor=vec4(sqrt(clamp(b.rgb*(.74+.2*vH),0.,1.)),1.);}' });
      for (let v = 0; v < VAR; v++) for (let a = 0; a < SEITEN; a++) { const c = (i * VAR + v) * SEITEN + a, w = a * Math.PI / 2; k.position.set(Math.sin(w) * 5, 0, Math.cos(w) * 5); k.lookAt(0, 0, 0); const netz = new THREE.Mesh(this.formen[i][v][0], m); szene.add(netz); const x = c % SPALTEN * W, y = Math.floor(c / SPALTEN) * H; rt.viewport.set(x, y, W, H); rt.scissor.set(x, y, W, H); r.setRenderTarget(rt); r.render(szene, k); szene.remove(netz); } m.dispose(); });
    rt.scissorTest = false; rt.viewport.set(0, 0, rt.width, rt.height); r.autoClear = auto; r.setClearColor(farbe, alpha); r.setRenderTarget(alt); this.neu = true;
  }
  /** Block aus Bäumen: je sechs Werte x, y, z, Größe, Art mal Variante, Zufall */
  block(d) {
    const n = d.length / 6, g = new THREE.InstancedBufferGeometry(), ort = new Float32Array(n * 4), wesen = new Float32Array(n * 2), ton = new Float32Array(n * 3), k = new THREE.Box3(), p = new THREE.Vector3(); for (let i = 0; i < n; i++) { const o = i * 6; ort.set([d[o], d[o + 1], d[o + 2], d[o + 3]], i * 4); wesen.set([d[o + 4], d[o + 5]], i * 2); this.ton(d[o + 5]).toArray(ton, i * 3); k.expandByPoint(p.set(d[o], d[o + 1], d[o + 2])); k.expandByPoint(p.set(d[o], d[o + 1] + d[o + 3], d[o + 2])); }
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ort', new THREE.InstancedBufferAttribute(ort, 4)); g.setAttribute('wesen', new THREE.InstancedBufferAttribute(wesen, 2)); g.setAttribute('ton', new THREE.InstancedBufferAttribute(ton, 3)); g.instanceCount = n; g.boundingSphere = k.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 8;
    const netz = new THREE.Mesh(g, this.fernStoff); netz.receiveShadow = false; netz.renderOrder = 2; const b = { d, n, x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, r: g.boundingSphere.radius, netz }; this.bloecke.add(b); this.neu = true; return b;
  }
  /** leichte Farbunterschiede von Baum zu Baum, nah und fern gleich */
  ton(f) { return (this.farbe ??= new THREE.Color()).setHSL(.1 + (f * 13 % 1) * .12, .12, .82 + (f * 29 % 1) * .16); }
  weg(b) { this.bloecke.delete(b); this.neu = true; }
  netz(i, v, g) {
    const k = i * 8 + v * 2 + g; let n = this.becken.get(k); if (n && n.zahl < n.instanceMatrix.count) return n; const mehr = new THREE.InstancedMesh(this.formen[i][v][g], this.stoffe[i].stufen[g], n ? n.instanceMatrix.count * 2 : 48); mehr.customDepthMaterial = this.stoffe[i].tiefe; mehr.castShadow = !g; mehr.receiveShadow = true; mehr.renderOrder = g; mehr.frustumCulled = false; mehr.zahl = 0; mehr.setColorAt(0, new THREE.Color()); this.szene.add(mehr);
    if (n) { mehr.instanceMatrix.array.set(n.instanceMatrix.array); mehr.instanceColor.array.set(n.instanceColor.array); mehr.zahl = n.zahl; this.szene.remove(n); n.dispose(); } this.becken.set(k, mehr); return mehr;
  }
  /** Modelle rund um den Spieler neu verteilen, sobald er ein paar Meter weiter ist */
  schritt(dt, x, z, wind, hoehe, sonne) {
    this.sonne.value.set(sonne.x, sonne.z).normalize(); const b1 = this.nah * .4, b2 = this.mitte * .28; this.kreis.value.set(x, z, this.mitte - b2, b2); for (const s of this.stoffe) s.ort.value.set(x, z); // geblendet wird jedes Bild, verteilt nur alle paar Meter
    this.blenden[0].value.set(-2, -1, this.nah - b1, this.nah); this.blenden[1].value.set(this.nah - b1, this.nah, this.mitte - b2, this.mitte);
   
    this.t += dt; STURM.zeit.value = (this.t % 3600); STURM.stark.value += (Math.min(3.2, .5 + Math.hypot(...wind) * .3) - STURM.stark.value) * Math.min(1, dt); if (this.neu || Math.hypot(x - this.x, z - this.z) > 5) this.verteile(x, z, hoehe); this.falle(x, z, hoehe);
  }
  verteile(x, z, hoehe) {
    this.neu = false; this.x = x; this.z = z; const RAND = 6, ab = this.nah * .6 - RAND; for (const n of this.becken.values()) n.zahl = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), o = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), L = this.quellen = []; let blaetter = 0, sch = 0; const e = new THREE.Euler(), da = [], so = this.schatten.geometry.attributes.ort, sw = this.schatten.geometry.attributes.wesen;
    for (const b of this.bloecke) { if (Math.hypot(b.x - x, b.z - z) > b.r + this.mitte + RAND) continue; for (let i = 0, d = b.d; i < d.length; i += 6) { const w = Math.hypot(d[i] - x, d[i + 2] - z); if (w < this.mitte + RAND) da.push([w, d, i]); } }
    da.sort((a, b) => a[0] - b[0]); { // von vorn nach hinten: Verdecktes muss nicht gerechnet werden
      for (const [w, d, i] of da) { if (w >= this.nah && sch < so.count) { so.setXYZW(sch, d[i], d[i + 1], d[i + 2], d[i + 3]); sw.setXY(sch++, d[i + 4], d[i + 5]); } const art = d[i + 4] / VAR | 0, v = d[i + 4] % VAR, f = d[i + 5], gr = d[i + 3], quer = gr * (.88 + .24 * (f * 7 % 1)) * (art === N.fichte ? buschig(gr) : 1); q.setFromAxisAngle(o, f * 6.283); m.compose(p.set(d[i], d[i + 1], d[i + 2]), q, s.set(quer, gr, quer)); for (const g of [0, 1]) if (g ? w > ab : w < this.nah + RAND) { const n = this.netz(art, v, g); n.setMatrixAt(n.zahl, m); n.setColorAt(n.zahl++, this.ton(f)); }
        const A = ARTEN[NAMEN[art]], l = this.staende[art]; if (!A.herbst || gr < 5) continue; if (w < 45 && this.tag > 270 + A.he && l.menge > .02) L.push([d[i], d[i + 1], d[i + 2], gr, art]);
        const liegt = this.tag > 270 ? 1 - l.menge : Math.max(0, .6 - this.tag / 165); if (w < 26 && liegt > .02) { const R = (A.rx ?? .16) * gr + 1.4, alt = .3 + (this.tag > 270 ? Math.max(0, (this.tag - 320) / 70) : 1) * .4, zahl = Math.round(110 * liegt); for (let k = 0; k < zahl && blaetter < 4000; k++, blaetter++) { const u = hash(f * 91 + k, k * .37), u2 = hash(k * 1.7, f * 53), rr = Math.sqrt(u) * R, bx = d[i] + Math.cos(u2 * 6.283) * rr, bz = d[i + 2] + Math.sin(u2 * 6.283) * rr, an = (.42 + u * 9 % 1 * .3) * Math.min(1, (26 - w) / 6); m.compose(p.set(bx, hoehe(bx, bz) + .035, bz), q.setFromEuler(e.set(-1.57 + (u2 - .5) * .5, (u - .5) * .5, u2 * 40)), s.set(an, an, an)); q.setFromAxisAngle(o, 0); this.streu.setMatrixAt(blaetter, m); this.streu.setColorAt(blaetter, c.set(A.herbst[k & 1]).lerp(this.braun ??= new THREE.Color('#5e4128'), alt)); } } } }
    this.schatten.geometry.instanceCount = sch; so.needsUpdate = sw.needsUpdate = true; for (const n of this.becken.values()) { n.count = n.zahl; n.visible = n.zahl > 0; n.instanceMatrix.needsUpdate = n.instanceColor.needsUpdate = true; } this.streu.count = blaetter; this.streu.instanceMatrix.needsUpdate = this.streu.instanceColor.needsUpdate = true;
  }
  falle() {
    const L = this.quellen, n = this.flug; n.count = L.length ? Math.min(220, L.length * 14) : 0; if (!n.count) return; const m = this.m ??= new THREE.Matrix4(), q = this.q ??= new THREE.Quaternion(), e = this.e ??= new THREE.Euler(), p = this.p ??= new THREE.Vector3(), s = this.s ??= new THREE.Vector3(.62, .62, .62), c = this.c ??= new THREE.Color(), t = this.t, w = STURM.stark.value;
    for (let i = 0; i < n.count; i++) { const b = L[i % L.length], A = ARTEN[NAMEN[b[4]]], u = hash(i, 3.1), T = b[3] * (.55 + u * .4), f = (t / T + hash(i, 7.7)) % 1, R = (A.rx ?? .15) * b[3] * Math.sqrt(hash(i, 1.3)), a = i * 2.4; m.compose(p.set(b[0] + Math.cos(a) * R + Math.sin(t * 1.4 + i) * .5 + f * w * 1.2, b[1] + b[3] * .72 * (1 - f), b[2] + Math.sin(a) * R + Math.cos(t * 1.1 + i) * .5), q.setFromEuler(e.set(t * 2.5 + i, t * 1.7 + i * 2, i)), s); n.setMatrixAt(i, m); n.setColorAt(i, c.set(A.herbst[i & 1])); } n.instanceMatrix.needsUpdate = n.instanceColor.needsUpdate = true;
  }
}
