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
/** Feldfrüchte nach den Teilschlägen der Landwirtschaftskammer. Kalender [Tag, Höhe, Farbe, Spitzen]; breit: Halmbreite, bueschel: Abstand der Halme, spitze: Anteil bunter Halmspitzen */
const FRUCHT = {
  1: ART[3], // Weizen, Dinkel, Triticale, Roggen
  2: { dicht: 5, reihe: .36, jahr: [[1, .09, '#789a48'], [80, .14, '#76a444'], [128, .6, '#86ab4c'], [155, .8, '#b9b765'], [180, .78, '#d9bd74'], [190, .13, '#cdb679'], [262, .08, '#b8a069'], [280, .04, '#8f8a55'], [310, .07, '#7f9f4c'], [366, .09, '#789a48']] }, // Wintergerste
  3: { dicht: 4, reihe: .4, breit: 1.8, spitze: .9, jahr: [[1, .16, '#5f8a4e', '#5f8a4e'], [85, .25, '#5f9048', '#6f9a48'], [106, .9, '#6d9a48', '#a9b83c'], [114, 1.2, '#6d9a48', '#f0d818'], [138, 1.35, '#6d9a48', '#efd51c'], [150, 1.35, '#74994a', '#8fa650'], [180, 1.3, '#a39a5a', '#ab9a5c'], [200, 1.25, '#a98c5a', '#a98c5a'], [208, .2, '#b8a377', '#b8a377'], [238, .03, '#8a7a50', '#8a7a50'], [270, .1, '#6a9648', '#6a9648'], [366, .16, '#5f8a4e', '#5f8a4e']] }, // Raps
  4: { dicht: 2, reihe: .75, breit: 4.5, eng: .45, spitze: .5, jahr: [[1, .1, '#a89a72', '#a89a72'], [112, .04, '#94815c', '#94815c'], [135, .1, '#6fa044', '#6fa044'], [170, .9, '#5f9a3a', '#5f9a3a'], [200, 2.2, '#578f38', '#a59a50'], [245, 2.5, '#5f8c3c', '#a88f50'], [270, 2.4, '#a19a55', '#a3854f'], [280, .18, '#b8a274', '#b8a274'], [366, .1, '#a89a72', '#a89a72']] }, // Mais
  5: { dicht: 5, reihe: .5, breit: 4, eng: 1.1, jahr: [[1, .02, '#7d6a4c'], [105, .02, '#7d6a4c'], [135, .1, '#5f9a3c'], [170, .38, '#4f8a32'], [285, .42, '#5a8a38'], [310, .4, '#6f8c40'], [322, .03, '#75624a'], [366, .02, '#7d6a4c']] }, // Zuckerrüben
  6: { dicht: 5, reihe: .75, breit: 3, eng: 1.2, spitze: .12, jahr: [[1, .02, '#7d6a4c', '#7d6a4c'], [120, .02, '#7d6a4c', '#7d6a4c'], [145, .25, '#548a38', '#548a38'], [168, .55, '#4f8636', '#f0ecf4'], [190, .5, '#5a8a3a', '#6a8f3e'], [232, .35, '#a09655', '#a09655'], [255, .03, '#7a6549', '#7a6549'], [366, .02, '#7d6a4c', '#7d6a4c']] }, // Kartoffeln
  7: { dicht: 5, reihe: .36, jahr: [[1, .03, '#8a7850'], [80, .03, '#7d6a4c'], [115, .15, '#7aa84a'], [165, .75, '#86ab52'], [200, .85, '#cdb56a'], [218, .13, '#c9b27a'], [270, .05, '#8f8a55'], [366, .03, '#8a7850']] }, // Sommergetreide
  9: { dicht: 6, spitze: .3, breit: 1.3, jahr: [[1, .75, '#8f7d58', '#6f5b41'], [100, .5, '#8c9a55', '#8c9a55'], [140, .6, '#7fa04a', '#8c9ad8'], [175, .95, '#7f9a4a', '#d8506a'], [215, 1.1, '#8a9a50', '#f0c838'], [260, 1.05, '#9a9458', '#c8a848'], [300, .9, '#978458', '#7a6244'], [366, .75, '#8f7d58', '#6f5b41']] }, // Blühbrache
  10: { dicht: 4, reihe: .45, breit: 2.4, eng: .6, spitze: .2, jahr: [[1, .03, '#7d6a4c', '#7d6a4c'], [85, .03, '#7d6a4c', '#7d6a4c'], [120, .25, '#6a9a4a', '#6a9a4a'], [160, 1.1, '#5f9044', '#eeeaf0'], [185, 1.2, '#6a9044', '#6a9044'], [220, 1.05, '#5f5040', '#4a3d32'], [235, .12, '#8a7656', '#8a7656'], [366, .03, '#7d6a4c', '#7d6a4c']] }, // Bohnen
  11: { dicht: 3.5, reihe: 1.2, breit: 1.5, eng: 1.3, jahr: [[1, .03, '#86704f'], [110, .06, '#86704f'], [170, .35, '#5f9a48'], [220, 1, '#5f9a50'], [290, .95, '#c0b04c'], [320, .1, '#a08a58'], [366, .03, '#86704f']] }, // Spargel und Gemüse
  12: { dicht: 2.4, reihe: .7, breit: 4, eng: .5, spitze: .35, jahr: [[1, .03, '#7d6a4c', '#7d6a4c'], [115, .03, '#7d6a4c', '#7d6a4c'], [150, .4, '#5f9a3c', '#5f9a3c'], [185, 1.6, '#5f923c', '#8fa03c'], [198, 1.8, '#5f8e3c', '#ffc814'], [235, 1.75, '#7d8a40', '#d89a20'], [262, 1.6, '#75603c', '#4f3b28'], [275, .1, '#8a7450', '#8a7450'], [366, .03, '#7d6a4c', '#7d6a4c']] }, // Sonnenblumen
};
const ARTEN_ = {}, F = (f) => new THREE.Color(f), ERDE = '#7a6448'; for (const k in ART) ARTEN_[k] = ART[k]; for (const k in FRUCHT) ARTEN_[12 + +k] = FRUCHT[k];
/** Flächenart und Feldfrucht zu einer Nummer */
const nummer = (k, w, frucht) => (k === 3 && FRUCHT[frucht] ? 12 + frucht : k); const stehend = (k) => k === 3 || k > 12;

