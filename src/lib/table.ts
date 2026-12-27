import { PLATES } from '@/data/assiettes';
import { CATALOGUE } from '@/data/catalogue';
import { getTastes, isDinner, suits } from './gouts';
import { dayRank, type Recipe } from './recipes';

/** Assez de plats pour avoir envie de tourner, assez peu pour revenir au premier. */
const SEATS = 7;
/** Au plus deux soupes : sinon la table se ressemble. */
const SOUPS = 2;
/** En dessous, la table paraît vide : on accepte alors des plats un peu plus longs que le temps voulu. */
const FEW = 5;

const isSoup = (r: Recipe) => r.tags.includes('soupe');
export const clothOf = (r: Recipe) => PLATES[r.id]?.cloth ?? 'foret';

/** Un plat a sa place sur la table s'il a une belle assiette vue du dessus. Les autres se montrent en photo, plus bas. */
export const hasPlate = (r: Recipe) => !!PLATES[r.id];

/**
 * Les plats posés sur la table de l'accueil aujourd'hui. `lead` (en train de cuire, ou prévu ce soir) est servi en premier s'il a son assiette.
 * Seules les assiettes détourées y sont : une photo prise de côté ferait tache dans un rond. La table a donc parfois moins de sept plats.
 * Le régime est toujours respecté. Le temps voulu aussi, sauf s'il laisse la table presque vide : les plats les plus courts complètent.
 * En version gratuite, seules les recettes ouvertes y sont : aucune assiette n'est une porte fermée.
 * L'ordre ne change pas dans la journée, même quand une recette est gardée.
 */
export function tableOfTheDay(date: Date, planned: Recipe | undefined, opens: (r: Recipe) => boolean): Recipe[] {
  const lead = planned && hasPlate(planned) ? planned : undefined;
  const rank = dayRank(date);
  const plated = CATALOGUE.filter((r) => r.id !== planned?.id && hasPlate(r) && opens(r) && suits(r, { ...getTastes(), minutes: null }));
  const quick = plated.filter((r) => suits(r));
  const longer = plated.filter((r) => !quick.includes(r)).sort((a, b) => (a.minutes ?? 0) - (b.minutes ?? 0));
  // Les plats complets passent avant ce qui se partage à l'apéritif.
  const order = (r: Recipe) => Number(!isDinner(r) && !r.tags.includes('salade'));
  const pool = [...quick.sort((a, b) => order(a) - order(b) || rank(a) - rank(b)), ...longer.slice(0, Math.max(0, FEW - quick.length))];
  const table = lead ? [lead] : [];
  const soups = SOUPS - table.filter(isSoup).length;
  // Deux soupes sont gardées d'office : les plats seuls rempliraient la table.
  const chosen = [...pool.filter(isSoup).slice(0, soups), ...pool.filter((r) => !isSoup(r))].slice(0, SEATS - table.length);
  const rest = chosen.sort((a, b) => rank(a) - rank(b));
  while (rest.length) {
    const last = table.at(-1);
    // Deux voisins n'ont ni la même nappe, ni deux soupes de suite, tant que c'est possible.
    const next = rest.findIndex((r) => !last || (clothOf(r) !== clothOf(last) && !(isSoup(r) && isSoup(last))));
    const [r] = rest.splice(Math.max(0, next), 1);
    table.push(r);
  }
  return table;
}
