// Gemeinsame Materialien und gemalte Texturen.
import * as THREE from 'three';
import { LICHT, einsetzen } from './licht.js';
import { BODEN } from './natur.js';

const RAUSCHEN = `
float zuf(vec2 p){p=mod(p,509.);p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rau(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zuf(i),zuf(i+vec2(1,0)),f.x),mix(zuf(i+vec2(0,1)),zuf(i+vec2(1,1)),f.x),f.y);}
float korn(vec2 p){return rau(mat2(.8,.6,-.6,.8)*p)*.5+rau(mat2(.28,.96,-.96,.28)*p*2.17+7.3)*.5;}`;

function mitKoernung(m, koernung, vor = '', dazu = null) {
  m.onBeforeCompile = (s) => {
    einsetzen(s); Object.assign(s.uniforms, BODEN, dazu ?? {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWelt=(modelMatrix*vec4(position,1.)).xyz;');
    if (vor) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + vor);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt;uniform float streu,bluete;uniform vec3 streuFarbe,wiese,acker[16];' + (dazu ? 'uniform sampler2D arten;uniform vec4 loch[2];uniform vec2 lochmass[2];' : '') + RAUSCHEN)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat nah=1.-smoothstep(20.,140.,distance(vWelt,cameraPosition));\n' + koernung);
  };
  return m;
}

const schluessel = (k, m) => { m.customProgramCacheKey = () => k; return m; };
/** Öffnungen im Gelände vor Tunnelportalen: Anfang x z, Richtung; Länge, halbe Breite */
export const LOCH = { loch: { value: [0, 1].map(() => new THREE.Vector4()) }, lochmass: { value: [0, 1].map(() => new THREE.Vector2()) } };
const LEER = new THREE.DataTexture(new Uint8Array([1, 0, 0, 255]), 1, 1); LEER.needsUpdate = true;
export function bodenStoff(bild, arten = LEER) {
  return schluessel('boden', mitKoernung(new THREE.MeshLambertMaterial({ map: bild }), `
    for(int i=0;i<2;i++){vec2 lp=vWelt.xz-loch[i].xy;float ll=dot(lp,loch[i].zw);if(ll>0.&&ll<lochmass[i].x&&abs(lp.y*loch[i].z-lp.x*loch[i].w)<lochmass[i].y)discard;}
    float gr=rau(vWelt.xz*.035)*.6+rau(vWelt.xz*.17)*.4;
    vec3 roh=diffuseColor.rgb;float wald=(1.-smoothstep(.115,.2,roh.g))*step(roh.b*1.25,roh.g),laub=wald*streu; // Waldboden ist in der Bodenkarte dunkelgrün
    if(roh.g>roh.r*1.12&&roh.g>roh.b*1.25)diffuseColor.rgb*=wiese;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),.14)*(.86+.36*gr);
    float fein=korn(vWelt.xz*2.3)*.5+korn(vWelt.xz*11.)*.5;
    diffuseColor.rgb*=1.+nah*(fein-.5)*.6;
    if(laub>.01){float fl=korn(vWelt.xz*7.),dicht=smoothstep(.62,.38,rau(vWelt.xz*.45)*.55+fl*.45+.42*(1.-laub)-.12);vec3 lf=streuFarbe*(.62+.75*mix(.5,fl,nah)+.25*gr);diffuseColor.rgb=mix(diffuseColor.rgb,lf,dicht*min(1.,laub*1.15));}
    { // Flächenart: Acker mit Furchen und Fahrgassen, Wiese mit Flecken und Blüten, gemähter Sportrasen
      vec2 zk=(vec2(korn(vWelt.xz*6.),korn(vWelt.zx*6.+9.))-.5)*1.5/vec2(textureSize(arten,0));vec4 ak=texture2D(arten,vMapUv+zk);float kl=floor(ak.r*255.+.5),wk=ak.g*4.4505896;
      if(kl>2.5&&kl<3.5){int fr=min(15,int(ak.b*255.+.5));float rillen=fr==9?0.:1.;float q=dot(vWelt.xz,vec2(-sin(wk),cos(wk))),b=fwidth(q);diffuseColor.rgb=mix(diffuseColor.rgb,acker[fr]*(fr==3?1.-.4*nah:1.)*(.8+.4*gr)*(1.+nah*(fein-.5)*.5),.86);diffuseColor.rgb*=1.+rillen*.15*sin(q*8.4)*(1.-smoothstep(.12,.38,b))+.06*sin(q*1.05)*(1.-smoothstep(1.,3.,b));float sp=abs(abs(mod(q,21.)-10.5)-.95);diffuseColor.rgb*=1.-rillen*.3*(1.-smoothstep(.16,.26+b,sp))*(1.-smoothstep(.8,2.5,b));}
      else if(kl>1.5&&kl<2.5){float fl=rau(vWelt.xz*.9)*.6+rau(vWelt.xz*2.7)*.4;diffuseColor.rgb*=.86+.3*fl;if(bluete>.01){vec2 zq=vWelt.xz*9.,z=floor(zq);float w=zuf(z),rund=1.-smoothstep(.12,.2,length(zq-z-.5-.5*(vec2(w,zuf(z+7.))-.5)));diffuseColor.rgb=mix(diffuseColor.rgb,w>.5?vec3(.75,.55,.03):vec3(.8),step(1.-bluete*.9,zuf(z+31.))*nah*.8*rund);}}
      else if(kl>6.5&&kl<7.5){float q=dot(vWelt.xz,vec2(-sin(wk),cos(wk)));diffuseColor.rgb*=1.+.07*sign(sin(q*.63))*(1.-smoothstep(1.,4.,fwidth(q)));}
    }`, '', { arten: { value: arten }, ...LOCH }));
}
/** Kern einer Hecke; die Blätter kommen in der Nähe dazu */
export const heckenStoff = () => schluessel('hecke', mitKoernung(new THREE.MeshLambertMaterial(), 'vec2 ku=vec2(vWelt.x+vWelt.z*.83,vWelt.y+vWelt.z*.21-vWelt.x*.17);float kh=korn(ku*7.)*.55+korn(ku*19.)*.45;diffuseColor.rgb*=.22+.95*kh*kh+.3*kh;'));

