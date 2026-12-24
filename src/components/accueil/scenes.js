import * as M from './moteur.js';
import {
  THREE,
  V3,
  T,
  N,
  TAU,
  OR,
  HAUT,
  clamp,
  lerp,
  doux,
  ramp,
  rebond,
  elan,
  hasard,
  tel,
  taille,
  SORTES,
  objet,
  accessoire,
  assemble,
  regarde,
  vise,
  ambiance,
  apres,
  chaque,
  gouttes,
  anime,
  monte,
  titre,
  compte,
  trouve,
  uB,
} from './moteur.js';
import { recettes as R, melanges as MARIAGES } from './recettes.json';
import joie from '@/assets/images/brocco/anim-joie.webp';
import repos from '@/assets/images/brocco/anim-repos.webp';
import salut from '@/assets/images/brocco/anim-salut.webp';
import sac from '@/assets/images/objets/courses.webp';
import marmite from '@/assets/images/objets/cuisine.webp';
import assiette from '@/assets/images/objets/plat.webp';
import lait from '@/assets/images/objets/scan.webp';

/** Ce que l'app fournit : prix, marges de l'écran et actions. Rempli par `demarre`. */
let app = {};
const src = (image) => image?.uri ?? image;
const NB = '\u00A0';
const eur = (n) => n.toFixed(2).replace('.', ',') + NB + '€';
const page = trouve('#page'),
  haut = trouve('#haut');
const rep = { plat: 'curry-pois-chiches', prix: 0, mois: false };
const SCENES = {},
  ORDRE = [];
const def = (id, nom, o) => {
  SCENES[id] = { id, nom, ...o };
  ORDRE.push(id);
};
let el = null;
const q = (s) => el.querySelector(s);
const P = {}; // accessoires

/** Change d'écran : le texte s'efface, les légumes et la caméra voyagent vers l'œuvre suivante. */
let verrou = -1;
function va(id) {
  if (T < verrou) return;
  verrou = T + 0.45;
  const s = SCENES[id],
    vieux = el,
    passe = M.etat.scene;
  if (vieux) {
    vieux.style.pointerEvents = 'none';
    vieux.inert = true;
    anime(vieux, [{ opacity: 1 }, { opacity: 0 }], 0.28, 0, 'ease-out').onfinish = () => vieux.remove();
  }
  M.oublie();
  el = document.createElement('section');
  el.className = s.nuit ? 'nuit' : '';
  el.innerHTML = s.html();
  page.append(el);
  M.etat.scene = s;
  s.t0 = T;
  for (const k in P) if (!(s.garde || []).includes(k)) P[k].va(0);
  const n = ORDRE.indexOf(id);
  haut.hidden = n < 1 || n === ORDRE.length - 1;
  haut.classList.toggle('nuit', !!s.nuit);
  haut.querySelector('i').style.transform = `scaleX(${n / (ORDRE.length - 2)})`;
  if (passe) P.plat0.o.children[0].rotation.z = 0;
  if (P.plat0) P.plat0.o.children[0].rotation.z = 0;
  M.eclat.but = 0;
  M.soleil.intensity = 2.5;
  M.lueur.intensity = 0;
  M.monde.environmentIntensity = 0.62;
  ambiance(s.ciel, passe ? 1.3 : 0.01);
  s.entre(passe);
}
const suite = (id, texte = 'Continuer') => `<div class="b"><button class="go" data-va="${id}">${texte}</button></div>`;
const liens = (r = 1) =>
  el.querySelectorAll('[data-va]').forEach((b) => {
    b.onclick = () => va(b.dataset.va);
    monte(b, r);
  });
