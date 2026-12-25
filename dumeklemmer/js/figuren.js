// Avatar, Fahrrad und Auto aus einfachen Formen.
import * as THREE from 'three';
const M = (f, x = {}) => new THREE.MeshLambertMaterial({ color: f, ...x });
const HAUT = M('#e0aa85'), JACKE = M('#1f5fa8'), HOSE = M('#2d3440'), SCHUH = M('#e9e6df'), HAAR = M('#4a3222'), RUCK = M('#d9702b'), GUMMI = M('#1b1c1e'), CHROM = M('#c3c8cc'), RAHMEN = M('#1d7a5a'), LACK = new THREE.MeshPhongMaterial({ color: '#b3261e', shininess: 90, specular: '#777777' }), GLAS = new THREE.MeshPhongMaterial({ color: '#1c2a34', shininess: 120, specular: '#9fb6c4' });
const netz = (g, m, x = 0, y = 0, z = 0, o) => { const n = new THREE.Mesh(g, m); n.position.set(x, y, z); n.castShadow = true; o?.add(n); return n; };
const gruppe = (o, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); o?.add(g); return g; };
const stab = (o, a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = netz(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), m, 0, 0, 0, o); n.position.copy(A).lerp(B, .5); n.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return n; };

// Alle Figuren schauen nach +z.
export function mensch() {
  const w = gruppe(), h = gruppe(w, 0, .92, 0), t = gruppe(h, 0, .04, 0);
  netz(new THREE.CapsuleGeometry(.185, .3, 6, 14), JACKE, 0, .3, 0, t).scale.set(1.12, 1, .75); netz(new THREE.CapsuleGeometry(.16, .06, 4, 12), HOSE, 0, 0, 0, h).scale.set(1.12, 1, .8);
  const r = netz(new THREE.CapsuleGeometry(.15, .18, 4, 10), RUCK, 0, .33, -.2, t); r.scale.set(1, 1, .6);
  const k = gruppe(t, 0, .66, 0); netz(new THREE.CylinderGeometry(.055, .06, .12, 8), HAUT, 0, -.02, 0, k); netz(new THREE.SphereGeometry(.125, 18, 14), HAUT, 0, .13, .01, k).scale.set(.92, 1.12, 1);
  const ha = netz(new THREE.SphereGeometry(.137, 18, 12, 0, 6.3, 0, 1.75), HAAR, 0, .15, -.018, k); ha.rotation.x = -.28;
  const glied = (o, x, y, l1, l2, d, m1, m2, ende) => { const a = gruppe(o, x, y, 0); netz(new THREE.CapsuleGeometry(d, l1 - d, 4, 10), m1, 0, -l1 / 2, 0, a); const b = gruppe(a, 0, -l1, 0); netz(new THREE.CapsuleGeometry(d * .85, l2 - d, 4, 10), m2, 0, -l2 / 2, 0, b); ende(b, -l2); return [a, b]; };
  const fuss = (b, y) => { netz(new THREE.CapsuleGeometry(.05, .13, 4, 8), SCHUH, 0, y - .01, .06, b).rotation.x = Math.PI / 2; }, hand = (b, y) => netz(new THREE.SphereGeometry(.048, 10, 8), HAUT, 0, y, 0, b);
  const beine = [-1, 1].map((s) => glied(h, s * .1, -.03, .42, .42, .075, HOSE, HOSE, fuss)), arme = [-1, 1].map((s) => glied(t, s * .245, .48, .28, .26, .052, JACKE, JACKE, hand));
  let ph = 0;
  return { o: w, gehen(dt, v, luft) {
    ph += dt * (3 + v * 1.35) * (v > .2 ? 1 : 0); const a = Math.min(1, v / 5), s = Math.sin(ph), run = Math.min(1, v / 7);
    h.position.y = .92 + Math.abs(Math.cos(ph)) * .05 * a; h.rotation.x = 0; t.rotation.x = .05 + run * .2; k.rotation.x = 0; for (const [o] of [...beine, ...arme]) o.rotation.set(0, 0, 0);
    beine.forEach(([o, u], i) => { const q = i ? s : -s, c = Math.cos(ph) * (i ? 1 : -1); o.rotation.x = luft ? -.5 + i * .6 : -q * .85 * a; u.rotation.x = luft ? .9 : Math.max(0, c) * 1.3 * a + .04; });
    arme.forEach(([o, u], i) => { const q = i ? -s : s; o.rotation.x = luft ? -1 : -q * .8 * a; o.rotation.z = (i ? 1 : -1) * .1; u.rotation.x = -.15 - run * 1.1; });
  }, radeln(rad) { // Hände an die Griffe, Füße auf die Pedale
    h.position.y = 1.06; h.rotation.x = .1; t.rotation.x = .56; k.rotation.x = -.45; rad.o.updateWorldMatrix(true, true);
    beine.forEach((g, i) => greife(g, rad.pedale[i], .42, .42, -1, .085, -.05)); arme.forEach((g, i) => greife(g, rad.griffe[i], .28, .27, 1, 0, 0));
  }, haende: () => arme.map(([, u]) => u.localToWorld(new THREE.Vector3(0, -.27, 0))) };
}
const V = new THREE.Vector3(), R = new THREE.Vector3();
/** Zwei Glieder so beugen, dass das Ende das Ziel erreicht. knick: 1 = Ellbogen, -1 = Knie */
function greife([o, u], ziel, l1, l2, knick, hoch, vor) {
  ziel.getWorldPosition(V); V.y += hoch; if (vor) V.addScaledVector(ziel.parent.parent.getWorldDirection(R), vor); o.parent.worldToLocal(V).sub(o.position);
  const d = Math.min(V.length(), (l1 + l2) * .998), beuge = Math.PI - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
  u.rotation.x = -knick * beuge; o.quaternion.setFromUnitVectors(R.set(0, -l1 - l2 * Math.cos(beuge), knick * l2 * Math.sin(beuge)).normalize(), V.normalize());
}
export function fahrrad() {
  const w = gruppe(), raeder = [], rad = (o, z) => { const g = gruppe(o, 0, .35, z); netz(new THREE.TorusGeometry(.33, .022, 8, 32), GUMMI, 0, 0, 0, g).rotation.y = Math.PI / 2; for (let i = 0; i < 7; i++) { const a = i * Math.PI / 7; stab(g, [0, Math.cos(a) * .32, Math.sin(a) * .32], [0, -Math.cos(a) * .32, -Math.sin(a) * .32], .003, CHROM); } raeder.push(g); };
  rad(w, -.52); const l = gruppe(w, 0, 0, .55); rad(l, 0);
  const T = [0, .3, -.05], S = [0, .82, -.22], K = [0, .84, .4], H = [0, .35, -.52];
  for (const [a, b] of [[T, S], [S, K], [T, K], [T, H], [S, H]]) stab(w, a, b, .019, RAHMEN);
  stab(l, [0, .35, 0], [0, 1.07, -.17], .018, RAHMEN); stab(l, [-.24, 1.07, -.17], [.24, 1.07, -.17], .013, CHROM);
  const punkt = (o, x, y, z) => { const q = new THREE.Object3D(); q.position.set(x, y, z); o.add(q); return q; }, griffe = [-1, 1].map((q) => { stab(l, [q * .24, 1.07, -.17], [q * .27, 1.07, -.31], .019, GUMMI); return punkt(l, q * .265, 1.085, -.26); });
  stab(w, S, [0, .91, -.24], .014, CHROM); const sattel = netz(new THREE.CapsuleGeometry(.05, .16, 4, 8), GUMMI, 0, .92, -.25, w); sattel.rotation.x = Math.PI / 2; sattel.scale.set(1.5, 1, .6);
  const k = gruppe(w, 0, .3, -.05), pedale = [-1, 1].map((q) => { stab(k, [q * .07, 0, 0], [q * .07, q * .16, 0], .012, CHROM); netz(new THREE.BoxGeometry(.09, .02, .08), GUMMI, q * .12, q * .16, 0, k); return punkt(k, q * .11, q * .16, 0); });
  let p = 0;
  return { o: w, lenker: l, griffe, pedale, rollen(dt, v, tritt) { raeder.forEach((r) => { r.rotation.x += v * dt / .35; }); if (tritt) p += dt * (3 + Math.abs(v) * .7); k.rotation.x = p; return p; } };
}
export const SCHEINWERFER = M('#fff6d8', { emissive: '#bfae78' }), RUECKLICHT = M('#a8120f', { emissive: '#5a0705' });
export function auto() {
  const w = gruppe(), a = gruppe(w); const profil = (p, b, m, y, bev = .06) => { const s = new THREE.Shape(); p.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z))); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: b - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3 }); g.translate(0, 0, -(b / 2 - bev)); g.rotateY(-Math.PI / 2); return netz(g, m, 0, y, 0, a); };
  profil([[-1.95, .32], [1.95, .32], [2.02, .62], [1.85, .82], [.95, .95], [-1.9, .98], [-2.02, .7]], 1.74, LACK, 0);
  profil([[.98, .93], [.28, 1.4], [-1.25, 1.42], [-1.88, .95]], 1.5, GLAS, 0, .09); profil([[.18, 1.44], [-1.2, 1.46], [-1.22, 1.5], [.1, 1.5]], 1.36, LACK, 0, .04);
  for (const s of [-1, 1]) { stab(a, [s * .74, .95, 1], [s * .7, 1.46, .22], .035, LACK); stab(a, [s * .74, .95, -1.86], [s * .7, 1.46, -1.22], .05, LACK); stab(a, [s * .8, .95, -.4], [s * .74, 1.46, -.45], .035, LACK);
    netz(new THREE.SphereGeometry(.14, 12, 8), SCHEINWERFER, s * .62, .68, 1.97, a).scale.set(1.3, .8, .4); netz(new THREE.BoxGeometry(.32, .14, .06), RUECKLICHT, s * .66, .78, -2.05, a); netz(new THREE.BoxGeometry(.16, .12, .1), LACK, s * .98, 1, .72, a); }
  netz(new THREE.BoxGeometry(1.5, .12, .08), GUMMI, 0, .42, 2.05, a);
  const l = document.createElement('canvas'); l.width = 520; l.height = 112; const g = l.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 520, 112); g.fillStyle = '#1a4aa8'; g.fillRect(0, 0, 52, 112); g.fillStyle = '#fff'; g.font = '700 34px Arial'; g.textAlign = 'center'; g.fillText('D', 26, 98); g.fillStyle = '#111'; g.font = '700 88px Bahnschrift, Arial'; g.fillText('ME·RA 40', 286, 88, 440);
  const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; const s = M('#fff', { map: t }), v = netz(new THREE.PlaneGeometry(.52, .112), s, 0, .55, 2.1, a), hi = netz(new THREE.PlaneGeometry(.52, .112), s, 0, .55, -2.1, a); hi.rotation.y = Math.PI; v.position.z = 2.12;
  const raeder = [[-.8, 1.24], [.8, 1.24], [-.8, -1.24], [.8, -1.24]].map(([x, z]) => { const o = gruppe(w, x, .34, z), r = gruppe(o); netz(new THREE.CylinderGeometry(.34, .34, .22, 24), GUMMI, 0, 0, 0, r).rotation.z = Math.PI / 2; netz(new THREE.CylinderGeometry(.2, .2, .235, 10), CHROM, 0, 0, 0, r).rotation.z = Math.PI / 2; for (let i = 0; i < 5; i++) { const b = netz(new THREE.BoxGeometry(.245, .13, .035), GUMMI, 0, Math.cos(i * 1.2566) * .115, Math.sin(i * 1.2566) * .115, r); b.rotation.x = i * 1.2566; } return { o, r }; });
  return { o: w, karosse: a, rollen(dt, v, lenk) { raeder.forEach(({ o, r }, i) => { r.rotation.x += v * dt / .34; if (i < 2) o.rotation.y = lenk; }); } };
}
