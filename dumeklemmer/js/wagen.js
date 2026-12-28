// Modelle für geparkte Autos und Verkehr: viele Stück in wenigen Zeichenaufrufen. Fenster, Fugen, Griffe und Leuchten zeichnet der Shader auf die Karosserie.
import * as THREE from 'three';

const F = (f) => new THREE.Color(f);
/** Lackfarben, Reihenfolge wie FARBEN in tools/verkehr.py: Schwarz, Grau, Weiß, Silber, Blau, Dunkelgrau, Rot, Grün, Gelb, Braun */
export const LACK = ['#17181b', '#6d7277', '#e4e5e3', '#a9adb0', '#1f3a6b', '#3a3d42', '#8f1d1c', '#2e4a38', '#c79a1e', '#5a4436'].map(F);
/** Länge, Breite, Höhe, Gürtellinie, Haubenhöhe, Heckhöhe; Scheiben unten vorn, oben vorn, oben hinten, unten hinten (ab Mitte) */
export const TYPEN = [
  { L: 3.7, B: 1.66, H: 1.5, G: .93, V: .8, E: .92, z: [.92, .3, -1.35, -1.72], rad: 2.42 }, { L: 4.3, B: 1.8, H: 1.46, G: .92, V: .78, E: .93, z: [.95, .2, -1.35, -1.9], rad: 2.62 }, { L: 4.7, B: 1.82, H: 1.47, G: .93, V: .78, E: .95, z: [1.1, .35, -1.95, -2.24], rad: 2.75, reling: 1, maul: 1 },
  { L: 4.5, B: 1.86, H: 1.68, G: 1.08, V: .98, E: 1.08, z: [1.02, .4, -1.65, -2.1], rad: 2.68, r: .36, kunst: 1, maul: 1, reling: 1, speichen: 6 }, { L: 5.2, B: 1.98, H: 2.25, G: 1.15, V: 1.02, E: 2.2, z: [1.95, 1.25, -2.5, -2.55], rad: 3.1, kasten: 1, r: .34 }, { L: 4.75, B: 1.84, H: 1.43, G: .92, V: .77, E: 1, z: [.95, .15, -1.05, -1.75], rad: 2.85, speichen: 8, maul: 1 },
];
/** teil: [Art, Drehpunkt y, z]; Art 0 fest, 1 Lack, 2 Scheinwerfer, 3 Rücklicht, 4 Glas, 5 Rad */
class Blech {
  constructor() { this.p = []; this.f = []; this.t = []; this.i = []; }
  v(x, y, z, f, t) { this.p.push(x, y, z); this.f.push(f.r, f.g, f.b); this.t.push(...t); return this.p.length / 3 - 1; }
  eck(a, b, c, d, f, t) { const k = [a, b, c, d].map((q) => this.v(...q, f, t)); this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  quader(x, y, z, bx, by, bz, f, t) { const X = bx / 2, Y = by / 2, Z = bz / 2, P = (a, b, c) => [x + a * X, y + b * Y, z + c * Z]; for (const [a, b, c, d] of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]]) this.eck(P(...a), P(...b), P(...c), P(...d), f, t); }
  form() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.f, 3)); g.setAttribute('teil', new THREE.Float32BufferAttribute(this.t, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
const linie = (l) => (z) => { let i = 0; while (i < l.length - 2 && z < l[i + 1][0]) i++; const [a, b] = [l[i], l[i + 1]], t = Math.min(1, Math.max(0, (a[0] - z) / (a[0] - b[0]))); return a[1] + (b[1] - a[1]) * t; }, weich = (f, r) => (z) => (f(z - r) + 2 * f(z - r / 2) + 2 * f(z) + 2 * f(z + r / 2) + f(z + r)) / 8;
function wagen(T, fein) {
  const b = new Blech(), { L, B, H, G, V, E, z: [zA, zC, zD, zE], kasten } = T, w = B / 2, A = L / 2, R = T.r ?? .315, WEISS = F('#ffffff'), LA = [1, 0, 0], FE = [0, 0, 0], M = [6, 0, 0], mix = (p, q, t) => p + (q - p) * t;
  // Umriss von der Seite, von oben und der Unterboden, jeweils weich gerundet
  const oben = weich(linie([[A, V - .26], [A - .03, V - .12], [A - .2, V], [zA + .06, G + .015], [zC, H - .035], [(zC + zD) / 2, H], [zD, H - .03], [zE, E], [-A + .13, E - .015], [-A + .03, E - .13], [-A, E - .3]]), .1), breit = weich(linie([[A, .7], [A - .07, .85], [A - .3, .95], [A - .85, 1], [-A + .75, 1], [-A + .25, .955], [-A + .06, .88], [-A, .78]]), .08), unten = weich(linie([[A, .34], [A - .12, .21], [A - .5, .19], [-A + .5, .19], [-A + .12, .25], [-A, .4]]), .08);
  const ring = (z) => {
    const W = w * breit(z), y = oben(z), u = unten(z), s = Math.min(G, y - .015), d = y - s, wo = (h) => W * (.94 - (kasten ? .1 : .23) * Math.max(0, (h - G) / (H - G))), k = Math.min(1, Math.max(0, (d - .05) / .22)), t = k * k * (3 - 2 * k), m = (u + s) / 2;
    const flach = [[W * .9, s + d * .3], [W * .82, s + d * .55], [W * .7, s + d * .72], [W * .56, s + d * .85], [W * .3, y - .003], [0, y]], hoch = [[wo(s) - .005, s + .02], [wo(s + d * .5), s + d * .5], [wo(y - .085), y - .085], [wo(y) - .045, y - .02], [wo(y) * .55, y + .012], [0, y + .02]];
    const unterm = [[0, u], [W * .74, u], [W * .94, u + .045], [W * .995, u + .17], [W, m + .03], [W * .985, s - .1], [W * .955, s - .02]], alle = [...unterm, ...flach.map((p, i) => [mix(p[0], hoch[i][0], t), mix(p[1], hoch[i][1], t)])]; return fein ? alle : [1, 3, 5, 7, 9, 10, 12].map((i) => alle[i]);
  };
  const st = []; if (fein) { for (const d of [0, .03, .07, .13, .2, .3]) st.push(A - d); const n = 25; for (let i = 1; i < n; i++) st.push(A - .3 - (L - .6) * i / n); for (const d of [.3, .2, .13, .07, .03, 0]) st.push(-A + d); } else st.push(A, A - .1, A - .35, zA + .1, (zA + zC) / 2, zC, 0, zD, (zD + zE) / 2, Math.max(zE, -A + .2), -A + .08, -A);
  let alt = null; st.forEach((z, q) => { const r = ring(z), k = [...r, ...[...r].reverse().filter(([x]) => x > .001).map(([x, y]) => [-x, y])].map(([x, y]) => b.v(x, y, z, WEISS, LA)); if (alt) for (let j = 0; j < k.length; j++) { const n = (j + 1) % k.length; b.i.push(alt[j], k[j], k[n], alt[j], k[n], alt[n]); } if (!q || q === st.length - 1) for (let j = 1; j < k.length - 1; j++) q ? b.i.push(k[0], k[j + 1], k[j]) : b.i.push(k[0], k[j], k[j + 1]); alt = k; });
  // Räder: außen in der Karosserie versenkt, dahinter dunkel
  const n = fein ? 22 : 8, dreck = F('#070708'), GUMMI = F('#151517'), FELGE = F('#a4a8ac'); b.quader(0, .5, 0, B - .52, .5, L * .8, dreck, FE); for (const z of [T.rad / 2 + .06, -T.rad / 2 + .06]) for (const e of [1, -1]) {
    const x = e * (w - .035), t = [5, R, z], P = (X, r, a) => [X, R + Math.sin(a) * r, z + Math.cos(a) * r], band = (x0, r0, x1, r1, f, t_ = t) => { const v = []; for (let i = 0; i <= n; i++) { const a = 6.2832 * i / n; v.push([b.v(...P(x0, r0, a), f, t_), b.v(...P(x1, r1, a), f, t_)]); } for (let i = 0; i < n; i++) e > 0 ? b.i.push(v[i][0], v[i][1], v[i + 1][1], v[i][0], v[i + 1][1], v[i + 1][0]) : b.i.push(v[i][0], v[i + 1][1], v[i][1], v[i][0], v[i + 1][0], v[i + 1][1]); };
    if (!fein) { band(x - e * .12, R * .97, x, R, GUMMI); band(x, R, x, R * .66, GUMMI); band(x, R * .66, x - e * .02, .001, FELGE); continue; }
    band(x - e * .19, R * .97, x - e * .02, R, GUMMI); band(x - e * .02, R, x, R * .93, GUMMI); band(x, R * .93, x - e * .004, R * .7, GUMMI); band(x - e * .004, R * .7, x - e * .012, R * .64, FELGE); band(x - e * .012, R * .64, x - e * .07, R * .6, fein ? F('#3c3f42') : FELGE); band(x - e * .07, R * .6, x - e * .07, .001, fein ? dreck : FELGE);
    if (fein) { const m = T.speichen ?? 5; for (let i = 0; i < m; i++) for (const o of [-.13, .13]) { const a = i * 6.2832 / m + o, c = P(x - e * .02, R * .13, a - o), g = P(x - e * .012, R * .66, a), h = .03, s = [Math.cos(a) * h, -Math.sin(a) * h], k = [[c[0], c[1] + s[0], c[2] + s[1]], [c[0], c[1] - s[0], c[2] - s[1]], [g[0], g[1] - s[0], g[2] - s[1]], [g[0], g[1] + s[0], g[2] + s[1]]]; b.eck(...k, FELGE, t); } band(x - e * .012, R * .2, x - e * .008, .001, F('#83878b')); }
  }
  if (fein) { for (const e of [1, -1]) { b.quader(e * (w + .075), G + .1, zA - .36, .19, .125, .075, WEISS, M); b.quader(e * (w + .08), G + .1, zA - .4, .15, .095, .012, F('#5d6a72'), FE); b.quader(e * (w - .03), G + .06, zA - .36, .1, .03, .05, F('#111111'), FE); } b.quader(0, .4, A - .004, .52, .115, .02, F('#eeeee8'), FE); b.quader(0, kasten ? .6 : Math.min(.62, E - .42), -A + .004, .52, .115, .02, F('#eeeee8'), FE); if (T.reling) for (const e of [1, -1]) b.quader(e * w * .68, H + .035, (zC + zD) / 2, .03, .03, (zC - zD) * .85, F('#8d9195'), FE); }
  return b.form();
}
const VOR = 'attribute vec3 teil;attribute vec4 zust;varying float vArt;varying vec2 vLicht;varying vec3 vO,vOn;\n';
/** Zeichnung der Karosserie: o = Ort am Wagen, n = Richtung der Fläche. Ergebnis: farbe, glas 0..1, leuchte (vorn, hinten) */
const MALEN = `varying float vArt;varying vec2 vLicht;varying vec3 vO,vOn;uniform vec4 mass,mass2,zz;uniform vec3 zusatz;float gGlas=0.;vec2 gLeucht=vec2(0.);
float kante(float d){float w=fwidth(d)+.0005;return smoothstep(-w*.6,w*.6,d);}
float strich(float d,float b){float w=fwidth(d)+.0005;return (1.-smoothstep(b,b+w*1.2,abs(d)))*min(1.,b*2.5/w);}
void malen(inout vec3 c){float w=mass.x*.5,A=mass.y*.5,H=mass.z,G=mass.w,V=mass2.x,E=mass2.y,rs=mass2.z,R=mass2.w,ka=zusatz.x,x=abs(vO.x),y=vO.y,z=vO.z;vec3 n=normalize(vOn);float seite=smoothstep(.5,.62,abs(n.x)),T=clamp((y-G)/(H-G),0.,1.),zv=mix(zz.x,zz.y,T),zh=mix(zz.w,zz.z,T),zb=mix(zz.y,zz.z,.47)+.05,wo=w*(.94-(ka>.5?.1:.23)*T);
  vec2 r1=vec2(z-rs*.5-.06,y-R),r2=vec2(z+rs*.5-.06,y-R);float bogen=min(length(r1),length(r2));if(x>w-.27&&bogen<R+.05)discard;
  vec3 dunkel=vec3(.012,.012,.014),glas=vec3(.012,.018,.022);float fuge=0.;
  // Kunststoff unten und an den Radläufen
  float kunst=max(1.-kante(y-(zusatz.y>.5?.36:.25)),zusatz.y>.5?1.-kante(bogen-R-.105):0.);c=mix(c,vec3(.022),kunst*.94);fuge=max(fuge,strich(bogen-R-.062,.006)*.5);
  // Seite: Türen, Griffe, Fenster mit dunklem Rahmen
  float vorn=rs*.5-.42,hint=-rs*.5+.5+max(0.,(y-R)*.3);float hoehe=step(.3,y)*step(y,G+.02);fuge=max(fuge,seite*hoehe*max(strich(z-vorn,.004),max(strich(z-zb,.004),ka>.5?0.:strich(z-hint,.004))));fuge=max(fuge,seite*step(hint,z)*step(z,vorn)*strich(y-.3,.004));
  float sicke=seite*strich(y-(G-.2+z*.012),.02)*step(-A+.3,z)*step(z,A-.5);c*=1.-.1*sicke;
  vec2 g1=abs(vec2(z-zb-.15,y-G+.115)),g2=abs(vec2(z-hint-.2,y-G+.115));float griff=min(max(g1.x-.085,g1.y-.0135),ka>.5?1.:max(g2.x-.085,g2.y-.0135));c=mix(c,c*.45+.03,seite*(1.-kante(griff)));c=mix(c,dunkel,seite*(1.-kante(griff+.008))*.0);
  float sf=min(min(y-G-.035,H-.115-y),min((zv-.2-z)*.62,(z-(ka>.5?zb:zh+.17))*.8));float steg=ka>.5?1.:max(kante(abs(z-zb)-.032),0.);float fs=seite*kante(sf)*step(G,y);
  c=mix(c,dunkel,seite*kante(sf+.02)*step(G-.03,y));gGlas=fs*steg;
  // Front- und Heckscheibe
  float mitte=mix(zz.y,zz.z,.5),ff=min(min(y-G-.045,H-.075-y),(wo-.085-x)*.8);float fr=(1.-seite)*step(mitte,z)*step(G,y);c=mix(c,dunkel,fr*kante(ff+.022));gGlas=max(gGlas,fr*kante(ff));
  float fh=ka>.5?min(.24-abs(y-1.62),min(x-.05,w*.76-x)):min(min(y-max(E,G)-.06,H-.1-y),(wo-.12-x)*.8);float hh=(1.-seite)*step(z,mitte)*step(ka>.5?1.:max(E,G),y)*(ka>.5?step(z,-A+.3):1.);c=mix(c,dunkel,hh*kante(fh+.02));gGlas=max(gGlas,hh*kante(fh));
  // Haube, Heckklappe, Stoßfänger
  float bug=step(A-.55,z),heck=step(z,-A+.45);fuge=max(fuge,(1.-seite)*step(zz.x,z)*step(z,A-.16)*step(V-.06,y)*strich(x-w*.8,.004));fuge=max(fuge,bug*step(.3,-abs(y-V+.3)+.6)*strich(y-(V-.27),.004)*step(w*.45,x));
  fuge=max(fuge,heck*(1.-seite)*step(.5,y)*step(y,ka>.5?H-.12:max(E,G)+.02)*strich(x-w*.71,.004));if(ka>.5)fuge=max(fuge,heck*(1.-seite)*step(.5,y)*strich(vO.x,.004));fuge=max(fuge,heck*strich(y-.52,.004)*step(x,w*.98));
  // Grill
  float grill=bug*step(.35,n.z)*(1.-kante(max(x-w*.56,abs(y-.4)-.085)));c=mix(c,dunkel+.03*step(.5,fract(y*36.)),grill);float mund=bug*step(.2,n.z)*(1.-kante(max(x-w*(.36+zusatz.z*.1),abs(y-(V-.165))-.034-zusatz.z*.03)));c=mix(c,dunkel+.035*step(.5,fract(y*52.)),mund);
  // Scheinwerfer: schräger Umriss, zwei helle Linsen
  float lx=(x-w*.7)/(w*.25),ly=(y-(V-.155+(x-w*.6)*.16))/(.068+.012*lx),lm=bug*step(A-.5,z)*(1.-kante(max(abs(lx)-1.,abs(ly)-1.)));vec2 li=vec2(lx*w*.25,ly*.068);float linse=min(length(li-vec2(.075,0.)),length(li+vec2(.05,0.)));c=mix(c,vec3(.16,.18,.2),lm);c=mix(c,vec3(.75,.8,.85),lm*(1.-kante(linse-.042)));gLeucht.x=lm*(.35+1.2*(1.-smoothstep(.02,.07,linse)));
  // Rückleuchten
  float ry=ka>.5?.98:E-.2,rh=ka>.5?.2:.075,rx=ka>.5?w*.86:w*.62;float rm=heck*step(z,-A+.36)*(1.-kante(max(rx-x,abs(y-ry-(x-w*.7)*.1)-rh)));c=mix(c,mix(vec3(.3,.012,.01),vec3(.5,.42,.4),1.-kante(abs(y-ry+rh*.45)-rh*.2)),rm);gLeucht.y=rm;
  c=mix(c,dunkel,clamp(fuge,0.,1.)*.8*(1.-gGlas));c=mix(c,glas,gGlas);}
`;
/** Stoff für eine Bauform: Lack je Exemplar, Räder drehen sich, Lichter leuchten; Glas und Lack spiegeln den Himmel */
function autoStoff(T) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), U = { mass: new THREE.Vector4(T.B, T.L, T.H, T.G), mass2: new THREE.Vector4(T.V, T.E, T.rad, T.r ?? .315), zz: new THREE.Vector4(...T.z), zusatz: new THREE.Vector3(T.kasten ?? 0, T.kunst ?? 0, T.maul ?? 0) }; m.customProgramCacheKey = () => 'wagen'; m.onBeforeCompile = (s) => {
    THREE.Material.prototype.onBeforeCompile.call(m, s); for (const k in U) s.uniforms[k] = { value: U[k] };
    s.vertexShader = VOR + s.vertexShader.replace('#include <color_vertex>', 'vColor=vec4(1.);vColor.rgb=color;if(teil.x>.5&&teil.x<1.5||teil.x>5.5)vColor.rgb*=instanceColor;vArt=teil.x;vLicht=zust.xy;vO=position;vOn=normal;').replace('#include <begin_vertex>', 'vec3 transformed=position;if(teil.x>4.5&&teil.x<5.5&&zust.z!=0.){vec2 q=transformed.yz-teil.yz;float c=cos(zust.z),d=sin(zust.z);transformed.yz=teil.yz+vec2(c*q.x-d*q.y,d*q.x+c*q.y);}');
    s.fragmentShader = MALEN + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nbool lack=vArt>.5&&vArt<1.5;if(lack)malen(diffuseColor.rgb);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.95,.82)*vLicht.x*gLeucht.x*1.6+vec3(.95,.03,.015)*gLeucht.y*(vLicht.x*.45+vLicht.y*1.3);')
      .replace('#include <opaque_fragment>', 'if(lack||vArt>5.5){vec3 b=normalize(vViewPosition),nn=normal*sign(dot(b,normal)+1e-5);float k=pow(1.-abs(dot(b,nn)),3.);vec3 r=(vec4(reflect(-b,nn),0.)*viewMatrix).xyz;outgoingLight+=dunstFarbe*smoothstep(-.05,.45,r.y)*mix(.06+.4*k,.1+.6*k,gGlas);}\n#include <opaque_fragment>'); }; return m;
}
/** Schar gleicher Dinge mit Zusatzwerten je Exemplar */
export class Reihe {
  constructor(szene, form, stoff, n, felder, schatten, tiefe) { this.felder = felder; for (const [k, g] of Object.entries(felder)) form.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * g), g).setUsage(THREE.DynamicDrawUsage)); const m = this.netz = new THREE.InstancedMesh(form, stoff, n); m.setColorAt(0, new THREE.Color()); m.castShadow = schatten; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; if (tiefe) m.customDepthMaterial = tiefe; this.n = 0; this.platz = n; szene.add(m); }
  leer() { this.n = 0; }
  setze(M, farbe, werte) { if (this.n >= this.platz) return; const i = this.n++; this.netz.setMatrixAt(i, M); this.netz.setColorAt(i, farbe); for (const k in werte) this.netz.geometry.attributes[k].array.set(werte[k], i * this.felder[k]); }
  fertig() { const m = this.netz; m.count = this.n; m.visible = this.n > 0; if (!this.n) return; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; for (const k in this.felder) m.geometry.attributes[k].needsUpdate = true; }
}
export function autoReihen(szene, nah, fern) { return TYPEN.map((T) => { const s = autoStoff(T); return [new Reihe(szene, wagen(T, true), s, nah, { zust: 4 }, true), new Reihe(szene, wagen(T, false), s, fern, { zust: 4 }, false)]; }); }