const ecrit = (r = 0.45) => {
  titre(q('h1'), r);
  el.querySelectorAll('.t p').forEach((p, i) => monte(p, r + 0.4 + i * 0.12));
};
const v = new V3(),
  w = new V3(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler();

/* ===== 1. Ouverture : des légumes bien rangés, la marmite avale tout, puis une rosace éclôt ===== */
const T1 = 0.8,
  TB = 2.6,
  CF = new V3(0, 3.62, -0.35); // départ de l'aspiration, éclosion, cœur de la rosace
const pouls = [-9]; // dernier changement de plat : une vague part du cœur
/** Le rangement du début : une sorte par ligne, du violet au rouge. */
const LIGNES = [
  'chou-rouge',
  'aubergine',
  'brocoli',
  'courgette',
  'avocat',
  'salade',
  'citron',
  'mais',
  'orange',
  'carotte',
  'tomate',
  'fruits-rouges',
  'betterave',
];
/** La rosace : trois anneaux réguliers, du rouge au vert. Les autres légumes attendent leur tour. */
const ANNEAUX = [
  { sortes: ['tomate', 'fruits-rouges'], r: 1.5, s: 0.27, sens: 1 },
  { sortes: ['orange', 'citron'], r: 2.06, s: 0.33, sens: -1 },
  { sortes: ['brocoli', 'chou-rouge', 'salade'], r: 2.68, s: 0.34, sens: 1 },
];
const PLACES = Array.from({ length: N }, (_, i) => {
  const sorte = SORTES[(i / 7) | 0],
    j = i % 7,
    n = ANNEAUX.findIndex((a) => a.sortes.includes(sorte)),
    a = ANNEAUX[n];
  return { ligne: LIGNES.indexOf(sorte), j, n, a, angle: a ? ((j * a.sortes.length + a.sortes.indexOf(sorte)) / (7 * a.sortes.length)) * TAU : 0 };
});
const cache = (b) => {
  b.p.copy(CF);
  b.s = 0;
};
const rosace = (i, t, b, ouvre = 1) => {
  const { n, a, angle } = PLACES[i];
  if (!a) return cache(b);
  const o = (T - pouls[0]) * 4.2 - a.r,
    vague = Math.exp(-o * o * 3.2),
    k = angle + a.sens * (t * 0.09 + (1 - ouvre) * 2.4),
    r = a.r * ouvre * (1 + 0.012 * Math.sin(t * 1.5 - n));
  b.p.set(Math.cos(k) * r, Math.sin(k) * r, 0.5 - n * 0.28 + vague * 0.45).add(CF);
  b.s = a.s * (1 + vague * 0.2);
  const p = M.pointe.k;
  if (p > 0.01) {
    const dx = b.p.x - M.pointe.m.x,
      dy = b.p.y - M.pointe.m.y,
      d = Math.hypot(dx, dy) + 0.001,
      f = p * Math.exp(-d * d * 1.5);
    b.p.x += (dx / d) * f * 0.45;
    b.p.y += (dy / d) * f * 0.45;
    b.p.z += f * 0.9;
    b.s *= 1 + f * 0.25;
  }
  b.vers(v.set(Math.cos(k), Math.sin(k), 0.55).normalize(), t * 0.3 * a.sens);
};
/** Des anneaux nets, un légume de chaque sorte par anneau : [rayon, taille]. `visible(n)` va de 0 à 1. */
const anneaux = (cx, cy, z, tailles, visible) => (i, t, b) => {
  const n = i % 7,
    sorte = (i / 7) | 0,
    a = tailles[n];
  if (!a) {
    b.p.set(cx, cy, z - 0.6);
    b.s = 0;
    return;
  }
  const e = visible ? visible(n) : 1,
    sens = n % 2 ? -1 : 1,
    k = ((sorte + n / 2) / 23) * TAU + sens * t * 0.07,
    x = a[0] * (0.75 + 0.25 * e);
  b.p.set(cx + Math.cos(k) * x, cy + Math.sin(k) * x, z - n * 0.12);
  b.vers(v.set(Math.cos(k), Math.sin(k), 0.6).normalize(), t * 0.25 * sens);
  b.s = a[1] * e;
};
const eclosion = (i, t, b) => {
  const { ligne, j, n, a } = PLACES[i];
  if (t < TB) {
    if (ligne < 0) return cache(b);
    // Les lignes glissent doucement, puis filent dans la marmite l'une après l'autre, en file indienne.
    const k = clamp((t - T1 - (12 - ligne) * 0.05 - j * 0.028) / 0.95),
      e = k ** 2.2,
      sens = ligne % 2 ? 1 : -1,
      x = (j - 3) * 0.44 + sens * (0.11 + 0.05 * t),
      y = 2.4 + (6 - ligne) * 0.375,
      tour = e * 3.4,
      c = Math.cos(tour),
      q0 = Math.sin(tour),
      dx = x * (1 - e),
      dy = (y - 2.4) * (1 - e);
    b.p.set(dx * c - dy * q0, lerp(2.4, 0.95, e) + dx * q0 + dy * c + Math.sin(Math.PI * e) * 0.8, lerp(8.1, 0, e));
    b.s = lerp(0.175, 0.24, e) * clamp((1 - k) * 14);
    b.tourne(0.35 + Math.sin(t * 1.6 - ligne * 0.45) * 0.12 + e * 4, sens * (0.25 + Math.sin(t * 1.3 + j * 0.5) * 0.2) + e * 5, 0);
    return;
  }
  if (!a) return cache(b);
  const k = clamp((t - TB - n * 0.16) / 1.1),
    e = elan(k);
  rosace(i, t, b, e);
  if (k >= 1) return;
  b.p.y = lerp(0.9, b.p.y, clamp(k * 2.4));
  b.p.z += Math.sin(Math.PI * k) * 1.4;
  b.s *= clamp(k * 5);
};
def('ouverture', 'L’éclosion', {
  ciel: { haut: '#F4703F', bas: '#FFB45F', halo: '#FFF0BE', x: 0.5, y: 0.35, r: 0.36, op: 0.24, ombre: '#F0A254' },
  garde: ['marmite', 'bouillon', 'plat0'],
  html: () =>
    `<div class="t"><h1>Mange vegan, sans te prendre la tête.</h1><p>Vérifie tes courses, trouve tes dîners.</p></div>${suite('scan', 'Commencer')}`,
  entre(passe) {
    const film = !passe && !M.REDUIT,
      d = film ? TB : 0;
    pouls[0] = T + d + 0.1;
    M.eclat.but = 0;
    P.marmite.o.position.set(0, 0, 0);
    uB.m.value = 0;
    uB.c0.value.set('#F4A24C');
    uB.c1.value.set('#E8604A');
    uB.c2.value.set('#F8DC5A');
    P.plat0.va(0);
    const large = (s) => regarde([0, 4.1, 13.4], [0, 3.6, 0], 0.145, s);
    const boum = () => {
      app.vibre('fort');
      P.marmite.v = 7;
      P.bouillon.v = 7;
      M.eclat.onde = T;
      M.eclat.but = 1;
      ambiance(this.ciel, 0.3);
      large(1.15);
      for (let k = 0; k < 3; k++) gouttes(0, 1.1, 0.4, ['#F4A24C', '#FFE7BC', '#E8604A', '#8FCB5B'], 28, 1.1 + k * 0.35);
    };
    if (film) {
      P.marmite.va(1, 0.45);
      P.bouillon.va(1, 0.45);
      // La marmite a fait son travail : elle descend et laisse la place à la rosace.
      apres(TB + 0.7, () => {
        P.marmite.va(0);
        P.bouillon.va(0);
      });
      ambiance({ haut: '#1B0B26', bas: '#5A1F3F', halo: '#D9582F', x: 0.5, y: 0.5, r: 0.26, op: 0.4, ombre: '#12040f' }, 0.01);
      regarde([0, 2.4, 12.4], [0, 2.4, 0], 0, 0.01);
      apres(0.5, () => regarde([0, 3.1, 9.6], [0, 1.5, 0], 0.02, 2));
      apres(TB, boum);
      assemble(eclosion, { retard: () => 0, temps: 0.001, courbe: 0 });
    } else {
      P.marmite.va(0);
      P.bouillon.va(0);
      large(passe ? 1.7 : 0.01);
      M.eclat.but = 1;
      assemble(rosace, { retard: (i) => Math.max(0, PLACES[i].n) * 0.15, temps: 1.4, courbe: 1.2 });
    }
    // Le dîner sort du cœur de la fleur, puis les plats se succèdent.
    const o = P.plat0.o,
      c = o.children[0],
      menu = ['curry-pois-chiches', 'penne-lentilles', 'nouilles-coco', 'riz-saute', 'dal-courge'];
    let t1 = T + d + 0.35,
      tourne = 0;
    plats(0, menu[0]);
    apres(d + 0.35, () => P.plat0.va(1));
    chaque(() => {
      const t = T - t1,
        k = Math.floor(Math.max(0, t) / 2.6),
        s = Math.max(0, t) % 2.6,
        f = s > 1.95 ? doux((s - 1.95) / 0.65) : 0;
      const id = menu[(k + (f > 0.5 ? 1 : 0)) % menu.length];
      plats(0, id);
      if (f > 0.5 && tourne !== k + 1) {
        tourne = k + 1;
        pouls[0] = T;
      }
      const e = elan(clamp(t / 0.8));
      o.position.set(0, lerp(1.2, CF.y, e), CF.z + 1.5 + Math.sin(Math.PI * clamp(t / 0.8)) * 1.2);
      o.rotation.set(1.02 + Math.sin(T * 0.9) * 0.05, 0, Math.sin(T * 0.7) * 0.05);
      c.scale.setScalar(1.12 * Math.max(0.001, Math.abs(1 - 2 * f)));
      c.rotation.set(0, T * 0.25 + f * 3, 0);
    });
    // Le texte attend l'éclosion sur l'horloge de la scène : il n'arrive jamais avant, même si le téléphone est lent.
    const texte = () => {
      el.classList.remove('attend');
      ecrit(0.5);
      liens(1.15);
    };
    if (film) {
      el.classList.add('attend');
      apres(d, texte);
    } else texte();
  },
  tic(t, dt) {
    const film = t < TB && M.eclat.but === 0,
      nuit = film ? ramp(t, 0.8, 2.1) : 0,
      x = M.soleil;
    uB.w.value = lerp(uB.w.value, film ? 1 : 0.6, 0.06);
    x.intensity = film ? lerp(2.3, 0.7, nuit) : lerp(x.intensity, 2.5, 0.12);
    M.monde.environmentIntensity = film ? lerp(0.6, 0.26, nuit) : lerp(M.monde.environmentIntensity, 0.62, 0.12);
    M.lueur.intensity = film ? nuit * 38 * (1 + 0.12 * Math.sin(t * 23)) : lerp(M.lueur.intensity, 0, 0.06);
    if (film && t > 1.1) {
      P.marmite.v += Math.sin(t * 41) * dt * 9 * nuit;
      if (t % 0.09 < dt) gouttes(Math.cos(t * 17) * 0.5, 1, Math.sin(t * 17) * 0.5, ['#FFB45E', '#FFE7BC'], 2, 0.6);
    }
  },
});

/* ===== 2. Scanner : l'arche. Les produits la traversent, le doute disparaît ===== */
const PRODUITS = [
  ['carton', 'Boisson à l’avoine', 1],
  ['boite', 'Biscuits au chocolat', 0, 'contient du lait'],
  ['conserve', 'Pois chiches', 1],
  ['sachet', 'Bonbons', 0, 'contient de la gélatine'],
  ['bocal', 'Pâte à tartiner', 1],
];
const arche = (i, t, b) => {
  const u = (i + 0.5) / N,
    L = 1.9 + Math.PI * 1.72 + 1.9,
    s = u * L,
    tube = i * OR * 1.7 + t * 0.12,
    ep = 0.3;
  let x, y, nx, ny;
  if (s < 1.9) {
    x = -1.72;
    y = s;
    nx = -1;
    ny = 0;
  } else if (s > L - 1.9) {
    x = 1.72;
    y = L - s;
    nx = 1;
    ny = 0;
  } else {
    const a = Math.PI - (s - 1.9) / 1.72;
    nx = Math.cos(a);
    ny = Math.sin(a);
    x = nx * 1.72;
    y = 1.9 + ny * 1.72;
  }
  b.p.set(x + nx * Math.cos(tube) * ep, Math.max(0.17, y + ny * Math.cos(tube) * ep), Math.sin(tube) * ep);
  v.set(nx * Math.cos(tube), ny * Math.cos(tube) + 0.25, Math.sin(tube)).normalize();
  b.vers(v, i * 2.1);
  b.s = 0.27 + 0.05 * Math.sin(t * 1.4 + u * 18);
};
def('scan', 'L’arche', {
  nuit: true,
  ciel: { haut: '#1F1A4A', bas: '#6C54BE', halo: '#8E78E0', x: 0.5, y: 0.37, r: 0.36, op: 0.34, ombre: '#120a33' },
  html: () =>
    `<div class="cap" id="mot"></div><div class="t"><h1>Plus aucun doute au supermarché.</h1><p>Tu scannes, tu sais tout de suite. Gratuit, sans limite.</p></div>${suite('mixer')}`,
  entre() {
    regarde([-1.5, 2.9, 11.8], [0, 1.9, 0], 0.155);
    assemble(arche);
    ecrit();
    liens();
    const mot = q('#mot');
    let n = -1,
      vu = 0;
    const cycle = 3.3,
      d0 = 1.1;
    chaque(() => {
      const t = T - SCENES.scan.t0 - d0;
      if (t < 0) return;
      const i = Math.floor(t / cycle),
        s = t % cycle,
        [nom, dit, oui, pourquoi] = PRODUITS[i % PRODUITS.length],
        o = P[nom].o;
      if (i !== n) {
        if (n >= 0) P[PRODUITS[n % PRODUITS.length][0]].va(0);
        n = i;
        vu = 0;
        o.position.set(0, 0, -6);
        P[nom].k = 0;
        P[nom].va(1);
        anime(mot, [{ opacity: getComputedStyle(mot).opacity }, { opacity: 0 }], 0.25);
      }
      const z = s < 1 ? lerp(-6.5, 0.1, 1 - (1 - s) ** 3) : s > 2.55 ? lerp(0.1, 7, ((s - 2.55) / 0.75) ** 2.2) : 0.1;
      o.position.set(0, 0.02 + Math.abs(Math.sin(clamp(s) * Math.PI * 2)) * 0.22 * (1 - clamp(s)), z);
      o.rotation.y = lerp(-2.6, -0.28, doux(s / 1.25)) + Math.sin(s * 1.6) * 0.07;
      const l = P.laser.o;
      P.laser.but = s > 0.75 && s < 1.5 ? 1 : 0;
      l.position.y = 0.15 + 2.2 * (0.5 - 0.5 * Math.cos((s - 0.75) * 8.4));
      if (s > 1.42 && !vu) {
        vu = 1;
        const c = P[oui ? 'oui' : 'non'];
        c.va(1);
        c.v = 6;
        c.o.position.set(0.78, 2.45, 0.95);
        gouttes(0.78, 2.4, 1, oui ? ['#8FE08F', '#fff', '#F6BE3E'] : ['#FF8A7A', '#fff'], oui ? 26 : 10, 0.9);
        mot.textContent = oui ? `${dit}${NB}: vegan` : `${dit}${NB}: ${pourquoi}`;
        anime(
          mot,
          [
            { opacity: 0, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'none' },
          ],
          0.45,
        );
      }
      for (const c of ['oui', 'non']) {
        const a = P[c];
        a.o.rotation.y = -0.15 + (1 - clamp(a.k)) * 3 + Math.sin(T * 1.7) * 0.18;
        if (s > 2.6 || (s < 1.4 && a.but)) a.va(0);
      }
    });
  },
});

/* ===== 3. Mélanger : le mandala. Trois aliments, un dîner ===== */
const CHOIX = [
  ['tomate', 'Tomate', '#E8503C'],
  ['pois-chiches', 'Pois chiches', '#EBC57E'],
  ['coco', 'Lait de coco', '#FFFDF6'],
  ['epinards', 'Épinards', '#5FA651'],
  ['riz', 'Riz', '#FBF6EA'],
  ['patate-douce', 'Patate douce', '#E07A56'],
];
const mandala =
  (ouv = 1) =>
  (i, t, b) => {
    const s = (i / 7) | 0,
      j = i % 7,
      an = s % 4,
      r = [1.98, 2.5, 3.06, 3.68][an] * ouv,
      nb = [35, 42, 42, 42][an],
      k = ((s / 4) | 0) * 7 + j,
      a = (k / nb) * TAU + t * 0.07 * (an % 2 ? 1 : -1) + an * 0.3;
    b.p.set(Math.cos(a) * r, 0.2 + 0.05 * Math.sin(t * 1.6 - an * 0.9 + k), Math.sin(a) * r);
    b.tourne(-0.5, -a + Math.PI / 2, 0);
    b.s = [0.24, 0.27, 0.3, 0.33][an];
  };
def('mixer', 'Le mandala', {
  ciel: { haut: '#FFC861', bas: '#FFE2A2', halo: '#FFF2CC', x: 0.5, y: 0.4, r: 0.4, op: 0.24, ombre: '#7a4206' },
  garde: ['marmite', 'bouillon'],
  html: () =>
    `<div class="t centre"><h1>Touche trois aliments.</h1></div><div id="frigo">${CHOIX.map(([f, n]) => `<button data-f="${f}">${n}</button>`).join('')}</div>`,
  entre() {
    regarde([0, 12.8, 9.2], [0, 0.5, 0.15], 0.075);
    P.marmite.o.position.set(0, 0, 0);
    P.marmite.va(1);
    P.bouillon.va(1, 0.2);
    assemble(mandala());
    uB.w.value = 0;
    uB.m.value = 0;
    for (const c of ['c0', 'c1', 'c2']) uB[c].value.set('#FFEBC1');
    titre(q('h1'), 0.5);
    const bs = [...el.querySelectorAll('#frigo button')],
      pris = [];
    let mel = 0;
    const objs = CHOIX.map(([f, , c], i) => {
      const a = P['c-' + f];
      a.k = 0;
      a.va(1, 0.55 + i * 0.07);
      monte(bs[i], 0.7 + i * 0.07);
      return { a, f, c, b: bs[i], t: 0, i };
    });
    objs.forEach((o) => {
      o.b.onclick = () => {
        if (pris.length > 2 || o.t) return;
        app.vibre('doux');
        o.t = T;
        o.b.disabled = true;
        o.de = o.a.o.position.clone();
        o.e0 = o.a.o.children[0].scale.x;
        pris.push(o);
        o.rang = pris.length - 1;
        titreMot(['Encore deux.', 'Un dernier.', 'Regarde bien.'][o.rang]);
        apres(0.8, () => {
          uB['c' + o.rang].value.set(o.c);
          gouttes(o.a.o.position.x, 1, o.a.o.position.z, [o.c, '#fff'], 12, 0.8);
        });
        if (pris.length === 3) apres(1.15, cuit);
      };
    });
    const titreMot = (s) => {
      q('h1').textContent = s;
      titre(q('h1'));
    };
    let grille = null;
    const cible = new V3();
    chaque((dt) => {
      const b0 = tel.getBoundingClientRect();
      if (!grille)
        grille = objs.map((o) => {
          const r = o.b.getBoundingClientRect();
          return [(r.left + r.width / 2 - b0.left) / taille.W, (r.top + r.height * 0.31 - b0.top) / taille.H, r.height];
        });
      objs.forEach((o) => {
        const m = o.a.o.children[0],
          [x, y, h] = grille[o.i];
        // Posé à l'écran, à distance fixe de la caméra : il reste sous son nom.
        cible
          .set(x * 2 - 1, 1 - y * 2, 0.5)
          .unproject(M.cam)
          .sub(M.cam.position)
          .normalize()
          .multiplyScalar(9)
          .add(M.cam.position);
        const e = (h * 0.29 * 2 * 9 * Math.tan((M.cam.fov * Math.PI) / 360)) / taille.H;
        if (!o.t) {
          o.a.o.position.copy(cible);
          m.scale.setScalar(e);
          m.quaternion
            .copy(M.cam.quaternion)
            .multiply(
              Q.setFromEuler(E.set(0.42 + Math.sin(T * 0.8 + o.i) * 0.06, Math.sin(T * 0.9 + o.i) * 0.4, Math.sin(T * 0.7 + o.i * 2) * 0.07)),
            );
          o.q = o.q || new THREE.Quaternion();
          o.q.copy(m.quaternion);
          m.castShadow = false;
          return;
        }
        m.castShadow = true;
        const k = clamp((T - o.t) / 0.85),
          an = (o.rang * TAU) / 3 + 0.6 - uB.ph.value * 0.9,
          av = mel ? ramp(T - mel, 0.35 + o.rang * 0.22, 1 + o.rang * 0.22) : 0,
          r = 0.62 * (1 - av);
        v.set(Math.cos(an) * r, 0.98 - av * 0.55 + Math.sin(T * 2 + o.i) * 0.025, Math.sin(an) * r);
        const kk = doux(k);
        o.a.o.position.lerpVectors(o.de, v, kk);
        o.a.o.position.y += Math.sin(Math.PI * kk) * 1.5;
        m.scale.setScalar(lerp(o.e0, 0.4, kk) * (1 - av));
        o.r = (o.r || 0) + dt * (0.8 + uB.w.value * 6);
        m.quaternion.copy(o.q).slerp(Q.setFromEuler(E.set(0.15, o.r, 0.1)), kk);
      });
      if (mel) {
        const t = T - mel;
        uB.w.value = ramp(t, 0, 0.7) * (1 - ramp(t, 1.9, 2.7));
        uB.m.value = ramp(t, 0.9, 2.1);
        const la = ramp(t, 0, 0.4) * (1 - ramp(t, 1.5, 1.95)),
          a = -uB.ph.value * 1.1;
        P.cuillere.o.position.set(Math.cos(a) * 0.55, 0.75 + (1 - la) * 3, Math.sin(a) * 0.55);
        P.cuillere.o.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
      }
    });
    const cuit = () => {
      mel = T;
      const f = pris.map((o) => new THREE.Color(o.c));
      const vifs = f.filter((c, i) => !['coco', 'riz'].includes(pris[i].f)),
        l = vifs.length ? vifs : f;
      uB.fin.value.setRGB(0, 0, 0);
      l.forEach((c) => uB.fin.value.add(c));
      uB.fin.value.multiplyScalar(1 / l.length);
      const base = CHOIX.map((c) => c[0]),
        [id, manque] =
          MARIAGES[
            pris
              .map((o) => o.f)
              .sort((a, b) => base.indexOf(a) - base.indexOf(b))
              .join('+')
          ],
        p = R[id];
      rep.plat = id;
      plats(0, id);
      objs.forEach((o) => {
        if (!o.t) o.a.va(0);
      });
      anime(q('#frigo'), [{ opacity: 1 }, { opacity: 0 }], 0.3);
      q('#frigo').inert = true;
      P.cuillere.k = 1;
      P.cuillere.va(1);
      apres(1.95, () => P.cuillere.va(0));
      assemble(
        (i, t, b) => {
          mandala(1 + 0.16 * Math.exp(-t * 1.2) * Math.sin(t * 5))(i, t * 3.2, b);
        },
        { retard: () => 0, temps: 0.5, courbe: 0 },
      );
      regarde([0, 10.2, 8.4], [0, 0.8, 0], 0.075, 1.6);
      apres(1.9, () => regarde([0, 9.4, 11.6], [0, 1.25, 0], 0.15, 1.7));
      apres(2.05, () => {
        const a = P.plat0,
          t0 = T;
        a.k = 0.1;
        a.va(1);
        a.v = 3;
        app.vibre('succes');
        gouttes(0, 1.1, 0, pris.map((o) => o.c).concat('#fff'), 40, 1.25);
        pris.forEach((o) => o.a.va(0));
        chaque(() => {
          const t = T - t0;
          a.o.position.set(0, lerp(0.8, 2.15, rebond(t, 5, 3.4)) + Math.sin(t * 1.5) * 0.05, 0.1);
          a.o.rotation.set(0.42, 0, 0);
          a.o.children[0].rotation.y = (1 - Math.min(1, rebond(t, 0.6, 2.4))) * 7 + Math.sin(t * 0.6) * 0.1;
          a.o.children[0].scale.setScalar(1.3);
        });
        const nom = {
          tomate: 'de la tomate',
          'pois-chiches': 'des pois chiches',
          coco: 'du lait de coco',
          epinards: 'des épinards',
          riz: 'du riz',
          'patate-douce': 'de la patate douce',
        };
        titreMot('Ton dîner est trouvé.');
        q('#frigo').remove();
        el.insertAdjacentHTML(
          'beforeend',
          `<div class="t" id="res"><h1 style="font-size:min(7.4cqw,4.1cqh)">${p.t}</h1><p>${p.m} min, environ ${eur(p.p)} par personne.${manque.length ? ` Tu peux y ajouter ${nom[manque[0]]}.` : ''}</p></div>${suite('planete')}`,
        );
        titre(q('#res h1'), 0.35);
        monte(q('#res p'), 0.7);
        liens(0.9);
      });
    };
  },
});

/* ===== 4. La planète reverdit ===== */
const RG = 1.42,
  YG = 2.05;
const sphere = (i, n) => {
  const y = 1 - (2 * (i + 0.5)) / n,
    r = Math.sqrt(1 - y * y),
    a = i * OR;
  return v.set(Math.cos(a) * r, y, Math.sin(a) * r);
};
def('planete', 'La planète', {
  ciel: { haut: '#8E8A94', bas: '#C9C3C0', halo: '#DAD4CF', x: 0.5, y: 0.34, r: 0.36, op: 0.16, ombre: '#2b2a3a' },
  garde: ['globe'],
  html: () =>
    `<div class="t"><div class="gros">0${NB}%</div><h1>La planète respire.</h1><p>De gaz à effet de serre avec une assiette vegan, face à un régime très carné.</p><p class="src">Oxford, 2023. Comparé à plus de 100${NB}g de viande par jour.</p></div>${suite('corps')}`,
  entre() {
    regarde([0, 3.0, 11.6], [0, 2.0, 0], 0.175);
    P.globe.o.position.set(0, YG, 0);
    P.globe.va(1);
    const nu = P.nuages;
    nu.k = 0;
    nu.va(1, 0.2);
    const pousse = (i) => 1.0 + ((i * 0.618) % 1) * 2.2;
    assemble(
      (i, t, b) => {
        const a = t * 0.22,
          m = (i * 37) % N;
        sphere(m, N);
        v.applyAxisAngle(HAUT, a);
        b.p
          .copy(v)
          .multiplyScalar(RG + 0.13)
          .add(w.set(0, YG, 0));
        b.vers(v, i);
        b.s = 0.215 * (0.85 + 0.35 * hasard(i, 3)) * (1 + 0.05 * Math.sin(t * 2 + i));
      },
      { retard: pousse, temps: 1.25, courbe: 1.5 },
    );
    ecrit(0.4);
    monte(q('.gros'), 0.3);
    liens();
    apres(1.1, () => {
      compte(
        (x) => {
          q('.gros').textContent = `${x > 0.5 ? '−' : ''}${Math.round(x)}${NB}%`;
        },
        0,
        75,
        2.6,
      );
      ambiance({ haut: '#5DB9E8', bas: '#CDEFD0', halo: '#EFFBE3', x: 0.5, y: 0.34, r: 0.4, op: 0.16, ombre: '#123b2a' }, 2.6, false);
    });
    apres(3.6, () => gouttes(0, YG + 1.5, 0.4, ['#fff', '#9BE08A', '#F6BE3E'], 34, 1.1));
  },
  tic(t) {
    P.globe.o.rotation.y = t * 0.22;
    const s = rebond(t - 3.5, 7, 3);
    if (t > 3.5) P.globe.o.scale.multiplyScalar(1 + 0.05 * Math.sin(Math.min(1, s) * Math.PI));
    P.nuages.o.position.set(0, YG, 0);
    P.nuages.o.children.forEach((c, i) => {
      const a = (i / 9) * TAU + t * 0.3,
        part = clamp((t - 1.2 - i * 0.24) / 1.1),
        garde = i >= 7 ? 0 : 1,
        k = doux(part) * garde;
      c.position.set(Math.cos(a) * (2.0 + k * 1.6), Math.sin(i * 2.3) * 1.15 + k * 1.1, Math.sin(a) * (2.0 + k * 1.2));
      c.scale.setScalar(Math.max(0.001, (0.5 + 0.16 * Math.sin(i * 4)) * (1 - k) * (garde ? 1 : 0.8)));
      c.rotation.y = -a;
      c.material.color.lerpColors(GRIS, garde ? GRIS : BLANC, ramp(t, 2, 3.6));
    });
  },
});
const GRIS = new THREE.Color('#9b95a6'),
  BLANC = new THREE.Color('#ffffff');

/* ===== 5. Le cœur ===== */
const contour = (a, o) => {
  const s = Math.sin(a),
    c = Math.cos(a);
  o.x = (16 * s * s * s) / 16;
  o.y = (13 * c - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) / 16;
  return o;
};
// Places du cœur triées de bas en haut, pour y poser les couleurs en arc-en-ciel.
const COEUR = (() => {
  const l = [],
    o = {};
  for (let i = 0; i < N; i++) {
    const p = sphere(i, N).clone();
    const r = Math.hypot(p.x, p.y),
      a = Math.atan2(p.x, p.y);
    contour(a, o);
    l.push({ x: o.x * r ** 0.8 * 1.72, y: o.y * r ** 0.8 * 1.72, z: p.z * 0.78 * (1 - 0.25 * Math.max(0, -o.y * r)) });
  }
  return l.sort((a, b) => a.y - b.y);
})();
def('corps', 'Le cœur', {
  ciel: { haut: '#F2604F', bas: '#FFB9A3', halo: '#FFD9C7', x: 0.5, y: 0.34, r: 0.38, op: 0.2, ombre: '#6b1410', sol: -0.35 },
  html: () =>
    `<div class="t"><div class="gros">0<small>${NB}g de protéines</small></div><h1>Ton corps dit merci.</h1><p>Dans ton dîner de ce soir. Et des légumes secs, naturellement riches en fibres.</p><p class="src">Protéines estimées, par part. Fibres${NB}: Santé.fr.</p></div>${suite('budget')}`,
  entre() {
    regarde([0, 2.5, 11.2], [0, 2.05, 0], 0.175);
    assemble(
      (i, t, b) => {
        const c = COEUR[i],
          bt = (t % 1.05) / 1.05,
          bat = t > 1.6 ? Math.exp(-bt * 7) + 0.55 * Math.exp(-Math.abs(bt - 0.27) * 15) : 0,
          k = 1 + 0.075 * bat,
          a = Math.sin(t * 0.55) * 0.42;
        const x = c.x * k,
          z = c.z * k;
        b.p.set(x * Math.cos(a) + z * Math.sin(a), 2.15 + c.y * k, z * Math.cos(a) - x * Math.sin(a));
        v.set(c.x * 0.5, c.y * 0.35 + 0.5, c.z + 0.35)
          .normalize()
          .applyAxisAngle(HAUT, a);
        b.vers(v, i * 1.7);
        b.s = 0.285 * (1 + 0.1 * bat);
      },
      { retard: (i) => (i / N) * 0.9, temps: 1.5, courbe: 1.4 },
    );
    ecrit(0.4);
    monte(q('.gros'), 0.3);
    liens();
    apres(0.8, () =>
      compte(
        (x) => {
          q('.gros').innerHTML = `${Math.round(x)}<small>${NB}g de protéines</small>`;
        },
        0,
        R[rep.plat].g,
        1.5,
      ),
    );
    for (let i = 0; i < 12; i++) apres(1.65 + i * 1.05, () => gouttes(0, 2.3, 0.9, ['#fff', '#FFD9C7'], 7, 0.9));
  },
});

/* ===== 6. La balance ===== */
const Y0 = 2.85;
let penche = 0,
  vPenche = 0;
def('budget', 'La balance', {
  nuit: true,
  ciel: { haut: '#0C3B35', bas: '#2C8A6E', halo: '#56B08B', x: 0.5, y: 0.36, r: 0.36, op: 0.36, ombre: '#03201a' },
  garde: ['balance'],
  html: () =>
    `<div class="t"><div class="gros">0,00${NB}€</div><h1>Assiette pleine, petit prix.</h1><p>Prix moyen estimé d’une part, sur nos 55 plats.</p></div>${suite('semaine')}`,
  entre() {
    regarde([0, 3.1, 12.6], [0, 1.9, 0], 0.17);
    P.balance.va(1);
    penche = 0;
    vPenche = 0;
    const S = SCENES.budget;
    S.p1 = 0;
    S.p2 = 0;
    assemble(
      (i, t, b) => {
        const g = P.balance.g;
        if (i % 7 < 4) {
          const m = ((i / 7) | 0) * 4 + (i % 7),
            c = m < 54 ? 0 : m < 80 ? 1 : 2,
            base = [0, 54, 80][c],
            nb = [54, 26, 12][c],
            r = Math.sqrt((m - base + 0.5) / nb) * [0.98, 0.72, 0.42][c],
            a = m * OR;
          b.p.set(g.x + Math.cos(a) * r, g.y + 0.3 + c * 0.27, Math.sin(a) * r);
          b.tourne(hasard(i) * 1.2 - 0.6, a, hasard(i, 2) - 0.5);
          b.s = 0.26;
        } else {
          const m = ((i / 7) | 0) * 3 + (i % 7) - 4,
            a = (m / 69) * TAU + t * 0.09;
          b.p.set(Math.cos(a) * 2.22, 0.17, Math.sin(a) * 1.9);
          b.tourne(0, a, 0);
          b.s = 0.235;
        }
      },
      { retard: (i) => (i / N) * 0.8, temps: 1.4 },
    );
    ecrit(0.4);
    monte(q('.gros'), 0.3);
    liens();
    apres(1.2, () =>
      compte(
        (x) => {
          q('.gros').textContent = eur(x);
        },
        0,
        1.83,
        1.7,
      ),
    );
    P.piece1.k = P.piece2.k = 0;
    P.piece1.va(1, 1.5);
    P.piece2.va(1, 1.95);
    apres(2.05, () => {
      S.p1 = 1;
      vPenche -= 0.5;
    });
    apres(2.5, () => {
      S.p2 = 1;
      vPenche -= 0.7;
      gouttes(P.balance.d.x, P.balance.d.y + 0.5, 0.2, ['#F6BE3E', '#fff'], 26, 0.9);
    });
  },
  tic(t, dt) {
    const S = SCENES.budget,
      veut = t < 0.7 ? 0 : 0.27 - 0.135 * S.p1 - 0.135 * S.p2,
      n = 4;
    for (let i = 0; i < n; i++) {
      vPenche += (((veut - penche) * 26 - vPenche * 2.6) * dt) / n;
      penche += (vPenche * dt) / n;
    }
    const b = P.balance,
      L = 1.32;
    b.fl.rotation.z = penche;
    b.g.set(-Math.cos(penche) * L, Y0 - 0.03 - Math.sin(penche) * L - 1.75 * 0.98, 0);
    b.d.set(Math.cos(penche) * L, Y0 - 0.03 + Math.sin(penche) * L - 1.75 * 0.98, 0);
    b.pg.position.copy(b.g);
    b.pd.position.copy(b.d);
    b.pg.rotation.z = vPenche * 0.05;
    b.pd.rotation.z = vPenche * 0.05;
    for (const [i, a] of [
      [0, P.piece1],
      [1, P.piece2],
    ]) {
      const k = clamp((t - 1.5 - i * 0.45) / 0.55),
        y = b.d.y + 0.2 + i * 0.13;
      a.o.position.set(b.d.x + (i ? 0.12 : -0.05), lerp(6.2, y, k * k), i * 0.06);
      a.o.rotation.set(-Math.PI / 2 + (1 - k) * 9 + (k >= 1 ? 0.12 * i : 0), 0, i * 0.5);
    }
  },
});

/* ===== 7. Le ruban de la semaine ===== */
const MENU = ['curry-pois-chiches', 'penne-lentilles', 'dal-courge', 'riz-saute', 'nouilles-coco'],
  JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'],
  LONGS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
def('semaine', 'Le ruban', {
  ciel: { haut: '#C9BAF5', bas: '#EFE8FF', halo: '#FBF8FF', x: 0.5, y: 0.36, r: 0.4, op: 0.16, ombre: '#2c1a66' },
  html: () =>
    `<div class="t haute"><h1>Cinq dîners, zéro prise de tête.</h1><p id="plat"></p></div><div class="t basse"><div class="jours">${JOURS.map((j, i) => `<button data-j="${i}" aria-label="${LONGS[i]}">${j}</button>`).join('')}</div></div>${suite('duo')}`,
  entre() {
    regarde([0, 4.3, 12.2], [0, 1.95, 0], 0.17);
    let jour = 0,
      tour = 0,
      auto = T + 2.8;
    MENU.forEach((id, i) => {
      plats(i, id);
      P['plat' + i].k = 0;
      P['plat' + i].va(1, 0.35 + i * 0.1);
    });
    // Un ruban arc-en-ciel ondule derrière les plats et avance avec les jours.
    assemble(
      (i, t, b) => {
        const l = i % 4,
          u = ((i >> 2) + 0.5) / (N / 4),
          x = (u - 0.5) * 7.4,
          o = Math.sin(x * 0.95 - t * 0.7 - tour * 1.2);
        b.p.set(x, 3.0 + o * 0.62 + (l - 1.5) * 0.36, -1.5 + Math.cos(x * 0.95 - t * 0.7) * 0.3);
        b.tourne(0.25, i * 0.7 + t * 0.3, 0.2 * o);
        b.s = 0.27;
      },
      { courbe: 0.9 },
    );
    const dit = (n, premier) => {
      jour = n;
      const p = R[MENU[n]];
      q('#plat').textContent = `${p.t}, ${p.m} min`;
      anime(
        q('#plat'),
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 0.86, transform: 'none' },
        ],
        0.45,
        premier ? 0.7 : 0,
      );
      el.querySelectorAll('.jours button').forEach((b, i) => {
        b.classList.toggle('ici', i === n);
        b.setAttribute('aria-pressed', i === n);
      });
    };
    titre(q('h1'), 0.4);
    dit(0, true);
    monte(q('.jours'), 0.8);
    liens();
    el.querySelectorAll('.jours button').forEach((b) => {
      b.onclick = () => {
        dit(+b.dataset.j);
        auto = T + 6;
      };
    });
    chaque((dt) => {
      if (T > auto) {
        auto = T + 2.4;
        dit((jour + 1) % 5);
      }
      let d = (jour - tour) % 5;
      if (d > 2.5) d -= 5;
      if (d < -2.5) d += 5;
      tour += d * (1 - Math.exp(-dt * 4.5));
      for (let i = 0; i < 5; i++) {
        let e = (i - tour) % 5;
        if (e > 2.5) e -= 5;
        if (e < -2.5) e += 5;
        const f = Math.exp(-e * e * 1.8),
          o = P['plat' + i].o;
        o.position.set(e * 2.45, 1.15 + f * 0.1 + Math.sin(T * 1.3 + i) * 0.03, 0.4 + f * 0.9);
        o.rotation.set(0.5 + 0.12 * f, 0, 0);
        o.children[0].rotation.y = T * 0.2 + e;
        o.children[0].scale.setScalar(0.72 + 0.62 * f);
      }
    });
  },
});