const ASPHALT = `
    raeum=.32;
    diffuseColor.rgb*=.93+.14*rau(vWelt.xz*.4);
    diffuseColor.rgb*=1.+nah*(korn(vWelt.xz*24.)-.5)*.3;`;
// Die Straße rückt in der Tiefe 6 % auf die Kamera zu, ohne auf dem Bild zu wandern: So sticht kein Gras durch die Fahrbahn.
// Ampellichter: ein Viereck je Lampe, Lichtkern und Schein. Alle schalten nach derselben Uhr, jede Kreuzung mit eigenem Versatz.
// Umlauf 40 s: Grün 0-14, Gelb bis 17, Rot, Rot-Gelb ab 38.5; der Querverkehr läuft 20 s versetzt. Fußgängerampeln: lange Grün.
export const ampelZeit = { value: 0 };
export const ampelStoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), zeit: ampelZeit },
  vertexShader: `attribute vec3 art;varying vec2 vU;varying float vAn;varying vec3 vF;uniform float zeit;
#include <fog_pars_vertex>
void main(){float p=mod(zeit+art.x,40.),g=art.y>.5?22.:14.,r=g+3.,l=art.z;vAn=l<.5?step(r,p):l<1.5?max(step(g,p)*step(p,r),step(38.5,p)):step(p,g);
vF=l<.5?vec3(1.,.09,.05):l<1.5?vec3(1.,.66,.05):vec3(.1,.95,.42);vU=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `varying vec2 vU;varying float vAn;varying vec3 vF;
#include <fog_pars_fragment>
void main(){float r=length(vU);if(r>1.)discard;float kern=1.-smoothstep(.36,.4,r),schein=pow(1.-r,2.2)*.75*vAn;vec3 c=mix(vF*.13+.015,mix(vF,vec3(1.),.38*(1.-smoothstep(0.,.3,r))),vAn);gl_FragColor=vec4(mix(vF,c,kern),max(kern,schein));
#include <colorspace_fragment>
#include <fog_fragment>
}` });
ampelStoff.uniforms.zeit = ampelZeit;
// Die Ratinger Ampelmännchen: Rot hat sich den Daumen geklemmt, Grün marschiert mit Rucksack los (zwei Schrittbilder)
const maennchen = (() => {
  const l = document.createElement('canvas'); l.width = 384; l.height = 128; const g = l.getContext('2d'); g.lineCap = g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = '#fff';
  const kreis = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, zug = (b, ...p) => { g.lineWidth = b; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
  { kreis(56, 30, 12); g.fillRect(41, 19, 30, 6); g.beginPath(); g.arc(56, 20, 12, Math.PI, 0); g.fill(); zug(20, [56, 54], [56, 76]); zug(9, [51, 80], [49, 108], [42, 108]); zug(9, [61, 80], [63, 108], [70, 108]); // steht da
    zug(8, [47, 52], [35, 64], [46, 74]); zug(8, [65, 52], [80, 62], [88, 48]); zug(13, [88, 46], [88, 30]); for (const [a, b, c, d] of [[88, 15, 88, 9], [100, 21, 105, 16], [104, 34, 111, 34], [76, 19, 72, 14]]) zug(4, [a, b], [c, d]); // und der Daumen pocht
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(56, 35, 3.5, 3, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
  for (const s of [0, 1]) { g.save(); g.translate(128 + s * 128, s * 2); kreis(66, 27, 12); g.beginPath(); g.arc(65, 19, 12, Math.PI, 0); g.fill(); g.fillRect(60, 16, 28, 6); zug(18, [61, 52], [58, 72]); g.beginPath(); g.roundRect(28, 42, 20, 32, 7); g.fill();
    if (s) { zug(9, [58, 78], [64, 92], [60, 108], [69, 108]); zug(9, [57, 78], [50, 92], [36, 96], [33, 89]); } else { zug(9, [59, 78], [76, 88], [84, 106], [92, 103]); zug(9, [57, 78], [48, 94], [32, 107], [38, 111]); }
    zug(8, [66, 50], [80, 62], [94, 54]); zug(8, [94, 53], [94, 40]); kreis(95, 55, 7); g.restore(); }
  const t = new THREE.CanvasTexture(l); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
})();
export const maennchenStoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), zeit: ampelZeit, bild: { value: maennchen } },
  vertexShader: `attribute vec3 art;varying vec2 vU;varying float vAn,vF,vG;uniform float zeit;
