// Sammelt Dreiecke mit Farbe (und wahlweise uv) und macht daraus eine Geometrie.
import * as THREE from 'three';
const c = new THREE.Color();
export const farbe = (f) => { c.set(f); return [c.r, c.g, c.b]; };

export class Bau {
  constructor(mitUv = false) { this.p = []; this.n = []; this.f = []; this.u = mitUv ? [] : null; }
  dreieck(a, b, d, f, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1;
    x /= l; y /= l; z /= l;
    for (const q of [a, b, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(x, y, z); this.f.push(f[0], f[1], f[2]); }
    if (this.u) this.u.push(...uv);
  }
  viereck(a, b, d, e, f, uv) { // a b unten, d über b, e über a
    this.dreieck(a, b, d, f, uv && [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3]]);
    this.dreieck(a, d, e, f, uv && [uv[0], uv[1], uv[2], uv[3], uv[0], uv[3]]);
  }
  kasten(x, y, z, bx, by, bz, w, f) { // y = Unterkante, w = Drehung um die Hochachse
    const s = Math.sin(w), k = Math.cos(w), q = (a, h, b) => [x + a * k * bx / 2 + b * s * bz / 2, y + h * by, z - a * s * bx / 2 + b * k * bz / 2];
    const A = q(-1, 0, 1), B = q(1, 0, 1), C = q(1, 0, -1), D = q(-1, 0, -1), E = q(-1, 1, 1), F = q(1, 1, 1), G = q(1, 1, -1), H = q(-1, 1, -1);
    this.viereck(A, B, F, E, f); this.viereck(B, C, G, F, f); this.viereck(C, D, H, G, f); this.viereck(D, A, E, H, f); this.viereck(E, F, G, H, f);
  }
  strecke(a, b, d, f) { // Kasten zwischen zwei Punkten, d = Dicke; y = Mitte
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * d / 2, nz = dx / l * d / 2, h = d / 2;
    const q = (p, s, o) => [p[0] + nx * s, p[1] + h * o, p[2] + nz * s];
    this.viereck(q(a, 1, -1), q(b, 1, -1), q(b, 1, 1), q(a, 1, 1), f); this.viereck(q(b, -1, -1), q(a, -1, -1), q(a, -1, 1), q(b, -1, 1), f);
    this.viereck(q(a, 1, 1), q(b, 1, 1), q(b, -1, 1), q(a, -1, 1), f);
  }
  geometrie() {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry(), b = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', b(this.p, 3)); g.setAttribute('normal', b(this.n, 3)); g.setAttribute('color', b(this.f, 3));
    if (this.u) g.setAttribute('uv', b(this.u, 2));
    this.p = this.n = this.f = this.u = null;
    return g;
  }
}