/* ===== 8. Gratuit ou Premium : la table est mise ===== */
const COCHE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>';
const CROIX =
  '<button id="fermer" aria-label="Fermer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
const LOI =
  '<p class="loi"><button data-loi="conditions">Conditions</button><button data-loi="confidentialite">Confidentialité</button><button data-loi="restaurer">Restaurer</button></p>';
/** Trois lignes par version : [objet, ce que tu as, ce que ça change pour toi]. */
const OFFRES = [
  {
    h: 'L’essentiel, gratuit.',
    l: [
      [lait, 'Scans illimités', 'Vegan ou pas, réponse immédiate'],
      [assiette, `30${NB}recettes`, 'Expliquées pas à pas'],
      [marmite, '1 mélange par jour', 'Tes aliments deviennent un plat'],
    ],
    ok: 'Continuer gratuitement',
    note: 'Sans carte bancaire.',
  },
  {
    h: 'Cuisine sans limite.',
    l: [
      [assiette, `155${NB}recettes`, `Au lieu de${NB}30`],
      [marmite, 'Mélanges illimités', 'Au lieu d’un par jour'],
      [sac, 'Ta semaine toute prête', 'Le menu et la liste de courses'],
    ],
    ok: 'Choisir mon prix',
    note: '7 jours gratuits pour essayer.',
  },
];
const CIEL0 = { haut: '#F1E2CE', bas: '#FBF3E7', halo: '#FFFDF8', x: 0.5, y: 0.3, r: 0.36, op: 0.2, ombre: '#6b4a24' },
  CIEL1 = { haut: '#0F3322', bas: '#2B6A45', halo: '#5FA36C', x: 0.5, y: 0.27, r: 0.36, op: 0.36, ombre: '#03150b' };