#include <fog_pars_vertex>
void main(){float p=mod(zeit+art.x,40.),a=art.y>.5?27.:19.,b=art.y>.5?36.:33.,gr=step(a,p)*step(p,b);vG=art.z;vAn=vG>.5?gr:1.-gr;vF=vG>.5?1.+floor(mod(zeit*2.6,2.)):0.;vU=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `varying vec2 vU;varying float vAn,vF,vG;uniform sampler2D bild;
#include <fog_pars_fragment>
void main(){float r=length(vU);if(r>1.)discard;vec2 q=vU/.78*.5+.5;float m=q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.?texture2D(bild,vec2((q.x+floor(vF+.5))/3.,q.y)).a:0.;vec3 f=vG>.5?vec3(.15,1.,.5):vec3(1.,.14,.08);float s=1.-smoothstep(.76,.8,r);
gl_FragColor=vec4(mix(vec3(.02),f,m*(vAn*.93+.07)),s);gl_FragColor=mix(gl_FragColor,vec4(f,pow(1.-r,1.5)*.6),(1.-s)*vAn);
#include <colorspace_fragment>
#include <fog_fragment>
}` }); maennchenStoff.uniforms.zeit = ampelZeit;
export const wegStoff = mitKoernung(new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false }), ASPHALT, 'gl_Position=projectionMatrix*vec4(mvPosition.xyz*.94,1.);');
export const deckStoff = mitKoernung(new THREE.MeshLambertMaterial({ vertexColors: true }), ASPHALT);
// Schalungsbeton: Bretterlagen, Fugen alle 6 m, Wasserläufe
export const betonStoff = mitKoernung(new THREE.MeshLambertMaterial({ vertexColors: true }), `
    float quer=vWelt.x+vWelt.z,lage=floor(vWelt.y*4.);
    diffuseColor.rgb*=.86+.2*rau(vec2(quer*.35+lage*7.,lage))+.08*rau(vec2(quer*3.,vWelt.y*22.))*nah;
    diffuseColor.rgb*=1.-nah*.22*smoothstep(.9,1.,fract(vWelt.y*4.));
    diffuseColor.rgb*=1.-.2*smoothstep(.55,.9,rau(vec2(quer*1.3,vWelt.y*.12)));
    diffuseColor.rgb*=1.-.35*smoothstep(.985,1.,fract(quer/6.));`);
betonStoff.customProgramCacheKey = () => 'beton'; wegStoff.customProgramCacheKey = () => 'weg'; deckStoff.customProgramCacheKey = () => 'deck';
export const glattStoff = new THREE.MeshLambertMaterial({ vertexColors: true });
export const dachStoff = mitKoernung(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), `
    float reihe=fract(vWelt.y*5.);
    diffuseColor.rgb*=1.-nah*.28*smoothstep(.72,1.,reihe);
    diffuseColor.rgb*=.92+.16*rau(vWelt.xz*1.7+vWelt.y);`);

