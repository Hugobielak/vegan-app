import { PLATES } from '@/data/assiettes';
import { CATALOGUE } from '@/data/catalogue';
import { isDinner, suits } from './gouts';
import { dayRank, type Recipe } from './recipes';

/** Assez de plats pour avoir envie de tourner, assez peu pour revenir au premier. */
const SEATS = 7;
/** Au plus deux soupes : sinon la table se ressemble. */
const SOUPS = 2;

const isSoup = (r: Recipe) => r.tags.includes('soupe');
export const clothOf = (r: Recipe) => PLATES[r.id]?.cloth ?? 'foret';

/**
 * Les plats posés sur la table de l'accueil aujourd'hui. `lead` (en train de cuire, ou prévu ce soir) est servi en premier.
 * Les assiettes détourées passent devant ; si les goûts en écartent trop, d'autres dîners du catalogue complètent.
 * En version gratuite, seules les recettes ouvertes y sont : aucune assiette n'est une porte fermée.
 * L'ordre ne change pas dans la journée, même quand une recette est gardée.
 */
export function tableOfTheDay(date: Date, lead: Recipe | undefined, opens: (r: Recipe) => boolean): Recipe[] {
  const rank = dayRank(date);
  const order = (r: Recipe) => Number(!PLATES[r.id]) * 4 + Number(!r.tags.includes('plat')) * 2 + Number(!isDinner(r));
  const pool = CATALOGUE.filter((r) => r.id !== lead?.id && opens(r) && suits(r) && (PLATES[r.id] || isDinner(r))).sort((a, b) => order(a) - order(b) || rank(a) - rank(b));
  const table = lead ? [lead] : [];
  const soups = SOUPS - table.filter(isSoup).length;
  // Deux soupes sont gardées d'office : les plats seuls rempliraient la table.
  const chosen = [...pool.filter((r) => isSoup(r) && PLATES[r.id]).slice(0, soups), ...pool.filter((r) => !isSoup(r))].slice(0, SEATS - table.length);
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
