// Le moteur 3D de l'accueil et du paywall. Une seule horloge T : tout le mouvement en dépend.
import * as THREE from 'three';
import ressources from './ressources.json';

export { THREE };
export const REDUIT = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** La scène est créée une seule fois, puis posée dans la page par `demarre`. */
export const tel = document.createElement('main');
tel.id = 'accueil3d';
tel.innerHTML = `<canvas id="toile" aria-hidden="true"></canvas><div id="page"></div>
<div id="haut" hidden><button id="ret" aria-label="Revenir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><div id="jauge"><i></i></div></div>
<div id="charge"><span>On épluche les légumes</span><div><i></i></div></div>`;
export const trouve = (s) => tel.querySelector(s);
export const V3 = THREE.Vector3;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const doux = (k) => {
  k = clamp(k);
  return k * k * k * (k * (k * 6 - 15) + 10);
};
export const ramp = (x, a, b) => doux((x - a) / (b - a));
export const elan = (k) => {
  k = clamp(k);
  return 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2;
};
export const rebond = (t, f = 9, a = 4) => (t <= 0 ? 0 : 1 - Math.exp(-a * t) * Math.cos(f * t));
const TAU = Math.PI * 2,
  OR = Math.PI * (3 - Math.sqrt(5));
export { TAU, OR };

/* ---------- Rendu ---------- */
export const rendu = new THREE.WebGLRenderer({ canvas: trouve('#toile'), antialias: true, powerPreference: 'high-performance' });
rendu.toneMapping = THREE.NeutralToneMapping;
rendu.toneMappingExposure = 1.02;
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = THREE.PCFSoftShadowMap;
rendu.autoClear = false;
export const monde = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(30, 0.46, 0.1, 80);
export const taille = { W: 1, H: 1, dpr: 1 };
let dprMax = Math.min(devicePixelRatio || 1, 2);
export function mesure() {
  taille.W = tel.clientWidth;
  taille.H = tel.clientHeight;
  const { W, H } = taille;
  rendu.setPixelRatio(dprMax);
  rendu.setSize(W, H, false);
  cam.aspect = W / H;
  // Champ horizontal constant : la composition garde sa largeur sur tous les téléphones.
  cam.fov = (2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(12.2)) / Math.min(cam.aspect, 0.62)) * 180) / Math.PI;
  cam.updateProjectionMatrix();
}

/* Studio : des panneaux lumineux dont les reflets dessinent les formes. */
{
  const s = new THREE.Scene(),
    p = (c, i, x, y, z, w, h) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
  s.background = new THREE.Color('#8f857c');
  p('#fff3e0', 9, -5, 5, 4, 4, 5);
  p('#ffffff', 5, 0, 8, 0, 7, 5);
  p('#ffd9cc', 4, 6, 1, 3, 2, 6);
  p('#e4e0ff', 5, 3, 3, -6, 6, 3);
  p('#fff6e8', 1.4, 0, -6, 2, 12, 9);
  const g = new THREE.PMREMGenerator(rendu);
  monde.environment = g.fromScene(s, 0.03).texture;
  monde.environmentIntensity = 0.62;
  g.dispose();
}
export const soleil = new THREE.DirectionalLight('#fff0dc', 2.5);
soleil.castShadow = true;
soleil.shadow.mapSize.set(1536, 1536);
soleil.shadow.radius = 5;
soleil.shadow.bias = -0.0006;
soleil.shadow.normalBias = 0.03;
Object.assign(soleil.shadow.camera, { left: -3.8, right: 3.8, top: 5.2, bottom: -3.2, near: 1, far: 26 });
soleil.position.set(-4.5, 10, 6);
monde.add(soleil, soleil.target);
export const lueur = new THREE.PointLight('#ffa445', 0, 7, 1.6);
lueur.position.set(0, 1.5, 0);
monde.add(lueur);
const contre = new THREE.DirectionalLight('#ffe9f2', 1.1);
contre.position.set(4, 3, -6);
monde.add(contre);