/** Eine Lage Halme: nah dicht und fein, fern wenige große Büschel für hohe Früchte */
class Lage {
  constructor(eltern, fern) { this.o = eltern; this.fern = fern; this.feldmass = fern ? 24 : 8; this.felder = new Map(); this.x = this.z = 1e9; this.mitte = { value: new THREE.Vector4() }; this.netz = null; this.radius = 30; this.menge = 1; this.bau(fern ? 9000 : 26000); }
  bau(n) {
    const { o } = this, H = this.fern ? 7 : 10, grob = this.fern ? 2.6 : 1; if (this.netz) { o.szene.remove(this.netz); this.netz.geometry.dispose(); this.netz.material.dispose(); }
    const g = new THREE.InstancedBufferGeometry(), P = []; for (let i = 0; i < H; i++) { const w = i * 2.4, r = .02 + hash(i, 3) * .13, x = Math.cos(w) * r, z = Math.sin(w) * r, a = i * 1.7, h = .62 + hash(i, 9) * .5, k = (hash(i, 5) - .5) * .6, l = (hash(i, 6) - .5) * .6; for (const [s, y] of [[-1, 0], [1, 0], [0, 1]]) P.push(x, z, a, s, y * h, k * y, l * y); }
    const b = new THREE.InterleavedBuffer(new Float32Array(P), 7); g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('halm', new THREE.InterleavedBufferAttribute(b, 4, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: H * 9 }, (_, i) => +(i % 3 === 1)), 3)); /* ohne sie rechnet three.js flache Flächen */ g.setAttribute('ort', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('wesen', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.instanceCount = 0;
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'gras';
    m.onBeforeCompile = (s) => { THREE.Material.prototype.onBeforeCompile.call(m, s); Object.assign(s.uniforms, { wuchs: o.wuchs, farben: o.farben, spitzen: o.spitzen, mitte: this.mitte, grob: { value: grob }, wehen: STURM.zeit, stark: STURM.stark, bluete: BODEN.bluete });
      s.vertexShader = 'attribute vec4 halm,ort;attribute vec2 wesen;uniform vec4 wuchs[25],mitte;uniform vec3 farben[25],spitzen[25];uniform float grob,wehen,stark,bluete;varying vec3 vFa;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(halm.z*.8,1.,halm.w*.8));').replace('#include <begin_vertex>', `int k=int(wesen.x+.5);vec4 W=wuchs[k];float d=distance(ort.xz,mitte.xy),da=1.-smoothstep(mitte.z*.62,mitte.z,d);if(mitte.w>0.)da*=smoothstep(mitte.w*.62,mitte.w,d)*step(.3,W.x);
vec2 ka=cameraPosition.xz,ks=mitte.xy-ka;float frei=distance(ort.xz,ka+ks*clamp(dot(ort.xz-ka,ks)/max(dot(ks,ks),.01),0.,1.));da*=mix(1.,mix(.22,1.,smoothstep(.7,2.,frei)),step(.55,W.x)); /* Schneise zwischen Kamera und Figur */
float h=W.x*(.75+.45*ort.w)*da,dreh=ort.w*40.,C=cos(dreh),S=sin(dreh);vec2 fuss=mat2(C,-S,S,C)*position.xy*(1.+min(W.x,1.4)*.9)*W.z*grob,q=vec2(cos(position.z+dreh),sin(position.z+dreh));float breit=mix(.008,.014,clamp(W.x*2.,0.,1.))*(1.+d*.13/sqrt(W.y))*W.y*mix(1.,1.5,step(1.5,grob));
float y=halm.y,w=sin(wehen*1.7+ort.x*.7+ort.z*.5)+.5*sin(wehen*3.9+ort.x*1.9);vec3 transformed=ort.xyz+vec3(fuss.x,0.,fuss.y)+vec3(q.x,0.,q.y)*halm.x*breit*da+vec3(halm.z,0.,halm.w)*min(h,.9)+vec3(0.,y*h-.01,0.)+vec3(.09,0.,.05)*w*stark*y*min(h,1.);
vFa=farben[k]*(.5+.42*min(y,1.))*(.86+.28*fract(ort.w*17.));if(y>.5&&fract(ort.w*91.+position.z*.37)<W.w)vFa=spitzen[k]*(.85+.3*fract(ort.w*23.));if(k==2&&fract(ort.w*91.)<bluete&&y>.5)vFa=fract(ort.w*7.)<.5?vec3(.95,.78,.08):vec3(.92,.92,.88);`);
      s.fragmentShader = 'varying vec3 vFa;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vFa;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
    const n_ = this.netz = new THREE.Mesh(g, m); n_.frustumCulled = false; n_.receiveShadow = !this.fern; o.szene.add(n_); this.platz = n;
  }
  stufe(innen, radius, menge) { this.radius = radius; this.innen = innen; this.menge = menge; this.felder.clear(); this.x = 1e9; const n = Math.ceil(Math.PI * radius * radius * (this.fern ? .5 : 9.6) * menge) + 500; if (n > this.platz || n < this.platz / 3) this.bau(n); }
  feld(ix, iz) {
    const { welt } = this.o, FELD = this.feldmass, x0 = ix * FELD, z0 = iz * FELD, wege = welt.wegeBei(x0 - 1, z0 - 1, x0 + FELD + 1, z0 + FELD + 1), aufWeg = (x, z) => wege.some(([ax, az, dx, dz, r]) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z) < r; }); if (!welt.gebaut(x0 + FELD / 2, z0 + FELD / 2)) return null; const aus = [], voll = this.fern ? .5 : 9, n = Math.round(FELD * FELD * voll * this.menge);
    for (let i = 0; i < n; i++) { const u = hash(ix * 7.1 + i * .37, iz * 3.3 + i), v = hash(iz * 5.7 + i * 1.13, ix * 9.1 + i * .71); let x = x0 + u * FELD, z = z0 + v * FELD; const [k0, w, f0] = welt.flaeche(x, z), k = nummer(k0, w, f0), a = ARTEN_[k]; if (!a || (this.fern ? !stehend(k) : hash(i, ix + iz * 57) * 9 > a.dicht)) continue;
      if (a.reihe) { const W = w * Math.PI / 180, nx = -Math.sin(W), nz = Math.cos(W), q = x * nx + z * nz, r = Math.round(q / a.reihe) * a.reihe - q; x += nx * r; z += nz * r; } const [k1, w1, f1] = welt.flaeche(x, z); if (nummer(k1, w1, f1) !== k || aufWeg(x, z)) continue; aus.push(x, welt.hoehe(x, z), z, hash(x, z), k, w); }
    return new Float32Array(aus);
  }
  schritt(x, z) {
    this.mitte.value.set(x, z, this.radius, this.innen); if (!this.radius) { this.netz.visible = false; return; } this.netz.visible = !this.fern || this.o.hochsaison; if (!this.netz.visible || Math.hypot(x - this.x, z - this.z) < (this.fern ? 8 : 3) && !this.offen) return; this.x = x; this.z = z; this.offen = false;
    const FELD = this.feldmass, R = this.radius + (this.fern ? 8 : 3), g = this.netz.geometry, o = g.attributes.ort, w = g.attributes.wesen; let n = 0, neu = 0;
    for (let iz = Math.floor((z - R) / FELD); iz <= (z + R) / FELD; iz++) for (let ix = Math.floor((x - R) / FELD); ix <= (x + R) / FELD; ix++) { const mx = Math.max(ix * FELD - x, x - ix * FELD - FELD, 0), mz = Math.max(iz * FELD - z, z - iz * FELD - FELD, 0); if (mx * mx + mz * mz > R * R) continue; const k = ix + '_' + iz; let f = this.felder.get(k);
      if (!f) { if (neu >= (this.fern ? 8 : 14)) { this.offen = true; continue; } f = this.feld(ix, iz); if (!f) { this.offen = true; continue; } neu++; this.felder.set(k, f); } for (let i = 0; i < f.length && n < this.platz; i += 6, n++) { o.array.set(f.subarray(i, i + 4), n * 4); w.array[n * 2] = f[i + 4]; w.array[n * 2 + 1] = f[i + 5]; } }
    g.instanceCount = n; o.needsUpdate = w.needsUpdate = true; if (this.felder.size > 600) for (const k of [...this.felder.keys()].slice(0, 200)) this.felder.delete(k);
  }
}

