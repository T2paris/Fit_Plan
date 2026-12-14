import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

const CHANNEL_ID = 'fitplan-reminders';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannelAndPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Lembretes de Treino',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#C6F432',
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

export interface ReminderResult {
  ok: boolean;
  message: string;
}

export async function configureWorkoutReminder(
  enabled: boolean,
  hour: number,
  minute: number,
  sport: string
): Promise<ReminderResult> {
  const hh = String(Math.max(0, Math.min(23, Math.floor(hour)))).padStart(2, '0');
  const mm = String(Math.max(0, Math.min(59, Math.floor(minute)))).padStart(2, '0');

  if (Platform.OS === 'web') {
    if (!enabled) {
      return { ok: true, message: 'Lembrete de treino desativado' };
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await window.Notification.requestPermission();
        if (perm !== 'granted') {
          return { ok: false, message: 'Permissão de notificações recusada no browser.' };
        }
      } catch {}
    }
    return { ok: true, message: `Lembrete guardado (${hh}:${mm}). No telemóvel dispara diariamente.` };
  }

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!enabled) {
      return { ok: true, message: 'Lembrete de treino desativado' };
    }

    const granted = await ensureChannelAndPermission();
    if (!granted) {
      return {
        ok: false,
        message: 'Ativa as notificações da FitPlan nas definições do telemóvel.',
      };
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Hora do teu treino FitPlan!',
        body: `Sessão de ${sport || 'treino'} pronta. Mantém a tua sequência ativa!`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: Number(hh),
        minute: Number(mm),
        channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
      },
    });

    return { ok: true, message: `Lembrete ativo · todos os dias às ${hh}:${mm}` };
  } catch (err) {
    console.warn('[notifications] configureWorkoutReminder:', err);
    return { ok: false, message: 'Não foi possível agendar a notificação neste dispositivo.' };
  }
}

export async function sendTestWorkoutNotification(sport: string): Promise<ReminderResult> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await window.Notification.requestPermission();
        if (perm === 'granted') {
          new window.Notification('Hora do teu treino FitPlan!', {
            body: `Notificação de teste · Sessão de ${sport || 'treino'} pronta!`,
          });
          return { ok: true, message: 'Notificação de teste enviada!' };
        }
      } catch {}
    }
    return { ok: false, message: 'Ativa as notificações do browser para testar.' };
  }

  try {
    const granted = await ensureChannelAndPermission();
    if (!granted) {
      return { ok: false, message: 'Permissão de notificações recusada.' };
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Hora do teu treino FitPlan!',
        body: `Teste de lembrete · A tua sessão de ${sport || 'treino'} espera por ti!`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        repeats: false,
        channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
      },
    });

    return { ok: true, message: 'Notificação de teste enviada (aparece em 3s)!' };
  } catch (err) {
    console.warn('[notifications] sendTestWorkoutNotification:', err);
    return { ok: false, message: 'Não foi possível enviar a notificação de teste.' };
  }
}
