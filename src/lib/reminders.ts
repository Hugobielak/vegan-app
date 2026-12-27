import { Platform } from 'react-native';
import { addDays, dayKey, getHabits, setReminder } from './habits';
import { quizFor } from './quiz';
import { TIMER_PREFIX } from './timerAlerts';
import { TRIAL_REMINDER } from './trial';

export const REMINDER_TIMES = ['12:30', '18:30', '20:30'] as const;
/** Sans visite pendant une semaine, les rappels s'arrêtent d'eux-mêmes : on n'insiste pas. */
const DAYS_AHEAD = 7;
const CHANNEL = 'defi';

export const remindersSupported = Platform.OS !== 'web';
const load = () => import('expo-notifications');

/** Reprogramme les rappels des prochains jours, sans celui d'aujourd'hui si le défi est déjà fait. */
export async function syncReminders() {
  if (!remindersSupported) return;
  try {
    const { reminder, lastQuiz } = getHabits();
    const N = await load();
    // Tout sauf les minuteurs de cuisine en cours et le rappel de fin d'essai.
    const planned = await N.getAllScheduledNotificationsAsync();
    await Promise.all(planned.filter((n) => !n.identifier.startsWith(TIMER_PREFIX) && n.identifier !== TRIAL_REMINDER).map((n) => N.cancelScheduledNotificationAsync(n.identifier)));
    if (!reminder) return;
    const [hour, minute] = reminder.split(':').map(Number);
    const now = new Date();
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const date = addDays(now, i);
      date.setHours(hour, minute, 0, 0);
      if (date <= now || lastQuiz?.day === dayKey(date)) continue;
      await N.scheduleNotificationAsync({
        content: { title: 'Le défi du jour', body: `${quizFor(date).name}, vegan ou pas\u00A0?` },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
      });
    }
  } catch (e) {
    console.warn('Rappels non programmés', e);
  }
}

/** Demande l'autorisation, puis active le rappel. Renvoie faux si elle est refusée. */
export async function enableReminder(time: string) {
  if (!remindersSupported) return false;
  try {
    const N = await load();
    if (Platform.OS === 'android') await N.setNotificationChannelAsync(CHANNEL, { name: 'Défi du jour', importance: N.AndroidImportance.DEFAULT });
    const { granted } = await N.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } });
    if (!granted) return false;
    setReminder(time);
    await syncReminders();
    return true;
  } catch {
    return false;
  }
}

export async function disableReminder() {
  setReminder(null);
  await syncReminders();
}