/* Ciel : deux couleurs, un halo et un grain très fin contre les bandes. */
const uCiel = {
  haut: { value: new THREE.Color() },
  bas: { value: new THREE.Color() },
  halo: { value: new THREE.Color() },
  c: { value: new THREE.Vector3(0.5, 0.62, 0.5) },
  asp: { value: 1 },
  ray: { value: 0 },
  tps: { value: 0 },
  onde: { value: 9 },
  haut0: { value: new THREE.Color() },
  bas0: { value: new THREE.Color() },
  halo0: { value: new THREE.Color() },
  c0: { value: new THREE.Vector3(0.5, 0.6, 0.4) },
  iris: { value: 9 },
};
/** Rayons de soleil derrière l'œuvre (0 à 1) et onde de choc : son départ, en secondes. */
export const eclat = { ray: 0, but: 0, onde: -9 };
const ciel = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: uCiel,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:
      'varying vec2 v;uniform vec3 haut,bas,halo,c,haut0,bas0,halo0,c0;uniform float iris;uniform float asp,ray,tps,onde;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}vec3 ciel(vec3 ht,vec3 bs,vec3 hl,vec3 q){vec2 d=(v-q.xy)*vec2(asp,1.);return mix(mix(bs,ht,smoothstep(.05,.95,v.y)),hl,exp(-dot(d,d)/(q.z*q.z)));}void main(){vec2 d=(v-c.xy)*vec2(asp,1.);vec3 k=ciel(haut,bas,halo,c);float l=length(d),an=atan(d.y,d.x);float f=smoothstep(-.25,.35,sin(an*9.+tps*.16))*.6+smoothstep(-.1,.5,sin(an*5.-tps*.11))*.4;k=mix(k,halo,ray*f*.8*smoothstep(1.05,.1,l));k=mix(k,vec3(1.,.97,.88),exp(-pow((l-onde)/.035,2.))*max(0.,1.-onde*1.15)*.9);float q=length(d);if(iris<2.){float m=smoothstep(iris-.012,iris+.012,q);k+=halo*.28*exp(-pow((q-iris)/.05,2.))*(1.-m);k=mix(k,ciel(haut0,bas0,halo0,c0)*(1.-.22*smoothstep(.16,0.,q-iris)),m);}k+=(h(gl_FragCoord.xy)-.5)/140.;gl_FragColor=vec4(k,1.);}',
  }),
);
ciel.renderOrder = -10;
ciel.frustumCulled = false;
monde.add(ciel);
const matSol = new THREE.ShadowMaterial({ color: '#3a1d10', opacity: 0.2 });
export const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), matSol);
sol.rotation.x = -Math.PI / 2;
sol.receiveShadow = true;
monde.add(sol);

/* ---------- Matière et maillages ---------- */
/** Peau commune : la rugosité et le vernis viennent du modèle, et un liseré doux imite la lumière qui traverse les légumes. */
const peau = (opts = {}, liquide) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...opts });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 matiere;varying vec2 vMat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=matiere;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMat;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vMat.x,.16,vMat.y*.75);')
      .replace(
        '#include <emissivemap_fragment>',
        'float lis=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),2.6);totalEmissiveRadiance+=diffuseColor.rgb*(.05+.42*lis);',
      );
  };
  return m;
};
export const MAT = peau();
export const geos = {};
/** Les polices sont embarquées : la page n'a besoin d'aucun fichier ni du réseau. */
export const polices = () =>
  Promise.all(
    Object.entries(ressources.polices).map(async ([weight, b64]) => {
      const f = new FontFace(
        'Nunito3D',
        Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)),
        { weight },
      );
      document.fonts.add(await f.load());
    }),
  ).catch(() => {});
