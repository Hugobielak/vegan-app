import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

// On garde seulement le nom du fichier : sur iPhone, le chemin complet change à chaque mise à jour de l'app.
const folder = () => new Directory(Paths.document, 'recettes');

/** Copie la photo choisie, ou celle d'un site, à l'abri : le téléphone vide régulièrement le dossier temporaire. */
export async function keepPhoto(uri: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  const dir = folder();
  dir.create({ intermediates: true, idempotent: true });
  const name = `${Date.now().toString(36)}.${uri.match(/\.(\w{3,4})(?:\?|$)/)?.[1] ?? 'jpg'}`;
  if (/^https:/.test(uri)) await File.downloadFileAsync(uri, new File(dir, name));
  else await new File(uri).copy(new File(dir, name));
  return name;
}

export const photoSource = (name: string) => ({ uri: Platform.OS === 'web' ? name : new File(folder(), name).uri });

export function deletePhoto(name: string) {
  if (Platform.OS === 'web') return;
  try {
    new File(folder(), name).delete();
  } catch {
    // Déjà supprimée.
  }
}