export class Gras {
  constructor(szene, welt) {
    Object.assign(this, { szene, welt, hecken: null, hochsaison: false }); const feld = (f) => ({ value: Array.from({ length: 25 }, f) }); this.wuchs = feld(() => new THREE.Vector4(0, 1, 1, 0)); this.farben = feld(() => F('#000')); this.spitzen = feld(() => F('#000')); this.nah = new Lage(this, false); this.fern = new Lage(this, true);
  }
  /** Höhe des Bewuchses an einer Stelle, für die Tiere */
  hoeheBei(x, z) { const [k, w, f] = this.welt.flaeche(x, z); return this.wuchs.value[nummer(k, w, f)]?.x ?? 0; }
  get netz() { return this.nah.netz; }
  /** Stufe: Radius in m und Menge 0..1; Radius 0 schaltet ab. Hohe Früchte stehen bis zum Dreifachen */
  stufe(radius, menge) { this.nah.stufe(0, radius, menge); this.fern.stufe(radius, radius * 3.2, radius ? Math.min(1, menge) : 0); }
  jahr(tag) {
    this.hochsaison = false;
    for (const [k, a] of Object.entries(ARTEN_)) { const J = a.jahr; let i = 0; while (i < J.length - 2 && tag > J[i + 1][0]) i++; const p = J[i], q = J[i + 1], t = Math.min(1, Math.max(0, (tag - p[0]) / (q[0] - p[0]))), h = mische(p[1], q[1], t), f = this.farben.value[k].copy(F(p[2])).lerp(F(q[2]), t); this.wuchs.value[k].set(h, a.breit ?? 1, a.eng ?? 1, a.spitze ?? 0); const s = this.spitzen.value[k].copy(F(p[3] ?? p[2])).lerp(F(q[3] ?? q[2]), t);
      if (stehend(+k)) { if (h > .3) this.hochsaison = true; const deckung = Math.min(1, Math.max(0, (h - .03) / .3)) * .92; BODEN.acker.value[k > 12 ? k - 12 : 0].copy(F(ERDE)).lerp(f.clone().lerp(s, (a.spitze ?? 0) * .85), Math.max(deckung, h > .06 && h < .25 && tag > 185 && tag < 300 ? .6 : 0)); } }
    for (const h of this.hecken?.sorten ?? []) h.stoff.stelle(tag); this.tag = tag;
  }
  schritt(x, z) { this.hecken?.schritt(x, z); this.nah.schritt(x, z); this.fern.schritt(x, z); }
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