/** La scène : un socle au centre, et un grand plateau qui sort du sol en Premium. [hauteur, rayon] */
const SOCLES = [
  [1.62, 1.12],
  [0.5, 2.5],
];
/** Les bols : [x, z, taille]. Le premier est sur le socle, les autres sur le plateau. */
const TABLE = [
  [0, -0.35, 1.1],
  [-1.72, 0.3, 0.68],
  [1.72, 0.3, 0.68],
  [-0.8, 1.5, 0.68],
  [0.8, 1.5, 0.68],
];
const SOCLE0 = new THREE.Color('#F4E3CB'),
  SOCLE1 = new THREE.Color('#3C8257');
const PIED = ['tomate', 'orange', 'citron', 'avocat', 'brocoli', 'chou-rouge', 'betterave'];
const fermeture = () => {
  if (app.paywall) q('#fermer').onclick = () => app.fermer();
};
def('duo', 'Gratuit ou Premium', {
  ciel: CIEL1,
  garde: ['socles', 'plat0'],
  html: () =>
    `${app.paywall ? CROIX : ''}<div class="duo" role="group" aria-label="Version"><i></i><button data-v="0">Gratuit</button><button data-v="1">Premium</button></div>
    <div class="offre"><h1></h1><ul id="dit"></ul><button class="go" id="ok"></button><p class="petit" id="note"></p></div>`,
  entre() {
    let ver = -1,
      k = 1;
    haut.hidden = true;
    const menu = [rep.plat, ...MENU.filter((id) => bolDe(id) !== bolDe(rep.plat))];
    P.socles.va(1);
    for (let i = 0; i < 5; i++) {
      plats(i, menu[i]);
      P['plat' + i].k = i ? 0 : P['plat0'].k;
    }
    // Premium : une arche nette derrière la table. Gratuit : quelques légumes en arc, au pied du socle.
    const arc = (i, t, b) => {
      const l = i % 7,
        u = (((i / 7) | 0) + 0.5) / 23,
        a = Math.PI * (1.06 - u * 1.12),
        r = l ? 2.32 : 2.8;
      b.p.set(Math.cos(a) * r, 0.75 + Math.sin(a) * r * 1.06, -1.7);
      b.vers(v.set(Math.cos(a), Math.sin(a), 0.7).normalize(), Math.sin(t * 0.9 + u * 9) * 0.4);
      b.s = l > 1 ? 0 : (l ? 0.19 : 0.25) * (1 + 0.07 * Math.sin(t * 1.8 - u * 12));
    };
    const pied = (i, t, b) => {
      const n = PIED.indexOf(SORTES[(i / 7) | 0]),
        la = n >= 0 && i % 7 === 0,
        a = Math.PI * (0.98 - (Math.max(n, 0) / (PIED.length - 1)) * 0.96);
      b.p.set(Math.cos(a) * 1.95, 0.3 + (la ? 0.05 * Math.sin(t * 1.7 + n) : 0), Math.sin(a) * 1.75 - 0.35);
      b.tourne(0.15, 0.3 * Math.sin(t * 0.8 + n), 0);
      b.s = la ? 0.36 : 0;
    };
    const met = (n, d) => {
      if (n === ver) return;
      ver = n;
      const o = OFFRES[n];
      el.classList.toggle('prem', !!n);
      el.classList.toggle('nuit', !!n);
      el.querySelectorAll('.duo button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === n));
      q('.offre h1').textContent = o.h;
      q('#dit').innerHTML = o.l.map((x) => `<li><img alt="" src="${src(x[0])}"><span><b>${x[1]}</b>${x[2]}</span><i>${COCHE}</i></li>`).join('');
      q('#note').textContent = o.note;
      q('#ok').textContent = o.ok;
      titre(q('.offre h1'), 0.35);
      el.querySelectorAll('#dit li').forEach((x, i) => {
        monte(x, 0.5 + i * 0.09, 0.5);
        anime(x.querySelector('i'), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 0.45, 0.8 + i * 0.12, 'cubic-bezier(.3,1.8,.5,1)');
      });
      monte(q('#ok'), d ? 0.85 : 0.5, 0.4);
      assemble(n ? arc : pied, {
        retard: (i) => (n ? Math.abs(i / N - 0.5) : 0.5 - Math.abs(i / N - 0.5)) * 0.7,
        temps: 1.1,
        courbe: n ? 0.7 : 0.4,
      });
      for (let i = 0; i < 5; i++) P['plat' + i].va(i === 0 || n ? 1 : 0, n && i ? 0.35 + i * 0.09 : 0);
      if (!d) ambiance(n ? CIEL1 : CIEL0, 0.8);
    };
    met(1, true);
    // La table se cale entre la bascule et le titre, quelle que soit la taille de l'écran.
    const y0 = q('.duo').offsetTop + q('.duo').offsetHeight,
      y1 = q('.offre').offsetTop,
      d = Math.max(0.98, (0.96 * taille.W) / (y1 - y0 - 12));
    vise([0, 1.25 + 6.85 * d, 12.4 * d], [0, 1.25, 0], (y0 + y1) / 2 + 12 / d);
    monte(q('.duo'), 0.4);
    el.querySelectorAll('.duo button').forEach((b) => {
      b.onclick = () => {
        app.vibre('doux');
        met(+b.dataset.v);
      };
    });
    q('#ok').onclick = () => (ver ? va('prix') : app.paywall ? app.fermer() : va('fin'));
    fermeture();
    const leve = [1, 0];
    chaque((dt) => {
      k = lerp(k, ver, 1 - Math.exp(-dt * 4));
      P.socles.matiere.color.lerpColors(SOCLE0, SOCLE1, k);
      SOCLES.forEach(([h], i) => {
        leve[i] = lerp(leve[i], i ? ver : lerp(0.68, 1, ver), 1 - Math.exp(-dt * 5));
        const m = P.socles.o.children[i];
        m.position.set(0, h * leve[i], i ? 0.15 : -0.35);
        m.visible = leve[i] > 0.02;
      });
      TABLE.forEach(([x, z, s], i) => {
        const o = P['plat' + i].o,
          y = i ? SOCLES[1][0] * leve[1] : SOCLES[0][0] * leve[0],
          e = s * (i ? 1 : lerp(1.22, 1, k));
        o.position.set(x, y + 0.36 * e + 0.05 + Math.sin(T * 1.2 + i * 1.3) * 0.025, z);
        o.rotation.set(0.2, 0, 0);
        o.children[0].rotation.set(0, T * 0.16 + i * 1.2, 0);
        o.children[0].scale.setScalar(e);
      });
    });
  },
});

/* ===== 9. Le prix choisi : plus on aide, plus la couronne de Brocco grandit ===== */
const ICONE_COEUR =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.4C5.6 16 3 12.6 3 9a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2c0 3.6-2.6 7-9 11.4z"/></svg>';
const HUMEURS = [
  { image: repos, dit: `Merci${NB}!` },
  { image: salut, dit: `Oh, merci${NB}!` },
  { image: joie, dit: `Waouh, merci${NB}!` },
];
def('prix', 'Le prix choisi', {
  ciel: { haut: '#FFCF6B', bas: '#FFF4DA', halo: '#FFFBEE', x: 0.5, y: 0.3, r: 0.34, op: 0.16, ombre: '#F3D08C' },
  html: () =>
    `<div class="amis">${HUMEURS.map((x, i) => `<img alt="" data-h="${i}" src="${src(x.image)}">`).join('')}</div><p class="bulle"><b aria-live="polite"></b>On est une petite équipe, ça aide énormément.</p>
    <div class="offre feuille"><h1>Choisis ton prix.</h1>
    <div class="duo rythme" role="group" aria-label="Paiement"><i></i><button data-m="0">Par an</button><button data-m="1">Par mois</button></div>
    <div class="montant"><strong id="eu"></strong><span><b id="par"></b><small id="mois"></small></span></div>
    <div class="zone"><div class="annee">
    <div class="regle"><input id="curseur" type="range" min="0" max="${app.prix.length - 1}" step="0.01" aria-label="Prix par an"><div class="rail"><b></b>${app.prix.map((_, i) => `<u style="--u:${i / (app.prix.length - 1)}"></u>`).join('')}</div><div class="bille">${ICONE_COEUR}</div></div>
    <div class="crans">${app.prix.map((p, i) => `<button data-p="${i}" style="--u:${i / (app.prix.length - 1)}">${eur(p)}</button>`).join('')}</div></div>
    <button class="fixe">Le prix au choix, c’est sur l’année<b>Dès ${eur(app.prix[0])} par an</b></button></div>
    <p class="inclus">${COCHE}Tout Premium, quel que soit le prix</p>
    <button class="go" id="ok">Essayer 7 jours gratuits</button><p class="petit" id="puis"></p>${LOI}</div>`,
  entre() {
    // Brocco et sa couronne se calent entre la bulle et la feuille.
    const y0 = q('.bulle').offsetTop + q('.bulle').offsetHeight + 6,
      y1 = q('.offre').offsetTop - 8,
      y = (y0 + y1) / 2,
      px = Math.min((y1 - y0) / 2, taille.W / 2 - 14),
      d = (2.95 * taille.W) / (0.4324 * px) - 0.8;
    vise([0, 2.1 + d * 0.08, d], [0, 2.1, 0], y);
    Object.assign(q('.amis').style, { height: px * 1.26 + 'px', top: y - px * 0.68 + 'px' });
    const max = app.prix.length - 1,
      c = q('#curseur'),
      rail = q('.regle'),
      bille = q('.bille'),
      barre = q('.rail b'),
      amis = [...el.querySelectorAll('.amis img')];
    let place = rep.prix,
      tenu = null,
      vu = rep.mois ? app.mensuel : app.prix[rep.prix];
    // Un premier anneau est toujours là, les deux autres s'ouvrent avec le prix.
    const COURONNE = [
      [1.66, 0.2],
      [2.06, 0.22],
      [2.5, 0.26],
    ];
    assemble(
      anneaux(0, 2.1, -0.8, COURONNE, (n) => (n ? elan(clamp((place / max) * 2 - n + 1)) : 1)),
      { courbe: 0.8 },
    );
    const humeur = (d) => {
      const n = rep.mois ? 1 : Math.min(2, Math.round((rep.prix / max) * 2));
      amis.forEach((x, i) => x.classList.toggle('la', i === n));
      q('.bulle b').textContent = HUMEURS[n].dit;
      anime(
        q('.bulle'),
        [
          { opacity: d ? 0 : 1, transform: `translate(-50%,8px) scale(${d ? 0.9 : 0.96})` },
          { opacity: 1, transform: 'translate(-50%,0)' },
        ],
        0.4,
        d ? 0.8 : 0,
        'cubic-bezier(.3,1.4,.5,1)',
      );
    };
    /** Met tout l'écran d'accord avec le prix choisi : montant, équivalence, phrase du bas. */
    const affiche = (d) => {
      const m = rep.mois,
        p = m ? app.mensuel : app.prix[rep.prix],
        par = m ? 'par mois' : 'par an';
      el.classList.toggle('mois', m);
      el.querySelectorAll('.rythme button').forEach((x, i) => x.setAttribute('aria-pressed', !!i === m));
      q('.annee').inert = m;
      q('.fixe').inert = !m;
      if (d) q('#eu').textContent = eur(p);
      else
        compte(
          (x) => {
            vu = x;
            q('#eu').textContent = eur(x);
          },
          vu,
          p,
          0.35,
        );
      q('#par').textContent = par;
      q('#mois').textContent = m ? `soit ${eur(p * 12)} par an` : `soit ${eur(p / 12)} par mois`;
      q('#puis').textContent = `Puis ${eur(p)} ${par}. Annulable à tout moment.`;
      c.setAttribute('aria-valuetext', `${eur(app.prix[rep.prix])} par an`);
      el.querySelectorAll('.crans button').forEach((x, i) => x.setAttribute('aria-pressed', i === rep.prix));
    };
    const rythme = (m) => {
      if (m === rep.mois) return;
      rep.mois = m;
      app.vibre('doux');
      affiche();
      humeur();
    };
    const paie = (n) => {
      if (n === rep.prix) return;
      const plus = n > rep.prix;
      rep.prix = n;
      app.vibre('doux');
      if (plus) gouttes(0, 2.2, 0.6, ['#fff', '#8FCB5B', '#F4A24C'], 26, 1.2);
      anime(q('.bille svg'), [{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }], 0.4);
      affiche();
      humeur();
    };
    c.value = rep.prix;
    c.oninput = () => {
      tenu = +c.value;
      paie(Math.round(tenu));
    };
    const lache = () => {
      tenu = null;
      c.value = rep.prix;
    };
    c.onchange = lache;
    c.onkeydown = (e) => {
      const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!s) return;
      e.preventDefault();
      paie(clamp(rep.prix + s, 0, max));
      lache();
    };
    el.querySelectorAll('.crans button').forEach((x, i) => {
      x.onclick = () => {
        paie(i);
        lache();
      };
    });
    el.querySelectorAll('.rythme button').forEach((x, i) => {
      x.onclick = () => rythme(i === 1);
    });
    q('.fixe').onclick = () => rythme(false);
    affiche(true);
    humeur(true);
    anime(q('.feuille'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], 0.7, 0.15);
    titre(q('h1'), 0.5);
    el.querySelectorAll('.rythme,.montant,.zone,.inclus,#ok').forEach((x, i) => monte(x, 0.5 + i * 0.07));
    anime(
      q('.amis'),
      [
        { opacity: 0, transform: 'translate(-50%,24%) scale(.8)' },
        { opacity: 1, transform: 'translate(-50%,0)' },
      ],
      0.8,
      0.4,
      'cubic-bezier(.3,1.3,.5,1)',
    );
    chaque((dt) => {
      place = lerp(place, rep.mois ? max / 2 : (tenu ?? rep.prix), 1 - Math.exp(-dt * 14));
      const u = place / max,
        l = rail.offsetWidth - 52;
      bille.style.transform = `translateX(${u * l}px)`;
      barre.style.transform = `translateX(${(u - 1) * l}px)`;
    });
    const b = q('#ok');
    b.onclick = async () => {
      b.disabled = true;
      const paye = await app.acheter(rep.mois ? app.mensuel : app.prix[rep.prix], rep.mois ? 'mois' : 'an').catch(() => false);
      b.disabled = false;
      if (!paye) return;
      app.vibre('succes');
      if (app.paywall) app.fermer();
      else va('fin');
    };
    el.querySelectorAll('[data-loi]').forEach((x) => {
      x.onclick = () => app.loi(x.dataset.loi);
    });
  },
});

