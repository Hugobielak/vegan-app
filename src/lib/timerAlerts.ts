import { Platform } from 'react-native';
import type { Timer } from './cooking';

/** Préfixe des alertes de minuteur : les rappels du défi ne doivent pas les effacer. */
export const TIMER_PREFIX = 'minuteur-';
const CHANNEL = 'minuteur';
const load = () => import('expo-notifications');

/** Une seule mise à jour à la fois, dans l'ordre : sinon une pause pourrait être suivie d'une alerte en retard. */
let queue: Promise<void> = Promise.resolve();

/** Le téléphone sonne à la fin de chaque minuteur en marche, même app fermée. App ouverte, c'est la fenêtre de la recette qui prévient. */
export function syncTimerAlerts(timers: Timer[]) {
  if (Platform.OS === 'web') return;
  queue = queue.then(() => schedule(timers)).catch((e) => console.warn('Minuteur sans alerte', e));
}

async function schedule(timers: Timer[]) {
  const N = await load();
  const planned = await N.getAllScheduledNotificationsAsync();
  await Promise.all(planned.filter((n) => n.identifier.startsWith(TIMER_PREFIX)).map((n) => N.cancelScheduledNotificationAsync(n.identifier)));
  const running = timers.filter((t) => t.endsAt !== null && t.endsAt > Date.now() + 1000);
  if (!running.length) return;
  if (Platform.OS === 'android') await N.setNotificationChannelAsync(CHANNEL, { name: 'Minuteur de cuisine', importance: N.AndroidImportance.HIGH });
  // La question n'est posée qu'une fois, au premier minuteur : c'est là qu'elle a du sens. Refusée, le minuteur marche dans l'app.
  const { granted } = await N.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } });
  if (!granted) return;
  for (const t of running) {
    if (t.endsAt === null || t.endsAt <= Date.now()) continue;
    await N.scheduleNotificationAsync({
      identifier: `${TIMER_PREFIX}${t.step}`,
      content: { title: 'Minuteur terminé', body: `Étape ${t.step + 1}\u00A0: va voir en cuisine.`, sound: true },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(t.endsAt), channelId: CHANNEL },
    });
  }
}
