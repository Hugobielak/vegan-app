import { anime, apres, chaque, clamp, compte, lerp, monte, oublie, polices, REDUIT, RESSORT, surgit, T, titre, tourne } from './moteur';
import { objets, photos, vignettes } from './ressources.json';

/** L'accueil et le paywall : un écran par `S.nom`, dessinés en HTML et animés par `moteur.js`. */
const NB = '\u00A0', image = (b64) => `data:image/webp;base64,${b64}`, ph = (id) => image(photos[id]), as = (nom) => image(objets[nom]);
const eur = (n) => n.toFixed(2).replace('.', ',') + NB + '€', rond = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, NB);
let app, rep, tel, el, ordre, dernier = [195, 760], verrou = -1, actuel;
const q = (s) => el.querySelector(s), qa = (s) => [...el.querySelectorAll(s)];
/** Alimentation, kg de CO2 par jour : Scarborough et al., Nature Food, 2023. */
const CO2 = { vegan: 2.47, vege: 4.16, parfois: 5.37, souvent: 10.24 };
const SEMAINES = 52, DINERS = 5;
/** Les gains restent prudents : 3 dîners remplacés par semaine, même si l'app en propose 5, et pour une seule personne. */
const COMPTES = 3;
/** Départ du curseur, notre estimation : un couple dépense environ 445 € par mois à la maison (Insee, 2017), soit 3 à 4 € par dîner et par personne, un peu plus avec les prix d'aujourd'hui et les sorties. */
const BUDGET = 5;
const plat = (id) => app.plats.find((p) => p.id === id);
const passe = (p, o = rep) => !o.regime.some((x) => p.r.includes(x));
/** Toutes les recettes permises, dîners ou non : c'est le nombre annoncé dans l'app. */
const recettesPour = () => app.regimes.filter((l) => !rep.regime.some((x) => l.includes(x))).length;
const dansLeTemps = (p, o = rep) => p.m <= o.minutes;
const bons = (o = rep) => app.plats.filter((p) => passe(p, o) && dansLeTemps(p, o));
/** Les photos les plus appétissantes passent devant, à envie égale ; la meilleure ouvre la semaine. */
const BEAUX = ['burger-pois-chiches', 'pizza-rossa', 'nouilles-tofu', 'dal-courge', 'spaghettis-tomate', 'penne-courge', 'mijote-petits-pois', 'veloute-courge', 'curry-pois-chiches', 'penne-lentilles', 'veloute-tomate', 'nouilles-piment', 'chili-patate-douce', 'pates-olives', 'brochettes-tempeh', 'spaghettis-pesto-petits-pois', 'borsch', 'tofu-pak-choi', 'soupe-petits-pois-brocoli', 'veloute-brocoli', 'bolo-soja-olives', 'wok-chou-fleur', 'tacos-pois-chiches', 'bowl-proteine'];
const beau = (p) => { const i = BEAUX.indexOf(p.id); return i < 0 ? 99 : i; };
/** Cinq dîners : le régime est toujours respecté ; s'il en manque dans le temps voulu, les plus rapides complètent. */
function semaine() {
  const note = (p) => (rep.aime.includes(p.id) ? -100 : 0) - (rep.envies.includes(p.c) ? 10 : 0) - (beau(p) < 99 ? 14 - beau(p) * 0.2 : 0) + (rep.non.includes(p.id) ? 100 : 0) + (app.plats.indexOf(p) * 37 % 70) / 70,
    ok = bons().sort((a, b) => note(a) - note(b)), menu = [], vus = {};
  for (const max of [1, 2, 5]) for (const p of ok) if (menu.length < DINERS && !menu.includes(p) && (vus[p.c] || 0) < max) { menu.push(p); vus[p.c] = (vus[p.c] || 0) + 1; }
  for (const p of app.plats.filter((p) => passe(p)).sort((a, b) => a.m - b.m)) if (menu.length < DINERS && !menu.includes(p)) menu.push(p);
  const envie = (p) => (rep.aime.includes(p.id) || rep.envies.includes(p.c) ? 0 : 200) + beau(p), un = menu.slice().sort((a, b) => envie(a) - envie(b))[0];
  return [un, ...menu.filter((p) => p !== un)];
}
const moyenne = (l, k = 'p') => l.reduce((s, p) => s + p[k], 0) / l.length;
const parDiner = () => moyenne(bons().length ? bons() : app.plats.filter((p) => passe(p)));
const gainEuros = () => Math.max(0, Math.round((rep.budget - parDiner()) * COMPTES * SEMAINES / 10) * 10);
/** Un dîner compte pour un tiers de la journée. */
const gainCO2 = () => Math.round(((CO2[rep.profil] - CO2.vegan) / 3) * COMPTES * SEMAINES / 10) * 10;
const propre = (s) => { const n = [...s.replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim(); return n.charAt(0).toLocaleUpperCase('fr') + n.slice(1); };

/* ---------- Décor : la photo suivante s'ouvre depuis l'endroit touché ---------- */
function fond(id, { op = 1, d = 0.95 } = {}) {
  const f = tel.querySelector('#fond');
  tel.style.setProperty('--photo', op);
  if (f.dataset.id === id) return;
  f.dataset.id = id || '';
  const vieux = [...f.children], n = document.createElement('div');
  if (id) n.innerHTML = `<img src="${ph(id)}" alt="">`;
  n.style.background = { ouvre: '#2F7D4B', brocco: '#FFD675', compare: '#D14B36', annee: '#2F7D4B', fin: '#6E58BF' }[actuel.id] || getComputedStyle(tel).getPropertyValue('--fd');
  f.append(n);
  const [x, y] = dernier;
  anime(n, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(1100px at ${x}px ${y}px)` }], d, 0, 'cubic-bezier(.6,0,.2,1)').onfinish = () => vieux.forEach((v) => v.remove());
  if (id) anime(n.firstChild, [{ transform: 'scale(1.28)' }, { transform: 'scale(1.04)' }], 7, 0, 'cubic-bezier(.1,.7,.2,1)');
}
const cta = () => tel.querySelector('#cta');
function bouton(t, { eteint = false, lien } = {}) {
  const b = cta(), s = b.firstElementChild;
  if (t && b.hidden) monte(b, 0, 20, 0.4);
  b.hidden = !t;
  if (t && s.textContent !== t) { s.textContent = t; anime(s, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 0.4); }
  b.disabled = eteint;
  const l = tel.querySelector('#lien');
  l.hidden = !lien; l.textContent = lien || '';
}
function miettes(x, y, n, c, force = 1) {
  if (REDUIT) return;
  for (let i = 0; i < n; i++) {
    const m = document.createElement('b'), a = Math.random() * Math.PI * 2, r = (60 + Math.random() * 130) * force, t = 4 + Math.random() * 7;
    m.className = 'miette';
    m.style.cssText = `left:${x}px;top:${y}px;width:${t}px;height:${t}px;background:${c[i % c.length]}`;
    tel.append(m);
    const dx = Math.cos(a) * r, dy = Math.sin(a) * r * 0.7 - 50 * force;
    anime(m, [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(200deg)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: `translate(${dx * 1.25}px,${dy + 190}px) rotate(420deg)`, opacity: 0 }], 0.9 + Math.random() * 0.5, 0, 'cubic-bezier(.1,.8,.3,1)').onfinish = () => m.remove();
  }
}

/* Repère de l'écran. */
const cadre = (e) => e.getBoundingClientRect(), doigtX = (e) => e.clientX, doigtY = (e) => e.clientY;

/* ---------- Navigation ---------- */
const S = {}, SOMBRES = ['ouvre', 'compare', 'annee', 'fin'];
function va(id, retour) {
  if (T < verrou) return;
  verrou = T + 0.35;
  const vieux = el, s = S[id], n = ordre.indexOf(id), k = retour ? -1 : 1;
  if (vieux) {
    vieux.inert = true;
    actuel.sort?.(vieux);
    anime(vieux, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-70 * k}px)` }], 0.32, actuel.traine || 0, 'cubic-bezier(.5,0,.9,.4)').onfinish = () => vieux.remove();
  }
  oublie();
  actuel = { id, ...s };
  el = document.createElement('section');
  const clair = !SOMBRES.includes(id);
  tel.dataset.t = clair ? 'clair' : 'sombre';
  void app.teinte(clair ? 'clair' : 'sombre');
  el.className = `e-${id} ${clair ? 'v2' : 'v1'}`;
  el.innerHTML = s.html();
  tel.querySelector('#pages').append(el);
  const h = tel.querySelector('#haut');
  h.hidden = id === 'ouvre' || id === 'fin';
  h.querySelector('i').style.transform = `scaleX(${app.depart === 'paywall' ? (n + 1) / ordre.length : n / (ordre.length - 2)})`;
  tel.dataset.e = id;
  bouton('Continuer');
  s.entre();
}
const suivant = () => va(ordre[ordre.indexOf(actuel.id) + 1]);
const tete = (t, p = '') => `<div class="tete"><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
const entete = (r = 0.15) => { titre(q('h1'), r); monte(q('.tete p'), r + 0.25, 16); };

/* ===== Choix en lignes ===== */
const lignes = (l) => `<div class="lignes">${l.map(([k, n, d]) => `<button data-k="${k}" aria-pressed="false"><span>${n}</span><small>${d || ''}</small><em>✓</em></button>`).join('')}</div>`;
function choix(cle, apresChoix) {
  const bs = qa('.lignes button'), dit = () => { bs.forEach((b) => b.setAttribute('aria-pressed', String(rep[cle]) === b.dataset.k)); bouton('Continuer', { eteint: !rep[cle] }); };
  bs.forEach((b, i) => {
    monte(b, 0.3 + i * 0.07, 40);
    b.onclick = () => { rep[cle] = isNaN(b.dataset.k) ? b.dataset.k : +b.dataset.k; app.vibre('doux'); dit(); anime(b, [{ transform: 'scale(.96)' }, { transform: 'none' }], 0.45, 0, RESSORT); apresChoix?.(); };
  });
  dit();
}
S.profil = {
  html: () => `${tete('En ce moment,<br>tu manges…')}${lignes([['vegan', 'Déjà vegan'], ['vege', 'Végétarien'], ['parfois', 'De la viande, parfois'], ['souvent', 'De la viande tous les jours']])}<div class="planete" hidden><div class="barre"><b>Toi</b><i><u></u></i><strong></strong></div><div class="barre v"><b>Vegan</b><i><u></u></i><strong>2,5${NB}kg</strong></div><p></p></div>`,
  entre() {
    fond(null);
    entete();
    const pl = q('.planete'), dit = () => {
      const c = CO2[rep.profil], neuf = pl.hidden;
      pl.hidden = false;
      if (neuf) monte(pl, 0, 30);
      const [a, b] = pl.querySelectorAll('u');
      a.style.transform = `scaleX(${c / CO2.souvent})`;
      b.style.transform = `scaleX(${CO2.vegan / CO2.souvent})`;
      compte(pl.querySelector('strong'), 0, c, 0.8, (x) => x.toFixed(1).replace('.', ',') + NB + 'kg');
      pl.querySelector('p').innerHTML = rep.profil === 'vegan' ? `Tu es déjà ${Math.floor((1 - CO2.vegan / CO2.souvent) * 100)}${NB}% sous un régime très carné. <small>CO₂ par jour, Oxford, 2023</small>` : `Vegan, c’est <b>${Math.floor((1 - CO2.vegan / c) * 100)}${NB}% de CO₂ en moins</b> dans l’assiette. <small>CO₂ par jour, Oxford, 2023</small>`;
    };
    if (rep.profil) apres(0.6, dit);
    choix('profil', dit);
  },
};

/* ===== Le foyer : une vraie assiette par personne ===== */
const ASSIETTES = ['arc-en-ciel', 'tahini', 'mexicain', 'veloute-tomate', 'bowl-quinoa-avocat', 'patate-douce'];
const table = () => `<div class="table">${ASSIETTES.map((a) => `<img src="${as(a)}" alt="">`).join('')}</div><div class="compteur"><button id="moins" aria-label="Une personne de moins">−</button><strong id="n" aria-live="polite"></strong><button id="plus" aria-label="Une personne de plus">+</button></div>`;
function tablee() {
  const im = qa('.table img'), t = q('.table'), et = im.map(() => ({ x: 0, y: 0, s: 0, vx: 0, vy: 0, vs: 0 }));
  const met = (n, d) => {
    rep.table = n;
    q('#n').textContent = n;
    q('#moins').disabled = n < 2;
    q('#plus').disabled = n > 5;
    if (!d) { app.vibre('doux'); anime(q('#n'), [{ transform: 'scale(1.5)' }, { transform: 'none' }], 0.45, 0, RESSORT); }
  };
  met(rep.table, true);
  q('#moins').onclick = () => met(Math.max(1, rep.table - 1));
  q('#plus').onclick = () => met(Math.min(6, rep.table + 1));
  monte(q('.compteur'), 0.45);
  let tour = 0;
  chaque((dt) => {
    const n = rep.table, L = Math.min(t.clientWidth, t.clientHeight * 1.05), h = Math.min(dt, 0.03);
    tour += dt;
    im.forEach((e, i) => {
      const s = et[i], a = Math.sin(tour * 0.5) * 0.22 + (i / n) * 6.283 - (n === 2 ? 3.3 : 1.57), r = i < n && n > 1 ? L * [0, 0, 0.25, 0.27, 0.3, 0.325, 0.34][n] : 0, k = i < n ? [0, 0.86, 0.5, 0.45, 0.4, 0.36, 0.325][n] : 0;
      const bx = Math.cos(a) * r, by = Math.sin(a) * r;
      s.vx += ((bx - s.x) * 90 - s.vx * 14) * h; s.x += s.vx * h;
      s.vy += ((by - s.y) * 90 - s.vy * 14) * h; s.y += s.vy * h;
      s.vs += ((k - s.s) * 140 - s.vs * 15) * h; s.s += s.vs * h;
      e.style.transform = `translate(-50%,-50%) translate(${s.x}px,${s.y}px) scale(${Math.max(0, s.s * L / 380)}) rotate(${-T * 7 + i * 40}deg)`;
    });
  });
}

S.regime = {
  html: () => `${tete(`Un régime<br>particulier${NB}?`, `<b class="nb"></b> recettes pour toi`)}${lignes([['', 'Non, je mange de tout'], ['gluten', 'Sans gluten'], ['soja', 'Sans soja'], ['noix', 'Sans fruits à coque']])}<p class="note">En cas d’allergie, vérifie toujours les étiquettes.</p>`,
  entre() {
    fond(null);
    entete();
    const bs = qa('.lignes button');
    let n = 0;
    const dit = () => {
      bs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.k ? rep.regime.includes(b.dataset.k) : rep.sans));
      const m = recettesPour();
      compte(q('.nb'), n, m, 0.6);
      n = m;
      bouton('Continuer', { eteint: !rep.sans && !rep.regime.length });
    };
    bs.forEach((b, i) => {
      monte(b, 0.3 + i * 0.07, 40);
      b.onclick = () => {
        const k = b.dataset.k;
        if (!k) { rep.sans = true; rep.regime = []; } else { rep.regime = rep.regime.includes(k) ? rep.regime.filter((x) => x !== k) : [...rep.regime, k]; rep.sans = false; }
        app.vibre('doux');
        anime(b, [{ transform: 'scale(.96)' }, { transform: 'none' }], 0.45, 0, RESSORT);
        dit();
      };
    });
    monte(q('.note'), 0.7);
    dit();
  },
};

/* ===== Le vrai tri, montré ===== */
/** La place de chaque dîner choisi, trois puis deux, chacun entier, mesurée depuis sa place dans l'écran suivant : les cartes y passent sans coupure. */
let places = null;
const COLONNES = 6;
const pose = ({ x, y, r, s }) => `translate(-50%,0) translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`;
/** Un mur de carrés entiers : aucun n'est coupé par un bord, ni caché par l'encoche ou par le compte, qui a sa fenêtre au milieu. */
function mur() {
  const L = tel.clientWidth, H = tel.clientHeight, G = 7, B = 12, haut = app.marges.haut + 8, h = H - haut - Math.max(app.marges.bas, 12), c = (L - 2 * B + G) / COLONNES - G, pas_ = c + G,
    n = Math.floor((h + G) / pas_), y0 = haut + (h - n * pas_ + G) / 2, vide = Math.ceil((190 / pas_ - (n % 2)) / 2) * 2 + (n % 2), places_ = [];
  for (let l = 0; l < n; l++) for (let k = 0; k < COLONNES; k++) if (Math.abs(l - (n - 1) / 2) > vide / 2 || k < 1 || k > COLONNES - 2) places_.push([B + k * pas_, y0 + l * pas_]);
  rep.menu = semaine();
  let trop = Math.max(0, app.plats.length - places_.length);
  const l = app.plats.slice().reverse().filter((p) => rep.menu.includes(p) || trop-- <= 0).slice(0, places_.length).sort((x, y) => (app.plats.indexOf(x) * 37) % 70 - (app.plats.indexOf(y) * 37) % 70);
  return { c, milieu: y0 + (n * pas_ - G) / 2, tuiles: l.map((p, i) => `<img data-i="${p.id}" src="${image(vignettes[p.id])}" alt="" style="left:${places_[i][0]}px;top:${places_[i][1]}px;width:${c}px;height:${c}px">`).join('') };
}
S.tri = {
  html: () => {
    const m = mur();
    return `<div class="mur">${m.tuiles}</div><div class="file elus">${rep.menu.map((p) => `<article><img src="${ph(p.id)}" alt=""></article>`).join('')}</div><div class="centre" style="bottom:auto;height:${2 * m.milieu}px"><strong id="tot"></strong><p id="etape" aria-live="polite"></p></div>`;
  },
  entre() {
    fond(null);
    bouton('');
    // Les grandes photos se préparent pendant le tri : elles sont nettes dès qu'elles apparaissent.
    const elus = qa('.elus article');
    elus.forEach((e) => e.firstChild.decode().catch(() => {}));
    const im = qa('.mur img'), tot = q('#tot'), dit = (n0, n, t) => { compte(tot, n0, n, 0.5); q('#etape').textContent = t; monte(q('#etape'), 0, 14, 0.4); };
    im.forEach((x, i) => anime(x, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], 0.45, 0.2 + Math.floor(i / COLONNES) * 0.035 + (i % COLONNES) * 0.02));
    const tombe = (f) => im.filter((x) => !x.dataset.x && !f(plat(x.dataset.i))).forEach((x, i) => { x.dataset.x = 1; anime(x, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.55)' }], 0.4, (i % 12) * 0.022, 'cubic-bezier(.4,0,.8,.6)'); });
    const r = app.plats.filter((p) => passe(p)).length, m = bons().length;
    let t = 1.3;
    const tout = recettesPour();
    dit(0, tout, rep.regime.length ? 'recettes pour ton régime' : 'recettes dans l’app');
    apres(t, () => { tombe((p) => passe(p)); app.vibre('doux'); dit(tout, r, 'sont des dîners'); });
    t += 0.95;
    if (m < r) { apres(t, () => { tombe((p) => (passe(p) && dansLeTemps(p)) || rep.menu.includes(p)); app.vibre('doux'); dit(r, m, 'tiennent dans ta soirée'); }); t += 0.95; }
    apres(t, () => {
      // Les autres s'effacent ; les cinq élus grandissent, quittent le mur et se rangent, sans se couvrir.
      im.filter((x) => !x.dataset.x && !rep.menu.includes(plat(x.dataset.i))).forEach((x) => anime(x, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.7)' }], 0.35, 0, 'ease-out'));
      app.vibre('succes');
      dit(m, DINERS, 'pour ta semaine');
      const t = cadre(tel), f = cadre(q('.elus')), c = q('.centre'), L = elus[0].offsetWidth, H = f.height, monteDe = t.height * 0.17, haut0 = cadre(q('#etape')).bottom - t.top - monteDe + 30, G = 14, s = Math.min((t.width * 0.285) / L, (t.height - app.marges.bas - 26 - haut0 - G) / 2 / H);
      anime(c, [{ transform: 'none' }, { transform: `translateY(${-monteDe}px)` }], 0.7, 0.1);
      places = elus.map((_, i) => ({ x: (i < 3 ? i - 1 : i - 3.5) * (L * s + G), y: t.top + haut0 + H * s * (i < 3 ? 0.5 : 1.5) + (i < 3 ? 0 : G) - f.top - H / 2, r: [-2, 1, 2, 1.5, -1.5][i], s }));
      elus.forEach((e, i) => {
        const v = im.find((x) => x.dataset.i === rep.menu[i].id), r = cadre(v), but = places[i], r0 = 0.12 + i * 0.09;
        const de = { x: r.left + r.width / 2 - t.left - t.width / 2, y: r.top + r.height / 2 - f.top - H / 2, r: 0, s: r.width / Math.min(L, H) };
        const haut = { x: lerp(de.x, but.x, 0.55), y: lerp(de.y, but.y, 0.45) - 30, r: but.r * 0.4, s: s * 1.1 };
        anime(e, [{ transform: pose(de), easing: 'cubic-bezier(.4,0,.7,.8)' }, { transform: pose(haut), offset: 0.5, easing: 'cubic-bezier(.2,.6,.3,1)' }, { transform: pose(but) }], 0.8, r0, 'linear');
        const cx = (L - Math.min(L, H)) / 2, cy = (H - Math.min(L, H)) / 2;
        anime(e, [{ clipPath: `inset(${cy}px ${cx}px round 56px)` }, { clipPath: 'inset(0px 0px round 34px)' }], 0.5, r0 + 0.05, 'ease-in-out').onfinish = (f) => f.target.cancel();
        apres(r0, () => { e.style.visibility = 'visible'; v.style.visibility = 'hidden'; });
        apres(r0 + 0.7, () => app.vibre('doux'));
      });
    });
    apres(t + 2.1, () => { verrou = -1; suivant(); });
  },
  // Les photos continuent dans l'écran suivant : ici, elles disparaissent aussitôt.
  sort(v) { if (places) places.photos = [...v.querySelectorAll('.elus img')]; v.querySelector('.elus').remove(); },
};
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
const resume = () => `Pour ${rep.table}, ${rep.menu.every((p) => p.m <= rep.minutes) && rep.minutes < 60 ? `${rep.minutes}${NB}min max, ` : ''}${eur(moyenne(rep.menu))} par personne`;

const DATES = [['Aujourd’hui', `Tout est ouvert. Tu paies 0${NB}€.`], ['Dans 5 jours', ''], ['Dans 7 jours', 'L’abonnement commence, sauf si tu annules avant.']];
const dates = () => `<ol class="dates"><u><b></b></u>${DATES.map(([a, b], i) => `<li><i>${['✓', '5', '7'][i]}</i><span><b>${a}</b><em>${b}</em></span>${i === 1 && app.rappels ? '<button id="rappel" role="switch" aria-label="Me prévenir avant la fin"><i></i></button>' : ''}</li>`).join('')}</ol>`;
function frise(r = 0.4) {
  const l = qa('.dates li'), b = q('#rappel');
  l.forEach((x, i) => { monte(x, r + i * 0.35, 24); anime(x.firstChild, [{ transform: 'scale(0)' }, { transform: 'none' }], 0.5, r + 0.1 + i * 0.35, RESSORT); });
  anime(q('.dates u b'), [{ transform: 'scaleY(0)' }, { transform: 'none' }], 1.1, r + 0.1, 'ease-out');
  const dit = (k) => (l[1].querySelector('em').textContent = k);
  dit(!b ? 'Encore 2 jours pour changer d’avis.' : rep.rappel ? 'On te prévient sur ton téléphone.' : 'Un rappel, si tu le veux.');
  if (!b) return;
  b.setAttribute('aria-checked', rep.rappel);
  b.onclick = async () => {
    const veut = !rep.rappel;
    rep.rappel = await app.rappel(veut).catch(() => false);
    if (!b.isConnected) return;
    app.vibre('doux');
    b.setAttribute('aria-checked', rep.rappel);
    actuel.previent?.(rep.rappel);
    dit(rep.rappel ? 'On te prévient sur ton téléphone.' : veut ? 'Autorise les notifications dans les réglages.' : 'Un rappel, si tu le veux.');
  };
}

S.fin = {
  html: () => {
    const p = rep.menu[0], n = rep.nom, t = n ? Math.min(17, 150 / (n.length + 2)) : 17;
    return `<div class="rayons"></div><div class="halo"></div><div class="colline"></div><div class="attable"><h1><span>À table${n ? ',' : `${NB}!`}</span>${n ? `<br><span style="font-size:min(${t}cqw,8.4cqh)">${n}${NB}!</span>` : ''}</h1></div><div class="festin"><i></i><img class="convive" src="${as('b-joie')}" alt=""><div class="ce-soir"><img src="${ph(p.id)}" alt=""><div><em>Ce soir</em><b>${p.t}</b><span>${p.m}${NB}min, environ ${eur(p.p)} par personne</span></div></div></div>`;
  },
  entre() {
    const [x, y] = dernier, lui = q('.convive'), a = q('.ce-soir'), s = q('.festin');
    fond(null);
    bouton('');
    anime(el, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(1100px at ${x}px ${y}px)` }], 0.8, 0, 'cubic-bezier(.6,0,.2,1)');
    anime(q('.colline'), [{ transform: 'translate(-50%,60cqh)' }, { transform: 'translate(-50%,0)' }], 0.9, 0.25, 'cubic-bezier(.2,1,.3,1)');
    // Le plat du soir se pose, Brocco surgit derrière, puis le titre claque.
    anime(a, [{ opacity: 0, transform: 'translateY(70cqh) rotate(16deg)' }, { opacity: 1, transform: 'translateY(-14px) rotate(-4deg)', offset: 0.65 }, { opacity: 1, transform: 'rotate(-2deg)' }], 0.9, 0.4, 'cubic-bezier(.2,.9,.3,1)');
    anime(a.firstChild, [{ transform: 'scale(1.35)' }, { transform: 'scale(1.04)' }], 5, 0.4, 'cubic-bezier(.1,.7,.2,1)');
    anime(q('.festin > i'), [{ opacity: 0 }, { opacity: 1 }], 0.4, 0.9);
    anime(lui, [{ opacity: 0, transform: 'translate(-50%,70%)' }, { opacity: 1, transform: 'translate(-50%,-9%)', offset: 0.6 }, { opacity: 1, transform: 'translate(-50%,0)' }], 0.6, 1.25, 'cubic-bezier(.3,.8,.4,1)');
    qa('h1 span').forEach((e, i) => anime(e, [{ opacity: 0, transform: 'scale(1.9)' }, { opacity: 1, transform: 'none' }], 0.32, 1.45 + i * 0.22, 'cubic-bezier(.5,0,.2,1)'));
    monte(q('.ce-soir em'), 0.9, 24); monte(q('.ce-soir b'), 1.0, 24); monte(q('.ce-soir span'), 1.12, 18);
    anime(q('.rayons'), [{ opacity: 0 }, { opacity: 1 }], 0.8, 1.4);
    apres(1.77, () => {
      app.vibre('succes');
      anime(a, [{ transform: 'rotate(-2deg)' }, { transform: 'rotate(1deg) scale(1.04)', offset: 0.35 }, { transform: 'rotate(-2deg)' }], 0.5);
      const r = cadre(s), t = cadre(tel), c = ['#FFD675', '#8FCB5B', '#F4A24C', '#fff', '#E8604A'];
      [0.5, 0.12, 0.88].slice(0, rep.paye ? 3 : 1).forEach((k, i) => apres(i * 0.22, () => miettes(r.left - t.left + r.width * k, r.top - t.top + 40, 32, c, 1.6)));
    });
    apres(2.3, () => { bouton('Cuisiner ce plat', { lien: 'Découvrir l’app' }); monte(cta(), 0, 30); });
    chaque(() => {
      if (REDUIT) return;
      q('.rayons').style.rotate = `${T * 5}deg`;
      lui.style.translate = `0 ${Math.sin(T * 3.2) * 4}px`;
      lui.style.rotate = `${Math.sin(T * 1.6) * 2.5}deg`;
    });
  },
  ok() { void app.fin(rep.menu[0].id, reponses()); },
};

