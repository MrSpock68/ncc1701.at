// Wetter: Messwerte vom Flughafen Düsseldorf (Deutscher Wetterdienst über Bright Sky) oder von Hand gewählt; Regen und Schnee.
import * as THREE from 'three';

/** w Wolken 0..1, sicht in Metern, r Regen, s Schnee, nass, g Gewitter, wind in m/s (x nach Osten, z nach Süden) */
export const LAGEN = {
  klar: { w: .3, sicht: 3e4, r: 0, s: 0, nass: 0, g: 0, wind: [1, .5], text: 'Heiter' }, wolken: { w: 1, sicht: 1.5e4, r: 0, s: 0, nass: 0, g: 0, wind: [2, 1], text: 'Bedeckt' },
  niesel: { w: 1, sicht: 2200, r: .16, s: 0, nass: .8, g: 0, wind: [1, .4], text: 'Nieselregen' }, regen: { w: 1, sicht: 2600, r: .65, s: 0, nass: 1, g: 0, wind: [2.5, 1], text: 'Regen' },
  nebel: { w: .9, sicht: 140, r: 0, s: 0, nass: .35, g: 0, wind: [.3, .1], text: 'Nebel' }, schnee: { w: 1, sicht: 1100, r: 0, s: .7, nass: 0, g: 0, wind: [1, .6], text: 'Schnee' }, gewitter: { w: 1, sicht: 2200, r: 1, s: 0, nass: 1, g: 1, wind: [4, 2], text: 'Gewitter' },
};
const grenze = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Messwerte in eine Wetterlage übersetzen */
export function ausDaten(m) {
  const rate = Math.max((m.precipitation_10 ?? 0) * 6, (m.precipitation_30 ?? 0) * 2, 0), stunde = m.precipitation_60 ?? 0, c = m.condition, sicht = m.visibility ?? 2e4, v = (m.wind_speed_10 ?? 7) / 3.6 * .5, a = ((m.wind_direction_10 ?? 250) + 180) * Math.PI / 180; // Wind kommt aus dieser Richtung
  const l = { w: c === 'fog' ? .9 : (m.cloud_cover ?? 50) / 100, sicht, r: 0, s: 0, nass: stunde > 0 ? .7 : 0, g: 0, wind: [Math.sin(a) * v, -Math.cos(a) * v] };
  if (c === 'snow' || c === 'sleet') { l.s = grenze(.3 + rate / 3); if (c === 'sleet') { l.r = .2; l.s *= .5; l.nass = 1; } l.sicht = Math.min(sicht, 3500 - 2400 * l.s); l.w = 1; }
  else if (c === 'rain' || c === 'hail' || c === 'thunderstorm' || rate > 0) { l.r = grenze(.13 + rate / 6); l.nass = 1; l.sicht = Math.min(sicht, 6000 - 3600 * l.r); l.w = Math.max(l.w, .85); }
  if (c === 'thunderstorm') { l.g = 1; l.r = Math.max(l.r, .6); } const nebel = sicht < 1000 || c === 'fog'; if (nebel) l.sicht = Math.min(sicht, 900);
  l.text = l.g ? 'Gewitter' : c === 'snow' ? 'Schnee' : c === 'sleet' ? 'Schneeregen' : l.r ? (l.r < .24 ? 'Nieselregen' : l.r < .5 ? 'leichter Regen' : 'Regen') + (nebel ? ' und Nebel' : '') : nebel ? 'Nebel' : l.w > .85 ? 'bedeckt' : l.w > .5 ? 'wolkig' : l.w > .2 ? 'heiter' : 'klar'; return l;
}

const MERK = 'dumeklemmer.wetter', ALT = 15 * 6e4, URL_ = 'https://api.brightsky.dev/current_weather?lat=51.2896&lon=6.7668&max_dist=20000';
/** Holt die Messwerte, höchstens alle 15 Minuten; null, wenn der Dienst nicht erreichbar ist */
export async function holen() {
  try { const g = JSON.parse(sessionStorage.getItem(MERK)); if (g && Date.now() - g.zeit < ALT) return g; } catch { /* nichts gemerkt */ }
  try {
    const ab = new AbortController(), t = setTimeout(() => ab.abort(), 8000), d = await (await fetch(URL_, { signal: ab.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })).json(); clearTimeout(t); if (!d.weather) return null;
    const q = d.sources?.find((s) => s.id === d.weather.source_id), g = { zeit: Date.now(), grad: d.weather.temperature, ort: q?.dwd_station_id === '01078' ? 'Düsseldorf Flughafen' : q?.station_name ?? 'Düsseldorf', lage: ausDaten(d.weather) }; try { sessionStorage.setItem(MERK, JSON.stringify(g)); } catch { /* geht auch ohne */ } return g;
  } catch { return null; }
}

