/**
 * Met les bannières dans la fiche App Store Connect (bibliothèque d'images, puis emplacements de la version en préparation).
 *
 *   node banniere-envoi.js <dossier eas-cli> <projet> <en-tête.png> <recherche.png> [--envoyer [groupes]]
 *
 * Sans --envoyer : lecture seule, avec les groupes d'appareils possibles. `eas metadata` ne gère pas ces images : on reprend sa connexion (clé gardée par Expo),
 * sans jamais l'écrire ni l'afficher. Rien n'est soumis à la validation d'Apple.
 */
const fs = require('fs');
const path = require('path');

const API = 'https://api.appstoreconnect.apple.com';
const [cli, projet, entete, recherche, mode, ...choix] = process.argv.slice(2).map((a, i) => (i < 4 ? path.resolve(a) : a));
const IMAGES = [['PRODUCT_PAGE_HEADER_ASSET', entete, 3840, 1646], ['APP_STORE_SEARCH_RESULTS_ASSET', recherche, 3840, 2560]];
const LANGUE = 'fr-FR';
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const lien = (type, id) => ({ data: { type, id } });

/** PNG : largeur et hauteur dans l'en-tête, type de couleur 4 ou 6 = transparence, refusée par Apple. */
function verifier([, fichier, l, h]) {
  const b = fs.readFileSync(fichier);
  if (b.toString('latin1', 1, 4) !== 'PNG' || b.readUInt32BE(16) !== l || b.readUInt32BE(20) !== h || [4, 6].includes(b[25])) throw new Error(`Image refusée : ${fichier}`);
  return b;
}

/** Les appels à Apple. `jeton` rend un jeton valable, demandé à chaque appel. */
function client(jeton) {
  return async (method, url, data) => {
    const r = await fetch(API + url, { method, headers: { authorization: `Bearer ${await jeton()}`, 'content-type': 'application/json' }, body: data && JSON.stringify({ data }) });
    const texte = await r.text();
    if (!r.ok) throw new Error(`${method} ${url} : ${r.status} ${texte.slice(0, 1500)}`);
    return texte ? JSON.parse(texte) : null;
  };
}