/* ===== Le jeu des envies ===== */
/** Les six plus belles photos de l'accueil, puis les remplaçantes si le régime en écarte une. Le temps ne compte pas ici : on demande une envie. */
const ENVIES = ['tacos-pois-chiches', 'pizza-rossa', 'bowl-proteine', 'burger-pois-chiches', 'nouilles-tofu', 'chili-patate-douce', 'semoule-poivrons', 'veloute-tomate', 'brochettes-tempeh', 'falafels', 'dal-courge', 'penne-lentilles'];
const paquet = () => {
  const rang = (p) => { const i = ENVIES.indexOf(p.id); return i < 0 ? 100 + beau(p) : i; };
  return app.plats.filter((p) => passe(p)).sort((a, b) => rang(a) - rang(b)).slice(0, 6).map((p) => p.id);
};
/** Les six grandes photos de l'écran suivant se préparent pendant qu'on lit celui d'avant, une par une. */
let avance = [];
const prepare = async () => {
  avance = paquet().map((id) => Object.assign(new Image(), { src: ph(id) }));
  for (const i of avance) await i.decode().catch(() => {});
};
S.swipe = {
  html: () => `${tete(`Ça te fait envie${NB}?`)}<div class="paquet">${paquet().reverse().map((id) => { const p = plat(id); return `<div class="carte" data-i="${id}"><img src="${ph(id)}" alt=""><b class="oui">MIAM</b><b class="non">BOF</b><div><h2>${p.t}</h2><p>${p.m}${NB}min, ${eur(p.p)} par personne</p></div></div>`; }).join('')}</div><div class="votes"><button id="non" aria-label="Pas envie">✕</button><span id="reste"></span><button id="oui" aria-label="J’aime">♥</button></div>`,
  entre() {
    fond(null);
    bouton('');
    entete();
    rep.aime = []; rep.non = [];
    const c = qa('.carte').reverse();
    let i = 0;
    const range = (d) => {
      c.forEach((e, j) => { const r = j - i; if (r < 0) return; e.style.transition = d ? '' : 'transform .45s cubic-bezier(.2,1.2,.4,1)'; e.style.transform = `translateY(${Math.min(r, 3) * 15}px) scale(${1 - Math.min(r, 3) * 0.05})`; e.style.visibility = r > 3 ? 'hidden' : ''; });
      q('#reste').textContent = `${Math.min(i + 1, c.length)} sur ${c.length}`;
    };
    range(true);
    c.forEach((e, j) => anime(e, [{ opacity: 0, translate: '0 500px', rotate: `${j % 2 ? 14 : -14}deg` }, { opacity: 1, translate: '0 0', rotate: '0deg' }], 0.8, 0.15 + (c.length - j) * 0.05));
    monte(q('.votes'), 0.6);
    const vote = (oui, x = 0, y = 0) => {
      const e = c[i];
      if (!e) return;
      i++;
      rep[oui ? 'aime' : 'non'].push(e.dataset.i);
      app.vibre(oui ? 'fort' : 'doux');
      e.style.pointerEvents = 'none';
      anime(e.querySelector(oui ? '.oui' : '.non'), [{ opacity: 1, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], 0.2);
      anime(e, [{ transform: `translate(${x}px,${y}px) rotate(${x / 18}deg)` }, { transform: `translate(${oui ? 560 : -560}px,${y - 40}px) rotate(${oui ? 28 : -28}deg)` }], 0.5, 0.06, 'cubic-bezier(.4,0,.8,.6)');
      anime(q(oui ? '#oui' : '#non'), [{ transform: 'scale(1.35)' }, { transform: 'none' }], 0.45, 0, RESSORT);
      if (oui) miettes(300, 640, 14, ['#E8604A', '#FFD675', '#F28E9C'], 0.9);
      if (i < c.length) range();
      else { rep.envies = [...new Set(rep.aime.map((id) => plat(id).c))]; apres(0.5, () => { verrou = -1; suivant(); }); }
    };
    q('#oui').onclick = () => vote(true);
    q('#non').onclick = () => vote(false);
    c.forEach((e) => {
      let p = null;
      e.onpointerdown = (ev) => { if (e !== c[i]) return; p = [doigtX(ev), doigtY(ev), T]; e.setPointerCapture(ev.pointerId); e.style.transition = 'none'; };
      e.onpointermove = (ev) => { if (!p) return; const x = doigtX(ev) - p[0], y = doigtY(ev) - p[1]; e.style.transform = `translate(${x}px,${y}px) rotate(${x / 18}deg)`; e.querySelector('.oui').style.opacity = clamp(x / 90); e.querySelector('.non').style.opacity = clamp(-x / 90); };
      const fin = (ev) => { if (!p) return; const x = doigtX(ev) - p[0], y = doigtY(ev) - p[1]; p = null; if (Math.abs(x) > 90) vote(x > 0, x, y); else { e.querySelectorAll('b').forEach((b) => (b.style.opacity = 0)); range(); } };
      e.onpointerup = fin; e.onpointercancel = fin;
    });
  },
};
S.reglages = {
  html: () => `${tete(`Tu cuisines<br>pour combien${NB}?`)}${table()}<div class="durees"><p>En combien de temps${NB}?</p><div>${[20, 30, 45, 90].map((m) => `<button data-m="${m}">${m > 60 ? 'Libre' : `${m}${NB}min`}</button>`).join('')}</div></div>`,
  entre() {
    fond(null); entete(); tablee();
    monte(q('.durees'), 0.55);
    const bs = qa('.durees button'), dit = () => bs.forEach((b) => b.setAttribute('aria-pressed', +b.dataset.m === rep.minutes));
    rep.minutes ||= 30; dit();
    bs.forEach((b) => (b.onclick = () => { rep.minutes = +b.dataset.m; app.vibre('doux'); dit(); anime(b, [{ transform: 'scale(.92)' }, { transform: 'none' }], 0.4, 0, RESSORT); }));
  },
};
S.cartes = {
  html: () => `${tete('Ta semaine<br>est prête.', resume())}<div class="file">${rep.menu.map((p, i) => `<article data-i="${i}" style="z-index:${5 - i}"><img${places ? '' : ` src="${ph(p.id)}"`} alt=""><div><i>${JOURS[i]}</i><h2>${p.t}</h2><p>${p.m}${NB}min, ${eur(p.p)} par personne</p></div></article>`).join('')}</div><div class="points">${JOURS.map((j, i) => `<button data-i="${i}" aria-label="${j}">${j[0]}</button>`).join('')}</div>`,
  entre() {
    fond(null); entete(); bouton('Je veux cette semaine');
    const a = qa('article'), b = qa('.points button');
    let ici = 0, p = -1.5, auto = T + 3.2, x0 = null, dx = 0;
    const met = (i) => { ici = clamp(i, 0, 4); b.forEach((e, j) => e.setAttribute('aria-pressed', ici === j)); };
    met(0);
    // Venues du tri, les cartes partent de leur place, avec les mêmes photos déjà affichées.
    const de = places, t0 = T;
    places = null;
    if (de) {
      p = 0;
      auto = T + 4;
      a.forEach((e, i) => { e.firstChild.replaceWith(de.photos[i]); anime(e.lastChild, [{ opacity: 0 }, { opacity: 1 }], 0.4, 0.45); });
    } else a.forEach((e, i) => anime(e, [{ opacity: 0 }, { opacity: 1 }], 0.4, 0.15 + i * 0.06));
    b.forEach((e, i) => { surgit(e, 0.6 + i * 0.05); e.onclick = () => { app.vibre('doux'); met(i); auto = T + 7; }; });
    const f = q('.file');
    f.onpointerdown = (e) => { x0 = doigtX(e); f.setPointerCapture(e.pointerId); };
    f.onpointermove = (e) => { if (x0 !== null) dx = doigtX(e) - x0; };
    f.onpointerup = f.onpointercancel = () => { if (x0 === null) return; x0 = null; if (Math.abs(dx) > 40) met(ici - Math.sign(dx)); dx = 0; auto = T + 7; };
    chaque((dt) => {
      if (T > auto) { auto = T + 2.3; met((ici + 1) % 5); }
      p = lerp(p, ici - dx / 270, 1 - Math.exp(-dt * 9));
      a.forEach((e, i) => {
        const r = i - p, k = de && !REDUIT ? clamp((T - t0 - i * 0.04) / 0.75) : 1, g = 1 - (1 - k) ** 4, o = de?.[i] ?? { x: 0, y: 0, r: 0, s: 1 };
        e.style.transform = pose({ x: lerp(o.x, r * 276, g), y: lerp(o.y, 0, g), r: lerp(o.r, r * 4, g), s: lerp(o.s, 1 - Math.min(1, Math.abs(r)) * 0.09, g) });
        e.firstChild.style.transform = `translateX(${-r * 34 * g}px) scale(${lerp(1, 1.2, g)})`;
      });
    });
  },
};

/* L'ouverture : « Vegan. » en géant, et les plats qui passent devant. */
const VITRINE = [[null, '#2F7D4B'], ['arc-en-ciel', '#D14B36'], ['tahini', '#6E58BF'], ['mexicain', '#2B77AB']];
S.ouvre = {
  html: () => `<div class="ciel"></div><h1 class="geant" aria-label="Vegan.">${[...'Vegan.'].map((l) => `<i aria-hidden="true">${l}</i>`).join('')}</h1><h1 class="suite">Et vraiment bon.</h1><div class="plateau"><div class="rond"></div><div class="sol"></div><div class="burger">${[4, 3, 2, 1].map((n) => `<img src="${as('b' + n)}" alt="">`).join('')}</div>${VITRINE.slice(1).map(([a]) => `<div class="assiette"><img src="${as(a)}" alt=""></div>`).join('')}</div><div class="bas"><p>${app.recettes} recettes faciles, et un scan qui te dit si c’est vegan.</p></div>`,
  entre() {
    fond(null);
    bouton('');
    const couches = qa('.burger img'), b = q('.burger'), plats = qa('.assiette'), lettres = qa('.geant i'), sol = q('.sol'), ciel = q('.ciel'), rondd = q('.rond');
    const H = () => tel.clientHeight, L = () => tel.clientWidth;
    let ici = 0, prochain = Infinity, but = 0, ouvert = 0, vit = 0, libre = false;
    ciel.style.background = VITRINE[0][1];
    const cogne = (f) => {
      anime(b, [{ transform: 'none' }, { transform: `scale(${1 + 0.05 * f},${1 - 0.08 * f})`, offset: 0.28 }, { transform: `scale(${1 - 0.02 * f},${1 + 0.035 * f})`, offset: 0.6 }, { transform: 'none' }], 0.42, 0, 'ease-out');
      anime(rondd, [{ transform: 'translate(-50%,-50%)' }, { transform: `translate(-50%,-50%) scale(${1 + 0.09 * f})`, offset: 0.25 }, { transform: 'translate(-50%,-50%)' }], 0.6, 0, 'ease-out');
    };
    const vague = (r = 0) => lettres.forEach((l, i) => anime(l, [{ transform: 'none' }, { transform: 'translateY(-15%) scale(.94,1.09)', offset: 0.35 }, { transform: 'translateY(3%) scale(1.04,.95)', offset: 0.7 }, { transform: 'none' }], 0.62, r + i * 0.045, 'ease-in-out'));
    /** Le burger tombe, une couche après l'autre. */
    const tombe = (temps) => {
      libre = false; but = ouvert = vit = 0;
      b.style.visibility = '';
      couches.forEach((x, i) => {
        x.style.transform = '';
        anime(x, [{ transform: `translateY(${-H() * 0.95}px) rotate(${[8, -12, 9, -16][i]}deg)` }, { transform: 'none' }], 0.36, temps[i], 'cubic-bezier(.55,0,1,.65)');
        apres(temps[i] + 0.36, () => {
          app.vibre(i > 2 ? 'fort' : 'doux');
          cogne(0.45 + i * 0.25);
          const r = cadre(b), t = cadre(tel);
          miettes(r.left - t.left + r.width / 2, r.top - t.top + r.height * (0.82 - i * 0.13), 7 + i * 5, ['#E9B872', '#C2352B', '#FFE3AE', '#9BD070'], 0.9 + i * 0.25);
        });
      });
      apres(temps[3] + 0.5, () => { couches.forEach((x) => x.getAnimations().forEach((a) => a.cancel())); libre = true; });
    };
    /** La couleur suivante part du plat et remplit l'écran. */
    const inonde = (i) => {
      const f = document.createElement('div'), d = Math.hypot(L(), H()) * 1.25;
      f.className = 'flot';
      f.style.cssText = `width:${d}px;height:${d}px;background:${VITRINE[i][1]}`;
      ciel.append(f);
      anime(f, [{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%)' }], 0.75, 0.08, 'cubic-bezier(.5,0,.2,1)').onfinish = () => { ciel.style.background = VITRINE[i][1]; f.remove(); };
    };
    const sortie = 'cubic-bezier(.5,0,.8,.4)', entree = 'cubic-bezier(.2,1.15,.35,1)';
    const passeA = (n) => {
      const vieux = ici;
      ici = (n + VITRINE.length) % VITRINE.length;
      app.vibre('doux');
      inonde(ici);
      vague(0.12);
      if (vieux === 0) {
        libre = false;
        couches.forEach((x, i) => anime(x, [{ transform: x.style.transform || 'none' }, { transform: `translate(${[-0.2, 0.25, -0.3, 0.2][i] * L()}px,${-H() * (0.8 + i * 0.12)}px) rotate(${[-30, 40, -50, 60][i]}deg)` }], 0.5, (3 - i) * 0.05, sortie));
      } else anime(plats[vieux - 1], [{ transform: 'none' }, { transform: `translateX(${-L() * 1.15}px) rotate(-150deg)` }], 0.5, 0, sortie);
      if (ici === 0) { tombe([0.3, 0.42, 0.54, 0.68]); prochain = T + 5.2; }
      else {
        const e = plats[ici - 1];
        e.style.visibility = 'visible';
        anime(e, [{ transform: `translateX(${L() * 1.15}px) rotate(200deg)` }, { transform: 'none' }], 0.85, 0.22, entree);
        prochain = T + 2.7;
      }
    };
    tombe([0.1, 0.36, 0.6, 0.9]);
    anime(rondd, [{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%)' }], 0.7, 0, 'cubic-bezier(.2,1.3,.4,1)');
    lettres.forEach((l, i) => anime(l, [{ opacity: 0, transform: 'translateY(80%) scale(.7)' }, { opacity: 1, transform: 'translateY(70%) scale(.75)', offset: 0.08 }, { opacity: 1, transform: 'translateY(-10%) scale(.97,1.06)', offset: 0.6 }, { opacity: 1, transform: 'none' }], 0.62, 1.22 + i * 0.055, 'cubic-bezier(.2,.8,.3,1)'));
    titre(q('.suite'), 1.75, 0.1);
    monte(q('.bas p'), 2.2, 18);
    apres(2.3, () => { bouton('Commencer'); monte(cta(), 0, 30); });
    apres(3.3, () => { if (ici === 0) { but = 1; app.vibre('doux'); } });
    apres(4.5, () => (but = 0));
    prochain = REDUIT ? Infinity : T + 5.9;
    // On glisse pour changer de plat, on touche le burger pour l'ouvrir.
    const pl = q('.plateau');
    let x0 = null;
    pl.onpointerdown = (e) => { x0 = doigtX(e); pl.setPointerCapture(e.pointerId); };
    pl.onpointerup = pl.onpointercancel = (e) => {
      if (x0 === null) return;
      const dx = doigtX(e) - x0; x0 = null;
      if (!libre && ici === 0) return;
      if (Math.abs(dx) > 30 || ici) return passeA(ici + (dx > 30 ? -1 : 1));
      app.vibre('doux'); but = but ? 0 : 1; prochain = T + 5;
      if (but) apres(1.4, () => (but = 0));
    };
    chaque((dt) => {
      if (T > prochain) passeA(ici + 1);
      const h = Math.min(dt, 0.03), y = Math.sin(T * 1.7);
      vit += ((but - ouvert) * 130 - vit * 14) * h; ouvert += vit * h;
      if (libre && !REDUIT) couches.forEach((x, i) => (x.style.transform = `translateY(${[34, 9, -24, -66][i] * ouvert + y * 2.5}px) rotate(${[1, -2, 2, -5][i] * ouvert}deg)`));
      plats.forEach((e, i) => { if (i === ici - 1) e.firstChild.style.transform = `rotate(${T * 7}deg)`; });
      sol.style.transform = `translateX(-50%) scale(${1 - y * 0.015 - ouvert * 0.06})`;
    });
  },
  sort(v) {
    v.querySelectorAll('.burger img').forEach((x, i) => anime(x, [{ transform: x.style.transform || 'none' }, { transform: `translateY(${[260, -120, -420, -640][i]}px) rotate(${[14, -22, 18, -40][i]}deg)` }], 0.5, 0, 'cubic-bezier(.5,0,.9,.4)'));
  },
  traine: 0.14,
};

/* Ce que la personne dépense, et ce que coûte un dîner chez nous. */
S.compare = {
  html: () => {
    const a = rep.budget, b = parDiner(), d = a - b, ok = d > 0.3;
    return `<div class="toi"><span>${rep.nom ? `${rep.nom}, ton dîner` : 'Ton dîner'}</span><strong>${eur(a)}</strong></div><div class="lever"><div class="butte"></div><div class="soleil"><img src="${as('tahini')}" alt=""></div>${ok ? `<div class="tampon">−${Math.round(d / a * 100)}${NB}%</div>` : ''}<div class="chez"><span>Un dîner Vegato, en moyenne</span><strong>${eur(b)}</strong><p>${ok ? `<b>${eur(d)}</b> gardés à chaque dîner` : 'Tu gères déjà. On t’aide à varier.'}</p></div></div><p class="note">Par personne. Prix de nos recettes estimé en magasin.</p>`;
  },
  entre() {
    fond(null);
    const [x, y] = dernier, a = rep.budget, b = parDiner();
    anime(el, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(1100px at ${x}px ${y}px)` }], 0.8, 0, 'cubic-bezier(.6,0,.2,1)');
    monte(q('.toi span'), 0.35, 20);
    anime(q('.toi strong'), [{ opacity: 0, transform: 'scale(1.9)' }, { opacity: 1, transform: 'none' }], 0.36, 0.5, 'cubic-bezier(.5,0,.2,1)');
    apres(0.84, () => app.vibre('fort'));
    bouton('');
    apres(2.6, prepare);
    // La butte monte, le plat se pose dessus, et le prix descend jusqu'au nôtre.
    anime(q('.butte'), [{ transform: 'translate(-50%,75cqh)' }, { transform: 'translate(-50%,0)' }], 1, 1.25, 'cubic-bezier(.2,1,.3,1)');
    anime(q('.soleil'), [{ opacity: 0, transform: 'translate(-50%,-30cqh) rotate(-60deg) scale(1.5)' }, { opacity: 1, transform: 'translate(-50%,0)' }], 0.75, 1.75, 'cubic-bezier(.3,1.3,.5,1)');
    monte(q('.chez span'), 1.75, 24);
    const s = q('.chez strong');
    monte(s, 1.8, 40);
    s.textContent = eur(a);
    apres(1.95, () => compte(s, a, b, 1, (v) => eur(v)));
    monte(q('.chez p'), 2.85, 24);
    monte(q('.note'), 3.1, 10);
    if (q('.tampon')) {
      anime(q('.tampon'), [{ opacity: 0, transform: 'scale(2.6) rotate(-40deg)' }, { opacity: 1, transform: 'rotate(11deg)' }], 0.34, 2.95, 'cubic-bezier(.5,0,.2,1)');
      apres(3.27, () => {
        app.vibre('succes');
        const r = cadre(q('.tampon')), t = cadre(tel);
        miettes(r.left - t.left + r.width / 2, r.top - t.top + r.height / 2, 24, ['#FFD675', '#fff', '#8FCB5B'], 1.1);
      });
    }
    apres(3.1, () => { bouton('Continuer'); monte(cta(), 0, 30); });
    chaque(() => { q('.soleil').firstChild.style.transform = `translateY(${Math.sin(T * 1.7) * 4}px) rotate(${Math.sin(T * 0.8) * 5}deg)`; });
  },
};

/* Le scan : un produit vegan, puis un qui ne l'est pas, en boucle tant qu'on reste là. */
const RAYON = [
  { img: 'p-brique', oui: true, t: 'Boisson à l’avoine', d: 'Rien que du végétal.' },
  { img: 'p-bonbons', oui: false, t: 'Bonbons à la fraise', d: 'Contient de la gélatine de porc.' },
];
S.scanner = {
  html: () => `<div class="flaque"></div>${tete(`Vegan ou pas${NB}?<br>Scanne.`)}<div class="cible"><img class="produit" alt=""><i class="ombre2"></i>${['a', 'b', 'c', 'd'].map((c) => `<b class="coin ${c}"></b>`).join('')}<u></u><img class="sceau" alt=""></div><div class="fiche" aria-live="polite"><strong></strong><p></p></div>`,
  entre() {
    fond(null);
    entete();
    const p = q('.produit'), ci = q('.cible'), fl = q('.flaque'), se = q('.sceau'), fi = q('.fiche'), ra = q('.cible u'), om = q('.ombre2');
    [fi, se, fl, ra, p, om].forEach((e) => (e.style.opacity = 0));
    qa('.coin').forEach((c, i) => surgit(c, 0.3 + i * 0.05));
    const joue = (n) => {
      const o = RAYON[n % 2], c = o.oui ? '#2F7D4B' : '#D14B36';
      p.src = as(o.img);
      ci.style.color = '#2A2633';
      anime(p, [{ opacity: 1, transform: 'translate(-50%,-50%) translateX(110cqw) rotate(16deg)' }, { opacity: 1, transform: 'translate(-50%,-50%)' }], 0.7, 0, 'cubic-bezier(.2,1.1,.35,1)');
      monte(om, 0.45, 0, 0.3);
      apres(0.7, () => { app.vibre('doux'); anime(ci, [{ transform: 'none' }, { transform: 'scale(.94)', offset: 0.4 }, { transform: 'none' }], 0.4); });
      const haut = (k) => `translateY(${ci.clientHeight * k}px)`;
      anime(ra, [{ opacity: 0, transform: haut(0.1) }, { opacity: 1, transform: haut(0.2), offset: 0.12 }, { opacity: 1, transform: haut(0.88), offset: 0.55 }, { opacity: 1, transform: haut(0.2), offset: 0.92 }, { opacity: 0, transform: haut(0.1) }], 1, 0.85, 'ease-in-out');
      apres(1.85, () => {
        app.vibre(o.oui ? 'succes' : 'fort');
        ci.style.color = c;
        fl.style.background = o.oui ? '#CBEAB2' : '#FFC4B5';
        anime(fl, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(0)' }, { opacity: 1, transform: 'translate(-50%,-50%)' }], 0.7, 0, 'cubic-bezier(.3,.8,.3,1)');
        se.src = as(o.oui ? 'sceau-vegan' : 'sceau-non');
        anime(se, [{ opacity: 0, transform: 'scale(2.6) rotate(-35deg)' }, { opacity: 1, transform: 'rotate(-10deg)' }], 0.34, 0.08, 'cubic-bezier(.5,0,.2,1)');
        anime(p, o.oui ? [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,-58%) scale(1.05)', offset: 0.4 }, { transform: 'translate(-50%,-50%)' }] : [0, -11, 10, -7, 5, 0].map((x) => ({ transform: `translate(-50%,-50%) translateX(${x}px)` })), 0.5, 0.1, 'ease-out');
        const x = cadre(se), t = cadre(tel);
        if (o.oui) apres(0.3, () => miettes(x.left - t.left + x.width / 2, x.top - t.top + x.height / 2, 24, ['#8FCB5B', '#FFD675', '#fff'], 1));
        fi.firstChild.textContent = o.oui ? 'Vegan' : 'Pas vegan';
        fi.firstChild.style.color = c;
        fi.lastChild.innerHTML = `<b>${o.t}</b><br>${o.d}`;
        anime(fi, [{ opacity: 0, transform: 'translateY(60px) scale(.9)' }, { opacity: 1, transform: 'none' }], 0.55, 0.16, 'cubic-bezier(.2,1.3,.4,1)');
      });
      apres(4.5, () => {
        anime(p, [{ opacity: 1, transform: 'translate(-50%,-50%)' }, { opacity: 1, transform: 'translate(-50%,-50%) translateX(-110cqw) rotate(-16deg)' }], 0.45, 0, 'cubic-bezier(.5,0,.9,.5)');
        [fi, se, om].forEach((e) => anime(e, [{ opacity: 1 }, { opacity: 0 }], 0.25));
        anime(fl, [{ opacity: 1 }, { opacity: 0 }], 0.4);
      });
      apres(4.85, () => joue(n + 1));
    };
    apres(0.35, () => joue(0));
  },
};

/* Un an en accéléré : les mois défilent, les assiettes s'empilent, le montant monte. */
const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
S.annee = {
  html: () => {
    const e = gainEuros(), c = gainCO2(), n = COMPTES * SEMAINES;
    return `<div class="rayons"></div><div class="halo"></div><div class="colline"></div><div class="bocal"><i></i><img src="${as('bocal-arriere')}" alt=""><img class="saute" src="${as('b-joie')}" alt=""><div class="pieces"></div><u></u><img src="${as('bocal-avant')}" alt="">${e ? `<div class="etiquette"><span>${rep.nom ? 'La cagnotte' : 'Ma'}</span><b>${rep.nom ? (/^[aeiouyhàâéèêëîïôöùûü]/i.test(rep.nom) ? 'd’' : 'de ') + rep.nom : 'cagnotte'}</b></div>` : ''}${[[18, 40], [80, 32], [30, 74], [72, 66]].map(([x, y]) => `<em style="left:${x}%;top:${y}%"></em>`).join('')}</div><div class="an"><div class="mois12"><span aria-hidden="true"></span><u><i></i></u></div><p class="intro">${e ? 'En un an, tu peux garder' : 'En un an, c’est'}</p><strong class="somme${e >= 10000 ? ' long' : ''}" data-v="${e || n}" data-u="${e ? '€' : ''}"></strong><p class="par">${e ? `soit <b>${rond(e / 12)}${NB}€ par mois</b>, rien que pour toi` : 'dîners déjà choisis'}</p></div><div class="faits">${e ? `<div class="fait"><b data-v="${n}"></b>dîners déjà choisis</div>` : ''}${c ? `<div class="fait"><b data-v="${c}" data-u="kg"></b>de CO₂ évités</div>` : ''}</div><p class="note">Estimation pour ${COMPTES} dîners par semaine et une personne, selon tes réponses.${c ? ` CO₂${NB}: Oxford, 2023.` : ''}</p>`;
  },
  entre() {
    fond(null);
    bouton('');
    const [x, y] = dernier, D = 3.6, t0 = T + 1.05, som = q('.somme'), f = (e) => (v) => `${rond(v)}${e.dataset.u ? NB + e.dataset.u : ''}`;
    anime(el, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(1100px at ${x}px ${y}px)` }], 0.8, 0, 'cubic-bezier(.6,0,.2,1)');
    monte(q('.mois12'), 0.4, 14); monte(q('.intro'), 0.5, 18); monte(som, 0.6, 40); monte(q('.note'), 1, 10);
    som.textContent = f(som)(0);
    anime(q('.colline'), [{ transform: 'translate(-50%,60cqh)' }, { transform: 'translate(-50%,0)' }], 0.9, 0.35, 'cubic-bezier(.2,1,.3,1)');
    const bo = q('.bocal'), lui = q('.saute'), tas = q('.pieces'), L = bo.clientWidth, H = bo.clientHeight;
    anime(bo, [{ opacity: 0, transform: 'translate(-50%,-60cqh)' }, { opacity: 1, transform: 'translate(-50%,0)', offset: 0.55 }, { opacity: 1, transform: 'translate(-50%,0) scale(1.07,.92)', offset: 0.7 }, { opacity: 1, transform: 'translate(-50%,0)' }], 0.75, 0.5, 'cubic-bezier(.5,0,.6,1)');
    apres(0.95, () => app.vibre('fort'));
    // Les pièces sortent de la somme et tombent dans le bocal ; si le repas coûte déjà peu, ce sont des assiettes.
    const haut0 = q('.an').offsetTop + som.offsetTop + som.offsetHeight * 0.55 - bo.offsetTop, or = gainEuros() > 0, R = L * 0.093, N = 58, b = [];
    // L'image des pièces n'est écrite qu'une fois, pour toutes.
    if (or) tas.innerHTML = `<style>.pieces i{background:url(${as('pieces')}) 0 0/800% 100%}</style>`;
    for (let i = 0; i < N; i++) {
      const m = document.createElement(or ? 'i' : 'img');
      if (!or) { m.src = as(SERVICE[i % SERVICE.length]); m.alt = ''; }
      tas.append(m);
      const w = R * 2 * (or ? 1.28 : 1);
      m.style.cssText = `width:${w}px;height:${w}px;margin:${-w / 2}px;visibility:hidden`;
      b.push({ m, x: L * (0.32 + 0.36 * ((i * 0.618) % 1)), y: haut0, vx: (i % 2 ? -1 : 1) * 30, vy: -60, a: (i * 67) % 70 - 35, tour: i * 3 % 8, face: [7, 1, 2, 6, 7, 1, 5, 6][i % 8], la: false, t: t0 + 0.05 + (i / N) * (D - 0.65), pose: false });
    }
    const comptes = [som, ...qa('.fait b')], ventre = 0.91, fondB = H * 0.885, coin = L * 0.22;
    let mois = -1, repos = 0, dedans = false;
    // Brocco plonge dedans quand l'année est finie.
    const plonge = t0 - T + D + 0.05;
    lui.style.opacity = 0;
    monte(q('.par'), plonge + 0.45, 24);
    apres(plonge, () => anime(lui, [{ opacity: 1, transform: 'translate(-50%,-75cqh) rotate(-25deg)' }, { opacity: 1, transform: 'translate(-50%,0)' }], 0.45, 0, 'cubic-bezier(.5,0,.9,.6)'));
    apres(plonge + 0.45, () => {
      dedans = true;
      app.vibre('succes');
      for (const o of b) if (o.y < H * 0.55) { o.vy -= 520 + ((o.x * 7) % 200); o.vx += (o.x - L / 2) * 3; }
      anime(bo, [{ transform: 'translate(-50%,0)' }, { transform: 'translate(-50%,0) scale(1.08,.9)', offset: 0.25 }, { transform: 'translate(-50%,0) scale(.97,1.04)', offset: 0.55 }, { transform: 'translate(-50%,0)' }], 0.6, 0, 'ease-out');
      anime(som, [{ transform: 'none' }, { transform: 'scale(1.1)', offset: 0.35 }, { transform: 'none' }], 0.5);
      const r = cadre(bo), t = cadre(tel);
      miettes(r.left - t.left + r.width / 2, r.top - t.top, 36, ['#FFD675', '#fff', '#F7B21E', '#8FCB5B'], 1.5);
    });
    qa('.fait').forEach((e, i) => { monte(e, plonge + 0.6 + i * 0.12, 34); });
    if (q('.etiquette')) { anime(q('.etiquette'), [{ opacity: 0, transform: 'translate(-50%,0) scale(2) rotate(-16deg)' }, { opacity: 1, transform: 'translate(-50%,0) rotate(-3deg)' }], 0.34, plonge + 0.75, 'cubic-bezier(.5,0,.2,1)'); apres(plonge + 1.09, () => app.vibre('doux')); }
    anime(q('.halo'), [{ opacity: 0.35, transform: 'translate(-50%,-50%) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,-50%)' }], D, 1);
    anime(q('.rayons'), [{ opacity: 0 }, { opacity: 1 }], 0.8, plonge + 0.3);
    qa('.bocal em').forEach((e) => (e.style.opacity = 0));
    apres(plonge + 0.9, () => { bouton('Continuer'); monte(cta(), 0, 30); });
    chaque((dt) => {
      const k = clamp((T - t0) / D), n = Math.min(11, Math.floor(k * 12));
      q('.mois12 i').style.transform = `scaleX(${k})`;
      if (n !== mois) { mois = n; const e = q('.mois12 span'); e.textContent = MOIS[n]; anime(e, [{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }], 0.2); }
      if (k < 1 || !repos) comptes.forEach((e) => (e.textContent = f(e)(+e.dataset.v * (REDUIT ? 1 : k))));
      if (k === 1) repos += dt;
      if (k === 1) {
        q('.rayons').style.rotate = `${T * 5}deg`;
        qa('.bocal em').forEach((e, i) => { const v = Math.max(0, Math.sin(T * 2.1 + i * 1.7)) ** 6; e.style.opacity = v; e.style.transform = `translate(-50%,-50%) scale(${v}) rotate(${T * 40}deg)`; });
      }
      q('.bocal > u').style.opacity = k;
      if (dedans) lui.style.translate = `0 ${Math.sin(T * 3.4) * 3}px`;
      if (repos > 5) return;
      const h = Math.min(dt, 0.034) / 4;
      for (let p = 0; p < 4; p++) {
        for (const o of b) {
          if (!o.la) { if (T < o.t) continue; o.la = true; o.m.style.visibility = ''; }
          o.vy += 2600 * h; o.x += o.vx * h; o.y += o.vy * h;
          // Le bocal : un col étroit, un ventre large, un fond arrondi.
          const mi = o.y < H * 0.14 ? 0.16 : 1 - ventre, bas = clamp((o.y - (fondB - coin)) / coin), g = L * mi + R + coin * 0.95 * bas * bas;
          if (o.x < g) { o.x = g; o.vx = Math.abs(o.vx) * 0.25; } else if (o.x > L - g) { o.x = L - g; o.vx = -Math.abs(o.vx) * 0.25; }
          if (o.y > fondB - R) { o.y = fondB - R; if (o.vy > 300 && !o.pose) { o.pose = true; app.vibre('doux'); } o.vy *= -0.18; o.vx *= 0.9; }
        }
        for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
          const A = b[i], B = b[j];
          if (!A.la || !B.la) continue;
          const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, z = R * 1.4 - d;
          if (z <= 0) continue;
          const nx = dx / d, ny = dy / d, v = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
          A.x -= nx * z * 0.45; A.y -= ny * z * 0.45; B.x += nx * z * 0.45; B.y += ny * z * 0.45;
          if (v < 0) { const q_ = v * 0.56; A.vx += nx * q_; A.vy += ny * q_; B.vx -= nx * q_; B.vy -= ny * q_; }
        }
      }
      const frein = Math.exp(-dt * (repos > 1.6 ? 5 : 0.6));
      for (const o of b) if (o.la) { o.vx *= frein; if (repos > 1.6) o.vy *= frein; o.a += o.vx * dt * 0.9;
        // En l'air, la pièce tourne sur elle-même ; posée, elle garde une face.
        if (or) { const f = !o.pose && T - o.t < 0.62 ? Math.floor(o.tour + (T - o.t) * 22) % 8 : o.face; if (f !== o.f) { o.f = f; o.m.style.backgroundPositionX = `${f * 100 / 7}%`; } }
        o.m.style.transform = `translate(${o.x}px,${o.y}px) rotate(${o.a}deg) scale(${clamp((T - o.t) / 0.16)})`; }
    });
  },
};

/* Brocco se présente, un badge à remplir posé sur la tête : le prénom revient ensuite tout au long du parcours.
   Le badge est déjà au-dessus de la place du clavier : quand on écrit, rien ne bouge, sauf le bouton. */
const BONJOUR = `Moi, c’est Brocco.<br>Et toi${NB}?`;
S.brocco = {
  html: () => `${tete(BONJOUR)}<div class="astre"></div><div class="colline loin"></div><div class="colline"></div><div class="tendu"><div class="lui"><i></i><img src="${as('b-content')}" alt=""><img src="${as('b-joie')}" alt=""></div><label class="badge"><span>Je m’appelle</span><input id="nom" maxlength="16" autocomplete="given-name" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Ton prénom"></label></div>`,
  entre() {
    fond(null);
    entete();
    const i = q('#nom'), lui = q('.lui'), badge = q('.badge'), [, un, deux] = lui.children, h = q('h1');
    i.value = rep.nom;
    anime(q('.astre'), [{ opacity: 0, transform: 'translate(-50%,30cqh) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,0)' }], 1.1, 0.1);
    qa('.colline').forEach((c, n) => anime(c, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 0.8, 0.05 + n * 0.12));
    // Brocco surgit, puis le badge lui tombe sur la tête.
    const debout = { transform: 'translate(-50%,0)' }, tasse = { transform: 'translate(-50%,0) scale(1.06,.91)' };
    anime(lui, [{ transform: 'translate(-50%,120%)' }, debout], 0.6, 0.25, 'cubic-bezier(.2,1.1,.35,1)');
    anime(badge, [{ opacity: 0, transform: 'translateY(-45cqh) rotate(9deg)' }, { opacity: 1, transform: 'translateY(-30cqh) rotate(7deg)', offset: 0.3 }, { opacity: 1, transform: 'translateY(8px) rotate(-3deg)', offset: 0.78 }, { opacity: 1, transform: 'rotate(-2deg)' }], 0.6, 0.6, 'cubic-bezier(.5,0,.6,1)');
    apres(1.05, () => { app.vibre('doux'); anime(lui, [debout, tasse, { transform: 'translate(-50%,0) scale(.98,1.03)', offset: 0.7 }, debout], 0.45, 0, 'ease-out'); });
    let salue = '', prochain = 0;
    /** Le titre répond à la personne, une fois qu'elle a fini d'écrire. */
    const repond = (n, r) => {
      salue = n;
      h.style.fontSize = n ? `min(10.6cqw,5.2cqh,${170 / (n.length + 2)}cqw)` : '';
      h.innerHTML = n ? `Enchanté,<br>${n.replace(/ /g, NB)}${NB}!` : BONJOUR;
      titre(h, r, 0.06);
    };
    const dit = () => {
      rep.nom = propre(i.value);
      bouton(rep.nom ? 'Continuer' : 'Passer');
      i.style.fontSize = `min(42px,10.4cqw,${130 / Math.max(1, i.value.length)}cqw)`;
      un.style.opacity = rep.nom ? 0 : 1; deux.style.opacity = rep.nom ? 1 : 0;
      prochain = rep.nom === salue ? 0 : T + (rep.nom ? 0.7 : 0.15);
    };
    dit();
    if (rep.nom) { prochain = 0; repond(rep.nom, 0.15); }
    i.oninput = () => {
      dit();
      anime(deux, [{ transform: 'none' }, { transform: 'translateY(-5%) scale(.97,1.04)', offset: 0.4 }, { transform: 'none' }], 0.32);
    };
    const page = el;
    page.onpointerdown = (e) => { if (!e.target.closest('.badge')) i.blur(); };
    i.onblur = () => { i.value = rep.nom; remonte(); };
    i.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); this.ok(); } };
    chaque(() => {
      if (prochain && T > prochain) {
        prochain = 0;
        repond(rep.nom, 0);
        if (rep.nom) {
          app.vibre('succes');
          anime(lui, [debout, tasse, debout], 0.5, 0, 'ease-out');
          const r = cadre(badge), t = cadre(tel);
          miettes(r.left - t.left + r.width / 2, r.top - t.top + r.height * 0.5, 22, ['#FFD675', '#8FCB5B', '#E8604A', '#fff'], 1.2);
        }
      }
    });
  },
  // Le clavier se range avant de passer à la suite.
  ok() { q('#nom').blur(); suivant(); },
};
/** iOS décale parfois la page pour montrer le champ : on la remet en place, seulement si elle a bougé. */
const remonte = () => { if (scrollY || scrollX) scrollTo(0, 0); };
/** Hauteur du clavier : le bouton se pose au-dessus. Sur Android, la page a parfois déjà rétréci d'autant. */
let hauteur = 0;
export function clavier(h) {
  if (!h || !hauteur) hauteur = Math.max(hauteur, innerHeight);
  if (tel) tel.style.setProperty('--clavier', `${Math.max(0, Math.round(h - (hauteur - innerHeight)))}px`);
  remonte();
}

