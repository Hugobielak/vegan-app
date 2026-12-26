import { Platform } from 'react-native';
import { addDays } from './habits';

/** Identifiant du rappel : ceux du défi du jour ne doivent pas l'effacer. */
export const TRIAL_REMINDER = 'essai-fin';
/** L'essai dure 7 jours, on prévient 2 jours avant la fin. L'écran « essai » de l'accueil annonce ces deux dates. */
const REMIND_AFTER_DAYS = 5;
const CHANNEL = 'essai';
const load = () => import('expo-notifications');

export const trialReminderSupported = Platform.OS !== 'web';

/** Demande l'autorisation d'envoyer des notifications. Rien n'est programmé avant l'achat. */
export async function askTrialReminder() {
  if (!trialReminderSupported) return false;
  try {
    const N = await load();
    if (Platform.OS === 'android') await N.setNotificationChannelAsync(CHANNEL, { name: 'Fin de l’essai', importance: N.AndroidImportance.DEFAULT });
    const { granted } = await N.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } });
    return granted;
  } catch {
    return false;
  }
}

export async function scheduleTrialReminder() {
  try {
    const N = await load();
    await N.scheduleNotificationAsync({
      identifier: TRIAL_REMINDER,
      content: { title: 'Ton essai finit dans 2 jours', body: 'Tu veux continuer\u00A0? Rien à faire. Sinon, annule avant la fin et tu ne paies rien.' },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: addDays(new Date(), REMIND_AFTER_DAYS), channelId: CHANNEL },
    });
  } catch (e) {
    console.warn('Rappel de fin d’essai non programmé', e);
  }
}

export async function cancelTrialReminder() {
  if (!trialReminderSupported) return;
  try {
    await (await load()).cancelScheduledNotificationAsync(TRIAL_REMINDER);
  } catch {
    // Rien n'était programmé.
  }
}
