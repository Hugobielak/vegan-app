import * as M from './moteur.js';
import {
  THREE,
  V3,
  T,
  N,
  TAU,
  clamp,
  lerp,
  doux,
  ramp,
  rebond,
  elan,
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
import { melanges as MARIAGES } from './recettes.json';
import joie from '@/assets/images/brocco/anim-joie.webp';
import repos from '@/assets/images/brocco/anim-repos.webp';
import salut from '@/assets/images/brocco/anim-salut.webp';
import tomate from '@/assets/images/aliments/tomate.webp';
import sac from '@/assets/images/objets/courses.webp';
import marmite from '@/assets/images/objets/cuisine.webp';
import assiette from '@/assets/images/objets/plat.webp';
import lait from '@/assets/images/objets/scan.webp';

/** Ce que l'app fournit : prix, marges de l'écran et actions. Rempli par `demarre`. */
let app = {};
/** Les dîners du catalogue, donnés par l'app : { id, t (titre), m (minutes), p (prix), g (protéines), x (aliments qu'on peut écarter) }. */
const plat = (id) => app.plats.find((p) => p.id === id);
/** « chou-fleur » ne se coupe pas en deux lignes. */
const entier = (titre_) => titre_.replace(/\S+-\S+/g, '<span style="white-space:nowrap">$&</span>');
const src = (image) => image?.uri ?? image;
const NB = '\u00A0';
const eur = (n) => n.toFixed(2).replace('.', ',') + NB + '€';
const page = trouve('#page'),
  haut = trouve('#haut');
/** Les réponses, gardées pendant le parcours : elles changent la semaine proposée et le paywall. */
const rep = { plat: null, prix: 0, mois: false, raison: null, frein: null, table: 2, minutes: 30, evite: [], menu: [] };
const SCENES = {},
  ORDRE = [];
const def = (id, nom, o) => {
  SCENES[id] = { id, nom, ...o };
  ORDRE.push(id);
};
let el = null;
const q = (s) => el.querySelector(s);
const P = {}; // accessoires

/** L'ordre des écrans. La démo qui répond au frein passe en premier ; un membre Premium ne revoit pas le paywall. */
const parcours = () => {
  let o = ORDRE;
  if (rep.frein === 'idees') o = o.map((x) => ({ scan: 'mixer', mixer: 'scan' })[x] ?? x);
  if (app.premium) o = o.filter((x) => !['duo', 'essai', 'prix'].includes(x));
  return o;
};
const PAS = 7.5; // l'écart entre deux lieux

/** Change d'écran : la caméra roule jusqu'au lieu suivant, la tomate saute devant, et le texte suit le mouvement. */
let verrou = -1;
function va(id) {
  if (T < verrou) return;
  verrou = T + 0.45;
  const s = SCENES[id],
    vieux = el,
    passe = M.etat.scene,
    ordre = parcours(),
    n = ordre.indexOf(id);
  M.sens.x = passe && n < ordre.indexOf(passe.id) ? -1 : 1;
  if (vieux) {
    vieux.style.pointerEvents = 'none';
    vieux.inert = true;
    // Le nouveau bouton est déjà là, au même endroit.
    vieux.querySelectorAll('.go').forEach((b) => (b.style.visibility = 'hidden'));
    anime(
      vieux,
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: `translateX(${-90 * M.sens.x}px)` },
      ],
      0.34,
      0,
      'cubic-bezier(.5,0,.8,.4)',
    ).onfinish = () => vieux.remove();
  }
  M.oublie();
  el = document.createElement('section');
  el.className = s.nuit ? 'nuit' : '';
  el.innerHTML = s.html();
  page.append(el);
  M.etat.scene = s;
  s.t0 = T;
  // Ce qu'on garde fait le voyage avec nous ; le reste reste sur place, et s'efface une fois hors du cadre.
  for (const k in P) {
    if (k === 'tom') continue;
    if (passe && (s.garde || []).includes(k)) P[k].emporte();
    else P[k].va(0, passe ? 1 : 0);
  }
  M.voyage(n * PAS, passe ? 1.25 : 0.01);
  haut.hidden = n < 1 || n === ordre.length - 1;
  haut.classList.toggle('nuit', !!s.nuit);
  haut.querySelector('i').style.transform = `scaleX(${n / (ordre.length - 2)})`;
  M.eclat.but = 0;
  M.orbite.a = 0;
  M.soleil.intensity = 2.5;
  M.lueur.intensity = 0;
  M.monde.environmentIntensity = 0.62;
  ambiance(s.ciel, passe ? 1.1 : 0.01, false);
  s.entre(passe);
}
/** Le bouton du bas ne bouge pas d'un écran à l'autre : c'est le décor qui défile. */
const suite = (texte = 'Continuer') => `<div class="b"><button class="go" data-va>${texte}</button></div>`;
const suivant = () => {
  const o = parcours();
  va(o[o.indexOf(M.etat.scene.id) + 1]);
};
const liens = (r = 0) =>
  el.querySelectorAll('[data-va]').forEach((b) => {
    b.onclick = suivant;
    if (r) monte(b, r);
  });

/* ===== Le fil rouge : la tomate de l'ouverture traverse tout le parcours ===== */
const tom = {
  x: new V3(),
  de: new V3(),
  vers: null,
  lieu: 0,
  t: 0,
  d: 1,
  h: 1,
  n: 1,
  s: 0,
  s0: 0,
  s1: 0,
  bond: 0,
  choc: -9,
  tours: 0,
  fin: null,
  libre: null,
  repos: 0,
};
/**
 * Saute jusqu'à `vers` : une position du lieu actuel [x, y, z], ou une fonction qui la donne, si le support bouge.
 * `n` rebonds, `h` hauteur, `r` attente. Elle retombe toujours sur ses pieds.
 */
function saute(vers, { s = 0.32, d = 0.6, h = 1.1, n = 1, r = 0, fin } = {}) {
  Object.assign(tom, {
    vers: typeof vers === 'function' ? vers : () => vers,
    lieu: M.lieu.x,
    t: T + r,
    d: M.REDUIT ? 0.01 : d,
    h,
    n,
    s0: tom.s,
    s1: s,
    bond: 0,
    fin,
    libre: null,
    repos: T + r + d + 3.2,
  });
  tom.de.copy(tom.x);
}
/** Elle arrive avec nous sur un nouvel écran. */
const arrive = (vers, o = {}) => saute(vers, { d: 1.2, n: 2, h: 1.25, ...o });
const _t = new V3();
function vitTomate() {
  const o = P.tom.o,
    c = o.children[0];
  if (tom.libre) {
    const [x, y, z, s, a, b] = tom.libre();
    tom.x.set(x + M.lieu.x, y, z);
    tom.s = s;
    c.rotation.set(a, b, 0);
    c.scale.setScalar(s);
    c.position.y = 0;
    o.position.copy(tom.x);
    return;
  }
  if (!tom.vers) return;
  const k = clamp((T - tom.t) / tom.d),
    but = tom.vers();
  _t.set(but[0] + tom.lieu, but[1], but[2]);
  const m = k * tom.n,
    f = k >= 1 ? 0 : m % 1,
    e = k * k * (3 - 2 * k),
    dx = _t.x - tom.de.x;
  if (k > 0) {
    tom.x.lerpVectors(tom.de, _t, k >= 1 ? 1 : e);
    tom.x.y = lerp(tom.de.y, _t.y, k >= 1 ? 1 : clamp(e * 1.1)) + 4 * f * (1 - f) * tom.h * (1 - 0.35 * Math.floor(m));
    tom.s = lerp(tom.s0, tom.s1, e);
  }
  if (Math.floor(m) > tom.bond) {
    tom.bond = Math.floor(m);
    tom.choc = T;
    if (k >= 1) {
      const fin = tom.fin;
      tom.fin = null;
      fin?.();
    }
  }
  // Tant qu'on ne touche à rien, un petit saut de temps en temps : elle attend.
  let saut = 0;
  if (k >= 1 && !M.REDUIT) {
    if (T > tom.repos + 0.45) {
      tom.repos = T + 3.4;
      tom.choc = T;
    } else if (T > tom.repos) {
      const g = (T - tom.repos) / 0.45;
      saut = 4 * g * (1 - g) * 0.45;
    }
  }
  const u = T - tom.choc,
    y = 1 - 0.3 * Math.exp(-u * 8) * Math.cos(u * 20) + (k < 1 && k > 0 ? 0.1 * Math.abs(1 - 2 * f) : 0),
    s = Math.max(0.0001, tom.s * (but[3] ?? 1));
  c.scale.set(s / Math.sqrt(y), s * y, s / Math.sqrt(y));
  c.position.y = s * 0.8 * y;
  c.rotation.set(
    0.12 * Math.sin(T * 1.3),
    0.5 * Math.sin(T * 0.6),
    k < 1 ? -Math.sign(dx || 1) * TAU * Math.max(1, Math.round(Math.abs(dx) / 3)) * e : (but[4] ?? 0.08 * Math.sin(T * 1.7)),
  );
  o.position.copy(tom.x);
  o.position.y += saut;
}
/** Un petit bond sur place, pour répondre à un geste. */
const bondit = () => {
  if (T > tom.t + tom.d) tom.repos = T;
};

const ecrit = (r = 0.45) => {
  titre(q('h1'), r);
  el.querySelectorAll('.t p').forEach((p, i) => monte(p, r + 0.4 + i * 0.12));
};
/**
 * Cale l'œuvre entre le haut de l'écran et le texte, sans jamais passer dessous.
 * `ratio` : hauteur de l'œuvre rapportée à la largeur de l'écran, vue depuis `p`.
 */