export function charge(nom) {
  const b = Uint8Array.from(atob(ressources.maillages[nom]), (c) => c.charCodeAt(0)).buffer,
    d = new DataView(b),
    nv = d.getUint32(0, true),
    ni = d.getUint32(4, true),
    k = d.getFloat32(8, true);
  let o = 12;
  const p = new Int16Array(b, o, nv * 4);
  o += nv * 8;
  const n = new Int8Array(b, o, nv * 4);
  o += nv * 4;
  const c = new Uint8Array(b, o, nv * 4);
  o += nv * 4;
  const I = new Uint16Array(b.slice(o, o + ni * 2)),
    P = new Float32Array(nv * 3),
    N = new Float32Array(nv * 3),
    C = new Float32Array(nv * 3),
    M = new Float32Array(nv * 2),
    col = new THREE.Color();
  for (let i = 0; i < nv; i++) {
    for (let j = 0; j < 3; j++) {
      P[i * 3 + j] = (p[i * 4 + j] / 32767) * k;
      N[i * 3 + j] = n[i * 4 + j] / 127;
    }
    col.setRGB(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255, THREE.SRGBColorSpace);
    col.toArray(C, i * 3);
    M[i * 2] = c[i * 4 + 3] / 255;
    M[i * 2 + 1] = n[i * 4 + 3] / 127;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('matiere', new THREE.BufferAttribute(M, 2));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeBoundingSphere();
  return (geos[nom] = g);
}
export const objet = (nom, parent = monde, mat = MAT) => {
  const m = new THREE.Mesh(geos[nom], mat);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};

/* ---------- Les légumes : toujours les mêmes, qui changent d'œuvre ---------- */
// Rangés par couleur, du rouge au violet : chaque œuvre s'en sert comme d'une palette.
export const SORTES = [
  'tomate',
  'piment',
  'fruits-rouges',
  'patate-douce',
  'carotte',
  'orange',
  'courge',
  'oignon',
  'mais',
  'citron',
  'poivron',
  'champignon',
  'poire',
  'avocat',
  'petits-pois',
  'salade',
  'courgette',
  'epinards',
  'brocoli',
  'chou-rouge',
  'aubergine',
  'betterave',
  'radis',
];
/* ---------- Le voyage : les écrans sont des lieux posés côte à côte, et la caméra va de l'un à l'autre ---------- */
export const lieu = { x: 0, cam: 0 };
let trajet = { a: 0, t: -9, d: 1 };
export function voyage(x, d = 1.25) {
  trajet = { a: lieu.cam, t: T, d };
  lieu.x = x;
  if (d < 0.02) lieu.cam = x;
}
const PAR = 7;
export const N = SORTES.length * PAR;
const lots = [],
  vus = new Array(SORTES.length).fill(0),
  pos = new Float32Array(N * 3),
  dep = new Float32Array(N * 3),
  ech = new Float32Array(N),
  ech0 = new Float32Array(N),
  rot = [],
  rot0 = [];
const _m = new THREE.Matrix4(),
  _p = new V3(),
  _s = new V3(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _q2 = new THREE.Quaternion();
/** Une forme remplit ce brouillon pour le légume i : position, orientation, taille. */
export const but = {
  p: new V3(),
  q: new THREE.Quaternion(),
  s: 1,
  tourne(x, y, z) {
    this.q.setFromEuler(_e.set(x, y, z));
  },
  vers(n, tour = 0) {
    this.q.setFromUnitVectors(HAUT, n);
    this.q.multiply(_q2.setFromAxisAngle(HAUT, tour));
  },
};
export const HAUT = new V3(0, 1, 0);
export const hasard = (i, k = 1) => {
  const x = Math.sin(i * 127.1 * k + 311.7 * k) * 43758.5453;
  return x - Math.floor(x);
};
let forme = null,
  tForme = 0,
  retardDe = null,
  duree = 1.35,
  vol = 1;
export function semis() {
  SORTES.forEach((s) => {
    const l = new THREE.InstancedMesh(geos[s], MAT, PAR);
    l.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    l.castShadow = l.receiveShadow = true;
    l.frustumCulled = false;
    monde.add(l);
    lots.push(l);
  });
  for (let i = 0; i < N; i++) {
    rot.push(new THREE.Quaternion());
    rot0.push(new THREE.Quaternion());
    const a = hasard(i, 3) * Math.PI * 2,
      h = hasard(i, 5);
    pos.set([Math.cos(a) * (1.2 + h * 2.6), 2.4 + h * 7, Math.sin(a) * (1.2 + h * 2.2)], i * 3);
    ech[i] = 0.3;
    rot[i].setFromEuler(_e.set(a, i, a * 2));
  }
}
/** Nouvelle œuvre : chaque légume part d'où il est et rejoint sa place par une courbe. */
export function assemble(f, { retard = (i) => (i / N) * 0.55, temps = 1.4, courbe = 1 } = {}) {
  forme = f;
  tForme = T;
  retardDe = retard;
  duree = temps;
  vol = courbe;
  dep.set(pos);
  ech0.set(ech);
  for (let i = 0; i < N; i++) rot0[i].copy(rot[i]);
}
/** Les légumes restent où ils sont et s'effacent une fois hors du cadre. */
export function efface(r = 0.9) {
  assemble(
    (i, t, b) => {
      b.p.fromArray(dep, i * 3);
      b.p.x -= lieu.x;
      b.q.copy(rot0[i]);
      b.s = ech0[i] * (1 - ramp(t, r, r + 0.25));
    },
    { retard: () => 0, temps: 0.001, courbe: 0 },
  );
}
function legumes() {
  if (!forme) return;
  const t = T - tForme;
  vus.fill(0);
  for (let i = 0; i < N; i++) {
    but.s = 0.3;
    but.q.identity();
    forme(i, t, but);
    but.p.x += lieu.x;
    const k = doux((t - retardDe(i)) / duree),
      j = i * 3;
    if (k < 1) {
      const arc = Math.sin(Math.PI * k) * vol,
        a = i * OR + t * 1.5,
        tour = (hasard(i) - 0.5) * 5 * (1 - k);
      pos[j] = lerp(dep[j], but.p.x, k) + Math.cos(a) * arc * 0.7;
      pos[j + 1] = lerp(dep[j + 1], but.p.y, k) + arc * (0.35 + hasard(i, 2) * 0.8);
      pos[j + 2] = lerp(dep[j + 2], but.p.z, k) + (0.4 + Math.sin(a)) * arc * 0.8;
      ech[i] = lerp(ech0[i], but.s, k);
      rot[i]
        .copy(rot0[i])
        .slerp(but.q, k)
        .multiply(_q.setFromEuler(_e.set(tour * Math.sin(Math.PI * k), tour * 1.4 * Math.sin(Math.PI * k), 0)));
    } else {
      but.p.toArray(pos, j);
      ech[i] = but.s;
      rot[i].copy(but.q);
    }
    // Un légume caché ne coûte rien : seuls les visibles partent à la carte graphique.
    if (ech[i] < 0.004) continue;
    const l = (i / PAR) | 0;
    _m.compose(_p.fromArray(pos, j), rot[i], _s.setScalar(ech[i]));
    lots[l].setMatrixAt(vus[l]++, _m);
  }
  lots.forEach((l, n) => {
    l.count = vus[n];
    l.visible = vus[n] > 0;
    l.instanceMatrix.needsUpdate = true;
  });
}

/* ---------- Accessoires : ils grandissent et s'effacent en douceur ---------- */
const acces = [];
const _v = new V3();
export const accessoire = (o, pivot) => {
  // Chaque objet a sa place dans le décor : `w` est le lieu où il a été posé.
  const w = new THREE.Group();
  w.add(o);
  monde.add(w);
  // `fixe` : l'objet se place lui-même dans le monde entier.
  const a = { o, w, fixe: false, k: 0, but: 0, v: 0, r: 0, porte: false, g: null };
  o.visible = false;
  acces.push(a);
  a.va = (b, r = 0) => {
    a.but = b;
    a.r = T + r;
    if (b && !a.porte && !a.fixe) w.position.x = lieu.x;
  };
  /** L'objet suit la caméra jusqu'au lieu suivant et glisse vers sa nouvelle pose. */
  a.emporte = () => {
    if (a.k < 0.05) return;
    const c = o.children[0];
    a.porte = true;
    a.g = { t: T, p: o.position.clone(), q: o.quaternion.clone(), cq: c.quaternion.clone(), cs: c.scale.x };
  };
  if (pivot) o.position.copy(pivot);
  return a;
};
function avanceAcces(dt) {
  for (const a of acces) {
    if (T >= a.r) {
      const f = a.but > a.k ? 90 : 160,
        am = a.but > a.k ? 13 : 24;
      const n = Math.max(1, Math.ceil(dt / 0.008));
      for (let i = 0; i < n; i++) {
        a.v += (((a.but - a.k) * f - a.v * am) * dt) / n;
        a.k += (a.v * dt) / n;
      }
    }
    if (a.fixe) a.w.position.x = 0;
    else if (a.porte) {
      a.w.position.x = lieu.cam;
      if (T - trajet.t >= trajet.d) {
        a.porte = false;
        a.w.position.x = lieu.x;
      }
    } else if (a.but && a.k < 0.004) a.w.position.x = lieu.x;
    if (a.g) {
      const k = doux((T - a.g.t) / 1.1),
        c = a.o.children[0];
      if (k >= 1) a.g = null;
      else {
        a.o.position.copy(_v.lerpVectors(a.g.p, a.o.position, k));
        a.o.position.y += Math.sin(Math.PI * k) * 0.7;
        a.o.quaternion.copy(_q2.copy(a.g.q).slerp(a.o.quaternion, k));
        c.quaternion.copy(_q2.copy(a.g.cq).slerp(c.quaternion, k));
        c.scale.setScalar(lerp(a.g.cs, c.scale.x, k));
      }
    }
    a.o.visible = a.k > 0.004;
    if (a.o.visible) a.o.scale.setScalar(Math.max(0.001, a.k));
  }
}

/* ---------- Gouttes et poussière de lumière ---------- */
const NG = 90,
  gou = [];
let lotG,
  iG = 0;
export function gouttes(x, y, z, couleurs, n = 24, force = 1) {
  for (let q = 0; q < n; q++) {
    const i = iG++ % NG,
      a = hasard(iG, 3) * TAU,
      h = 2.4 + hasard(iG, 4) * 3;
    gou[i] = {
      t: T,
      x: x + lieu.x,
      y,
      z,
      vx: Math.cos(a) * (0.5 + hasard(iG, 5) * 1.5) * force,
      vy: h * force,
      vz: Math.sin(a) * (0.5 + hasard(iG, 6) * 1.5) * force,
      s: 0.025 + hasard(iG, 7) * 0.045,
    };
    lotG.setColorAt(i, _c.set(couleurs[q % couleurs.length]));
  }
  lotG.instanceColor.needsUpdate = true;
}
const _c = new THREE.Color();
let poussiere;
/** Un pointillé au sol relie tous les lieux : on voit qu'on avance. */
function chemin() {
  const n = 220,
    l = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.055, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }),
      n,
    );
  for (let i = 0; i < n; i++) l.setMatrixAt(i, _m.makeTranslation(i * 0.5 + 3.5, 0.012, 0));
  l.frustumCulled = false;
  monde.add(l);
}
export function decorLeger() {
  chemin();
  lotG = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 0.2 }), NG);
  lotG.frustumCulled = false;
  monde.add(lotG);
  for (let i = 0; i < NG; i++) lotG.setColorAt(i, _c.set('#fff'));
  const n = 70,
    p = new Float32Array(n * 3),
    s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p.set([(hasard(i) - 0.5) * 9, hasard(i, 2) * 7, (hasard(i, 3) - 0.5) * 8], i * 3);
    s[i] = hasard(i, 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('g', new THREE.BufferAttribute(s, 1));
  poussiere = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: { t: { value: 0 }, e: { value: 1 }, u: { value: 0 }, c: { value: new THREE.Color('#fff') } },
      vertexShader:
        'attribute float g;uniform float t,e,u;varying float a;void main(){vec3 p=position;p.y=mod(p.y+t*(.05+g*.09),7.);p.x+=sin(t*.3+g*40.)*.3;p.x=mod(p.x-u+4.5,9.)-4.5;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=e*(2.+g*g*9.)*12./-m.z;a=(.22+.5*(1.-g))*smoothstep(0.,1.,p.y)*smoothstep(7.,5.5,p.y);}',
      fragmentShader: 'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,a*smoothstep(1.,.2,d));}',
    }),
  );
  poussiere.frustumCulled = false;
  monde.add(poussiere);
}
function avanceGouttes() {
  for (let i = 0; i < NG; i++) {
    const g = gou[i];
    let s = 0;
    if (g) {
      const t = T - g.t;
      s = g.s * Math.max(0, 1 - t / 1.3);
      _p.set(g.x + g.vx * t, g.y + g.vy * t - 4.6 * t * t, g.z + g.vz * t);
    }
    _m.compose(_p, _q.identity(), _s.setScalar(Math.max(s, 0.00001)));
    lotG.setMatrixAt(i, _m);
  }
  lotG.instanceMatrix.needsUpdate = true;
  poussiere.position.x = lieu.cam;
  poussiere.material.uniforms.u.value = lieu.cam;
  poussiere.material.uniforms.t.value = T;
  poussiere.material.uniforms.e.value = rendu.getPixelRatio();
}