/* Le prix d'un repas : une réglette, et autant de vraies assiettes que ce prix en paie chez nous. */
const SERVICE = ['arc-en-ciel', 'veloute-tomate', 'tahini', 'mexicain', 'bowl-quinoa-avocat', 'patate-douce', 'pois-chiches-avocat'];
const MINI = 2, MAXI = 15, PX = 26;
S.repas = {
  html: () => `${tete(`Un dîner te coûte<br>combien${NB}?`)}<div class="nappe"></div><div class="col"><div class="combien"><strong id="b1"></strong><span>par personne, en moyenne</span></div><div class="cadran"><input id="cur" type="range" min="${MINI}" max="${MAXI}" step="0.5" aria-label="Prix d’un dîner par personne"><div class="graduations">${Array.from({ length: (MAXI - MINI) * 2 + 1 }, (_, i) => `<i class="${i % 2 ? '' : 'g'}" style="left:${i * PX / 2}px"></i>`).join('')}</div><u></u></div><div class="font" aria-live="polite"><strong></strong><span></span></div><div class="service">${Array.from({ length: 12 }, (_, i) => `<img src="${as(SERVICE[i % SERVICE.length])}" alt="">`).join('')}</div><p class="note">Un dîner chez nous${NB}: <b>${eur(parDiner())}</b> en moyenne</p></div>`,
  entre() {
    fond(null);
    entete();
    const c = q('#cur'), cad = q('.cadran'), gr = q('.graduations'), sv = q('.service'), im = qa('.service img'), cout = parDiner(), et = im.map(() => ({ x: 0, y: 60, s: 0, vx: 0, vy: 0, vs: 0 }));
    let but = rep.budget, vu = MINI, n = -1, prise = null, elan = 0, debut = T + 0.7;
    const dit = (d) => {
      const k = Math.min(12, Math.max(1, Math.floor(rep.budget / cout)));
      q('#b1').textContent = eur(rep.budget);
      if (k === n) return;
      n = k;
      q('.font strong').textContent = `${n} dîner${n > 1 ? 's' : ''}`;
      q('.font span').textContent = n > 1 ? 'chez nous, pour le même prix' : 'chez nous aussi. Tu gères déjà !'.replace(' !', NB + '!');
      if (!d) { app.vibre('doux'); anime(q('.font strong'), [{ transform: 'scale(1.16)' }, { transform: 'none' }], 0.45, 0, RESSORT); }
    };
    const pose = (v) => { v = clamp(Math.round(v * 2) / 2, MINI, MAXI); if (v !== rep.budget) { rep.budget = v; c.value = v; dit(); } };
    c.value = rep.budget;
    dit(true);
    c.oninput = () => { but = +c.value; pose(but); };
    cad.onpointerdown = (e) => { prise = { x: doigtX(e), v: vu, d: doigtX(e), t: performance.now() }; elan = 0; cad.setPointerCapture(e.pointerId); };
    cad.onpointermove = (e) => { if (!prise) return; const t = performance.now(); elan = lerp(elan, (prise.d - doigtX(e)) / Math.max(1, t - prise.t), 0.5); prise.d = doigtX(e); prise.t = t; but = clamp(prise.v + (prise.x - doigtX(e)) / PX, MINI - 0.4, MAXI + 0.4); pose(but); };
    cad.onpointerup = cad.onpointercancel = (e) => {
      if (!prise) return;
      const r = cadre(cad), tape = Math.abs(doigtX(e) - prise.x) < 5;
      but = tape ? prise.v + (doigtX(e) - r.left - r.width / 2) / PX : but + (performance.now() - prise.t < 80 ? elan * 110 / PX : 0);
      prise = null;
      pose(but);
      but = rep.budget;
    };
    monte(q('.combien'), 0.35); monte(cad, 0.45); monte(q('.font'), 0.6); monte(q('.note'), 1);
    anime(q('.nappe'), [{ transform: 'translate(-50%,60%)' }, { transform: 'translate(-50%,0)' }], 0.9, 0.15);
    chaque((dt) => {
      const h = Math.min(dt, 0.03);
      if (T > debut - 0.35) vu = lerp(vu, but, 1 - Math.exp(-dt * (prise ? 40 : 9)));
      gr.style.transform = `translateX(${-(vu - MINI) * PX}px)`;
      // Rangées : la disposition qui donne les plus grandes assiettes.
      const L = sv.clientWidth, H = sv.clientHeight, m = T > debut ? n : 0;
      let R = 1, D = 0;
      for (let r = 1; r < 4; r++) { const d = Math.min(L / Math.ceil(Math.max(1, m) / r), H / (1 + (r - 1) * 0.86)); if (d > D + 4) { D = d; R = r; } }
      D = Math.min(D, 230);
      let j = 0;
      const place = [];
      for (let r = 0; r < R; r++) { const k = Math.floor(m / R) + (r >= R - (m % R) ? 1 : 0); for (let i = 0; i < k; i++) place[j++] = [(i - (k - 1) / 2) * D, (r - (R - 1) / 2) * D * 0.86]; }
      im.forEach((e, i) => {
        const s = et[i], p = place[i], [bx, by, k] = p ? [p[0], p[1], D * 0.96 / 200] : [s.x, s.y, 0];
        s.vx += ((bx - s.x) * 120 - s.vx * 17) * h; s.x += s.vx * h;
        s.vy += ((by - s.y) * 120 - s.vy * 17) * h; s.y += s.vy * h;
        s.vs += ((k - s.s) * 170 - s.vs * 16) * h; s.s += s.vs * h;
        if (p && s.s < 0.02) { s.x = bx; s.y = by; }
        e.style.transform = `translate(${s.x}px,${s.y}px) scale(${Math.max(0, s.s)}) rotate(${T * (i % 2 ? 6 : -6) + i * 50}deg)`;
      });
    });
  },
};

