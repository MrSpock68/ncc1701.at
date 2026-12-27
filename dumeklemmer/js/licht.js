// Tageszeit und künstliches Licht: Sonne, Mond, Himmel, Laternen, Fenster, Scheinwerfer.
import * as THREE from 'three';
import { LAGEN } from './wetter.js';

/** Gemeinsame Werte für alle Materialien */
export const LICHT = { nacht: { value: 0 }, wach: { value: 0 }, lichtZeit: { value: 0 }, lampenBild: { value: null }, lampenMitte: { value: new THREE.Vector4(0, 0, 1, 0) }, scheinOrt: { value: new THREE.Vector3() }, scheinDir: { value: new THREE.Vector3(0, 0, 1) }, scheinAn: { value: 0 }, nass: { value: 0 }, schnee: { value: 0 }, dunstFarbe: { value: new THREE.Color() }, glutFarbe: { value: new THREE.Color(0) }, glutOrt: { value: new THREE.Vector2(1, 0) }, nebel: { value: new THREE.Vector3(0, 0, 14) }, streif: { value: new THREE.Color('#fff') } };
export const einsetzen = (s) => Object.assign(s.uniforms, LICHT);
THREE.Material.prototype.onBeforeCompile = function (s) { if (s.fragmentShader.includes('lights_pars_begin')) einsetzen(s); };

// Jedes beleuchtete Material liest zusätzlich die Lichtkarte der Laternen und den Scheinwerferkegel
THREE.ShaderChunk.lights_pars_begin += `
#define LICHTER
uniform vec3 glutFarbe,nebel;uniform vec2 glutOrt;
float raeum=1.;uniform float nacht,scheinAn,nass,schnee;uniform vec3 dunstFarbe;uniform sampler2D lampenBild;uniform vec4 lampenMitte;uniform vec3 scheinOrt,scheinDir;
vec3 kunstlicht(vec3 w,vec3 n){
  vec3 l=vec3(0.);vec2 u=(w.xz-lampenMitte.xy)/lampenMitte.z+.5;vec2 r=abs(u-.5);float rand=1.-smoothstep(.4,.49,max(r.x,r.y));
  if(rand>0.){vec4 t=texture2D(lampenBild,u);if(t.r>.002){float dy=w.y-lampenMitte.w-t.g/t.r;l+=vec3(1.,.72,.42)*min(t.r,1.6)*2.*rand*smoothstep(8.5,3.,dy)*smoothstep(-4.,-1.,dy)*mix(.5,1.,max(n.y,0.));}}
  if(scheinAn>0.){vec3 v=w-scheinOrt;float d=length(v);v/=max(d,.01);float k=smoothstep(.8,.97,dot(normalize(vec3(v.x,v.y*1.8,v.z)),scheinDir))*smoothstep(62.,12.,d)/(1.+d*d*.0016);l+=vec3(1.,.93,.78)*k*scheinAn*mix(.35,1.,smoothstep(0.,.35,dot(n,-v)));}
  return l*nacht;
}`;
// Nasses wird dunkler und spiegelt flach den Himmel, Schnee legt sich auf alles, was nach oben zeigt
for (const n of ['lights_lambert_fragment', 'lights_phong_fragment']) THREE.ShaderChunk[n] = `
float oben=0.;if(nass+schnee>.01){oben=smoothstep(.5,.9,(vec4(normal,0.)*viewMatrix).y);diffuseColor.rgb*=1.-.34*nass*oben;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.87,.92),schnee*raeum*oben*.88);}
` + THREE.ShaderChunk[n];
THREE.ShaderChunk.lights_fragment_end += `
if(nass>.01)reflectedLight.directDiffuse+=dunstFarbe*pow(1.-max(dot(normalize(vViewPosition),geometryNormal),0.),4.)*nass*oben*.42;
if(nacht>.01){vec3 wOrt=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;reflectedLight.directDiffuse+=kunstlicht(wOrt,(vec4(geometryNormal,0.)*viewMatrix).xyz)*diffuseColor.rgb*(1.+nass*oben*.9);}`;

