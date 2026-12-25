// Tageszeit und künstliches Licht: Sonne, Mond, Himmel, Laternen, Fenster, Scheinwerfer.
import * as THREE from 'three';

/** Gemeinsame Werte für alle Materialien */
export const LICHT = { nacht: { value: 0 }, wach: { value: 0 }, lichtZeit: { value: 0 }, lampenBild: { value: null }, lampenMitte: { value: new THREE.Vector4(0, 0, 1, 0) }, scheinOrt: { value: new THREE.Vector3() }, scheinDir: { value: new THREE.Vector3(0, 0, 1) }, scheinAn: { value: 0 } };
export const einsetzen = (s) => Object.assign(s.uniforms, LICHT);
THREE.Material.prototype.onBeforeCompile = function (s) { if (s.fragmentShader.includes('lights_pars_begin')) einsetzen(s); };

// Jedes beleuchtete Material liest zusätzlich die Lichtkarte der Laternen und den Scheinwerferkegel
THREE.ShaderChunk.lights_pars_begin += `
uniform float nacht,scheinAn;uniform sampler2D lampenBild;uniform vec4 lampenMitte;uniform vec3 scheinOrt,scheinDir;
vec3 kunstlicht(vec3 w,vec3 n){
  vec3 l=vec3(0.);vec2 u=(w.xz-lampenMitte.xy)/lampenMitte.z+.5;vec2 r=abs(u-.5);float rand=1.-smoothstep(.4,.49,max(r.x,r.y));
  if(rand>0.){vec4 t=texture2D(lampenBild,u);if(t.r>.002){float dy=w.y-lampenMitte.w-t.g/t.r;l+=vec3(1.,.72,.42)*min(t.r,1.6)*2.*rand*smoothstep(8.5,3.,dy)*smoothstep(-4.,-1.,dy)*mix(.5,1.,max(n.y,0.));}}
  if(scheinAn>0.){vec3 v=w-scheinOrt;float d=length(v);v/=max(d,.01);float k=smoothstep(.8,.97,dot(normalize(vec3(v.x,v.y*1.8,v.z)),scheinDir))*smoothstep(62.,12.,d)/(1.+d*d*.0016);l+=vec3(1.,.93,.78)*k*scheinAn*mix(.35,1.,smoothstep(0.,.35,dot(n,-v)));}
  return l*nacht;
}`;
THREE.ShaderChunk.lights_fragment_end += `
if(nacht>.01){vec3 wOrt=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;reflectedLight.directDiffuse+=kunstlicht(wOrt,(vec4(geometryNormal,0.)*viewMatrix).xyz)*diffuseColor.rgb;}`;

const F = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** Stimmungen: Sonne (Richtung, Farbe, Stärke), Umgebung (oben, unten, Stärke), Dunst, Himmel oben, Wolken, Glut am Horizont, Sterne, Kunstlicht, Anteil heller Fenster, Belichtung */
const STIMMUNG = {
  tag: { dir: [-.55, .62, .5], sonne: F('#fff0d2'), s: [2.5], oben: F('#cfe3f5'), unten: F('#9a9a7c'), u: [2.1], dunst: F('#c3d3dc'), himmel: [.13, .32, .66], wolke: [.95, .96, .97], glut: [0], sterne: [0], nacht: [0], wach: [0], licht: [1.05] },
  abend: { dir: [-.86, .2, .47], sonne: F('#ffa05c'), s: [2.3], oben: F('#a9a6c4'), unten: F('#8a7466'), u: [1.75], dunst: F('#b98f8a'), himmel: [.07, .12, .33], wolke: [.93, .55, .42], glut: [1], sterne: [.12], nacht: [.85], wach: [.55], licht: [1.08] },
  nacht: { dir: [.42, .74, -.5], sonne: F('#b4c4f0'), s: [.75], oben: F('#6b7794'), unten: F('#444852'), u: [1.3], dunst: F('#141c30'), himmel: [.008, .014, .045], wolke: [.1, .12, .19], glut: [0], sterne: [1], nacht: [1], wach: [.34], licht: [1.12] },
};
const mische = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k].map((v, i) => v + (b[k][i] - v) * t)]));