const cadre = (p, c, ratio, { min = 1, temps } = {}) => {
  const tete = q('.tete'),
    y0 = tete ? tete.offsetTop + tete.offsetHeight + 8 : app.marges.haut + (haut.hidden ? 26 : 50),
    y1 = [...el.querySelectorAll('.t:not(.tete), .b')].reduce((m, x) => Math.min(m, x.offsetTop), taille.H) - 10,
    k = Math.max(min, (ratio * taille.W) / (y1 - y0));
  vise(
    p.map((x, i) => c[i] + (x - c[i]) * k),
    c,
    (y0 + y1) / 2,
    temps,
  );
};
/** Aucun aliment en scène : l'objet principal est seul. */
const seul = () => M.efface();
/** Un studio clair, à peine teinté : c'est l'objet qui porte la couleur. */
const studio = (haut_, bas, ombre = '#7d5a34') => ({ haut: haut_, bas, halo: '#FFFEFB', x: 0.5, y: 0.46, r: 0.42, op: 0.17, ombre });
const v = new V3(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler();

/* ===== 1. Ouverture : une tomate tombe, la sauce jaillit, le temps se fige et la caméra tourne autour ===== */
const T1 = 1.15; // l'impact
/** Les aliments en suspension, en couronnes au-dessus de la sauce : [sorte, rayon, hauteur, angle, taille]. */
const ENVOL = new Map(
  [
    ['avocat', 'citron', 'brocoli', 'poivron'].map((f, i) => [f, 1.9, 3.3, i / 4 - 0.02, 0.58]),
    ['orange', 'epinards', 'aubergine'].map((f, i) => [f, 1.35, 4.6, (i + 0.1) / 3, 0.58]),
  ]
    .flat()
    .map((x) => [SORTES.indexOf(x[0]) * 7, x]),
);
const envol = (film) => (i, t, b) => {
  const x = ENVOL.get(i),
    u = film ? t - T1 : 9;
  if (!x || u < 0) {
    b.p.set(0, 0.9, 0);
    b.s = 0;
    return;
  }
  // Ils partent vite, puis tout ralentit : l'essentiel du trajet en un éclair, la fin en flottant.
  const [, ray, h, place, taille_] = x,
    e = film ? 0.86 * (1 - Math.exp(-u * 5.5)) + 0.14 * doux(u / 3.2) : 1,
    a = place * TAU + t * 0.1,
    flotte = Math.sin(t * 0.9 + i) * 0.05;
  b.p.set(Math.cos(a) * ray * e, lerp(0.9, h, e) + flotte, Math.sin(a) * ray * e);
  const tour = film ? (1 - Math.exp(-u * 2.4)) * 5 : 0;
  b.tourne(0.25 + tour + Math.sin(t * 0.5 + i) * 0.14, i + tour * 0.6 + t * 0.22, 0.2 * Math.sin(i * 3) + Math.sin(t * 0.6 + i * 2) * 0.1);
  b.s = taille_ * clamp(u * 9);
};
def('ouverture', 'L’éclat', {
  ciel: { haut: '#FFDDB8', bas: '#FFF3E2', halo: '#FFFDF6', x: 0.5, y: 0.36, r: 0.42, op: 0.18, ombre: '#a8541c' },
  html: () =>
    `<div class="t"><h1>Mange vegan, sans te prendre la tête.</h1><p>Tes courses vérifiées, tes dîners trouvés.</p></div>${suite('Commencer')}`,
  entre(passe) {
    const film = !passe && !M.REDUIT,
      d = film ? T1 : 0,
      t0 = T;
    const large = (temps) => cadre([0, 5.4, 13.2], [0, 2.75, 0], 1.2, { min: 0.84, temps });
    P.sauce.k = 1;
    P.sauce.va(1);
    // La tomate tombe, fait jaillir la sauce, puis flotte tout en haut. Elle nous accompagnera jusqu'à la fin.
    const vole = () => {
      const u = T - t0 - d;
      if (u < 0) return [0, lerp(5.2, 0.9, clamp(1 + u / T1) ** 1.7), 0, 0.44, (T - t0) * 2.2, (T - t0) * 1.4];
      const e = film ? 0.86 * (1 - Math.exp(-u * 5.5)) + 0.14 * doux(u / 3.2) : 1;
      return [0.1 * e, lerp(0.9, 5.75, e) + Math.sin(T * 0.9) * 0.05, 0, lerp(0.44, 0.62, clamp(u * 3)), 0.25 + Math.sin(T * 0.5) * 0.14, T * 0.3];
    };
    if (passe) arrive([0.1, 5.3, 0], { s: 0.62, h: 0.6, n: 1, fin: () => (tom.libre = vole) });
    else tom.libre = vole;
    if (film) {
      ambiance({ haut: '#170812', bas: '#3A0F1E', halo: '#8A2B1C', x: 0.5, y: 0.42, r: 0.3, op: 0.5, ombre: '#0a0207' }, 0.01);
      regarde([0, 3.4, 6.4], [0, 1.5, 0], 0.06, 0.01);
      apres(0.02, () => regarde([0, 2.6, 5.2], [0, 1.0, 0], 0.06, T1));
      apres(T1, () => {
        app.vibre('fort');
        M.eclat.onde = T;
        ambiance(this.ciel, 0.3);
        large(1.9);
        for (let k = 0; k < 3; k++) gouttes(0, 0.8, 0, ['#F08A24', '#FFB23E', '#FFD27A'], 28, 1.1 + k * 0.4);
      });
    } else large(passe ? 1.7 : 0.01);
    assemble(envol(film), film ? { retard: () => 0, temps: 0.001, courbe: 0 } : { retard: () => 0, temps: 1.4, courbe: 0.8 });
    const [bol, gerbe] = P.sauce.o.children[0].children;
    chaque(() => {
      const u = T - t0 - d,
        e = film ? 1 - Math.exp(-Math.max(0, u) * 7) * Math.cos(Math.max(0, u) * 9) : doux((T - t0) / 0.9);
      gerbe.visible = e > 0.01;
      gerbe.scale.set(lerp(0.55, 1, clamp(e)), Math.max(0.01, e * (1 + 0.018 * Math.sin(T * 1.1))), lerp(0.55, 1, clamp(e)));
      gerbe.rotation.y = bol.rotation.y = T * 0.1;
      // Le temps se fige : la caméra fait presque un demi-tour, de plus en plus lentement.
      if (film) M.orbite.a = 2.5 * Math.exp(-Math.max(0, u) * 1.25);
    });
    // Le texte attend l'éclat sur l'horloge de la scène : il n'arrive jamais avant, même si le téléphone est lent.
    const texte = () => {
      el.classList.remove('attend');
      ecrit(film ? 0.75 : 0.45);
      liens(film ? 1.35 : 0);
    };
    if (film) {
      el.classList.add('attend');
      apres(d, texte);
    } else texte();
  },
  tic(t) {
    const nuit = !M.REDUIT && t < T1 && M.orbite.a > 2.4;
    M.soleil.intensity = nuit ? 0.9 : lerp(M.soleil.intensity, 2.5, 0.2);
    M.monde.environmentIntensity = nuit ? 0.34 : lerp(M.monde.environmentIntensity, 0.62, 0.2);
  },
});

/* ===== Des estrades : chaque choix est un objet posé sur son socle, le bouton suit l'objet à l'écran ===== */
const CLAIR = new THREE.Color('#FFF9F0');
/**
 * `choix` : [accessoire, taille, hauteur, couleur du socle choisi]. `etat(i)` : 1 choisi, 0 neutre, -1 écarté.
 * Tout passe par des ressorts : on peut toucher vite, rien ne saute.
 */
function estrades(choix, places, rayon, etat, boutons, base = 0) {
  const vit = choix.map(() => ({ h: 0, v: 0, k: 1, c: 0, tour: 0 }));
  choix.forEach(([nom], i) => {
    P[nom].k = 0;
    P[nom].va(1, 0.35 + i * 0.07);
    P['e' + (base + i)].k = 0;
    P['e' + (base + i)].va(1, 0.2 + i * 0.07);
    monte(boutons[i].firstElementChild, 0.6 + i * 0.07);
  });
  return (dt) => {
    choix.forEach(([nom, taille_, haut_, couleur], i) => {
      const [x, z] = places[i],
        s = vit[i],
        e = etat(i),
        o = P[nom].o,
        d = P['e' + (base + i)].o,
        vise_ = e > 0 ? 0.62 : e < 0 ? 0.06 : 0.3,
        pas = Math.min(dt, 0.033);
      s.v += ((vise_ - s.h) * 150 - s.v * 15) * pas;
      s.h += s.v * pas;
      s.k = lerp(s.k, e > 0 ? 1.2 : e < 0 ? 0.001 : 1, 1 - Math.exp(-dt * 9));
      s.c = lerp(s.c, e > 0 ? 1 : 0, 1 - Math.exp(-dt * 8));
      s.tour += dt * (0.35 + 1.5 * s.c);
      d.position.set(x, s.h, z);
      d.children[0].scale.set(rayon, 1, rayon);
      d.children[0].material.color.lerpColors(CLAIR, w3.set(couleur), s.c);
      o.position.set(x, s.h + haut_ * s.k + 0.04 * Math.sin(T * 1.5 + i * 1.7), z);
      o.rotation.y = Math.sin(s.tour) * (0.45 + 0.25 * s.c);
      o.children[0].scale.setScalar(Math.max(0.001, taille_ * s.k));
      // Vu de haut, l'objet se penche en arrière pour montrer sa face.
      o.children[0].rotation.x = PENCHE[nom] ?? -0.6;
      // Le nom reste collé au pied du socle.
      const bord = (dx, dy, dz) => {
          v.set(x + dx + M.lieu.x, dy, z + dz).project(M.cam);
          return [((v.x + 1) / 2) * taille.W, ((1 - v.y) / 2) * taille.H];
        },
        bas = bord(0, 0, rayon),
        milieu = bord(0, s.h, 0)[0],
        cote = bord(rayon, 0, 0),
        cime = bord(0, 0.3 + haut_ * 2, 0),
        large = Math.max(84, (cote[0] - milieu) * 2.05);
      Object.assign(boutons[i].style, {
        width: large + 'px',
        height: bas[1] - cime[1] + 40 + 'px',
        transform: `translate(${milieu - large / 2}px,${cime[1]}px)`,
      });
    });
  };
}
const w3 = new THREE.Color(),
  PENCHE = { 'f-etiquettes': -0.25, 'f-idees': 0, 'f-temps': -0.7, 'r-planete': 0, 'r-budget': 0, 'r-animaux': -0.72 };

/* ===== 2. Ce qui compte : quatre objets, un seul choix ===== */
const RAISONS = [
  ['sante', 'Ma santé', 'r-sante', 0.9, 0.86, '#BBD98A', 'On te montre d’abord les plats riches en protéines.'],
  ['planete', 'La planète', 'r-planete', 0.6, 0.86, '#9CCBEC', `−75${'\u00A0'}% de gaz à effet de serre face à un régime très carné. (Oxford, 2023)`],
  ['animaux', 'Les animaux', 'r-animaux', 0.64, 0.62, '#FFD66B', 'Aucun animal dans tes assiettes, et des courses vérifiées.'],
  ['budget', 'Mon budget', 'r-budget', 0.8, 0.4, '#F6BE6A', 'On te montre d’abord les plats les moins chers.'],
];
/** Une question à choix unique : la tomate rejoint l'objet touché, et le bouton s'allume. */
function question(cle, liste, places, base, vue) {
  seul();
  cadre(...vue);
  arrive(places.length > 3 ? [0, 0, -0.05] : [-1.45, 0, 1.7], { s: 0.3 });
  const bs = [...el.querySelectorAll('.pose')],
    ok = q('.go'),
    dessus = (i) => () => [places[i][0] * 0.55, P['e' + (base + i)].o.position.y, places[i][1] + 0.62];
  chaque(
    estrades(
      liste.map((x) => x.slice(2, 6)),
      places,
      1.14,
      (i) => (rep[cle] === liste[i][0] ? 1 : 0),
      bs,
      base,
    ),
  );
  ecrit(0.2);
  liens();
  ok.disabled = !rep[cle];
  const pose = (i, d) => {
    bs.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    q('#aide').textContent = liste[i][6];
    saute(dessus(i), { s: 0.3, d: d ? 1.2 : 0.5, n: d ? 2 : 1, h: d ? 1.25 : 1.5, fin: () => app.vibre('fort') });
    if (d) return;
    monte(q('#aide'), 0, 0.4);
    app.vibre('doux');
    ok.disabled = false;
    gouttes(places[i][0], 1.3, places[i][1], [liste[i][5], '#fff'], 16, 0.8);
  };
  bs.forEach((b, i) => {
    b.onclick = () => {
      if (rep[cle] === liste[i][0]) return;
      rep[cle] = liste[i][0];
      pose(i);
    };
  });
  const deja = liste.findIndex((x) => x[0] === rep[cle]);
  if (deja >= 0) pose(deja, true);
}
const poses = (liste) => liste.map(([id, nom]) => `<button class="pose" data-r="${id}" aria-pressed="false"><span>${nom}</span></button>`).join('');
def('but', 'Ta raison', {
  ciel: studio('#FFD9C6', '#FFF3EA', '#9a5a3a'),
  html: () =>
    `<div class="t tete"><h1>Qu’est-ce qui compte pour toi${NB}?</h1><p id="aide">Touche ta première raison.</p></div>${poses(RAISONS)}${suite()}`,
  entre() {
    question(
      'raison',
      RAISONS,
      [
        [-1.3, -1.95],
        [1.3, -1.95],
        [-1.3, 1.85],
        [1.3, 1.85],
      ],
      0,
      [[0, 11.4, 7.6], [0, 0.35, 0.1], 1.42, { min: 0.86 }],
    );
  },
});

/* ===== 3. Ce qui bloque : la suite y répond tout de suite ===== */
const FREINS = [
  ['etiquettes', 'Les étiquettes', 'f-etiquettes', 0.7, 0.06, '#C9BCF3', 'Tu scannes, on lit l’étiquette pour toi. Regarde.'],
  ['idees', 'Quoi cuisiner', 'f-idees', 0.64, 0.04, '#FFCF7A', 'Dis ce que tu as, on trouve le dîner. Regarde.'],
  ['temps', 'Le manque de temps', 'f-temps', 0.8, 0.86, '#A9D3F1', 'On choisit des dîners qui tiennent dans ta soirée.'],
];
def('frein', 'Ton frein', {
  ciel: studio('#D9E4F5', '#F4F8FE', '#4a5a86'),
  html: () => `<div class="t tete"><h1>Et qu’est-ce qui te freine${NB}?</h1><p id="aide">On s’en occupe.</p></div>${poses(FREINS)}${suite()}`,
  entre() {
    question(
      'frein',
      FREINS,
      [
        [-1.4, -1.8],
        [1.4, -1.8],
        [0, 1.9],
      ],
      6,
      [[0, 11.4, 7.6], [0, 0.35, 0.1], 1.42, { min: 0.86 }],
    );
  },
});

/* ===== 3. Scanner : un produit, un socle, une réponse ===== */
const PRODUITS = [
  [null, 'Tomate', 1],
  ['carton', 'Boisson à l’avoine', 1],
  ['boite', 'Biscuits', 0, 'contient du lait'],
  ['conserve', 'Pois chiches', 1],
  ['sachet', 'Bonbons', 0, 'contient de la gélatine'],
  ['bocal', 'Pâte à tartiner', 1],
];
/** Un seul socle, au centre, dans le ton de l'écran. */
const socle = (h, rayon, couleur) => {
  const [a, b] = P.socles.o.children;
  P.socles.va(1, 0.1);
  P.socles.matiere.color.set(couleur);
  a.visible = true;
  b.visible = false;
  a.position.set(0, h, 0);
  a.scale.set(rayon / SOCLES[0][1], 1, rayon / SOCLES[0][1]);
};
def('scan', 'Le scan', {
  ciel: studio('#DCD3F6', '#F4F0FE', '#4a3a86'),
  html: () =>
    `<div class="t tete"><h1>Vegan ou pas${NB}? Scanne.</h1><p>La réponse tout de suite. Gratuit, sans limite.</p></div><div class="t pied"><p class="verdict" id="mot"></p></div>${suite()}`,
  entre() {
    cadre([0, 4.0, 11.6], [0, 1.95, 0], 0.95, { min: 0.84 });
    seul();
    socle(0.5, 1.5, '#CFC3F2');
    ecrit(0.2);
    liens();
    // La première à passer au scan, c'est elle.
    arrive([0, 0.5, 0.1], { s: 0.78 });
    const mot = q('#mot');
    let n = -1,
      vu = 0;
    const cycle = 3.3,
      d0 = 0.75;
    chaque(() => {
      const t = T - SCENES.scan.t0 - d0;
      if (t < 0) return;
      const i = Math.floor(t / cycle),
        s = t % cycle,
        [nom, dit, oui, pourquoi] = PRODUITS[i % PRODUITS.length],
        o = nom && P[nom].o;
      if (i !== n) {
        const avant = n >= 0 && PRODUITS[n % PRODUITS.length][0];
        if (avant) P[avant].va(0);
        n = i;
        vu = 0;
        anime(mot, [{ opacity: getComputedStyle(mot).opacity }, { opacity: 0 }], 0.25);
        if (!nom) {
          if (i) saute([0, 0.5, 0.1], { s: 0.78, h: 1.6 });
        } else if (i % PRODUITS.length === 1) saute([-1.36, 0, 1.45], { s: 0.4, h: 1.5 });
      }
      if (nom && o.userData.n !== i) {
        o.userData.n = i;
        o.position.set(0, 2.2, 0.1);
        o.userData.k ??= o.children[0].scale.x * 1.16;
        P[nom].k = 0;
        P[nom].va(1);
      }
      // Il se pose en tournant sur le socle, puis s'efface en remontant.
      const part = ramp(s, 2.75, 3.25);
      if (nom) {
        o.position.set(0, 0.56 + (1 - elan(clamp(s / 0.8))) * 1.6 + part * 1.2, 0.1);
        o.children[0].scale.setScalar(o.userData.k * (1 - part));
        o.rotation.y = lerp(-4.6, -0.3, 1 - (1 - clamp(s / 1.3)) ** 3) + Math.sin(s * 1.6) * 0.07 + part * 1.4;
      }
      const l = P.laser.o;
      P.laser.but = s > 0.75 && s < 1.5 ? 1 : 0;
      l.position.y = 0.7 + 2.4 * (0.5 - 0.5 * Math.cos((s - 0.75) * 8.4));
      if (s > 1.42 && !vu) {
        vu = 1;
        const c = P[oui ? 'oui' : 'non'];
        c.va(1);
        c.v = 6;
        c.o.position.set(nom ? 0.86 : 0.8, nom ? 3.05 : 1.95, 0.95);
        if (nom && oui) bondit();
        app.vibre('doux');
        gouttes(0.86, nom ? 3 : 2, 1, oui ? ['#8FE08F', '#fff', '#F6BE3E'] : ['#FF8A7A', '#fff'], oui ? 26 : 10, 0.9);
        mot.className = oui ? 'verdict bon' : 'verdict';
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
        if (s > 2.7 || (s < 1.4 && a.but)) a.va(0);
      }
    });
  },
});

/* ===== 4. Mélanger : trois aliments, un dîner ===== */
const CHOIX = [
  ['pois-chiches', 'Pois chiches', '#EBC57E'],
  ['coco', 'Lait de coco', '#FFFDF6'],
  ['epinards', 'Épinards', '#5FA651'],
  ['riz', 'Riz', '#FBF6EA'],
  ['patate-douce', 'Patate douce', '#E07A56'],
];
def('mixer', 'La marmite', {
  ciel: studio('#FFE3A8', '#FFF7E4', '#8a5a14'),
  html: () =>
    `<div class="t tete"><h1>Qu’as-tu dans ton frigo${NB}?</h1><p id="aide">La tomate est déjà dedans. Ajoute deux aliments.</p></div><div id="frigo">${CHOIX.map(([f, n]) => `<button data-f="${f}"><span>${n}</span></button>`).join('')}</div>`,
  entre() {
    vise([0, 10.4, 7.4], [0, 0.5, 0.1], (q('.tete').offsetTop + q('.tete').offsetHeight + q('#frigo').offsetTop) / 2 + 4);
    P.marmite.o.position.set(0, 0, 0);
    P.marmite.va(1);
    P.bouillon.va(1, 0.2);
    seul();
    uB.w.value = 0;
    uB.m.value = 0;
    for (const c of ['c0', 'c1', 'c2']) uB[c].value.set('#FFEBC1');
    ecrit(0.2);
    const bs = [...el.querySelectorAll('#frigo button')],
      ROUGE = '#E8503C',
      pris = [{ f: 'tomate', c: ROUGE, rang: 0 }];
    let mel = 0;
    // Où flotte l'aliment de ce rang : il tourne avec le bouillon, puis fond dedans.
    const flotte = (rang) => {
      const an = (rang * TAU) / 3 + 0.6 - uB.ph.value * 0.9,
        av = mel ? ramp(T - mel, 0.35 + rang * 0.22, 1 + rang * 0.22) : 0,
        r_ = 0.62 * (1 - av);
      return [Math.cos(an) * r_, 0.98 - av * 0.55 + Math.sin(T * 2 + rang) * 0.025, Math.sin(an) * r_, 1 - av];
    };
    arrive(
      () => {
        const p = flotte(0);
        p[1] -= 0.3;
        return p;
      },
      {
        s: 0.42,
        h: 1.7,
        fin: () => {
          app.vibre('fort');
          uB.c0.value.set(ROUGE);
          gouttes(tom.x.x - M.lieu.x, 1, tom.x.z, [ROUGE, '#fff'], 18, 1);
        },
      },
    );
    const objs = CHOIX.map(([f, , c], i) => {
      const a = P['c-' + f];
      a.k = 0;
      a.va(1, 0.35 + i * 0.06);
      monte(bs[i], 0.4 + i * 0.06);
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
        dit(['', 'Encore un.', 'Et on mélange.'][o.rang]);
        apres(0.8, () => {
          uB['c' + o.rang].value.set(o.c);
          gouttes(o.a.o.position.x, 1, o.a.o.position.z, [o.c, '#fff'], 12, 0.8);
        });
        if (pris.length === 3) apres(1.15, cuit);
      };
    });
    const dit = (s) => {
      q('#aide').textContent = s;
      monte(q('#aide'), 0, 0.4);
    };
    let grille = null;
    const cible = new V3();
    chaque((dt) => {
      if (!grille)
        grille = objs.map((o) => {
          // La place finale du bouton, sans son animation d'entrée.
          let x = o.b.offsetWidth / 2,
            y = o.b.offsetHeight * 0.3;
          for (let p = o.b; p && p !== tel; p = p.offsetParent) {
            x += p.offsetLeft;
            y += p.offsetTop;
          }
          return [x / taille.W, y / taille.H, o.b.offsetHeight];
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
        cible.x -= M.lieu.x;
        const e = (h * 0.265 * 2 * 9 * Math.tan((M.cam.fov * Math.PI) / 360)) / taille.H;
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
          [fx, fy, fz, reste] = flotte(o.rang),
          av = 1 - reste;
        v.set(fx, fy, fz);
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
      const base = ['tomate', ...CHOIX.map((c) => c[0])],
        [id, manque] =
          MARIAGES[
            pris
              .map((o) => o.f)
              .sort((a, b) => base.indexOf(a) - base.indexOf(b))
              .join('+')
          ],
        p = plat(id);
      rep.plat = id;
      plats(0, id);
      objs.forEach((o) => {
        if (!o.t) o.a.va(0);
      });
      anime(q('#frigo'), [{ opacity: 1 }, { opacity: 0 }], 0.3);
      q('#frigo').inert = true;
      vise([0, 8.2, 6], [0, 0.7, 0], taille.H * 0.52, 1.1);
      P.cuillere.k = 1;
      P.cuillere.va(1);
      apres(1.95, () => P.cuillere.va(0));
      apres(2.05, () => {
        const a = P.plat0,
          t0 = T;
        a.k = 0.1;
        a.va(1);
        a.v = 3;
        app.vibre('succes');
        gouttes(0, 1.1, 0, pris.map((o) => o.c).concat('#fff'), 40, 1.25);
        pris.forEach((o) => o.a?.va(0));
        // Elle ressort de la marmite, fière d'elle.
        tom.s = 0.05;
        saute([-1.22, 0, 1.75], { s: 0.38, h: 2.2, d: 0.85, r: 0.1 });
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
        q('.tete').innerHTML = '<h1>Ton dîner est trouvé.</h1>';
        titre(q('.tete h1'));
        q('#frigo').remove();
        el.insertAdjacentHTML(
          'beforeend',
          `<div class="t" id="res"><h2>${entier(p.t)}</h2><p>${p.m} min, environ ${eur(p.p)} par personne.${manque.length ? ` Tu peux y ajouter ${nom[manque[0]]}.` : ''}</p></div>${suite()}`,
        );
        cadre([0, 7.8, 10.6], [0, 1.45, 0], 0.86, { min: 0.8, temps: 1.3 });
        monte(q('#res h2'), 0.35);
        monte(q('#res p'), 0.7);
        liens(0.6);
      });
    };
  },
});

/* ===== Le menu : cinq dîners du catalogue, choisis avec les réponses ===== */
const BOL_CONNU =
  /curry|korma|chili|tikka|mijote|pois-chiches-tomate|haricots-blancs-tomate|aloo|penne|fusilli|farfalle|nouilles|spaghetti|bolo|dal|soupe|veloute|^riz|risotto|semoule|couscous|quinoa/;
const convient = (p, m = rep.minutes) => p.m <= m && !p.x.some((x) => rep.evite.includes(x));
const combien = () => app.plats.filter((p) => convient(p)).length;
/** Cinq dîners variés. S'il n'y en a pas assez dans le temps voulu, les plus rapides complètent. */
function semaine() {
  const note = (p) => (rep.raison === 'sante' ? -p.g : rep.raison === 'budget' ? p.p * 10 : (app.plats.indexOf(p) * 37) % 72),
    bons = app.plats.filter((p) => BOL_CONNU.test(p.id) && !p.x.some((x) => rep.evite.includes(x))),
    dans = bons.filter((p) => p.m <= rep.minutes).sort((a, b) => note(a) - note(b)),
    reste = bons.filter((p) => p.m > rep.minutes).sort((a, b) => a.m - b.m),
    menu = [],
    vus = {};
  const soir = plat(rep.plat);
  if (soir && convient(soir)) menu.push(soir);
  // D'abord un plat de chaque sorte, puis on complète.
  for (const tour of [1, 2, 9])
    for (const p of dans) {
      const b = bolDe(p.id);
      if (menu.length < 5 && !menu.includes(p) && (vus[b] || 0) < tour) {
        menu.push(p);
        vus[b] = (vus[b] || 0) + 1;
      }
    }
  return menu
    .concat(reste)
    .slice(0, 5)
    .map((p) => p.id);
}
/** Le dîner de ce soir est le premier de la semaine : la fin et le menu disent la même chose. */
const ceSoir = () => rep.menu[0] ?? semaine()[0];

/* ===== 5. À table : un bol par personne ===== */
def('table', 'La table', {
  ciel: studio('#CFE6C9', '#F3FAEE', '#3f6a3a'),
  garde: ['plat0'],
  html: () =>
    `<div class="t tete"><h1>Vous êtes combien à table${NB}?</h1><p>Les quantités et les courses s’adaptent.</p></div><div class="t pied compteur"><button id="moins" aria-label="Une personne de moins">−</button><strong id="n" aria-live="polite"></strong><button id="plus" aria-label="Une personne de plus">+</button></div>${suite()}`,
  entre() {
    seul();
    cadre([0, 9.4, 9.2], [0, 0.55, 0], 1.02);
    arrive(() => [0, 0.5, rep.table > 1 ? 0 : -1.4], { s: 0.4 });
    const RONDE = ['curry-pois-chiches', 'veloute-courge', 'nouilles-tofu', 'penne-lentilles', 'riz-saute', 'chili-patate-douce'],
      tab = P.table;
    tab.k = 0;
    tab.va(1);
    RONDE.forEach((id, i) => {
      plats(i, i ? id : (rep.plat ?? id));
      if (i) P['plat' + i].k = 0;
    });
    const place = RONDE.map(() => ({ a: 0, r: 0 }));
    let tour = 0,
      but = 0;
    const met = (n, d) => {
      const plus = n > rep.table;
      rep.table = n;
      q('#n').textContent = n;
      q('#moins').disabled = n < 2;
      q('#plus').disabled = n > 5;
      RONDE.forEach((_, i) => {
        P['plat' + i].va(i < n ? 1 : 0, d && i ? 0.35 + i * 0.1 : 0);
        // Un nouveau bol naît à sa place, il ne traverse pas la table.
        if (i === n - 1 && plus) Object.assign(place[i], { a: (i / n) * TAU, r: n > 1 ? 1.5 : 0.35 });
      });
      if (d) return;
      but += 0.5;
      saute(() => [0, 0.5, rep.table > 1 ? 0 : -1.4], { s: 0.4, d: 0.45, h: 0.9 });
      app.vibre('doux');
      anime(q('#n'), [{ transform: 'scale(1.35)' }, { transform: 'none' }], 0.45);
    };
    RONDE.forEach((_, i) => Object.assign(place[i], { a: (i / rep.table) * TAU, r: rep.table > 1 ? 1.5 : 0.35 }));
    met(rep.table, true);
    q('#moins').onclick = () => met(Math.max(1, rep.table - 1));
    q('#plus').onclick = () => met(Math.min(6, rep.table + 1));
    chaque((dt) => {
      const e = 1 - Math.exp(-dt * 7),
        n = rep.table,
        t = [1.6, 1.12, 1.12, 1.02, 0.9, 0.8][n - 1];
      tour = lerp(tour, but, 1 - Math.exp(-dt * 4));
      tab.o.rotation.y = tour + T * 0.05;
      place.forEach((p, i) => {
        if (i < n) {
          p.a = lerp(p.a, (i / n) * TAU, e);
          p.r = lerp(p.r, n > 1 ? (n > 4 ? 1.62 : n > 2 ? 1.45 : 1.42) : 0.35, e);
          p.t = lerp(p.t ?? t, t, e);
        }
        const a = p.a + tab.o.rotation.y + Math.PI / 2,
          b = P['plat' + i].o;
        b.position.set(Math.cos(a) * p.r, 0.55 + 0.33 * (p.t ?? t), Math.sin(a) * p.r);
        b.rotation.set(0, 0, 0);
        b.children[0].rotation.y = T * 0.12 + i;
        b.children[0].scale.setScalar((p.t ?? t) * 0.86);
      });
    });
    ecrit(0.2);
    monte(q('.compteur'), 0.6);
    liens(0.8);
  },
});

/* ===== 6. Ton temps : un cadran autour du bol ===== */
const T0 = 20,
  T9 = 60;
def('temps', 'Le cadran', {
  ciel: studio('#C9DFF4', '#F1F8FE', '#33567c'),
  garde: ['plat0'],
  html: () =>
    `<div class="t tete"><h1>Combien de temps pour cuisiner${NB}?</h1></div><div class="t pied"><div class="gros"><b id="min"></b><small>${NB}min</small></div><p id="dispo" aria-live="polite"></p><div class="regle"><input id="duree" type="range" min="${T0}" max="${T9}" step="1" aria-label="Minutes pour cuisiner"><div class="rail"><b></b></div><div class="bille"></div></div></div>${suite()}`,
  entre() {
    seul();
    cadre([0, 9.6, 8.2], [0, 0.5, 0], 1.0, { min: 1.02 });
    plats(0, rep.plat ?? 'curry-pois-chiches');
    P.plat0.va(1);
    P.cadran.k = 0;
    P.cadran.va(1, 0.1);
    const c = q('#duree'),
      rail = q('.regle'),
      dit = () => {
        q('#min').textContent = rep.minutes;
        const n = combien();
        q('#dispo').innerHTML = `<b>${n}</b> dîners prêts à temps`;
        c.setAttribute('aria-valuetext', `${rep.minutes} minutes`);
      };
    let u = rep.minutes;
    c.value = rep.minutes;
    dit();
    c.oninput = () => {
      const m = Math.round(+c.value / 5) * 5;
      if (m === rep.minutes) return;
      rep.minutes = m;
      app.vibre('doux');
      dit();
    };
    c.onchange = () => {
      c.value = rep.minutes;
    };
    c.onkeydown = (e) => {
      const s = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
      if (!s) return;
      e.preventDefault();
      c.value = clamp(rep.minutes + s, T0, T9);
      c.oninput();
    };
    const [arc, perle] = P.cadran.o.children;
    let k = 0;
    perle.visible = false;
    // C'est elle qui roule sur le cadran.
    arrive(
      () => {
        const a = -Math.PI / 2 + k * TAU;
        return [Math.cos(a) * 2.15, 0.12, Math.sin(a) * 2.15, 1, -k * TAU * 2];
      },
      { s: 0.36 },
    );
    chaque((dt) => {
      u = lerp(u, +c.value, 1 - Math.exp(-dt * 16));
      k = lerp(k, u / 60, 1 - Math.exp(-dt * 9));
      arc.geometry.setDrawRange(0, Math.round(k * ARC) * 6 * 14);
      const x = (u - T0) / (T9 - T0),
        l = rail.offsetWidth - 52;
      q('.bille').style.transform = `translateX(${x * l}px)`;
      q('.rail b').style.transform = `translateX(${(x - 1) * l}px)`;
      const b = P.plat0.o;
      b.position.set(0, 0.55 + 0.03 * Math.sin(T * 1.4), 0);
      b.rotation.set(0.06, 0, 0);
      b.children[0].rotation.y = T * 0.16;
      b.children[0].scale.setScalar(1.34);
    });
    ecrit(0.2);
    monte(q('.gros'), 0.45);
    monte(rail, 0.65);
    liens(0.8);
  },
});

/* ===== 7. Tes goûts : ce que tu n'aimes pas s'en va ===== */
const GOUTS = [
  ['champignon', 'Champignon'],
  ['aubergine', 'Aubergine'],
  ['avocat', 'Avocat'],
  ['epinards', 'Épinards'],
  ['poivron', 'Poivron'],
  ['brocoli', 'Brocoli'],
];
def('gouts', 'Tes goûts', {
  ciel: studio('#F7D3DC', '#FFF3F5', '#8a3f55'),
  html: () =>
    `<div class="t tete"><h1>Un truc que tu n’aimes pas${NB}?</h1><p id="aide" aria-live="polite">Touche-le, il disparaît de tes idées.</p></div>${GOUTS.map(([id, nom]) => `<button class="pose" data-g="${id}" aria-pressed="false"><span>${nom}</span></button>`).join('')}${suite('J’aime tout')}`,
  entre() {
    seul();
    cadre([0, 12.2, 6], [0, 0.3, 0.1], 1.6, { min: 0.8 });
    arrive([0, 0, 0], { s: 0.3 });
    const bs = [...el.querySelectorAll('.pose')],
      chasse = new Set(rep.evite),
      ou = (i) => [(i % 2 ? 1 : -1) * 1.24, (((i / 2) | 0) - 1) * 2.72];
    chaque(
      estrades(
        GOUTS.map(([id]) => ['g-' + id, 0.62, 0.58, '#FFF9F0']),
        GOUTS.map((_, i) => ou(i)),
        0.86,
        (i) => (chasse.has(GOUTS[i][0]) ? -1 : 0),
        bs,
      ),
    );
    const dit = () => {
      bs.forEach((b, i) => b.setAttribute('aria-pressed', rep.evite.includes(GOUTS[i][0])));
      q('.go').textContent = rep.evite.length ? 'Voir ma semaine' : 'J’aime tout';
      if (rep.evite.length) q('#aide').innerHTML = `Encore <b>${combien()} dîners</b> à ton goût.`;
      else q('#aide').textContent = 'Touche-le, il disparaît de tes idées.';
    };
    bs.forEach((b, i) => {
      b.onclick = () => {
        const id = GOUTS[i][0],
          [x, z] = ou(i);
        if (rep.evite.includes(id)) {
          rep.evite = rep.evite.filter((y) => y !== id);
          chasse.delete(id);
          saute([0, 0, z], { s: 0.3, d: 0.45 });
        } else {
          // La tomate prend sa place.
          rep.evite = [...rep.evite, id];
          rep.evite.slice(0, -1).forEach((y) => chasse.add(y));
          saute(() => [x, P['e' + i].o.position.y, z], {
            s: 0.4,
            d: 0.42,
            h: 1.7,
            fin: () => {
              if (!rep.evite.includes(id)) return;
              chasse.add(id);
              app.vibre('fort');
              gouttes(x, 0.9, z, ['#fff', '#F2A9B8'], 18, 0.9);
            },
          });
        }
        app.vibre('doux');
        dit();
      };
    });
    ecrit(0.2);
    dit();
    liens(0.8);
  },
});

/* ===== 8. Ta semaine : la révélation ===== */
const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'],
  LONGS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
def('menu', 'Ta semaine', {
  ciel: studio('#FFDFA9', '#FFF7E8', '#8a5a1e'),
  html: () =>
    `<div class="t tete"><h1></h1><p id="regle"></p></div><div class="t pied"><h2 id="plat"></h2><p id="detail"></p><div class="jours">${JOURS.map((j, i) => `<button data-j="${i}" aria-label="${LONGS[i]}">${j}</button>`).join('')}</div></div>${suite('Je veux cette semaine')}`,
  entre() {
    rep.menu = semaine();
    const cinq = rep.menu.map(plat),
      tient = cinq.every((p) => p.m <= rep.minutes),
      moy = (c) => cinq.reduce((s, p) => s + p[c], 0) / 5,
      sans = rep.evite.map((x) => GOUTS.find((g) => g[0] === x)[1].toLowerCase());
    q('#regle').textContent =
      `Pour ${rep.table}${tient ? `, en ${rep.minutes}${NB}min maximum` : ''}${sans.length ? `, sans ${sans.length > 1 ? sans.slice(0, -1).join(', ') + ' ni ' + sans.at(-1) : sans[0]}` : ''}. ` +
      (rep.raison === 'budget' || rep.raison === 'planete'
        ? `${eur(moy('p'))} par personne en moyenne.`
        : rep.raison === 'sante'
          ? `${Math.round(moy('g'))}${NB}g de protéines par part en moyenne.`
          : `100${NB}% végétal.`);
    q('h1').textContent = 'Ta semaine est prête.';
    seul();
    cadre([0, 5.6, 11.4], [0, 1.0, 0], 0.9, { min: 0.76 });
    arrive([-1.2, 0, 1.15], { s: 0.32 });
    q('h1').textContent = `${app.plats.length} dîners…`;
    let jour = 0,
      tour = -4.1,
      auto = T + 5.4,
      n0 = app.plats.length;
    rep.menu.forEach((id, i) => {
      plats(i, id);
      P['plat' + i].k = 0;
      P['plat' + i].va(1, 0.65 + i * 0.06);
    });
    const dit = (n, premier) => {
      jour = n;
      if (!premier) bondit();
      const p = cinq[n];
      q('#plat').innerHTML = entier(p.t);
      q('#detail').textContent = `${p.m} min, environ ${eur(p.p)} par personne`;
      for (const x of ['#plat', '#detail']) monte(q(x), premier ? 1.7 : 0, 0.45);
      el.querySelectorAll('.jours button').forEach((b, i) => {
        b.classList.toggle('ici', i === n);
        b.setAttribute('aria-pressed', i === n);
      });
    };
    // Le vrai tri, montré : tous les dîners, puis ceux qui conviennent, puis cinq.
    const bons = combien();
    apres(0.45, () =>
      compte(
        (x) => {
          const r = Math.round(x);
          if (r !== n0) q('h1').textContent = `${(n0 = r)} dîners à ton goût…`;
        },
        app.plats.length,
        Math.max(bons, 5),
        0.8,
      ),
    );
    apres(1.65, () => {
      q('h1').textContent = 'Ta semaine est prête.';
      titre(q('h1'));
      monte(q('#regle'), 0.25);
      app.vibre('succes');
      gouttes(0, 1.6, 0.8, ['#fff', '#8FCB5B', '#F4A24C', '#F6BE3E'], 34, 1.2);
      bondit();
    });
    anime(q('h1'), [{ opacity: 0 }, { opacity: 1 }], 0.4, 0.1);
    anime(q('#regle'), [{ opacity: 0 }, { opacity: 0 }], 0.1);
    dit(0, true);
    monte(q('.jours'), 2);
    liens(1.9);
    el.querySelectorAll('.jours button').forEach((b) => {
      b.onclick = () => {
        app.vibre('doux');
        dit(+b.dataset.j);
        auto = T + 7;
      };
    });
    const t0 = T;
    chaque((dt) => {
      if (T > auto) {
        auto = T + 3;
        dit((jour + 1) % 5);
      }
      if (T - t0 < 1.7) tour += dt * 6.5 * (1 - ramp(T - t0, 0.9, 1.7));
      else {
        let d = (jour - tour) % 5;
        if (d > 2.5) d -= 5;
        if (d < -2.5) d += 5;
        tour += d * (1 - Math.exp(-dt * 5));
      }
      for (let i = 0; i < 5; i++) {
        let e = (i - tour) % 5;
        if (e > 2.5) e -= 5;
        if (e < -2.5) e += 5;
        const f = Math.exp(-e * e * 1.8),
          o = P['plat' + i].o;
        o.position.set(e * 2.75, 0.75 + f * 0.25 + Math.sin(T * 1.3 + i) * 0.03, -0.6 + f * 1.3);
        o.rotation.set(0.38 + 0.12 * f, 0, 0);
        o.children[0].rotation.y = T * 0.2 + e;
        o.children[0].scale.setScalar(0.66 + 0.74 * f);
      }
    });
  },
});

/* ===== Les objets des nouveaux écrans ===== */
const ARC = 160;
function poseEstrades(G) {
  const lisse = (r, h, m) => {
    const b = [
        [0, 0],
        [r - 0.07, 0],
        [r - 0.02, -0.02],
        [r, -0.07],
        [r, -h],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      o = new THREE.Mesh(new THREE.LatheGeometry(b.reverse(), 72), m);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  const plan = [new THREE.Plane(new V3(0, 1, 0), 0)];
  for (let i = 0; i < 9; i++) {
    const g = G();
    g.add(lisse(1, 1, new THREE.MeshStandardMaterial({ roughness: 0.6, clippingPlanes: plan })));
    M.monde.add(g);
    P['e' + i] = accessoire(g);
  }
  {
    const g = G(),
      t = lisse(2.5, 0.2, new THREE.MeshStandardMaterial({ color: '#F7E3C6', roughness: 0.55 })),
      pied = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 0.4, 48), new THREE.MeshStandardMaterial({ color: '#E8CDA6', roughness: 0.6 }));
    t.position.y = 0.5;
    pied.position.y = 0.2;
    g.add(t, pied);
    M.monde.add(g);
    P.table = accessoire(g);
  }
  {
    // Le cadran : une heure fait le tour, l'arc vert en montre la part.
    class Tour extends THREE.Curve {
      getPoint(u, o = new V3()) {
        const a = -Math.PI / 2 + u * TAU;
        return o.set(Math.cos(a) * 2.15, 0.14, Math.sin(a) * 2.15);
      }
    }
    const g = G(),
      vert = new THREE.MeshStandardMaterial({ color: '#2F7D4B', roughness: 0.35 }),
      arc = new THREE.Mesh(new THREE.TubeGeometry(new Tour(), ARC, 0.14, 14), vert),
      perle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 })),
      fond = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.075, 14, 160), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })),
      debut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), vert);
    fond.rotation.x = Math.PI / 2;
    fond.position.y = 0.1;
    debut.position.set(0, 0.14, -2.15);
    for (const x of [arc, perle, fond]) x.castShadow = true;
    g.add(arc, perle, fond, debut);
    M.monde.add(g);
    P.cadran = accessoire(g);
  }
  const range = (nom, ...objets) => {
    const g = G(),
      t = G();
    t.add(...objets);
    g.add(t);
    M.monde.add(g);
    P[nom] = accessoire(g);
  };
  const libre = (nom, k = 1, y = 0, x = 0, z = 0) => {
    const m = objet(nom);
    m.scale.setScalar(k);
    m.position.set(x, y, z);
    return m;
  };
  for (const [f] of GOUTS) range('g-' + f, libre(f));
  range('tom', libre('tomate'));
  range('f-etiquettes', libre('carton', 0.95));
  range('f-idees', libre('marmite', 0.9));
  range('f-temps', ...horloge());
  range('d-cloche', ...cloche());
  range('d-etoile', libre('oui', 0.42));
  range('r-sante', libre('avocat'));
  range('r-planete', libre('globe', 1.42), libre('terre', 1.42));
  const pile = [-0.3, 0.02, 0.34].map((y, i) => libre('piece', 1, y, [0, 0.1, -0.05][i], [0, 0.04, -0.05][i]));
  for (const p of pile) p.rotation.x = -Math.PI / 2;
  range('r-budget', ...pile);
  range('r-animaux', ...poussin());
}
const mat = (c, r = 0.5, plus) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...plus });
const rond = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
function horloge() {
  const corps = rond(new THREE.CylinderGeometry(0.95, 0.95, 0.34, 64), mat('#4E93C9', 0.4)),
    face = rond(new THREE.CylinderGeometry(0.8, 0.8, 0.36, 64), mat('#FFFDF8', 0.6)),
    encre = mat('#2A2633', 0.5),
    g = new THREE.Group();
  corps.rotation.x = face.rotation.x = Math.PI / 2;
  g.add(corps, face);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      t = rond(new THREE.BoxGeometry(0.05, i % 3 ? 0.08 : 0.16, 0.03), encre, Math.sin(a) * 0.65, Math.cos(a) * 0.65, 0.19);
    t.rotation.z = -a;
    g.add(t);
  }
  for (const [l, a, e] of [
    [0.36, -0.9, 0.1],
    [0.54, 0.5, 0.07],
  ]) {
    const t = rond(new THREE.CapsuleGeometry(e / 2, l, 6, 12), encre, (Math.sin(a) * l) / 2, (Math.cos(a) * l) / 2, 0.21);
    t.rotation.z = -a;
    g.add(t);
  }
  g.add(rond(new THREE.SphereGeometry(0.075, 20, 14), mat('#E8503C', 0.4), 0, 0, 0.22));
  return [g];
}
function cloche() {
  const or = mat('#F6B93B', 0.28, { metalness: 0.15 }),
    p = [
      [0, 0.46],
      [0.1, 0.45],
      [0.24, 0.36],
      [0.3, 0.12],
      [0.34, -0.14],
      [0.46, -0.3],
      [0.46, -0.36],
      [0, -0.36],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    c = rond(new THREE.LatheGeometry(new THREE.SplineCurve(p.slice(0, 7)).getPoints(40).reverse(), 48), or);
  c.material.side = 2;
  return [c, rond(new THREE.SphereGeometry(0.12, 24, 16), or, 0, -0.42, 0), rond(new THREE.TorusGeometry(0.09, 0.035, 12, 28), or, 0, 0.52, 0)];
}
/** Le poussin : des formes rondes, assemblées ici. */
function poussin() {
  const m = (c, r = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: r }),
    jaune = m('#FFCB3D', 0.85),
    boule = (mat, r, x, y, z, sx = 1, sy = 1, sz = 1) => {
      const o = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), mat);
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      o.castShadow = o.receiveShadow = true;
      return o;
    },
    noir = m('#2A2633', 0.15),
    orange = m('#F08A2C', 0.5),
    bec = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 24), orange);
  bec.rotation.x = Math.PI / 2;
  bec.position.set(0, 0.42, 0.72);
  bec.scale.set(1.15, 1, 0.75);
  return [
    boule(jaune, 0.78, 0, -0.18, 0, 1.06, 0.92, 1),
    boule(jaune, 0.6, 0, 0.5, 0.1),
    boule(jaune, 0.4, -0.74, -0.15, 0.05, 0.38, 0.85, 1),
    boule(jaune, 0.4, 0.74, -0.15, 0.05, 0.38, 0.85, 1),
    boule(noir, 0.075, -0.24, 0.6, 0.63),
    boule(noir, 0.075, 0.24, 0.6, 0.63),
    boule(m('#FF9E7A'), 0.1, -0.38, 0.42, 0.56, 1, 0.7, 0.5),
    boule(m('#FF9E7A'), 0.1, 0.38, 0.42, 0.56, 1, 0.7, 0.5),
    boule(jaune, 0.12, 0.02, 1.1, 0.06, 0.6, 1.3, 0.6),
    boule(orange, 0.16, -0.28, -0.88, 0.22, 1, 0.35, 1.4),
    boule(orange, 0.16, 0.28, -0.88, 0.22, 1, 0.35, 1.4),
    bec,
  ];
}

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
    h: 'Tes dîners, réglés.',
    l: [
      [sac, 'Ta semaine toute prête', 'Le menu et la liste de courses'],
      [assiette, `155${NB}recettes`, `Au lieu de${NB}30`],
      [marmite, 'Mélanges illimités', 'Au lieu d’un par jour'],
    ],
    ok: 'Essayer gratuitement',
    note: '7 jours gratuits. On t’explique juste après.',
  },
];
/** Le titre répond à ce qui bloquait la personne. */
const PROMESSE = { idees: 'Fini le casse-tête du soir.', temps: 'Tes soirées, retrouvées.' };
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
/** Au centre, la place de la tomate. */
const PIED = ['piment', 'orange', 'citron', '', 'brocoli', 'chou-rouge', 'betterave'];
const fermeture = () => {
  if (app.paywall) q('#fermer').onclick = () => app.fermer();
};
def('duo', 'Gratuit ou Premium', {
  ciel: CIEL1,
  garde: ['plat0', 'plat1', 'plat2', 'plat3', 'plat4'],
  html: () =>
    `${app.paywall ? CROIX : ''}<div class="duo" role="group" aria-label="Version"><i></i><button data-v="0">Gratuit</button><button data-v="1">Premium</button></div>
    <div class="offre"><h1></h1><ul id="dit"></ul><button class="go" id="ok"></button><p class="petit" id="note"></p></div>`,
  entre() {
    let ver = -1,
      k = 1;
    const leve = [1, 0];
    haut.hidden = true;
    const menu = rep.menu.length ? rep.menu : semaine();
    P.socles.va(1);
    P.socles.o.children[1].scale.set(1, 1, 1);
    P.socles.o.children[0].scale.set(1, 1, 1);
    for (let i = 0; i < 5; i++) {
      plats(i, menu[i]);
      if (!P['plat' + i].porte) P['plat' + i].k = 0;
    }
    // Gratuit : quelques légumes en arc, au pied du socle. Premium : la table se suffit.
    const pied = (i, t, b) => {
      const n = PIED.indexOf(SORTES[(i / 7) | 0]),
        la = n >= 0 && i % 7 === 0,
        a = Math.PI * (0.98 - (Math.max(n, 0) / (PIED.length - 1)) * 0.96);
      b.p.set(Math.cos(a) * 1.95, 0.3 + (la ? 0.05 * Math.sin(t * 1.7 + n) : 0), Math.sin(a) * 1.75 - 0.35);
      b.tourne(0.15, 0.3 * Math.sin(t * 0.8 + n), 0);
      b.s = la && ver === 0 ? 0.36 : 0;
    };
    const sied = () => (ver ? [0, SOCLES[1][0] * leve[1], 2.05] : [0, 0, 1.5]);
    const met = (n, d) => {
      if (n === ver) return;
      ver = n;
      if (!d) saute(sied, { s: 0.36, d: 0.7, h: 1.2 });
      const o = OFFRES[n];
      el.classList.toggle('prem', !!n);
      el.classList.toggle('nuit', !!n);
      el.querySelectorAll('.duo button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === n));
      q('.offre h1').textContent = (n && PROMESSE[rep.frein]) || o.h;
      const lignes = o.l.map((x) => (x[0] === sac && app.personnel ? [x[0], x[1], `Pour ${rep.table}, en ${rep.minutes}${NB}min maximum`] : x));
      q('#dit').innerHTML = lignes.map((x) => `<li><img alt="" src="${src(x[0])}"><span><b>${x[1]}</b>${x[2]}</span><i>${COCHE}</i></li>`).join('');
      q('#note').textContent = o.note;
      q('#ok').textContent = o.ok;
      titre(q('.offre h1'), 0.35);
      el.querySelectorAll('#dit li').forEach((x, i) => {
        monte(x, 0.5 + i * 0.09, 0.5);
        anime(x.querySelector('i'), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 0.45, 0.8 + i * 0.12, 'cubic-bezier(.3,1.8,.5,1)');
      });
      monte(q('#ok'), d ? 0.85 : 0.5, 0.4);
      assemble(pied, { retard: (i) => (n ? 0 : (i / N) * 0.5), temps: n ? 0.45 : 0.9, courbe: 0.4 });
      for (let i = 0; i < 5; i++) P['plat' + i].va(i === 0 || n ? 1 : 0, n && i ? 0.35 + i * 0.09 : 0);
      if (!d) ambiance(n ? CIEL1 : CIEL0, 0.8);
    };
    met(1, true);
    arrive(sied, { s: 0.36 });
    // La table se cale entre la bascule et le titre, quelle que soit la taille de l'écran.
    const y0 = q('.duo').offsetTop + q('.duo').offsetHeight,
      y1 = q('.offre').offsetTop,
      d = Math.max(0.86, (0.96 * taille.W) / (y1 - y0 - 12));
    vise([0, 1.25 + 6.85 * d, 12.4 * d], [0, 1.25, 0], (y0 + y1) / 2 + 12 / d);
    monte(q('.duo'), 0.4);
    el.querySelectorAll('.duo button').forEach((b) => {
      b.onclick = () => {
        app.vibre('doux');
        met(+b.dataset.v);
      };
    });
    q('#ok').onclick = () => (ver ? va('essai') : app.paywall ? app.fermer() : va('fin'));
    fermeture();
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

/* ===== L'essai, expliqué sans piège : trois marches, trois dates ===== */
const MARCHES = [
  ['Aujourd’hui', 'Tout Premium est ouvert. Tu paies 0\u00A0€.', '#BFE3A5'],
  ['Dans 5 jours', '', '#FFD98A'],
  ['Dans 7 jours', 'L’abonnement commence, sauf si tu annules avant.', '#F6B79C'],
];
const RAPPEL = {
  non: 'Un rappel, si tu le veux.',
  oui: 'On te prévient sur ton téléphone.',
  refus: 'Autorise les notifications dans les réglages du téléphone.',
  sans: 'Encore 2 jours pour changer d’avis.',
};
def('essai', 'L’essai', {
  ciel: studio('#D8EBC8', '#F7FCEF', '#3f6a3a'),
  garde: ['plat0'],
  html: () =>
    `<div class="t tete"><h1>7 jours pour essayer, sans surprise.</h1></div><div class="t pied"><ol id="dates">${MARCHES.map(([j, d], i) => `<li><i></i><span><b>${j}</b><em>${d}</em></span>${i === 1 && app.rappels ? '<button id="rappel" role="switch" aria-checked="false" aria-label="Me prévenir avant la fin"><i></i></button>' : ''}</li>`).join('')}</ol></div>${suite('Choisir mon prix')}`,
  entre() {
    seul();
    cadre([0, 5.4, 11.6], [0, 1.15, 0], 0.72, { min: 0.8 });
    plats(0, ceSoir());
    P.plat0.va(1);
    const lignes = [...el.querySelectorAll('#dates li')],
      x = [-1.3, 0, 1.3],
      h = [0.35, 0.8, 1.25],
      objets = ['plat0', 'd-cloche', 'd-etoile'];
    [6, 7, 8].forEach((e, i) => {
      const a = P['e' + e];
      a.k = 0;
      a.va(1, 0.2 + i * 0.12);
      a.o.position.set(x[i], h[i], 0);
      a.o.children[0].scale.set(0.61, 1.4, 0.61);
      a.o.children[0].material.color.set(MARCHES[i][2]);
      if (i) {
        P[objets[i]].k = 0;
        P[objets[i]].va(1, 0.4 + i * 0.12);
      }
    });
    let ou = 0;
    const place = (i) => {
      ou = i;
      lignes.forEach((l, j) => l.classList.toggle('la', j === i));
    };
    // La tomate monte les marches une par une, et la ligne du bas s'allume avec elle.
    const monteA = (i, premier) =>
      (premier ? arrive : saute)([x[i], h[i], 0.42], {
        s: 0.3,
        ...(premier ? {} : { d: i ? 0.6 : 0.9, h: 1.1 }),
        fin: () => {
          place(i);
          app.vibre('doux');
          if (i === 1) son = T;
        },
      });
    let son = -9,
      prochain = T + 3.1;
    place(0);
    monteA(0, true);
    chaque(() => {
      if (T > prochain) {
        monteA((ou + 1) % 3);
        prochain = T + 2.5;
      }
      const f = Math.sin(T * 1.5) * 0.04,
        b = P.plat0.o;
      b.position.set(x[0], h[0] + 1.2 + f, -0.25);
      b.rotation.set(0.45, 0, 0);
      b.children[0].rotation.y = T * 0.2;
      b.children[0].scale.setScalar(0.54);
      const c = P['d-cloche'].o,
        u = T - son;
      c.position.set(x[1], h[1] + 1.15 - f, -0.25);
      c.rotation.set(0.15, 0, 0.5 * Math.sin(u * 16) * Math.exp(-u * 2.6));
      const e = P['d-etoile'].o;
      e.position.set(x[2], h[2] + 1.1 + f, -0.25);
      e.rotation.set(0.1, Math.sin(T * 0.9) * 0.6, 0);
    });
    const dit = (k) => {
      lignes[1].querySelector('em').textContent = RAPPEL[k];
    };
    dit(!app.rappels ? 'sans' : rep.rappel ? 'oui' : 'non');
    const b = q('#rappel');
    if (b) {
      b.setAttribute('aria-checked', rep.rappel);
      b.onclick = async () => {
        const veut = !rep.rappel;
        rep.rappel = await app.rappel(veut).catch(() => false);
        if (!b.isConnected) return;
        b.setAttribute('aria-checked', rep.rappel);
        dit(rep.rappel ? 'oui' : veut ? 'refus' : 'non');
        if (rep.rappel) {
          prochain = T + 3;
          monteA(1);
        }
      };
    }
    ecrit(0.2);
    lignes.forEach((l, i) => monte(l, 0.35 + i * 0.1));
    liens();
  },
});

/* ===== 9. Le prix choisi : plus on aide, plus la couronne de Brocco grandit ===== */
const HUMEURS = [
  { image: repos, dit: `Merci${NB}!` },
  { image: salut, dit: `Oh, merci${NB}!` },
  { image: joie, dit: `Waouh, merci${NB}!` },
];
def('prix', 'Le prix choisi', {
  ciel: studio('#FFE2A6', '#FFF6E2', '#c98a2e'),
  html: () =>
    `<div class="amis">${HUMEURS.map((x, i) => `<img alt="" data-h="${i}" src="${src(x.image)}">`).join('')}</div><p class="bulle"><b aria-live="polite"></b>On est une petite équipe, ça aide énormément.</p>
    <div class="offre feuille"><h1>Choisis ton prix.</h1>
    <div class="duo rythme" role="group" aria-label="Paiement"><i></i><button data-m="0">Par an</button><button data-m="1">Par mois</button></div>
    <div class="montant"><strong id="eu"></strong><span><b id="par"></b><small id="mois"></small></span></div>
    <div class="zone"><div class="annee">
    <div class="regle"><input id="curseur" type="range" min="0" max="${app.prix.length - 1}" step="0.01" aria-label="Prix par an"><div class="rail"><b></b>${app.prix.map((_, i) => `<u style="--u:${i / (app.prix.length - 1)}"></u>`).join('')}</div><div class="bille"><img alt="" src="${src(tomate)}"></div></div>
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
    // La tomate plonge derrière la feuille, et ressort dans la réglette.
    arrive([0, 0.2, 1.2], { s: 0.02, n: 1, h: 2.4, d: 0.9 });
    anime(
      bille.firstElementChild,
      [
        { opacity: 0, transform: 'translateY(-46px) scale(.4)' },
        { opacity: 1, transform: 'none' },
      ],
      0.55,
      0.85,
      'cubic-bezier(.3,1.6,.5,1)',
    );
    // Un seul anneau : il s'ouvre et grossit avec le prix.
    const couronne = anneaux(0, 2.1, -0.8, [[1, 1]]);
    assemble(
      (i, t, b) => {
        const u = place / max;
        couronne(i, t, b);
        b.p.set(b.p.x * lerp(1.72, 2.12, u), 2.1 + (b.p.y - 2.1) * lerp(1.72, 2.12, u), b.p.z);
        b.s *= lerp(0.2, 0.31, u);
      },
      { courbe: 0.6 },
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
      q('#mois').innerHTML = m
        ? `soit ${eur(p * 12)} par an`
        : `soit ${eur(p / 12)} par mois<em>${Math.round((1 - p / (app.mensuel * 12)) * 100)}${NB}% de moins</em>`;
      q('#puis').textContent = `0${NB}€ aujourd’hui. Puis ${eur(p)} ${m ? 'par mois' : 'par an'}, annulable.`;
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
      anime(q('.bille img'), [{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }], 0.4);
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
      bille.firstElementChild.style.rotate = `${(u - 0.5) * 720}deg`;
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
  ciel: studio('#D3E9BF', '#F5FBEA', '#33591f'),
  html: () =>
    `<div class="t deux"><h1>Ce soir, tu cuisines ça.</h1><p>${plat(ceSoir()).t}, ${plat(ceSoir()).m} min.</p></div><div class="b"><button class="go" id="recette">Voir la recette</button><button class="lien" id="entrer">Découvrir l’app</button></div>`,
  entre() {
    regarde([0, 3.2, 12.6], [0, 2.1, 0], 0.17);
    tom.s = 0.1;
    arrive(() => [P.plat0.o.position.x - 0.1, P.plat0.o.position.y + 0.12, 1.75], { s: 0.36, h: 2.2, d: 1.5 });
    plats(0, ceSoir());
    P.plat0.k = 0;
    P.plat0.va(1, 0.9);
    assemble(anneaux(0, 2.35, -1.3, [[2.35, 0.32]]), { courbe: 1.1 });
    const b = new Image();
    b.alt = '';
    b.className = 'brocco';
    const h = Math.min(taille.H * 0.42, taille.W * 0.92);
    b.src = src(joie);
    Object.assign(b.style, { height: h + 'px', left: '38%', top: taille.H * 0.575 - h + 'px' });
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
    const reponses = { raison: rep.raison, table: rep.table, minutes: rep.minutes, evite: rep.evite, menu: rep.menu };
    q('#recette').onclick = () => app.fin(ceSoir(), reponses);
    q('#entrer').onclick = () => app.fin(null, reponses);
    chaque(() => {
      P.plat0.o.position.set(1.22, 1.0 + Math.sin(T * 1.6) * 0.05, 1.6);
      P.plat0.o.rotation.set(0.62, 0, -0.06);
      P.plat0.o.children[0].scale.setScalar(0.98);
      P.plat0.o.children[0].rotation.y = T * 0.16;
    });
  },
});

/* ===== Accessoires et démarrage ===== */
const BOLS = ['curry', 'pates', 'soupe', 'riz', 'nouilles'];
/** Le bol qui ressemble le plus à la recette. */
const bolDe = (id) =>
  /penne|fusilli|farfalle|pates/.test(id)
    ? 'pates'
    : /nouilles|spaghetti|bolo/.test(id)
      ? 'nouilles'
      : /dal|soupe|veloute|bouillon|borsch/.test(id)
        ? 'soupe'
        : /^riz|risotto|burrito|couscous|semoule|quinoa/.test(id)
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
    pose = (nom, k = 1) => {
      const g = G(),
        m = objet(nom, g);
      m.scale.setScalar(k);
      M.monde.add(g);
      return g;
    };
  P.marmite = accessoire(pose('marmite'));
  {
    const g = G(),
      b = M.bouillon();
    b.position.y = 0.84;
    g.add(b);
    M.monde.add(g);
    P.bouillon = accessoire(g);
  }
  P.cuillere = accessoire(pose('cuillere', 0.9));
  {
    const g = G(),
      t = G();
    objet('d-soupe', t);
    objet('splash', t).position.y = 0.36;
    t.scale.setScalar(1.42);
    t.position.y = 0.14;
    g.add(t);
    M.monde.add(g);
    P.sauce = accessoire(g);
  }
  for (const [n] of PRODUITS.slice(1)) P[n] = accessoire(pose(n, n === 'conserve' || n === 'bocal' ? 1.12 : 0.95));
  P.oui = accessoire(pose('oui', 0.62));
  P.non = accessoire(pose('non', 0.62));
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
  for (const [f] of CHOIX) P['c-' + f] = accessoire(pose(f));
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
  poseEstrades(G);
  P.tom.fixe = true;
  P.tom.k = 1;
  P.tom.va(1);
  M.toujours.push(vitTomate);
  for (let i = 0; i < 6; i++) {
    const g = G(),
      t = G();
    for (const b of BOLS) objet('d-' + b, t).position.y = -0.3;
    g.add(t);
    M.monde.add(g);
    P['plat' + i] = accessoire(g);
  }
}
trouve('#ret').onclick = () => {
  const o = parcours(),
    i = o.indexOf(M.etat.scene.id);
  if (i > 0) va(o[i - 1]);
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
  'splash',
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
  'piece',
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
  Object.assign(rep, { plat: null, rappel: false, raison: null, frein: null, table: 2, minutes: 30, evite: [], menu: [] }, app.reponses);
  app.personnel = app.depart === 'ouverture' || !!app.reponses;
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