/** Fallende Tropfen und Flocken in einem Kasten, der mit der Kamera wandert */
export class Niederschlag {
  constructor(szene) {
    const N = 2600, wuerfel = () => { const a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); return a; }, u = this.u = { mitte: { value: new THREE.Vector3() }, zeit: { value: 0 }, menge: { value: 0 }, wind: { value: new THREE.Vector2() }, farbe: { value: new THREE.Color() }, hoehe: { value: 800 } };
    const w = wuerfel(), a = new Float32Array(N * 8), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) for (const k of [0, 1]) { a.set(w.subarray(i * 4, i * 4 + 4), (i * 2 + k) * 4); e[i * 2 + k] = k; }
    const kasten = 'uniform vec3 mitte;uniform float zeit,menge,hoehe;uniform vec2 wind;attribute vec4 position4;'; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('position4', new THREE.BufferAttribute(a, 4)); g.setAttribute('ende', new THREE.BufferAttribute(e, 1));
    this.regen = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: kasten + `attribute float ende;varying float a;void main(){vec3 k=vec3(24.,14.,24.);float v=mix(5.,10.5,menge)*(.85+.3*position4.w),l=mix(.13,.42,menge);vec3 p=position4.xyz*k+vec3(wind.x,-v,wind.y)*zeit;p=mod(p-mitte+k*.5,k)-k*.5+mitte;p-=vec3(wind.x,-v,wind.y)/v*l*ende;a=step(position4.w,.18+menge*.95)*mix(.46,.42,menge)*(1.-ende*.7)*smoothstep(12.,7.,distance(p,mitte));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'varying float a;uniform vec3 farbe;void main(){if(a<.01)discard;gl_FragColor=vec4(farbe,a);\n#include <colorspace_fragment>\n}' }));
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); h.setAttribute('position4', new THREE.BufferAttribute(w, 4));
    this.schnee = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, menge: this.flocken = { value: 0 } }, vertexShader: kasten + 'varying float a;void main(){vec3 k=vec3(26.,14.,26.);float v=.9+.7*position4.w;vec3 p=position4.xyz*k+vec3(wind.x,-v,wind.y)*zeit+vec3(sin(zeit*1.3+position4.w*40.),0.,cos(zeit*1.1+position4.w*60.))*.35;p=mod(p-mitte+k*.5,k)-k*.5+mitte;vec4 m=viewMatrix*vec4(p,1.);a=step(position4.w,.15+menge*.9)*smoothstep(13.,8.,distance(p,mitte))*.9;gl_Position=projectionMatrix*m;gl_PointSize=clamp(hoehe*.035*(.6+position4.w*.8)/max(-m.z,.3),1.5,26.);}', fragmentShader: 'varying float a;uniform vec3 farbe;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.||a<.01)discard;gl_FragColor=vec4(min(farbe*1.5,vec3(1.)),a*(1.-r*r));\n#include <colorspace_fragment>\n}' }));
    for (const o of [this.regen, this.schnee]) { o.frustumCulled = false; o.renderOrder = 4; o.visible = false; szene.add(o); } this.frei = 1; this.pruef = 0;
  }
  /** l: Wetterlage, kamera, helligkeit der Umgebung, dach: steht man unter einer Brücke oder im Tunnel? */
  schritt(dt, l, kamera, farbe, dach, hoehe) {
    this.frei += ((dach ? 0 : 1) - this.frei) * Math.min(1, dt * 5); const u = this.u; u.zeit.value = (u.zeit.value + dt) % 5000; u.mitte.value.copy(kamera.position); u.wind.value.set(...l.wind); u.farbe.value.copy(farbe); u.hoehe.value = hoehe; u.menge.value = l.r * this.frei; this.flocken.value = l.s * this.frei;
    this.regen.visible = l.r * this.frei > .02; this.schnee.visible = l.s * this.frei > .02;
  }
}