// Fassade: 4 × 4 Felder mit Fenstern. Alpha = 1 heißt "eigene Farbe behalten", 0 = mit der Hausfarbe einfärben.
function fassade() {
  const N = 1024, Z = N / 4, mach = () => { const k = document.createElement('canvas'); k.width = k.height = N; return k.getContext('2d', { willReadFrequently: true }); };
  const f = mach(), m = mach(); let saat = 7; const r = () => (saat = saat * 16807 % 2147483647) / 2147483647;
  f.fillStyle = '#ececec'; f.fillRect(0, 0, N, N); m.fillStyle = '#000'; m.fillRect(0, 0, N, N);
  for (let i = 0; i < 9000; i++) { f.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.028)'; const k = 1.5 + r() * 2; f.fillRect(r() * N, r() * N, k, k); }
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const breit = (x + y * 3) % 5 === 0, b = Z * (breit ? .52 : .38), h = Z * .46, x0 = x * Z + (Z - b) / 2, y0 = y * Z + Z * .2;
    f.fillStyle = 'rgba(0,0,0,.16)'; f.fillRect(x0 - 5, y0 - 6, b + 10, h + 10);
    m.fillStyle = '#fff'; m.fillRect(x0, y0, b, h); m.fillRect(x0 - 8, y0 + h, b + 16, 9);
    f.fillStyle = '#f4f3ee'; f.fillRect(x0, y0, b, h); f.fillStyle = '#c9c6be'; f.fillRect(x0 - 8, y0 + h, b + 16, 9);
    const teile = breit ? 3 : 2;
    for (let i = 0; i < teile; i++) {
      const gx = x0 + 7 + i * (b - 7) / teile, gb = (b - 7) / teile - 7, g = f.createLinearGradient(gx, y0, gx + gb, y0 + h);
      g.addColorStop(0, '#6f8a9c'); g.addColorStop(.45, '#33434f'); g.addColorStop(1, '#1f2a33'); f.fillStyle = g; f.fillRect(gx, y0 + 7, gb, h - 14);
      if (r() < .55) { f.fillStyle = 'rgba(240,236,224,.55)'; f.fillRect(gx, y0 + 7, gb, (h - 14) * (.15 + r() * .35)); }
    }
  }
  const a = f.getImageData(0, 0, N, N).data, b = m.getImageData(0, 0, N, N).data, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const q = (y * N + x) * 4, z = ((N - 1 - y) * N + x) * 4; d[z] = a[q]; d[z + 1] = a[q + 1]; d[z + 2] = a[q + 2]; d[z + 3] = b[q];
  }
  const t = new THREE.DataTexture(d, N, N); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