async function envoyer(api, idApp, vrai) {
  const octets = IMAGES.map(verifier);
  const versions = (await api('GET', `/v1/apps/${idApp}/appStoreVersions?filter[platform]=IOS&limit=10`)).data;
  const version = versions.find((v) => (v.attributes.appVersionState ?? v.attributes.appStoreState) === 'PREPARE_FOR_SUBMISSION');
  if (!version) throw new Error(`Aucune version en préparation : ${versions.map((v) => `${v.attributes.versionString} ${v.attributes.appVersionState}`)}`);
  const langue = (await api('GET', `/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === LANGUE);
  if (!langue) throw new Error(`Langue ${LANGUE} absente`);
  const biblio = (await api('GET', `/v1/apps/${idApp}/assetLibrary`)).data;
  const lire = async () => (await api('GET', `/v1/appStoreVersionLocalizations/${langue.id}/placements?limit=200`)).data;
  const avant = await lire();
  // Emplacements permis (iPhone, iPad…) : Apple demande de les lire, pas de les écrire en dur.
  const ref = (await api('GET', '/v1/appAssetLibraryRefData')).data[0].attributes;
  const types = IMAGES.map(([type]) => ref.placementTypes.find((t) => Object.values(t).includes(type)));
  const noms = JSON.stringify(types.map((t) => t?.specMappings));
  console.log('Référence :', JSON.stringify({ types, groupes: ref.placementProfileGroups.filter((g) => Object.values(g).some((v) => typeof v === 'string' && noms.includes(`"${v}"`))), formats: ref.imageSpecs.filter((f) => noms.includes(f.specId)) }));
  console.log('Version', version.attributes.versionString, '| emplacements actuels :', JSON.stringify(avant.map((p) => p.attributes)));
  if (!vrai) return;
  // On ne remplace rien : si Hugo a déjà mis une image, elle reste.
  const pris = avant.filter((p) => IMAGES.some(([type]) => type === p.attributes.placementType));
  if (pris.length) throw new Error('Un emplacement est déjà rempli : rien n’a été envoyé.');

  for (const [i, [type, fichier]] of IMAGES.entries()) {
    const image = (await api('POST', '/v1/appAssetLibraryImages', {
      type: 'appAssetLibraryImages', attributes: { category: 'CREATIVE_ASSETS', fileName: path.basename(fichier), fileSize: octets[i].length },
      relationships: { assetLibrary: lien(biblio.type, biblio.id) },
    })).data;
    console.log(type, 'image', image.id);
    for (const o of image.attributes.uploadOperations) {
      // Adresse signée par Apple : seulement les en-têtes demandés, sans jeton.
      const r = await fetch(o.url, { method: o.method, headers: Object.fromEntries((o.requestHeaders ?? []).map((h) => [h.name, h.value])), body: octets[i].subarray(o.offset, o.offset + o.length) });
      if (!r.ok) throw new Error(`Envoi du fichier : ${r.status}`);
    }
    await api('PATCH', `/v1/appAssetLibraryImages/${image.id}`, { type: 'appAssetLibraryImages', id: image.id, attributes: { uploaded: true } });
    let etat, format;
    for (let n = 0; n < 40; n++) {
      const a = (await api('GET', `/v1/appAssetLibraryImages/${image.id}`)).data.attributes;
      etat = a.state; format = a.specId;
      if (a.stateDetails) console.log(JSON.stringify(a.stateDetails));
      if (!['AWAITING_UPLOAD', 'UPLOAD_COMPLETE'].includes(etat)) break;
      await attendre(6000);
    }
    console.log(type, 'état', etat);
    if (etat !== 'PREPARE_FOR_SUBMISSION' && etat !== 'APPROVED') throw new Error(`Image pas prête : ${etat}`);
    const groupes = types[i].specMappings.filter((m) => m.specs.includes(format)).map((m) => Object.values(m).find((v) => typeof v === 'string')).filter((g) => !choix.length || choix.includes(g));
    if (!groupes.length) throw new Error(`Aucun emplacement n’accepte le format ${format}`);
    for (const placementGroup of groupes) {
      await api('POST', '/v1/appAssetLibraryPlacements', {
        type: 'appAssetLibraryPlacements', attributes: { placementType: type, placementGroup },
        relationships: { appStoreVersionLocalization: lien('appStoreVersionLocalizations', langue.id), image: lien('appAssetLibraryImages', image.id) },
      });
      console.log(type, 'placée :', placementGroup);
    }
  }
  console.log('Relu :', JSON.stringify((await lire()).map((p) => p.attributes)));
}

async function principal() {
  const eas = (m) => require(path.join(cli, 'build', m));
  const { getAppStoreAuthAsync } = eas('metadata/auth');
  const { CredentialsContext } = eas('credentials/context');
  const EasCommand = eas('commandUtils/EasCommand').default;
  const { getProfilesAsync } = eas('utils/profiles');
  const { EasJsonAccessor } = require(require.resolve('@expo/eas-json', { paths: [cli] }));
  process.chdir(projet);
  class Envoi extends EasCommand {
    static contextDefinition = { ...EasCommand.ContextOptions.ProjectConfig, ...EasCommand.ContextOptions.LoggedIn, ...EasCommand.ContextOptions.Analytics, ...EasCommand.ContextOptions.Vcs };
    async runAsync() {
      const nonInteractive = true;
      const { loggedIn: { actor, graphqlClient }, privateProjectConfig: { exp, projectId, projectDir }, analytics, vcsClient } = await this.getContextAsync(Envoi, { nonInteractive, withServerSideEnvironment: null });
      const [{ profile }] = await getProfilesAsync({ type: 'submit', easJsonAccessor: EasJsonAccessor.fromProjectPath(projectDir), platforms: ['ios'], profileName: 'production', projectDir });
      const credentialsCtx = new CredentialsContext({ projectInfo: { exp, projectId }, projectDir, user: actor, graphqlClient, analytics, nonInteractive, vcsClient });
      const { app, auth } = await getAppStoreAuthAsync({ exp, credentialsCtx, projectDir, profile, nonInteractive, graphqlClient, projectId });
      if (app.id !== profile.ascAppId) throw new Error(`Mauvaise app : ${app.id}`);
      await envoyer(client(() => auth.context.token.getToken()), app.id, mode === '--envoyer');
    }
  }
  await Envoi.run([], cli);
}

module.exports = { envoyer, client };
if (require.main === module) principal().catch((e) => { console.error(e.message); process.exitCode = 1; });