/* ---------- Bouillon : une surface qui tourne et se creuse, avec la couleur des aliments ---------- */
export const uB = {
  ph: { value: 0 },
  w: { value: 0 },
  m: { value: 0 },
  c0: { value: new THREE.Color('#FFEBC1') },
  c1: { value: new THREE.Color('#FFEBC1') },
  c2: { value: new THREE.Color('#FFEBC1') },
  fin: { value: new THREE.Color('#FFEBC1') },
};
export function bouillon() {
  const g = new THREE.RingGeometry(0.001, 1.225, 96, 44);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.16 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uB);
    const f =
      'uniform float ph,w;varying vec2 vP;float H(vec2 p){float r=length(p)/1.225,a=atan(p.y,p.x);float q=a*3.+ph*3.+6.2*log(r+.12);float e=smoothstep(1.,.9,r)*smoothstep(0.,.18,r);return mix(.028,.075,w)*e*(sin(q)+.35*sin(2.*q+.8))-w*.36*exp(-r*r/.12);}';
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + f)
      .replace(
        '#include <beginnormal_vertex>',
        'vec2 P=position.xz;float d=.02;vec3 objectNormal=normalize(vec3(H(P-vec2(d,0.))-H(P+vec2(d,0.)),2.*d,H(P-vec2(0.,d))-H(P+vec2(0.,d))));',
      )
      .replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x,H(position.xz),position.z);vP=position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float ph,m;uniform vec3 c0,c1,c2,fin;varying vec2 vP;')
      .replace(
        '#include <color_fragment>',
        'float r=length(vP)/1.225,a=atan(vP.y,vP.x)+ph+2.1*log(r+.12);float s0=.5+.5*cos(a),s1=.5+.5*cos(a+2.094),s2=.5+.5*cos(a+4.188);s0*=s0;s1*=s1;s2*=s2;vec3 b=(c0*s0+c1*s1+c2*s2)/(s0+s1+s2);diffuseColor.rgb=mix(b,fin,m);',
      );
  };
  const o = new THREE.Mesh(g, m);
  o.receiveShadow = true;
  return o;
}