/* ===== 10. Fin ===== */
def('fin', 'C’est parti', {
  ciel: { haut: '#7CC46A', bas: '#DDF2BE', halo: '#F6FBDD', x: 0.5, y: 0.36, r: 0.4, op: 0.2, ombre: '#1d4a14' },
  html: () =>
    `<div class="t deux"><h1>Ce soir, tu cuisines ça.</h1><p>${R[rep.plat].t}, ${R[rep.plat].m} min.</p></div><div class="b"><button class="go" id="recette">Voir la recette</button><button class="lien" id="entrer">Découvrir l’app</button></div>`,
  entre() {
    regarde([0, 3.2, 12.6], [0, 2.1, 0], 0.17);
    plats(0, rep.plat);
    P.plat0.k = 0;
    P.plat0.va(1, 0.9);
    assemble(
      anneaux(0, 2.35, -1.3, [
        [1.95, 0.24],
        [2.45, 0.27],
        [2.98, 0.3],
      ]),
      { courbe: 1.1 },
    );
    const b = new Image();
    b.alt = '';
    b.className = 'brocco';
    const h = Math.min(taille.H * 0.42, taille.W * 0.92);
    b.src = src(joie);
    Object.assign(b.style, { height: h + 'px', top: taille.H * 0.575 - h + 'px' });
    el.prepend(b);
    anime(
      b,
      [
        { opacity: 0, transform: `translate(-50%,${h * 0.35}px) scale(.8)` },
        { opacity: 1, offset: 0.4 },
        { opacity: 1, transform: 'translate(-50%,0)' },
      ],
      0.85,
      0.45,
      'cubic-bezier(.3,1.35,.5,1)',
    );
    ecrit(0.7);
    monte(q('.b'), 1.2);
    q('#recette').onclick = () => app.fin(rep.plat);
    q('#entrer').onclick = () => app.fin(null);
    chaque(() => {
      P.plat0.o.position.set(1.32, 0.75 + Math.sin(T * 1.6) * 0.05, 1.6);
      P.plat0.o.rotation.set(0.62, 0, -0.06);
      P.plat0.o.children[0].scale.setScalar(0.72);
      P.plat0.o.children[0].rotation.y = 0;
    });
  },
});

