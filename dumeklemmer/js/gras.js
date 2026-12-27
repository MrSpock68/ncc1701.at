// Gras, Wiesen und Saat rund um den Spieler, dazu die Blätter der nahen Hecken. Welche Fläche wo liegt, steht in den Bildern a_*.png.
import * as THREE from 'three';
import { BODEN, HECKEN, STURM, atlas, baumstoff, heckenform, laubstand } from './natur.js';

const mische = (a, b, t) => a + (b - a) * t, hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
export const SORTEN = Object.keys(HECKEN);
/** Flächenarten: Halme je m², Kalender [Tag, Höhe, Farbe] */
const ART = {
  1: { dicht: 9, jahr: [[1, .07, '#7d9650'], [90, .08, '#83a552'], [135, .11, '#86b04c'], [200, .095, '#8fa556'], [285, .09, '#86a150'], [335, .075, '#7f974f'], [366, .07, '#7d9650']] }, // Rasen
  2: { dicht: 9, jahr: [[1, .12, '#8c9857'], [90, .13, '#8aa852'], [140, .34, '#8ab04a'], [175, .5, '#a3ac58'], [190, .16, '#a8a85c'], [250, .26, '#98a556'], [310, .18, '#8b9a54'], [366, .12, '#8c9857']] }, // Wiese
  3: { dicht: 5, reihe: .36, jahr: [[1, .09, '#6f9648'], [80, .13, '#6fa044'], [130, .45, '#6f9f42'], [175, .85, '#a9a552'], [205, .85, '#cfae62'], [216, .14, '#c9b06c'], [262, .1, '#b8a069'], [285, .03, '#8f8a55'], [310, .06, '#7a9a4c'], [366, .09, '#6f9648']] }, // Acker mit Wintergetreide
  4: { dicht: .8, jahr: [[1, .1, '#6f7a42'], [120, .22, '#7ba044'], [200, .3, '#6b8d3e'], [300, .2, '#80823f'], [366, .1, '#6f7a42']] },
  5: { dicht: 4, jahr: [[1, .22, '#91915a'], [130, .4, '#86a24c'], [200, .55, '#8f9d50'], [300, .36, '#98915a'], [366, .22, '#91915a']] },
  7: { dicht: 7, jahr: [[1, .035, '#779a4b'], [135, .045, '#7cab47'], [366, .035, '#779a4b']] },
  9: { dicht: 6, jahr: [[1, .6, '#a8995e'], [130, .7, '#8fa04e'], [200, 1.1, '#7f9a48'], [300, .95, '#a89a58'], [366, .6, '#a8995e']] },
};
const FELD = 8, F = (f) => new THREE.Color(f);