/* ---------- Caméra et ambiance ---------- */
const vue = { p: new V3(0, 3, 14), c: new V3(0, 2, 0), d: 0.17 },
  vueA = { p: new V3(), c: new V3(), d: 0 },
  vueB = { p: new V3(0, 3, 14), c: new V3(0, 2, 0), d: 0.17 };
let tVue = -9,
  dVue = 1.7;
const amb = {
    haut: new THREE.Color(),
    bas: new THREE.Color(),
    halo: new THREE.Color(),
    ombre: new THREE.Color('#3a1d10'),
    sol: 0,
    op: 0.2,
    x: 0.5,
    y: 0.62,
    r: 0.4,
  },
  ambA = {},
  ambB = {};
let tAmb = -9,
  dAmb = 1.2;
/** Tour de caméra propre à un écran, ajouté à celui du doigt. */
export const orbite = { a: 0 };
export const pointe = { x: 0, y: 0, vx: 0, vy: 0, tour: 0, elan: 0, on: 0, k: 0, m: new V3() };
/** Le doigt, ramené sur le plan z = 0,4 de la scène. */
function doigt() {
  const p = pointe;
  p.k = lerp(p.k, p.on, 0.12);
  if (p.k < 0.01) return;
  _p.set(p.x, -p.y, 0.5).unproject(cam).sub(cam.position);
  _p.multiplyScalar((0.4 - cam.position.z) / _p.z).add(cam.position);
  p.m.lerp(_p, 0.3);
}
export function regarde(p, c, d = 0.17, s = 1.25) {
  const k = Math.max(1, cam.aspect / 0.462) ** 0.85;
  vueA.p.copy(vue.p);
  vueA.c.copy(vue.c);
  vueA.d = vue.d;
  vueB.c.set(...c);
  vueB.p
    .set(...p)
    .sub(vueB.c)
    .multiplyScalar(k)
    .add(vueB.c);
  vueB.d = d + (d > 0.1 ? clamp((cam.aspect - 0.48) * 0.3, 0, 0.025) : 0);
  tVue = T;
  dVue = s;
}
/** Comme `regarde`, mais le point visé tombe exactement à `y` pixels du haut : pour caler l'œuvre entre deux textes. */
export function vise(p, c, y, s) {
  regarde(p, c, 0, s);
  vueB.p.set(...p);
  vueB.d = 0.5 - y / taille.H;
}
const COUL = ['haut', 'bas', 'halo', 'ombre'];
let tIris = -9;
export function ambiance(a, s = 1.2, iris = true) {
  if (iris && s > 0.1) {
    for (const [k, u] of [
      ['haut', 'haut0'],
      ['bas', 'bas0'],
      ['halo', 'halo0'],
    ])
      uCiel[u].value.copy(amb[k]);
    uCiel.c0.value.set(amb.x, 1 - amb.y, amb.r);
    tIris = T;
  }
  for (const k in amb) {
    ambA[k] = amb[k].isColor ? amb[k].clone() : amb[k];
    ambB[k] = a[k] === undefined ? (k === 'ombre' ? new THREE.Color('#3a1d10') : k === 'sol' ? 0 : ambA[k]) : a[k];
    if (COUL.includes(k) && !ambB[k].isColor) {
      ambB[k] = new THREE.Color();
      ambB[k].setStyle(a[k], THREE.LinearSRGBColorSpace);
    }
  }
  if (a.op === undefined) ambB.op = 0.2;
  tAmb = T;
  dAmb = s;
}
let penche = 0;
function avanceVue() {
  const k = doux((T - tVue) / dVue),
    iris = (T - tIris) / 1.05,
    h = doux((T - tAmb) / dAmb);
  uCiel.iris.value = iris >= 1 ? 9 : 1.35 * clamp(iris) ** 1.9;
  vue.p.lerpVectors(vueA.p, vueB.p, k);
  vue.c.lerpVectors(vueA.c, vueB.c, k);
  vue.d = lerp(vueA.d, vueB.d, k);
  for (const c in amb)
    if (ambB[c] !== undefined) {
      if (amb[c].isColor) amb[c].lerpColors(ambA[c], ambB[c], c !== 'ombre' && iris < 1 ? 1 : h);
      else amb[c] = lerp(ambA[c], ambB[c], iris < 1 && (c === 'x' || c === 'y' || c === 'r') ? 1 : h);
    }
  uCiel.haut.value.copy(amb.haut);
  uCiel.bas.value.copy(amb.bas);
  uCiel.halo.value.copy(amb.halo);
  uCiel.c.value.set(amb.x, 1 - amb.y, amb.r);
  uCiel.asp.value = cam.aspect;
  eclat.ray = lerp(eclat.ray, eclat.but, 0.07);
  uCiel.ray.value = eclat.ray;
  uCiel.tps.value = T;
  uCiel.onde.value = Math.min(9, (T - eclat.onde) * 0.95);
  matSol.color.copy(amb.ombre);
  matSol.opacity = amb.op;
  sol.position.y = amb.sol;
  pointe.vx = lerp(pointe.vx, pointe.x, 0.05);
  pointe.vy = lerp(pointe.vy, pointe.y, 0.05);
  pointe.tour += pointe.elan;
  pointe.elan *= 0.92;
  pointe.tour *= 0.985;
  _p.copy(vue.p).sub(vue.c);
  const a = Math.sin(T * 0.23) * 0.045 + pointe.vx * 0.1 + pointe.tour + orbite.a;
  _p.applyAxisAngle(HAUT, a);
  _p.y += Math.sin(T * 0.31) * 0.12 + pointe.vy * 0.3;
  const kt = clamp((T - trajet.t) / trajet.d),
    avant = lieu.cam;
  lieu.cam = lerp(trajet.a, lieu.x, doux(kt));
  cam.position.copy(_p).add(vue.c);
  cam.position.x += lieu.cam;
  // Le regard devance un peu le mouvement, comme un travelling tenu à la main.
  _p.copy(vue.c);
  penche = lerp(penche, clamp((lieu.cam - avant) * 3.2, -0.9, 0.9), 0.14);
  _p.x += lieu.cam + penche;
  cam.lookAt(_p);
  cam.updateMatrixWorld();
  sol.position.x = lieu.cam;
  const { W, H } = taille;
  cam.setViewOffset(W, H, 0, Math.round(vue.d * H * 10) / 10, W, H);
  soleil.target.position.copy(vue.c);
  soleil.target.position.x += lieu.cam;
  soleil.target.position.y = Math.max(1.2, vue.c.y - 0.4);
  soleil.position.set(-3, 11, 5).add(soleil.target.position);
}