/** Une vraie date, pour savoir exactement quand on paie. */
const dansJours = (n) => new Date(Date.now() + n * 864e5);
const jourDe = (n) => dansJours(n).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(' 1 ', ' 1er ').replace(/^./, (c) => c.toUpperCase());
const jourCourt = (n) => dansJours(n).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ').replace(/ /g, NB);

/* L'essai : la frise des 7 jours, et le vrai rappel qui tombe quand on l'active. */
S.essayer = {
  html: () => `<div class="ciel"></div><div class="col"><div class="eventail">${rep.menu.map((p) => `<img src="${ph(p.id)}" alt="">`).join('')}</div><h1>«${NB}On mange quoi${NB}?${NB}»<br>C’est réglé.</h1><p class="sous">Essaie tout pendant 7 jours, gratuitement.</p>${dates()}</div><div class="notif" aria-hidden="true"><img src="${as('happy')}" alt=""><div><b>Vegato<i>dans 5 jours</i></b>Ton essai finit dans 2 jours. Tu continues, ou tu arrêtes${NB}?</div></div>`,
  entre() {
    fond(null);
    titre(q('h1'), 0.6);
    anime(q('.ciel'), [{ transform: 'translate(-50%,-100%)' }, { transform: 'translate(-50%,0)' }], 0.8, 0.05);
    qa('.eventail img').forEach((x, i) => anime(x, [{ opacity: 0, transform: 'translate(-50%,120%) scale(.7)' }, { opacity: 1, transform: `translate(calc(-50% + ${(i - 2) * 54}%),${Math.abs(i - 2) ** 1.6 * 5}%) rotate(${(i - 2) * 8}deg)` }], 0.95, 0.3 + Math.abs(i - 2) * 0.09, 'cubic-bezier(.2,1.25,.4,1)'));
    monte(q('.dates'), 0.5, 60);
    monte(q('.sous'), 0.8, 16);
    qa('.dates em')[0].textContent = `Ta semaine et les ${app.recettes} recettes s’ouvrent.`;
    qa('.dates em')[2].textContent = 'Ton abonnement commence. Si tu annules avant, tu ne paies rien.';
    [5, 7].forEach((n, k) => (qa('.dates span b')[k + 1].textContent = jourDe(n)));
    frise(0.85);
    bouton('Choisir mon prix', { lien: 'Continuer gratuitement' });
  },
  previent(oui) {
    const n = q('.notif');
    n.getAnimations().forEach((a) => a.cancel());
    if (!oui) return;
    app.vibre('succes');
    anime(n, [{ opacity: 1, transform: 'translateY(-160%)' }, { opacity: 1, transform: 'none', offset: 0.16, easing: 'linear' }, { opacity: 1, transform: 'none', offset: 0.9, easing: 'cubic-bezier(.5,0,.9,.4)' }, { opacity: 1, transform: 'translateY(-160%)' }], 3.6);
  },
};