/* ===== Accessoires et démarrage ===== */
const BOLS = ['curry', 'pates', 'soupe', 'riz', 'nouilles'];
/** Le bol qui ressemble le plus à la recette. */
const bolDe = (id) =>
  /penne|fusilli/.test(id)
    ? 'pates'
    : /nouilles|spaghetti/.test(id)
      ? 'nouilles'
      : /dal/.test(id)
        ? 'soupe'
        : /^riz|risotto|burrito|couscous|tofu/.test(id)
          ? 'riz'
          : 'curry';
/** Sert une recette dans le bol n. */
function plats(n, id) {
  const c = P['plat' + n].o.children[0].children,
    k = BOLS.indexOf(bolDe(id));
  for (let i = 0; i < 5; i++) c[i].visible = i === k;
}
function construit() {
  const G = () => new THREE.Group(),
    seul = (nom, k = 1) => {
      const g = G(),
        m = objet(nom, g);
      m.scale.setScalar(k);
      M.monde.add(g);
      return g;
    };
  P.marmite = accessoire(seul('marmite'));
  {
    const g = G(),
      b = M.bouillon();
    b.position.y = 0.84;
    g.add(b);
    M.monde.add(g);
    P.bouillon = accessoire(g);
  }
  P.cuillere = accessoire(seul('cuillere', 0.9));
  for (const [n] of PRODUITS) P[n] = accessoire(seul(n, n === 'conserve' || n === 'bocal' ? 1.12 : 0.95));
  P.oui = accessoire(seul('oui', 0.62));
  P.non = accessoire(seul('non', 0.62));
  {
    const g = G(),
      m = new THREE.Mesh(
        new THREE.TorusGeometry(1.05, 0.022, 10, 80),
        new THREE.MeshBasicMaterial({ color: new THREE.Color('#c8ff9a').multiplyScalar(2.2) }),
      );
    m.rotation.x = Math.PI / 2;
    const d = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 48),
      new THREE.MeshBasicMaterial({ color: '#b7ff8a', transparent: true, opacity: 0.16, depthWrite: false, side: 2 }),
    );
    d.rotation.x = Math.PI / 2;
    g.add(m, d);
    M.monde.add(g);
    P.laser = accessoire(g);
  }
  for (const [f] of CHOIX) P['c-' + f] = accessoire(seul(f));
  {
    const g = G();
    for (const n of ['globe', 'terre']) objet(n, g).scale.setScalar(RG);
    M.monde.add(g);
    P.globe = accessoire(g);
  }
  {
    const g = G();
    for (let i = 0; i < 9; i++) {
      const m = objet('nuage', g, new THREE.MeshStandardMaterial({ roughness: 0.95 }));
      m.castShadow = i % 2 === 0;
    }
    M.monde.add(g);
    P.nuages = accessoire(g);
  }
  {
    const g = G(),
      pied = objet('pied', g),
      fl = objet('fleau', g),
      pg = objet('plateau', g),
      pd = objet('plateau', g);
    pied.scale.setScalar(0.96);
    fl.position.y = Y0 - 0.1;
    fl.scale.set(1.32 / 2.1, 0.8, 0.8);
    M.monde.add(g);
    P.balance = accessoire(g);
    Object.assign(P.balance, { g: new V3(), d: new V3(), pg, pd, fl });
  }
  P.piece1 = accessoire(seul('piece', 0.5));
  P.piece2 = accessoire(seul('piece', 0.5));
  {
    // Les socles : un cylindre au bord adouci, dont le dessus est à y = 0.
    const g = G(),
      m = new THREE.MeshStandardMaterial({ roughness: 0.55, clippingPlanes: [new THREE.Plane(new V3(0, 1, 0), 0)] });
    M.rendu.localClippingEnabled = true; // ce qui est sous le sol reste caché
    for (const [, r] of SOCLES) {
      const bord = [
        [0, 0],
        [r - 0.09, 0],
        [r - 0.035, -0.015],
        [r - 0.008, -0.05],
        [r, -0.1],
        [r, -2.4],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const o = new THREE.Mesh(new THREE.LatheGeometry(bord.reverse(), 72), m);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
    }
    M.monde.add(g);
    P.socles = accessoire(g);
    P.socles.matiere = m;
  }
  for (let i = 0; i < 5; i++) {
    const g = G(),
      t = G();
    for (const b of BOLS) objet('d-' + b, t).position.y = -0.3;
    g.add(t);
    M.monde.add(g);
    P['plat' + i] = accessoire(g);
  }
}
trouve('#ret').onclick = () => {
  const i = ORDRE.indexOf(M.etat.scene.id);
  if (i > 0) va(ORDRE[i - 1]);
};
tel.addEventListener('pointermove', (e) => {
  const r = tel.getBoundingClientRect(),
    x = ((e.clientX - r.left) / r.width - 0.5) * 2;
  if (M.pointe.on && e.buttons) M.pointe.elan = clamp(M.pointe.elan - (x - M.pointe.x) * 0.09, -0.06, 0.06);
  M.pointe.x = x;
  M.pointe.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
  M.pointe.on = 1;
});
for (const n of ['pointerup', 'pointerleave', 'pointercancel'])
  tel.addEventListener(n, () => {
    M.pointe.on = 0;
  });