/* ---------- Horloge ---------- */
export let T = 0;
/** Ce qui vit d'un écran à l'autre, sans jamais s'arrêter. */
export const toujours = [];
let plans = [],
  boucles = [];
export const etat = { scene: null };
export const apres = (s, fn, toujours) => plans.push({ t: T + s, fn, de: toujours ? null : etat.scene });
export const chaque = (fn) => boucles.push({ fn, de: etat.scene });
export const oublie = () => {
  boucles = [];
};
export function pas(dt) {
  T += dt;
  const dus = plans.filter((p) => p.t <= T);
  plans = plans.filter((p) => p.t > T);
  for (const p of dus) if (p.de === null || p.de === etat.scene) p.fn();
  // La caméra d'abord : ce qui la suit à l'écran n'a jamais une image de retard.
  avanceVue();
  const b = boucles;
  boucles = [];
  const g = b.filter((x) => x.de === etat.scene && x.fn(dt) !== false);
  boucles = g.concat(boucles);
  uB.ph.value += dt * (0.3 + uB.w.value * 6);
  etat.scene?.tic?.(T - etat.scene.t0, dt);
  doigt();
  legumes();
  avanceAcces(dt);
  for (const f of toujours) f(dt);
  avanceGouttes();
}
export const dessine = () => {
  rendu.clear();
  rendu.render(monde, cam);
};
/** Si le téléphone peine, la netteté baisse un peu : la fluidité passe avant. */
let lent = 0,
  sage = 0;