// Dunst glüht dort, wo die Sonne steht, und morgens liegt Nebel in den Senken
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);vec3 fogF=fogColor;
#ifdef LICHTER
vec3 fv=-(vec4(vViewPosition,0.)*viewMatrix).xyz;fogF+=glutFarbe*pow(.5+.5*dot(normalize(fv.xz+1e-4),glutOrt),4.);
if(nebel.x>.001)fogFactor=max(fogFactor,nebel.x*(1.-exp(-max(vFogDepth-12.,0.)*.009))*smoothstep(nebel.y+nebel.z,nebel.y,cameraPosition.y+fv.y));
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogF,fogFactor);
#endif`;

const F = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** Stimmungen nach Sonnenhöhe in Grad: Sonne (Farbe, Stärke), Umgebung (oben, unten, Stärke), Dunst, Himmel oben, Wolken im Schatten, Glut am Horizont, Gegendämmerung, Sterne, Kunstlicht, Anteil heller Fenster, Belichtung */
const STUFEN = [
  [24, { sonne: F('#fff0d2'), s: [2.5], oben: F('#cfe3f5'), unten: F('#9a9a7c'), u: [2.1], dunst: F('#c3d3dc'), himmel: [.13, .32, .66], wolke: [.95, .96, .97], glut: [0], venus: [0], sterne: [0], nacht: [0], wach: [0], licht: [1.05] }],
  [10, { sonne: F('#ffe2b2'), s: [2.5], oben: F('#cbdbef'), unten: F('#9b9578'), u: [2], dunst: F('#c6d0d5'), himmel: [.13, .31, .64], wolke: [.94, .93, .91], glut: [.08], venus: [0], sterne: [0], nacht: [0], wach: [0], licht: [1.05] }],
  [4, { sonne: F('#ffbd76'), s: [2.4], oben: F('#b9c3dc'), unten: F('#98846c'), u: [1.85], dunst: F('#c7b8ab'), himmel: [.12, .26, .55], wolke: [.84, .74, .68], glut: [.45], venus: [.1], sterne: [0], nacht: [0], wach: [.08], licht: [1.06] }],
  [.8, { sonne: F('#ff8c4a'), s: [1.9], oben: F('#a9abcc'), unten: F('#8a7068'), u: [1.7], dunst: F('#a79aa0'), himmel: [.09, .2, .46], wolke: [.55, .47, .54], glut: [.9], venus: [.55], sterne: [0], nacht: [.15], wach: [.32], licht: [1.08] }],
  [-1.5, { sonne: F('#ff8270'), s: [.75], oben: F('#9c9fca'), unten: F('#6f6068'), u: [1.9], dunst: F('#7f7f9c'), himmel: [.06, .15, .39], wolke: [.33, .3, .42], glut: [1.1], venus: [1], sterne: [0], nacht: [.55], wach: [.5], licht: [1.1] }],
  [-4, { sonne: F('#c06a80'), s: [.35], oben: F('#7480b4'), unten: F('#5a5a68'), u: [2.5], dunst: F('#575878'), himmel: [.035, .08, .24], wolke: [.14, .145, .24], glut: [.75], venus: [.45], sterne: [.08], nacht: [.85], wach: [.6], licht: [1.12] }],
  [-7.5, { sonne: F('#7080b0'), s: [.2], oben: F('#5f70a8'), unten: F('#4a5064'), u: [2.1], dunst: F('#2b3558'), himmel: [.015, .037, .135], wolke: [.07, .08, .16], glut: [.32], venus: [.08], sterne: [.45], nacht: [1], wach: [.6], licht: [1.12] }],
];
const NACHT_ = { dir: [.42, .74, -.5], sonne: F('#b4c4f0'), s: [.75], oben: F('#6b7794'), unten: F('#444852'), u: [1.3], dunst: F('#141c30'), himmel: [.008, .014, .045], wolke: [.1, .12, .19], glut: [.012], venus: [0], sterne: [1], nacht: [1], wach: [.34], licht: [1.12] };
/** Farben der Dämmerung: [Glut am Horizont, Wolken und höhere Schichten]. Morgens klarer und goldener, abends satter; dazu der Ton der Jahreszeit */
const ROT = { abend: [F('#ff6a1c'), F('#e8587c')], morgen: [F('#ff9c48'), F('#f58ea2')], winter: [F('#ff7f4c'), F('#c878b8')], fruehling: [F('#ffb068'), F('#f6a6ae')], sommer: [F('#ff8012'), F('#f0765a')], herbst: [F('#f2480e'), F('#d23a5a')], spaet: [F('#d83018'), F('#7a4a9a')] };
/** Anteile der vier Jahreszeiten an einem Tag des Jahres, weich ineinander */
const jahreszeiten = (tag) => { const w = { winter: 15, fruehling: 115, sommer: 200, herbst: 295 }, aus = {}; let summe = 0; for (const k in w) { const d = Math.abs(((tag - w[k] + 547.5) % 365) - 182.5); summe += aus[k] = Math.max(0, 1 - d / 95) ** 1.5; } for (const k in aus) aus[k] /= summe; return aus; };
const mische = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k].map((v, i) => v + (b[k][i] - v) * t)]));