const noms = [
  ...SORTES,
  'coco',
  'riz',
  'pois-chiches',
  'marmite',
  'cuillere',
  ...BOLS.map((b) => 'd-' + b),
  'carton',
  'conserve',
  'bocal',
  'boite',
  'sachet',
  'oui',
  'non',
  'globe',
  'terre',
  'nuage',
  'piece',
  'fleau',
  'pied',
  'plateau',
];
let pret = null,
  tour = 0;
const image = () => new Promise(requestAnimationFrame);

/** Prépare tout avant la première image, puis passe chaque objet une fois à la carte graphique : aucun à-coup ensuite. */
async function prepare() {
  const barre = trouve('#charge i');
  await M.polices();
  for (let i = 0; i < noms.length; i++) {
    M.charge(noms[i]);
    if (i % 6 === 5) {
      barre.style.transform = `scaleX(${(i + 1) / noms.length})`;
      await image();
    }
  }
  M.semis();
  M.decorLeger();
  construit();
  Object.values(P).forEach((a) => {
    a.o.visible = true;
    a.o.scale.setScalar(0.01);
  });
  M.rendu.compile(M.monde, M.cam);
  M.dessine();
}

/** Pose l'accueil dans la page et le lance. `options.depart` : « ouverture » (premier lancement) ou « duo » (paywall). */
export async function demarre(hote, options) {
  app = options;
  const moi = ++tour;
  tel.style.setProperty('--haut', `${app.marges.haut}px`);
  tel.style.setProperty('--bas', `${app.marges.bas}px`);
  tel.classList.toggle('paywall', !!app.paywall);
  hote.append(tel);
  while (!tel.clientHeight || !tel.clientWidth) await image();
  M.mesure();
  await (pret ||= prepare());
  if (moi !== tour) return;
  rep.prix = app.prix.indexOf(app.prixConseille);
  rep.mois = false;
  M.etat.scene = null;
  el?.remove();
  el = null;
  verrou = -1;
  va(app.depart);
  app.pret();
  const c = trouve('#charge');
  if (c) {
    c.style.opacity = 0;
    c.style.pointerEvents = 'none';
    setTimeout(() => c.remove(), 520);
  }
  let der = performance.now(),
    W = taille.W,
    H = taille.H;
  const boucle = (n) => {
    if (moi !== tour || !tel.isConnected) return;
    const ms = n - der;
    der = n;
    if (tel.clientWidth && (tel.clientWidth !== W || tel.clientHeight !== H)) {
      W = tel.clientWidth;
      H = tel.clientHeight;
      M.mesure();
    }
    M.pas(Math.min(0.05, Math.max(0, ms) / 1000));
    M.dessine();
    M.adapte(Math.min(ms, 60));
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
}

/** Pour la maquette web et la vidéo, qui rejouent ce même code hors de l'app. */
export { va as aller, ORDRE, SCENES };