/** Sonnenhöhe in Grad über Ratingen */
export function sonnenhoehe(d = new Date()) {
  const t = (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5, g = 2 * Math.PI * t / 365.25, dek = -.4093 * Math.cos(g + .172), zg = 9.87 * Math.sin(2 * (g - 1.38)) - 7.53 * Math.cos(g - 1.38) - 1.5 * Math.sin(g - 1.38), std = d.getUTCHours() + d.getUTCMinutes() / 60 + 6.85 / 15 + zg / 60, h = (std - 12) * Math.PI / 12, b = 51.3 * Math.PI / 180;
  return Math.asin(Math.sin(b) * Math.sin(dek) + Math.cos(b) * Math.cos(dek) * Math.cos(h)) * 180 / Math.PI;
}

export class Tageszeit {
  constructor({ szene, sonne, umgebung, renderer }) {
    Object.assign(this, { szene, sonne, umgebung, renderer }); this.jetzt = mische(STIMMUNG.tag, STIMMUNG.tag, 0); this.ziel = this.jetzt; this.richtung = new THREE.Vector3(); this.art = 'tag'; this.seit = 0;
    const u = this.u = { s: { value: this.richtung }, d: { value: new THREE.Color() }, o: { value: new THREE.Color() }, w: { value: new THREE.Color() }, glut: { value: 0 }, sterne: { value: 0 }, t: { value: 0 }, mond: { value: new THREE.Vector3(.42, .74, -.5).normalize() } };
    this.himmel = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 s,d,o,w,mond;uniform float t,glut,sterne;
float z(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float z3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(z(i),z(i+vec2(1,0)),f.x),mix(z(i+vec2(0,1)),z(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 r=normalize(v);float h=max(r.y,0.);vec3 c=mix(d,o,pow(smoothstep(0.,.75,h),.62));float q=max(dot(r,s),0.),seite=max(dot(normalize(r.xz+1e-4),normalize(s.xz)),0.);
c+=glut*(vec3(1.,.36,.08)*pow(seite,3.)*exp(-h*7.)*.75+vec3(.8,.25,.3)*exp(-h*4.5)*.16);
if(sterne>.01){vec3 g=r*190.,i=floor(g);float e=z3(i),f=length(fract(g)-.5);c+=sterne*step(.9965,e)*smoothstep(.34,0.,f)*smoothstep(.02,.25,h)*(.55+.45*sin(t*400.+e*900.))*1.1*vec3(.9,.95,1.);
float m=dot(r,mond),k=smoothstep(.99965,.99975,m);c+=sterne*(pow(max(m,0.),1800.)*.35+pow(max(m,0.),60.)*.05)*vec3(.7,.8,1.);c=mix(c,vec3(1.,.97,.88)*(.82+.18*n(r.xz*160.)),k*sterne);}
vec2 p=r.xz/(h+.12)*1.5+t;float b=n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08;c=mix(c,w+glut*vec3(.5,.2,.05)*pow(q,4.),smoothstep(.5,.78,b)*smoothstep(.03,.25,h)*.85);
c+=vec3(1.,.85,.6)*(1.-sterne)*(pow(q,900.)*3.+pow(q,12.)*.16);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); this.himmel.frustumCulled = false; this.himmel.renderOrder = -3; szene.add(this.himmel); this.setze();
  }
  /** art: tag, abend, nacht oder uhr (wie draußen) */
  waehle(art, sofort) { this.art = art; this.berechne(); if (sofort) { this.jetzt = this.ziel; this.setze(); } }
  berechne() { this.seit = 0; if (this.art !== 'uhr') return void (this.ziel = STIMMUNG[this.art] ?? STIMMUNG.tag); const h = sonnenhoehe(); this.ziel = h > 9 ? STIMMUNG.tag : h > 0 ? mische(STIMMUNG.abend, STIMMUNG.tag, h / 9) : h > -8 ? mische(STIMMUNG.nacht, STIMMUNG.abend, 1 + h / 8) : STIMMUNG.nacht; }
  schritt(dt) {
    this.u.t.value += dt * .004; LICHT.lichtZeit.value += dt; if ((this.seit += dt) > 30 && this.art === 'uhr') this.berechne();
    if (this.jetzt === this.ziel) return; const f = Math.min(1, dt * 1.5); let rest = 0; for (const k in this.ziel) for (let i = 0; i < this.ziel[k].length; i++) rest = Math.max(rest, Math.abs(this.ziel[k][i] - this.jetzt[k][i])); this.jetzt = rest < .004 ? this.ziel : mische(this.jetzt, this.ziel, f); this.setze();
  }
  setze() {
    const j = this.jetzt, { sonne, umgebung, szene, renderer, u } = this; this.richtung.set(...j.dir).normalize(); if (this.richtung.y < .16) { this.richtung.y = .16; this.richtung.normalize(); } sonne.color.setRGB(...j.sonne); sonne.intensity = j.s[0]; umgebung.color.setRGB(...j.oben); umgebung.groundColor.setRGB(...j.unten); umgebung.intensity = j.u[0];
    szene.fog.color.setRGB(...j.dunst); u.d.value.setRGB(...j.dunst); u.o.value.setRGB(...j.himmel); u.w.value.setRGB(...j.wolke); u.glut.value = j.glut[0]; u.sterne.value = j.sterne[0]; renderer.toneMappingExposure = j.licht[0]; LICHT.nacht.value = j.nacht[0]; LICHT.wach.value = j.wach[0];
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