const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Sonne über Ratingen: Höhe in Grad und Himmelsrichtung im Bogenmaß (0 Nord, im Uhrzeigersinn) */
export function sonnenstand(d = new Date()) {
  const n = (d - Date.UTC(2000, 0, 1, 12)) / 864e5, R = Math.PI / 180, L = 280.46 + .9856474 * n, g = (357.528 + .9856003 * n) * R, l = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R, dek = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), st = (280.46062 + 360.98564737 * n + 6.85) * R, H = st - ra, b = 51.3 * R;
  const h = Math.asin(Math.sin(b) * Math.sin(dek) + Math.cos(b) * Math.cos(dek) * Math.cos(H)), a = Math.atan2(-Math.sin(H), Math.tan(dek) * Math.cos(b) - Math.sin(b) * Math.cos(H)); return [h / R, a];
}
const richtungAus = (h, a) => new THREE.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
/** Himmelsrichtung, in der die Sonne an einem Tag des Jahres auf der Höhe h (Grad) steht; erreicht sie die nicht, die höchste Stelle */
export function sonneBei(tag, h, morgens) {
  const R = Math.PI / 180, b = 51.3 * R, dek = -23.44 * R * Math.cos((tag + 10) / 365.25 * 2 * Math.PI), hoechst = Math.PI / 2 - b + dek, H = Math.min(h * R, hoechst - .01), c = (Math.sin(H) - Math.sin(b) * Math.sin(dek)) / (Math.cos(b) * Math.cos(dek)), w = Math.acos(Math.min(1, Math.max(-1, c))) * (morgens ? -1 : 1); return [H / R, Math.atan2(-Math.sin(w), Math.tan(dek) * Math.cos(b) - Math.sin(b) * Math.cos(w))];
}
/** Mond über Ratingen, auf etwa ein halbes Grad genau: hoehe in Grad, azimut wie bei der Sonne, anteil beleuchtet 0..1, zunehmend, dir und sonne als Richtungen */
export function mondstand(d = new Date()) {
  const n = (d - Date.UTC(2000, 0, 1, 12)) / 864e5, R = Math.PI / 180, S = (g) => Math.sin(g * R), D = 297.85 + 12.190749 * n, M = 357.529 + .98560028 * n, Q = 134.963 + 13.064993 * n, F_ = 93.272 + 13.22935 * n, e = 23.439 * R, b = 51.3 * R;
  const l = (218.316 + 13.176396 * n + 6.289 * S(Q) + 1.274 * S(2 * D - Q) + .658 * S(2 * D) + .214 * S(2 * Q) - .186 * S(M) - .114 * S(2 * F_)) * R, br = (5.128 * S(F_) + .281 * S(Q + F_) + .278 * S(Q - F_) + .173 * S(2 * D - F_)) * R;
  const dek = Math.asin(Math.sin(br) * Math.cos(e) + Math.cos(br) * Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(br) * Math.sin(e), Math.cos(l)), H = (280.46062 + 360.98564737 * n + 6.85) * R - ra;
  let h = Math.asin(Math.sin(b) * Math.sin(dek) + Math.cos(b) * Math.cos(dek) * Math.cos(H)); const a = Math.atan2(-Math.sin(H), Math.tan(dek) * Math.cos(b) - Math.sin(b) * Math.cos(H)); h -= .95 * R * Math.cos(h); // der Mond ist so nah, dass man ihn etwas tiefer sieht
  const [sh, sa] = sonnenstand(d), dir = richtungAus(h, a), sonne = richtungAus(sh * R, sa); return { hoehe: h / R, azimut: a, anteil: (1 - dir.dot(sonne)) / 2, zunehmend: Math.sin(D * R) > 0, dir, sonne };
}
export const mondname = ({ anteil: a, zunehmend: z }) => (a < .03 ? 'Neumond' : a > .97 ? 'Vollmond' : `${z ? 'zunehmender' : 'abnehmender'} ${a < .4 ? 'Sichelmond' : a < .6 ? 'Halbmond' : 'Mond'}`);
/** Sonnenauf- und -untergang dieses Tages */
export function sonnenzeiten(d = new Date()) {
  const t0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), aus = []; let vor = sonnenstand(new Date(t0))[0] > -.833; for (let m = 1; m < 1440; m++) { const jetzt = sonnenstand(new Date(t0 + m * 6e4))[0] > -.833; if (jetzt !== vor) aus.push(new Date(t0 + m * 6e4)); vor = jetzt; } return aus;
}