/** Le store n'offre l'essai qu'une fois par personne : ensuite, on ne le promet plus. */
const sansEssai = () => app.essai === false;

/* Le prix au choix : trois marches, et Brocco saute sur celle qu'on choisit. */
const MARCHES = [0.4, 0.5, 0.6];
const MOTS = ['Petite équipe, chaque abonnement compte.', 'On est une petite équipe, ça nous aide énormément.', 'Un vrai coup de pouce pour notre petite équipe.'];
S.choisir = {
  html: () => `<button class="ferme" aria-label="Continuer gratuitement">✕</button><div class="etage"><h1>Choisis ton prix.</h1><ul class="gagne">${[['courses', 'Ta semaine<br>prête'], ['arc-en-ciel', `${app.recettes} recettes<br>à cuisiner`], ['cuisine', 'Mélanges<br>illimités']].map(([o, l]) => `<li><img src="${as(o)}" alt=""><span>${l}</span></li>`).join('')}</ul><div class="bulle" aria-live="polite"><b></b><span></span><u></u></div><div class="scene" role="radiogroup" aria-label="Ton prix par an">${app.prix.map((p, i) => `<button role="radio" data-p="${i}" style="height:${MARCHES[i] * 100}%"><span>${eur(p)}</span></button>`).join('')} <div class="tapis" aria-hidden="true">${'<i><b></b><span></span></i>'.repeat(5)}</div><div class="lui"><img src="${as('b-content')}" alt=""><img src="${as('b-joie')}" alt=""></div></div><div class="caisse"><div class="prixgrand"><strong id="eu"></strong><span><b></b><small></small></span></div><p class="renta"></p><div class="seg"><i></i><button data-m="0">Par an<em></em></button><button data-m="1">Par mois</button></div><p class="puis"><b></b><span></span></p></div></div><p class="loi"><button data-loi="conditions">Conditions</button><button data-loi="confidentialite">Confidentialité</button><button data-loi="restaurer">Restaurer</button></p>`,
  entre() {
    fond(null);
    titre(q('h1'), 0.1);
    qa('.gagne li').forEach((e, i) => surgit(e, 0.25 + i * 0.1));
    anime(q('.caisse'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], 0.7);
    bouton(sansEssai() ? 'M’abonner' : 'Commencer mes 7 jours gratuits');
    // Ce qu'une personne garde à chaque dîner, d'après ses réponses.
    const garde = rep.budget ? rep.budget - parDiner() : 0;
    const m = qa('.scene button'), sc = q('.scene'), lui = q('.lui'), [un, deux] = lui.children, s = { x: 0.5, y: 0, saut: 1, e: 0, ve: 0 };
    let de = { x: 0.5, y: 0 }, vers = de, joie = false;
    const cible = () => (rep.mois ? { x: 0.5, y: 0.44 } : { x: (rep.prix + 0.5) / 3, y: MARCHES[rep.prix] });
    const dit = (d) => {
      const p = rep.mois ? app.mensuel : app.prix[rep.prix];
      m.forEach((b, i) => { b.setAttribute('aria-checked', !rep.mois && i === rep.prix); b.tabIndex = i === rep.prix ? 0 : -1; b.inert = rep.mois; });
      q('.seg em').textContent = `−${Math.round((1 - app.prix[rep.prix] / (app.mensuel * 12)) * 100)}${NB}%`;
      el.classList.toggle('mois', rep.mois);
      el.dataset.k = rep.mois ? 'm' : rep.prix;
      q('.seg i').style.transform = `translateX(${rep.mois ? 100 : 0}%)`;
      qa('.seg button').forEach((b, i) => b.setAttribute('aria-selected', i === +rep.mois));
      const combien = garde > 0.3 ? Math.ceil(p / garde) : 99, par = rep.mois ? 'par mois' : 'par an';
      q('#eu').textContent = eur(p);
      q('.prixgrand b').textContent = par;
      q('.prixgrand small').textContent = rep.mois ? 'sans engagement' : `soit ${eur(p / 12)} par mois`;
      q('.renta').textContent = combien < 61 ? `Rentabilisé en ${combien} dîner${combien > 1 ? 's' : ''}${rep.mois ? ' par mois' : ', selon tes réponses'}` : 'Tout Premium est inclus';
      q('.puis b').textContent = sansEssai() ? `${eur(p)} aujourd’hui` : `0${NB}€ aujourd’hui, puis ${eur(p)} le ${jourCourt(7)}`;
      q('.puis span').textContent = `Renouvelé chaque ${rep.mois ? 'mois' : 'année'}. Tu arrêtes quand tu veux.`;
      q('.bulle span').textContent = rep.mois ? 'Chaque mois nous aide à cuisiner la suite.' : MOTS[rep.prix];
      const nom = rep.nom ? `${NB}${rep.nom}` : '';
      q('.bulle b').textContent = [`Merci${nom}${NB}!`, `Oh, merci${nom}${NB}!`, `Waouh, merci${nom}${NB}!`][rep.mois ? 0 : rep.prix];
      if (d) return;
      app.vibre('doux');
      anime(q('#eu'), [{ transform: 'translateY(30%) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], 0.4, 0, RESSORT);
      anime(q('.renta'), [{ transform: 'scale(.94)' }, { transform: 'none' }], 0.4, 0.05, RESSORT);
      anime(q('.bulle'), [{ transform: 'scale(.95)' }, { transform: 'none' }], 0.4, 0, RESSORT);
      de = { x: s.x, y: s.y }; vers = cible(); s.saut = 0;
      pasM = 0; offM = 0; suiteM = T + 1.5;
    };
    let pasM = 0, offM = 0, suiteM = 0;
    const tuiles = qa('.tapis i'), M0 = new Date().getMonth();
    const prend = (i) => { if (rep.mois || i === rep.prix) return; rep.prix = i; dit(); };
    dit(true);
    vers = cible(); de = { x: vers.x, y: 1.3 }; s.saut = -0.9;
    m.forEach((b, i) => {
      anime(b, [{ transform: 'scaleY(0)' }, { transform: 'none' }], 0.7, 0.2 + i * 0.1, 'cubic-bezier(.2,1.3,.4,1)');
      b.onclick = () => prend(i);
      b.onkeydown = (e) => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!k) return; e.preventDefault(); prend(clamp(rep.prix + k, 0, 2)); m[rep.prix].focus(); };
    });
    surgit(q('.bulle'), 1.15); [q('.prixgrand'), q('.renta'), q('.seg'), q('.puis')].forEach((e, i) => monte(e, 0.35 + i * 0.08, 22));
    // On peut aussi glisser d'une marche à l'autre.
    let tient = false;
    const sous = (e) => { const r = cadre(sc); prend(clamp(Math.floor((doigtX(e) - r.left) / r.width * 3), 0, 2)); };
    sc.onpointerdown = (e) => { tient = true; sc.setPointerCapture(e.pointerId); sous(e); };
    sc.onpointermove = (e) => tient && sous(e);
    sc.onpointerup = sc.onpointercancel = () => (tient = false);
    qa('.seg button').forEach((b, i) => (b.onclick = () => { if (rep.mois !== !!i) { rep.mois = !!i; dit(); } }));
    qa('[data-loi]').forEach((b) => (b.onclick = () => app.loi(b.dataset.loi)));
    q('.ferme').onclick = () => { rep.paye = false; termine(); };
    chaque((dt) => {
      const h = Math.min(dt, 0.03), avant = s.saut, L = sc.clientWidth, H = sc.clientHeight;
      // Au mois, les mois défilent sous Brocco, qui saute de l'un à l'autre.
      if (rep.mois) {
        if (T > suiteM && !REDUIT) { suiteM = T + 1.35; pasM++; de = vers = cible(); s.saut = 0; }
        offM = lerp(offM, pasM, 1 - Math.exp(-dt * 9));
        tuiles.forEach((e, j) => {
          const n = j + 5 * Math.ceil((offM - 1.05 - j) / 5);
          e.style.transform = `translateX(${(n - offM + 1) * L / 3}px)`;
          e.style.visibility = n < 0 ? 'hidden' : '';
          e.classList.toggle('ici', n === pasM);
          if (e._n !== n) { e._n = n; const paye = n || sansEssai(); e.firstChild.textContent = paye ? MOIS[(M0 + n - (sansEssai() ? 0 : 1)) % 12] : '7 jours'; e.lastChild.textContent = paye ? eur(app.mensuel) : `0${NB}€`; }
        });
      }
      s.saut = Math.min(1, s.saut + dt / (REDUIT ? 0.01 : 0.46));
      const k = clamp(s.saut), chute = de.y > 1;
      s.x = lerp(de.x, vers.x, k);
      s.y = chute ? lerp(de.y, vers.y, k * k) : lerp(de.y, vers.y, k) + Math.sin(k * Math.PI) * (rep.mois ? 0.11 : 0.2);
      if (avant < 1 && s.saut === 1) {
        s.ve = -3.4;
        app.vibre(rep.prix === 2 && !rep.mois ? 'succes' : 'doux');
        const r = cadre(lui), t = cadre(tel);
        if (rep.prix === 2 && !rep.mois) miettes(r.left - t.left + r.width / 2, r.top - t.top + r.height * 0.4, 26, ['#F6B93B', '#8FCB5B', '#E8604A', '#fff'], 1.1);
      }
      s.ve += (-s.e * 300 - s.ve * 13) * h; s.e += s.ve * h;
      joie = k < 1 || (rep.prix === 2 && !rep.mois);
      un.style.opacity = joie ? 0 : 1; deux.style.opacity = joie ? 1 : 0;
      const souffle = Math.sin(T * 2.6) * 0.012, saute = joie && k === 1 ? Math.abs(Math.sin(T * 4.2)) * 0.05 : 0;
      lui.style.transform = `translate(${s.x * L}px,${-(s.y + saute) * H}px) translateX(-50%) scale(${1 - s.e - souffle},${1 + s.e + souffle})`;
      q('.bulle u').style.transform = `translateX(${s.x * L - 16}px) rotate(45deg)`;
    });
  },
  async ok() {
    cta().disabled = true;
    const paye = await app.acheter(rep.mois ? app.mensuel : app.prix[rep.prix], rep.mois ? 'mois' : 'an').catch(() => false);
    cta().disabled = false;
    rep.paye = paye;
    if (paye) { app.vibre('succes'); verrou = -1; termine(); }
  },
};

const reponses = () => ({ nom: rep.nom, table: rep.table, minutes: rep.minutes, evite: rep.regime, budget: rep.budget, aime: rep.aime, menu: rep.menu.map((p) => p.id) });
/** Après le paywall : la fin du premier lancement, ou le retour dans l'app. */
const termine = () => { if (app.depart === 'paywall') void app.fermer(); else va('fin'); };

export async function demarre(hote, options) {
  // Une recette sans photo embarquée n'est pas montrée.
  app = { ...options, plats: options.plats.filter((p) => photos[p.id]) };
  const paywall = app.depart === 'paywall', su = app.reponses;
  ordre = paywall ? ['essayer', 'choisir'] : ['ouvre', 'brocco', 'profil', 'reglages', 'regime', 'scanner', 'repas', 'compare', 'swipe', 'tri', 'cartes', 'annee', ...(app.premium ? [] : ['essayer', 'choisir']), 'fin'];
  rep = { nom: su.nom, aime: su.aime, envies: [], non: [], profil: '', table: su.table, regime: su.evite, sans: false, minutes: su.minutes, budget: su.budget ?? (paywall ? 0 : BUDGET), menu: [], prix: Math.max(0, app.prix.indexOf(app.prixConseille)), mois: false, rappel: false, paye: false };
  if (paywall) rep.menu = semaine();
  // L'essai a-t-il déjà servi ? Alors son écran saute, et le prix ne le promet plus.
  const essai = app.essaiOffert().catch(() => false).then((offert) => { app.essai = offert; if (!offert) ordre = ordre.filter((id) => id !== 'essayer'); });
  if (paywall) await essai;
  oublie(); verrou = -1; el = null;
  await polices();
  hote.innerHTML = `<div id="onb"><div id="fond"></div><div id="voile"></div><div id="pages"></div><header id="haut"><button aria-label="Retour">‹</button><u><i></i></u></header><footer><button id="cta"><span></span></button><button id="lien"></button></footer></div>`;
  tel = hote.firstChild;
  tel.style.setProperty('--haut', `${app.marges.haut}px`);
  tel.style.setProperty('--bas', `${app.marges.bas}px`);
  tel.addEventListener('pointerdown', (e) => { const r = cadre(tel); dernier = [doigtX(e) - r.left, doigtY(e) - r.top]; }, true);
  cta().onclick = () => { app.vibre('doux'); (actuel.ok || suivant)(); };
  tel.querySelector('#lien').onclick = () => { if (actuel.id === 'fin') void app.fin(null, reponses()); else { rep.paye = false; termine(); } };
  tel.querySelector('#haut button').onclick = () => { let i = ordre.indexOf(actuel.id) - 1; if (ordre[i] === 'tri') i--; if (i < 0) void app.fermer(); else va(ordre[i], true); };
  va(ordre[0]);
  tourne();
  void app.pret();
}
