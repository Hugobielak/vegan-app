import ressources from './ressources.json';

/** Une seule horloge pour tout l'accueil : rien ne dépend de setTimeout, on peut donc filmer image par image. */
export let T = 0;
let dus = [], boucles = [];
export const apres = (s, fn) => dus.push({ t: T + s, fn });
export const chaque = (fn) => boucles.push(fn);
export const oublie = () => { dus = []; boucles = []; };
export function pas(dt) {
  T += dt;
  const d = dus.filter((x) => x.t <= T);
  dus = dus.filter((x) => x.t > T);
  d.forEach((x) => x.fn());
  boucles.slice().forEach((f) => f(dt));
}
export const REDUIT = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const SORT = 'cubic-bezier(.16,1,.3,1)', RESSORT = 'cubic-bezier(.3,1.55,.5,1)';
export const anime = (e, k, d = 0.6, r = 0, c = SORT) => e.animate(k, { duration: REDUIT ? 1 : d * 1000, delay: REDUIT ? 0 : r * 1000, easing: c, fill: 'both' });
export const monte = (e, r = 0, y = 26, d = 0.7) => e && anime(e, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], d, r);
export const surgit = (e, r = 0, d = 0.55) => e && anime(e, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], d, r, RESSORT);
/** Les mots montent un par un, chacun derrière son propre masque. */
export function titre(e, r = 0, pas_ = 0.07) {
  if (!e) return;
  const t = e.innerHTML.split(/<br>/);
  let n = 0;
  e.setAttribute('aria-label', e.textContent);
  e.innerHTML = t.map((l) => l.trim().split(' ').map((m) => `<span class="mot" aria-hidden="true"><i>${m}</i></span>`).join(' ')).join('<br>');
  e.querySelectorAll('i').forEach((i) => anime(i, [{ transform: 'translateY(110%) rotate(5deg)' }, { transform: 'none' }], 0.75, r + pas_ * n++));
}
/** Un nombre qui défile jusqu'à sa valeur. */
export function compte(e, a, b, d = 0.9, f = (x) => Math.round(x).toLocaleString('fr-FR')) {
  const t0 = T, jeton = (e._c = {});
  e.textContent = f(REDUIT ? b : a);
  if (REDUIT || a === b) return void (e.textContent = f(b));
  chaque(() => {
    if (e._c !== jeton) return;
    const k = clamp((T - t0) / d);
    e.textContent = f(lerp(a, b, 1 - (1 - k) ** 3));
    if (k >= 1) e._c = null;
  });
}

/** Les polices sont embarquées : la page n'a besoin d'aucun fichier ni du réseau. */
export const polices = () => Promise.all(Object.entries(ressources.polices).map(async ([weight, b64]) => {
  const f = new FontFace('Nun', `url(data:font/ttf;base64,${b64})`, { weight });
  document.fonts.add(await f.load());
}));
let tour = 0;
/** Lance l'horloge. Un second départ remplace le premier. */
export function tourne() {
  const moi = ++tour;
  let avant = performance.now();
  const image = (n) => {
    if (moi !== tour) return;
    pas(clamp((n - avant) / 1000, 0, 0.05));
    avant = n;
    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
}