export const wandStoff = new THREE.MeshLambertMaterial({ vertexColors: true, map: fassade() });
wandStoff.onBeforeCompile = (s) => { // Fenster gehen abends einzeln an: jedes Feld der Fassade würfelt für sich, dazu Haus und Himmelsrichtung
  einsetzen(s); s.uniforms.wach = LICHT.wach; s.uniforms.lichtZeit = LICHT.lichtZeit;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float wach,lichtZeit;float wurf(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(wach>.01){vec2 zelle=floor(vMapUv*4.+.0001);float fern=smoothstep(.35,1.1,max(fwidth(vMapUv.x),fwidth(vMapUv.y))*4.),haus=floor(dot(vColor.rgb,vec3(311.,173.,97.))+dot(floor(normalize(vNormal*mat3(viewMatrix))*3.+.5),vec3(7.,13.,29.)));
float a=wurf(vec3(zelle+500.,haus)),b=wurf(vec3(zelle.yx+300.,haus+7.)),an=smoothstep(a-.015,a+.015,wach),glas=fas.a*(1.-smoothstep(.5,.62,dot(fas.rgb,vec3(.33))));
vec3 warm=mix(vec3(1.,.5,.17),vec3(1.,.74,.4),b);if(b>.93)warm=vec3(.35,.55,1.)*(.7+.3*sin(lichtZeit*7.+a*50.)*sin(lichtZeit*3.1));
totalEmissiveRadiance+=mix(warm*an*(.55+.6*b),vec3(1.,.62,.28)*wach*.7,fern)*mix(glas,fas.a*.55,fern)*(.75+.25*fract(vMapUv.y*4.));}`);
  s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 fas=texture2D(map,vMapUv);')
    .replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(fas.rgb*vColor.rgb,fas.rgb,fas.a);');
};

export function nummernStoff(zeichen) {
  const l = document.createElement('canvas'), n = zeichen.length; l.width = n * 40; l.height = 64; const g = l.getContext('2d'); g.fillStyle = '#1d3f8c'; g.fillRect(0, 0, l.width, 64); g.fillStyle = '#fff'; g.font = '700 50px Bahnschrift, DINish, "DIN Alternate", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...zeichen].forEach((z, i) => g.fillText(z, i * 40 + 20, 35, 36));
  const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshLambertMaterial({ map: t });
}
const schilder = new Map();
/** Schild aus Text; liefert {stoff, b, h} in Metern. art: strasse | ort | halt */
export function schild(art, zeilen) {
  const k = art + '|' + zeilen.join('|'); if (schilder.has(k)) return schilder.get(k);
  const l = document.createElement('canvas'), g = l.getContext('2d'); let b, h;
  if (art === 'strasse') {
    g.font = '600 44px Bahnschrift, DINish, "DIN Alternate", Arial, sans-serif'; const w = Math.min(g.measureText(zeilen[0]).width + 44, 900);
    l.width = w; l.height = 72; g.font = '600 44px Bahnschrift, DINish, "DIN Alternate", Arial, sans-serif';
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, 72); g.fillStyle = '#1d3f8c'; g.fillRect(4, 4, w - 8, 64);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(zeilen[0], w / 2, 38, w - 30); h = .3; b = h * w / 72;
  } else if (art === 'haltname') {
    const f = '600 40px Bahnschrift, DINish, "DIN Alternate", Arial, sans-serif'; g.font = f; const w = Math.min(g.measureText(zeilen[0]).width + 36, 700); l.width = w; l.height = 64; g.font = f;
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, 64); g.strokeStyle = '#127a3c'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, 58); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(zeilen[0], w / 2, 34, w - 24); h = .2; b = h * w / 64;
  } else if (art === 'verbot') { // Zeichen 250 (alle Fahrzeuge) oder 260 (Krafträder und Autos)
    l.width = l.height = 256; g.fillStyle = '#c1121c'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 94, 0, 7); g.fill(); g.fillStyle = g.strokeStyle = '#111'; g.lineCap = g.lineJoin = 'round';
    if (zeilen[0] !== 'alle') { g.beginPath(); g.moveTo(66, 176); g.lineTo(66, 160); g.lineTo(80, 154); g.lineTo(96, 134); g.lineTo(148, 134); g.lineTo(168, 153); g.lineTo(190, 158); g.lineTo(190, 176); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(92, 153); g.lineTo(101, 141); g.lineTo(118, 141); g.lineTo(118, 153); g.fill(); g.beginPath(); g.moveTo(125, 153); g.lineTo(125, 141); g.lineTo(145, 141); g.lineTo(156, 153); g.fill(); for (const x of [92, 164]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 177, 14, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x, 177, 10, 0, 7); g.fill(); }
      g.lineWidth = 6; for (const x of [99, 155]) { g.beginPath(); g.arc(x, 108, 13, 0, 7); g.stroke(); } g.lineWidth = 8; g.beginPath(); g.moveTo(99, 108); g.lineTo(118, 93); g.lineTo(142, 93); g.lineTo(155, 108); g.moveTo(144, 84); g.lineTo(150, 98); g.moveTo(112, 88); g.lineTo(128, 72); g.lineTo(143, 84); g.stroke(); g.beginPath(); g.arc(132, 61, 9, 0, 7); g.fill(); }
    b = h = .6;
  } else if (art === 'zusatz') { // weißes Zusatzzeichen
    l.width = 384; l.height = 40 + zeilen.length * 58; g.fillStyle = '#111'; g.fillRect(0, 0, l.width, l.height); g.fillStyle = '#fff'; g.fillRect(6, 6, l.width - 12, l.height - 12); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 48px DINish, Bahnschrift, Arial, sans-serif'; zeilen.forEach((z, i) => g.fillText(z, 192, 51 + i * 58, 350)); b = .6; h = .6 * l.height / l.width;
  } else if (art === 'maxh') { // Zeichen 265, zulässige Höhe
    l.width = l.height = 256; g.fillStyle = '#c1121c'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill(); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 62px Bahnschrift, DINish, "DIN Alternate", Arial, sans-serif'; g.fillText(zeilen[0], 128, 132, 170); for (const s of [1, -1]) { g.beginPath(); g.moveTo(128 - 24, 128 - s * 88); g.lineTo(128 + 24, 128 - s * 88); g.lineTo(128, 128 - s * 50); g.fill(); } b = h = .62;
  } else if (art === 'ort') {
    l.width = 512; l.height = 330; g.fillStyle = '#111'; g.fillRect(0, 0, 512, 330); g.fillStyle = '#f6c400'; g.fillRect(9, 9, 494, 312);
    g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 92px Bahnschrift, DINish, "DIN Alternate", Arial, sans-serif'; g.fillText(zeilen[0], 256, zeilen[1] ? 125 : 165, 460);
    if (zeilen[1]) { g.font = '500 48px Bahnschrift, DINish, "DIN Alternate", Arial, sans-serif'; g.fillText(zeilen[1], 256, 235, 460); } b = 1.5; h = .97;
  } else {
    // Haltestellenschild (Zeichen 224): rund, gelb mit grünem Rand und grünem H
    l.width = l.height = 256; g.fillStyle = '#127a3c'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#f6d400'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill();
    g.fillStyle = '#127a3c'; g.font = '800 170px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 128, 138); b = h = .52;
  }
  const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const e = { stoff: new THREE.MeshLambertMaterial({ map: t, alphaTest: art === 'halt' || art === 'maxh' || art === 'verbot' ? .5 : 0 }), b, h }; schilder.set(k, e); return e;
}
export const HECKENSTOFF = [heckenStoff(), heckenStoff(), heckenStoff()]; // Thuja, Kirschlorbeer, Hainbuche
/** Bruchsteinquader, dunkel und bemoost, für alte Bahnbauten */
const mauerwerk = (name, b, h) => schluessel(name, mitKoernung(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), `vec3 zn=(vec4(vNormal,0.)*viewMatrix).xyz;/* aus der Fläche, nicht aus Ableitungen: die rauschen */float zu=dot(vWelt.xz,normalize(vec2(-zn.z,zn.x)+1e-6));vec2 zq=vec2(zu/${b},vWelt.y/${h});zq.x+=.5*mod(floor(zq.y),2.)+.3*zuf(vec2(floor(zq.y),3.));vec2 zf=fract(zq),zw=fwidth(zq);float klar=1.-smoothstep(.3,1.,max(zw.x,zw.y)),fuge=max(1.-smoothstep(.02,.04+zw.x,min(zf.x,1.-zf.x)),1.-smoothstep(.04,.08+zw.y,min(zf.y,1.-zf.y))),st=zuf(floor(zq));diffuseColor.rgb*=.72+.56*mix(.5,st,klar);diffuseColor.rgb*=.8+.4*korn(vec2(zu,vWelt.y)*9.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.09,.08),fuge*.6*klar);float moos=smoothstep(.52,.78,rau(vec2(zu,vWelt.y)*.9));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.12,.05),moos*.34);`));
export const QUADER = mauerwerk('quader', '.62', '.31');
/** Bruchstein der Stadtmauer: kleinere, unregelmäßige Steine */
export const BRUCH = mauerwerk('bruch', '.36', '.19');
/** Ziegelmauerwerk in Weltkoordinaten: 25 mal 8 cm, versetzt, mit hellen Fugen; aus der Ferne glatt */
export const ZIEGEL = schluessel('ziegel', mitKoernung(new THREE.MeshLambertMaterial({ color: '#8a4a36', side: THREE.DoubleSide }), `vec3 zn=(vec4(vNormal,0.)*viewMatrix).xyz;/* aus der Fläche, nicht aus Ableitungen: die rauschen */float zu=dot(vWelt.xz,normalize(vec2(-zn.z,zn.x)+1e-6));vec2 zq=vec2(zu/.25,vWelt.y/.083);zq.x+=.5*mod(floor(zq.y),2.);vec2 zf=fract(zq),zw=fwidth(zq);float klar=1.-smoothstep(.25,.9,max(zw.x,zw.y)),fuge=max(1.-smoothstep(.04,.04+zw.x+.01,min(zf.x,1.-zf.x)),1.-smoothstep(.1,.1+zw.y+.01,min(zf.y,1.-zf.y)));diffuseColor.rgb*=.78+.44*mix(.5,zuf(floor(zq)),klar);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.47,.42),mix(.22,fuge*.85,klar));diffuseColor.rgb*=.85+.3*rau(vWelt.xz*.7+vWelt.y*.5);`));