export const adapte = (ms) => {
  if (T < 2) return;
  lent = lerp(lent || 16, ms, 0.05);
  sage += ms;
  if (lent > 21 && sage > 1500 && dprMax > 1) {
    dprMax = Math.max(1, dprMax - 0.3);
    sage = 0;
    lent = 16;
    mesure();
    if (dprMax < 1.5 && soleil.shadow.map) {
      soleil.shadow.mapSize.set(1024, 1024);
      soleil.shadow.map.dispose();
      soleil.shadow.map = null;
    }
  }
};

/* ---------- Textes ---------- */
export const anime = (el, etapes, d, r = 0, c = 'cubic-bezier(.2,.8,.25,1)') =>
  el.animate(etapes, { duration: REDUIT ? 1 : d * 1000, delay: REDUIT ? 0 : r * 1000, easing: c, fill: 'both' });
/** Le sens de la marche : 1 vers l'avant, -1 quand on revient. */
export const sens = { x: 1 };
export const monte = (el, r = 0, d = 0.7) =>
  anime(
    el,
    [
      { opacity: 0, transform: `translateX(${sens.x * 30}px)` },
      { opacity: 1, transform: 'none' },
    ],
    d,
    r,
  );
export const titre = (el, r = 0) => {
  const mots = el.textContent.split(' ');
  el.setAttribute('aria-label', el.textContent);
  el.textContent = '';
  mots.forEach((m, i) => {
    const s = document.createElement('span');
    s.className = 'mot';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = m;
    el.append(s, i < mots.length - 1 ? ' ' : '');
    anime(
      s,
      [
        { opacity: 0, transform: `translateX(${sens.x * 1.1}em)` },
        { opacity: 1, transform: 'none' },
      ],
      0.7,
      r + i * 0.055,
    );
  });
};
export const compte = (fn, a, b, d) => {
  const t0 = T;
  chaque(() => {
    const k = 1 - (1 - clamp((T - t0) / d)) ** 3;
    fn(lerp(a, b, k));
    return k < 1;
  });
};