export class Tageszeit {
  constructor({ szene, sonne, umgebung, renderer }) {
    Object.assign(this, { szene, sonne, umgebung, renderer }); this.richtung = new THREE.Vector3(); this.echteSonne = new THREE.Vector3(0, 1, 0); this.tagImJahr = 200; this.art = 'tag'; this.kraft = 0; this.jetzt = this.ziel = this.stimmung(40, 2.6, false); this.seit = 0; this.wetter = { ...LAGEN.klar }; this.lage = this.wetter; this.blitz = 0;
    const u = this.u = { s: { value: this.echteSonne }, warm: { value: new THREE.Color() }, rosa: { value: new THREE.Color() }, sf: { value: new THREE.Color() }, venus: { value: 0 }, d: { value: new THREE.Color() }, o: { value: new THREE.Color() }, w: { value: new THREE.Color() }, glut: { value: 0 }, sterne: { value: 0 }, decke: { value: .3 }, dicht: { value: 0 }, t: { value: 0 }, mond: { value: new THREE.Vector3() }, mondSonne: { value: new THREE.Vector3() }, mondhell: { value: 0 }, mondkraft: { value: 0 }, tagl: { value: 1 } }; this.mondsicht = 0; this.kraft = 0;
    this.himmel = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 s,d,o,w,mond,mondSonne,warm,rosa,sf;uniform float venus,t,glut,sterne,decke,dicht,mondhell,mondkraft,tagl;
float z(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float z3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(z(i),z(i+vec2(1,0)),f.x),mix(z(i+vec2(0,1)),z(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 r=normalize(v);float h=max(r.y,0.);vec3 c=mix(d,o,pow(smoothstep(0.,.75,h),.62));float q=max(dot(r,s),0.),seite=.5+.5*dot(normalize(r.xz+1e-4),normalize(s.xz+1e-5));vec2 sd=normalize(s.xz+1e-5);
if(glut+venus>.004){float nah=pow(seite,2.4),g=pow(1.-seite,1.5); // unten Glut, darüber ein heller gelber Saum, gegenüber die rosa Gegendämmerung über dem Erdschatten
c=mix(c,warm*vec3(1.05,1.,.7),min(glut,1.)*pow(seite,5.)*exp(-h*6.5)*.97);c+=glut*(warm*nah*exp(-h*6.5)*.2+vec3(1.,.66,.24)*pow(seite,12.)*exp(-pow((h-.1)/.09,2.))*.3+rosa*seite*exp(-pow((h-.3)/.18,2.))*.035);
c*=1.-venus*g*.3*exp(-h*13.);c+=venus*rosa*g*exp(-pow((h-.17)/.1,2.))*.2;}
if(sterne>.01){vec3 g=r*190.,i=floor(g);float e=z3(i),f=length(fract(g)-.5);c+=sterne*step(.9965,e)*smoothstep(.34,0.,f)*smoothstep(.02,.25,h)*(.55+.45*sin(t*400.+e*900.))*1.1*vec3(.9,.95,1.);}
vec2 p=r.xz/(h+.12)*1.5+t;float b=n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08;float wa=smoothstep(.62-.62*decke,.86-.34*decke,b)*smoothstep(.03,.25,h)*mix(.85,.95,decke);
vec2 zp=mat2(.86,.5,-.5,.86)*p;zp+=(vec2(n(p*.7+5.),n(p*.7+17.))-.5)*1.5;float zi=smoothstep(.48,.84,n(zp*vec2(.8,2.1)+3.)*.55+n(zp*vec2(2.3,5.6)+9.)*.3+n(zp*vec2(5.,12.))*.15)*smoothstep(.05,.3,h)*.5;vec3 wf=w,zf=w*1.04; // Schleierwolken in Streifen
if(glut>.004){float b2=n(p+sd*.32)*.5+n(p*2.1+sd*.5)*.27+.115,seh=clamp(.42+(b-b2)*3.4,0.,1.),L=min(1.,glut*1.05)*(.22+.78*pow(seite,1.4)); // die tiefe Sonne strahlt die Wolken von unten und von der Seite an
vec3 gl=mix(warm*1.02+vec3(.04,.05,.02),rosa*1.02+.05,smoothstep(.03,.5,h));wf=mix(w,gl,L*seh);zf=mix(zf,gl*1.05+.03,min(1.,L*1.15));}
c=mix(c,zf,zi*(1.-sterne*.8));c=mix(c,wf,wa);
c+=sf*tagl*(1.-smoothstep(.55,.95,decke))*(smoothstep(.999935,.99996,q)*2.4*(1.-wa*.6)+pow(q,900.)*1.1+pow(q,70.)*.2+pow(q,12.)*.13)*smoothstep(-.12,-.01,s.y);
float m=dot(r,mond);if(mondhell>.002&&m>0.){ // Scheibe mit echter Phase, Hof und beleuchtete Wolken
vec3 e=(r-mond*m)/.0135;float rho=length(e),duenn=1.-wa*(.45+.4*n(p*3.1));
if(rho<1.1){vec3 N=e-mond*sqrt(max(0.,1.-rho*rho));float lit=smoothstep(-.06,.16,dot(N,mondSonne)),fl=.84+.16*smoothstep(.3,.65,n(e.xy*2.3+e.z*1.7+7.)*.7+n(e.yz*5.+3.)*.3);c=mix(c,vec3(1.,.985,.93)*fl,smoothstep(1.06,.94,rho)*lit*mondhell*duenn);}
c+=mondkraft*vec3(.66,.76,1.)*(pow(m,9000.)*.6+pow(m,900.)*(.26+.3*wa)+pow(m,110.)*(.08+.42*wa*b)+pow(m,9.)*.035);}
c=mix(c,d,dicht);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); this.himmel.frustumCulled = false; this.himmel.renderOrder = -3; szene.add(this.himmel); this.setze();
  }
  /** Tag im Jahr, für Sonnenlauf und Farben */
  jahr(tag) { if (tag === this.tagImJahr) return; this.tagImJahr = tag; this.berechne(); }
  /** Stimmung für Sonnenhöhe h (Grad), Himmelsrichtung a, Morgen oder Abend; nachts ist nacht das Ziel */
  stimmung(h, a, morgens, nacht) {
    let i = 0; while (i < STUFEN.length - 2 && h < STUFEN[i + 1][0]) i++; const [ho, A] = STUFEN[i], [hu, B] = STUFEN[i + 1], r = (g, m, t) => g.map((v, k) => v + (m[k] - v) * t); let z = mische(A, B, Math.min(1, Math.max(0, (ho - h) / (ho - hu)))); const j = jahreszeiten(this.tagImJahr);
    let [warm, rosa] = morgens ? ROT.morgen : ROT.abend; for (const k in j) { warm = r(warm, ROT[k][0], j[k] * .42); rosa = r(rosa, ROT[k][1], j[k] * .42); } warm = r(warm, ROT.spaet[0], (1 - glatt(-8, -1, h)) * .75); rosa = r(rosa, ROT.spaet[1], (1 - glatt(-8, -1, h)) * .6);
    z.glut = [z.glut[0] * (morgens ? .88 : 1) * (this.laune ?? 1)]; const tags = glatt(-2, 6, h); // Jahreszeit im Tageslicht: Winter kühl und blass, Herbst golden, Sommer kräftig
    z.sonne = z.sonne.map((v, k) => v * (1 + tags * (j.winter * [-.02, 0, .1][k] + j.herbst * [.03, -.03, -.17][k] + j.sommer * [.02, 0, -.05][k]))); z.himmel = z.himmel.map((v, k) => v * (1 + tags * (j.winter * [.3, .1, -.06][k] + j.sommer * [-.1, 0, .06][k] + j.herbst * [.12, .02, -.08][k]))); z.oben = z.oben.map((v, k) => v * (1 + tags * (j.winter * [-.05, 0, .05][k] + j.herbst * [.05, 0, -.06][k])));
    z.dunstig = [(morgens ? 1 : .12) * glatt(-9, -2, h) * (1 - glatt(6, 14, h)) * (j.herbst * 1 + j.winter * .45 + j.fruehling * .35 + j.sommer * .3)]; z.warm = warm; z.rosa = rosa; z.dir = [Math.sin(a), Math.max(.17, Math.tan(h * Math.PI / 180)), -Math.cos(a)]; z.ort = [Math.sin(a) * Math.cos(h * Math.PI / 180), Math.sin(h * Math.PI / 180), -Math.cos(a) * Math.cos(h * Math.PI / 180)]; if (h < STUFEN.at(-1)[0] && nacht) { const f = Math.min(1, (STUFEN.at(-1)[0] - h) / 6.5); z = mische(z, { ...nacht, warm, rosa, dunstig: [0], ort: z.ort }, f); } return z;
  }
  /** art: morgen, tag, abend, nacht oder uhr (wie draußen) */
  waehle(art, sofort) { this.art = art; this.berechne(); if (sofort) { this.jetzt = this.ziel; this.setze(); } }
  berechne() {
    this.seit = 0; const echt = this.art === 'uhr', mo = echt ? mondstand() : { dir: new THREE.Vector3(...NACHT_.dir).normalize(), sonne: new THREE.Vector3(...NACHT_.dir).normalize().negate(), anteil: 1, hoehe: 48 }; // von Hand gewählt: immer Vollmond
    this.mondsicht = glatt(-1, 3, mo.hoehe); const kraft = this.kraft = mo.anteil ** 1.7 * glatt(-1, 12, mo.hoehe); this.u?.mond.value.copy(mo.dir); this.u?.mondSonne.value.copy(mo.sonne);
    const oben = mo.hoehe > 0, NACHT = { ...NACHT_, dir: oben ? [mo.dir.x, Math.max(.17, mo.dir.y), mo.dir.z] : NACHT_.dir, s: [.1 + 1.75 * kraft], u: [1.12 + .24 * kraft] }; // ohne Mond bleibt es dunkler, aber man sieht noch etwas
    { const d = new Date(), z = Math.sin((d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) * 12.9898) * 43758.5453; this.laune = echt ? .78 + .44 * (z - Math.floor(z)) : 1.05; } // kein Abend ist wie der andere
    const wahl = { morgen: [1.1, true], abend: [-1.3, false], tag: [32, true], nacht: [-18, false] }[this.art] ?? [32, true]; let h, a, morgens; if (echt) { [h, a] = sonnenstand(); morgens = Math.sin(a) > 0; } else { [h, a] = sonneBei(this.tagImJahr, ...wahl); morgens = wahl[1]; }
    this.hoehe = h; this.ziel = this.stimmung(h, a, morgens, NACHT);
  }
  /** neue Wetterlage; blendet über */
  wetterwechsel(l, sofort) { this.lage = l; if (sofort) { this.wetter = { ...l, wind: [...l.wind] }; this.setze(); } }
  schritt(dt) {
    this.u.t.value += dt * .004; LICHT.lichtZeit.value += dt; if ((this.seit += dt) > 30 && this.art === 'uhr') this.berechne();
    { const w = this.wetter, l = this.lage; if (w !== l) { const f = Math.min(1, dt * .8); let rest = 0; for (const k of ['w', 'r', 's', 'nass', 'g']) { w[k] += (l[k] - w[k]) * f; rest = Math.max(rest, Math.abs(l[k] - w[k])); } w.sicht = Math.exp(Math.log(w.sicht) + (Math.log(l.sicht) - Math.log(w.sicht)) * f); w.wind = w.wind.map((v, i) => v + (l.wind[i] - v) * f); if (rest < .004 && Math.abs(w.sicht / l.sicht - 1) < .01) this.wetter = { ...l }, this.lage = this.wetter; this.setze(); } }
    if (this.wetter.g > .5 && (this.naechster = (this.naechster ?? 4) - dt) < 0) { this.naechster = 6 + Math.random() * 14; this.blitz = 1; this.donner?.(.6 + Math.random() * 2.4); } if (this.blitz > 0) { this.blitz -= dt * 3.2; this.umgebung.intensity = this.grund_ + (this.blitz > .75 || (this.blitz > .35 && this.blitz < .55) ? 3.5 : 0); if (this.blitz <= 0) this.umgebung.intensity = this.grund_; }
    if (this.jetzt === this.ziel) return; const f = Math.min(1, dt * 1.5); let rest = 0; for (const k in this.ziel) for (let i = 0; i < this.ziel[k].length; i++) rest = Math.max(rest, Math.abs(this.ziel[k][i] - this.jetzt[k][i])); this.jetzt = rest < .004 ? this.ziel : mische(this.jetzt, this.ziel, f); this.setze();
  }
  setze() {
    if (!this.u) return; const j = this.jetzt, { sonne, umgebung, szene, renderer, u } = this; this.richtung.set(...j.dir).normalize(); if (this.richtung.y < .16) { this.richtung.y = .16; this.richtung.normalize(); } const wt = this.wetter, truebe = Math.max(glatt(.55, 1, wt.w), glatt(1500, 300, wt.sicht)), G = (c, k, m) => { const g = (c[0] * .3 + c[1] * .59 + c[2] * .11) * m; return c.map((v) => v + (g * 1.02 - v) * k); };
    sonne.color.setRGB(...j.sonne); sonne.intensity = j.s[0] * (1 - .86 * truebe); umgebung.color.setRGB(...G(j.oben, truebe * .8, 1)); umgebung.groundColor.setRGB(...G(j.unten, truebe * .5, 1)); umgebung.intensity = this.grund_ = j.u[0] * (1 + .08 * truebe);
    const dunst = G(j.dunst, truebe * .85, .9), top = j.himmel.map((v, i) => v + (dunst[i] * .82 - v) * truebe * .92); szene.fog.color.setRGB(...dunst); LICHT.dunstFarbe.value.setRGB(...dunst); u.d.value.setRGB(...dunst); u.o.value.setRGB(...top); u.w.value.setRGB(...G(j.wolke, truebe * .85, .84)); this.echteSonne.set(...j.ort).normalize(); const farbig = 1 - .9 * truebe, gl = j.glut[0] * farbig * (1 + .25 * glatt(.15, .5, wt.w)); u.glut.value = gl; u.venus.value = j.venus[0] * farbig; u.warm.value.setRGB(...j.warm); u.rosa.value.setRGB(...j.rosa); u.sf.value.setRGB(...j.sonne.map((v, i) => v * [1, .93, .8][i])); { const S = LICHT.glutFarbe.value, c = new THREE.Color().setRGB(...dunst.map((v, i) => v * (1 - .3 * Math.min(1, gl)) + j.warm[i] * gl * .55)).convertLinearToSRGB(), d = szene.fog.color.clone().convertLinearToSRGB(); S.setRGB(c.r - d.r, c.g - d.g, c.b - d.b); LICHT.glutOrt.value.set(j.ort[0], j.ort[2]).normalize(); LICHT.streif.value.setRGB(1, 1, 1).lerp(u.rosa.value.clone().lerp(u.warm.value, .35).addScalar(.12), Math.min(1, gl * .95)); LICHT.nebel.value.x = j.dunstig[0] * (1 - truebe * .6) * (wt.sicht > 1500 ? .85 : 0); this.glut = gl; } u.sterne.value = j.sterne[0] * (1 - truebe); { const N = j.sterne[0], frei = 1 - .92 * Math.min(1, (wt.r + wt.s) * 6); u.tagl.value = 1 - N; u.mondhell.value = this.mondsicht * frei * (.4 + .6 * N); u.mondkraft.value = this.kraft * frei * N; } u.decke.value = wt.w * .9 + truebe * .1;
    u.dicht.value = glatt(1300, 250, wt.sicht) * .97; LICHT.nass.value = wt.nass; LICHT.schnee.value = wt.s > .05 ? Math.min(1, .35 + wt.s) : 0; const weit = this.weite ?? 1400, sicht = wt.sicht; szene.fog.near = sicht < weit * 1.6 ? sicht * .03 : weit * .3; szene.fog.far = Math.min(weit * 1.05, sicht * 1.1); renderer.toneMappingExposure = j.licht[0]; LICHT.nacht.value = j.nacht[0]; LICHT.wach.value = Math.max(j.wach[0], truebe * .12);
  }
}

// ---- Lichtkarte: Laternen im Umkreis, von oben auf ein Bild gemalt; rot = Helligkeit, grün = Helligkeit mal Höhe ----
const WEITE = 420, MAX = 1600;
export class Lichtkarte {
  constructor(renderer) {
    this.r = renderer; this.bild = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }); LICHT.lampenBild.value = this.bild.texture; this.stand = -1; this.x = this.z = 1e9;
    const g = this.g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3); this.q = new THREE.BufferAttribute(new Float32Array(MAX), 1); g.setAttribute('position', this.p); g.setAttribute('typ', this.q);
    this.punkte = new THREE.Points(g, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false,
      vertexShader: `attribute float typ;varying float h,k;void main(){h=position.y;k=typ>1.5?.62:typ>.5?1.25:.95;gl_Position=vec4(position.xz,0.,1.);gl_PointSize=(typ>1.5?22.:typ>.5?44.:32.)*${(512 / WEITE).toFixed(3)};}`,
      fragmentShader: 'varying float h,k;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float i=k*pow(1.-r*r,2.)/(1.+r*r*3.);gl_FragColor=vec4(i,i*h,0.,1.);}' }));
    this.punkte.frustumCulled = false; this.szene = new THREE.Scene(); this.szene.add(this.punkte); this.kamera = new THREE.Camera();
  }
  schritt(welt, p) {
    if (LICHT.nacht.value < .01 || (this.stand === welt.lampenStand && Math.hypot(p.x - this.x, p.z - this.z) < 22 && Math.abs(p.y - this.y) < 40)) return;
    this.stand = welt.lampenStand; this.x = p.x; this.z = p.z; this.y = p.y; let n = 0; const R = WEITE / 2 + 24; for (const e of welt.offen.values()) for (const [x, y, z, t] of e.lampen ?? []) { const a = x - p.x, b = z - p.z; if (Math.abs(a) > R || Math.abs(b) > R || n >= MAX) continue; this.p.setXYZ(n, a / WEITE * 2, y - p.y, b / WEITE * 2); this.q.setX(n++, t); }
    this.anzahl = n; this.g.setDrawRange(0, n); this.p.needsUpdate = this.q.needsUpdate = true; LICHT.lampenMitte.value.set(p.x, p.z, WEITE, p.y);
    const alt = this.r.getRenderTarget(), f = new THREE.Color(), a = this.r.getClearAlpha(); this.r.getClearColor(f); this.r.setRenderTarget(this.bild); this.r.setClearColor(0, 0); this.r.clear(true, false, false); this.r.render(this.szene, this.kamera); this.r.setRenderTarget(alt); this.r.setClearColor(f, a);
  }
}
/** Leuchtende Lampenköpfe, auch weit weg als Lichtpunkte zu sehen */
export const lampenStoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { nacht: LICHT.nacht, hoehe: { value: 800 } },
  vertexShader: 'uniform float nacht,hoehe;varying float v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;float d=-m.z;v=nacht*(1.-smoothstep(500.,1500.,d)*.85);gl_PointSize=clamp(1.9*hoehe/max(d,.5),2.2,190.);if(nacht<.02)gl_Position=vec4(2.,2.,2.,1.);}',
  fragmentShader: 'varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float k=smoothstep(.2,.1,r)+pow(1.-r,3.)*.42;gl_FragColor=vec4(vec3(1.,.77,.47)*k*v,1.);}' });