export class Gras {
  constructor(szene, welt) {
    Object.assign(this, { szene, welt }); this.radius = 30; this.menge = 1; this.felder = new Map(); this.x = this.z = 1e9; this.hoch = { value: Array(12).fill(0) }; this.farben = { value: Array.from({ length: 12 }, () => F('#000')) }; this.mitte = { value: new THREE.Vector3() }; this.voll = 0; this.netz = null; this.bau(26000);
    this.hecken = null;
  }
  bau(n) {
    if (this.netz) { this.szene.remove(this.netz); this.netz.geometry.dispose(); this.netz.material.dispose(); }
    const g = new THREE.InstancedBufferGeometry(), P = [], H = 10; for (let i = 0; i < H; i++) { const w = i * 2.4, r = .02 + hash(i, 3) * .13, x = Math.cos(w) * r, z = Math.sin(w) * r, a = i * 1.7, h = .62 + hash(i, 9) * .5, k = (hash(i, 5) - .5) * .6, l = (hash(i, 6) - .5) * .6; for (const [s, y] of [[-1, 0], [1, 0], [0, 1]]) P.push(x, z, a, s, y * h, k * y, l * y); }
    const b = new THREE.InterleavedBuffer(new Float32Array(P), 7); g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('halm', new THREE.InterleavedBufferAttribute(b, 4, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: H * 9 }, (_, i) => +(i % 3 === 1)), 3)); /* ohne sie rechnet three.js flache Flächen */ g.setAttribute('ort', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('wesen', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.instanceCount = 0;
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'gras';
    m.onBeforeCompile = (s) => { THREE.Material.prototype.onBeforeCompile.call(m, s); Object.assign(s.uniforms, { hoch: this.hoch, farben: this.farben, mitte: this.mitte, wehen: STURM.zeit, stark: STURM.stark, bluete: BODEN.bluete });
      s.vertexShader = 'attribute vec4 halm,ort;attribute vec2 wesen;uniform float hoch[12],wehen,stark,bluete;uniform vec3 farben[12],mitte;varying vec3 vFa;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(halm.z*.8,1.,halm.w*.8));').replace('#include <begin_vertex>', `int k=int(wesen.x+.5);float d=distance(ort.xz,mitte.xy),da=1.-smoothstep(mitte.z*.62,mitte.z,d),h=hoch[k]*(.65+.7*ort.w)*da;
float dreh=ort.w*40.,C=cos(dreh),S=sin(dreh);vec2 fuss=mat2(C,-S,S,C)*position.xy*(1.+hoch[k]*.9),q=vec2(cos(position.z+dreh),sin(position.z+dreh));float breit=mix(.008,.014,clamp(hoch[k]*2.,0.,1.))*(1.+d*.13);
float y=halm.y,w=sin(wehen*1.7+ort.x*.7+ort.z*.5)+.5*sin(wehen*3.9+ort.x*1.9);vec3 transformed=ort.xyz+vec3(fuss.x,0.,fuss.y)+vec3(q.x,0.,q.y)*halm.x*breit*da+vec3(halm.z,0.,halm.w)*h+vec3(0.,y*h-.01,0.)+vec3(.09,0.,.05)*w*stark*y*h;
vFa=farben[k]*(.5+.42*min(y,1.))*(.86+.28*fract(ort.w*17.));if(k==2&&fract(ort.w*91.)<bluete&&y>.5)vFa=fract(ort.w*7.)<.5?vec3(.95,.78,.08):vec3(.92,.92,.88);`);
      s.fragmentShader = 'varying vec3 vFa;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vFa;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
    const n_ = this.netz = new THREE.Mesh(g, m); n_.frustumCulled = false; n_.receiveShadow = true; this.szene.add(n_); this.platz = n;
  }
  /** Stufe: Radius in m und Menge 0..1; Radius 0 schaltet ab */
  stufe(radius, menge) { this.radius = radius; this.menge = menge; this.felder.clear(); this.x = 1e9; const n = Math.ceil(Math.PI * radius * radius * 9.6 * menge) + 500; if (n > this.platz || n < this.platz / 3) this.bau(n); }
  jahr(tag) {
    for (const [k, a] of Object.entries(ART)) { const J = a.jahr; let i = 0; while (i < J.length - 2 && tag > J[i + 1][0]) i++; const p = J[i], q = J[i + 1], t = Math.min(1, Math.max(0, (tag - p[0]) / (q[0] - p[0]))); this.hoch.value[k] = mische(p[1], q[1], t); this.farben.value[k].copy(F(p[2])).lerp(F(q[2]), t); }
    for (const h of this.hecken?.sorten ?? []) h.stoff.stelle(tag); this.tag = tag;
  }
  feld(ix, iz) {
    const { welt } = this, x0 = ix * FELD, z0 = iz * FELD; if (!welt.gebaut(x0 + 4, z0 + 4)) return null; const aus = []; const n = Math.round(FELD * FELD * 9 * this.menge);
    for (let i = 0; i < n; i++) { const u = hash(ix * 7.1 + i * .37, iz * 3.3 + i), v = hash(iz * 5.7 + i * 1.13, ix * 9.1 + i * .71); let x = x0 + u * FELD, z = z0 + v * FELD; const [k, w] = welt.flaeche(x, z), a = ART[k]; if (!a || hash(i, ix + iz * 57) * 9 > a.dicht) continue;
      if (a.reihe) { const W = w * Math.PI / 180, nx = -Math.sin(W), nz = Math.cos(W), q = x * nx + z * nz, r = Math.round(q / a.reihe) * a.reihe - q; x += nx * r; z += nz * r; } if (welt.flaeche(x, z)[0] !== k) continue; aus.push(x, welt.hoehe(x, z), z, hash(x, z), k, w); }
    return new Float32Array(aus);
  }
  schritt(x, z) {
    this.mitte.value.set(x, z, this.radius); this.hecken?.schritt(x, z); if (!this.radius) { this.netz.visible = false; return; } this.netz.visible = true; if (Math.hypot(x - this.x, z - this.z) < 3 && !this.offen) return; this.x = x; this.z = z; this.offen = false;
    const R = this.radius + 3, g = this.netz.geometry, o = g.attributes.ort, w = g.attributes.wesen; let n = 0, neu = 0;
    for (let iz = Math.floor((z - R) / FELD); iz <= (z + R) / FELD; iz++) for (let ix = Math.floor((x - R) / FELD); ix <= (x + R) / FELD; ix++) { const mx = Math.max(ix * FELD - x, x - ix * FELD - FELD, 0), mz = Math.max(iz * FELD - z, z - iz * FELD - FELD, 0); if (mx * mx + mz * mz > R * R) continue; const k = ix + '_' + iz; let f = this.felder.get(k);
      if (!f) { if (neu >= 14) { this.offen = true; continue; } f = this.feld(ix, iz); if (!f) { this.offen = true; continue; } neu++; this.felder.set(k, f); } for (let i = 0; i < f.length && n < this.platz; i += 6, n++) { o.array.set(f.subarray(i, i + 4), n * 4); w.array[n * 2] = f[i + 4]; w.array[n * 2 + 1] = f[i + 5]; } }
    g.instanceCount = n; o.needsUpdate = w.needsUpdate = true; if (this.felder.size > 600) for (const k of [...this.felder.keys()].slice(0, 200)) this.felder.delete(k);
  }
}
/** Blätter der Hecken im Umkreis; weiter weg genügt der Kern */
export class Heckenlaub {
  constructor(szene, welt, tafel) { Object.assign(this, { szene, welt }); this.weit = 40; this.x = 1e9; this.z = 0; this.blende = { value: new THREE.Vector4(-2, -1, 24, 38) }; this.sorten = SORTEN.map((a) => { const stoff = baumstoff(a, tafel); return { a, stoff, m: stoff.neu(this.blende), form: heckenform(a), netz: null, zahl: 0 }; }); }
  platz(s, n) { if (s.netz && s.netz.instanceMatrix.count >= n) return s.netz; if (s.netz) { this.szene.remove(s.netz); s.netz.dispose(); } s.netz = new THREE.InstancedMesh(s.form, s.m, Math.max(64, n * 2)); s.netz.frustumCulled = false; s.netz.receiveShadow = true; this.szene.add(s.netz); return s.netz; }
  schritt(x, z) {
    for (const s of this.sorten) s.stoff.ort.value.set(x, z); const stand = this.welt.heckenStand; if (Math.hypot(x - this.x, z - this.z) < 4 && stand === this.stand) return; this.x = x; this.z = z; this.stand = stand; const R = this.weit + 4, L = SORTEN.map(() => []);
    for (const e of this.welt.offen.values()) for (const [ax, az, bx, bz, h, sorte, tief] of e.hecken ?? []) { const l = Math.hypot(bx - ax, bz - az), t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l || 1))); if (Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) > R) continue; const quer = Math.atan2(-(bz - az), bx - ax) + Math.PI / 2; for (const [X, Z] of [[ax, az], [bx, bz]]) L[sorte].push([X, Z, quer, tief * .95, h, .12]); /* Stirnseiten */ const n = Math.max(1, Math.round(l)); for (let i = 0; i < n; i++) { const u = (i + .5) / n, X = ax + (bx - ax) * u, Z = az + (bz - az) * u; if (Math.hypot(X - x, Z - z) < R) L[sorte].push([X, Z, Math.atan2(-(bz - az), bx - ax) + (hash(X, Z) > .5 ? Math.PI : 0), l / n, h, tief]); } }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), o = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s3 = new THREE.Vector3(); this.sorten.forEach((s, k) => { const l = L[k]; if (!l.length) { if (s.netz) s.netz.count = 0; return; } const n = this.platz(s, l.length); l.forEach(([X, Z, w, len, h, tief], i) => { m.compose(p.set(X, this.welt.hoehe(X, Z) - .02, Z), q.setFromAxisAngle(o, w), s3.set(len, h, tief)); n.setMatrixAt(i, m); }); n.count = l.length; n.instanceMatrix.needsUpdate = true; });
  }
}
