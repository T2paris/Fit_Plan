import { Alert, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import { router, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import FitPlanMobile from '@/components/fitplan-mobile';
import { useAuth } from '@/context/auth-context';
import {
  configureWorkoutReminder,
  sendTestWorkoutNotification,
} from '@/lib/notifications';
import { getCurrentGpsSample, requestGpsPermission } from '@/lib/location';
import {
  fetchTeamSnapshot,
  getAccessToken,
  getAuthSession,
  joinTeamByCode,
  leaveTeamInCloud,
  loadCloudUserState,
  loadLeaderboard,
  removeTeamMember,
  saveCloudUserState,
  syncAthleteTeamProgress,
  syncCoachTeam,
  uploadAvatar,
} from '@/lib/supabase';
import type { AvatarUploadResult } from '@/types/auth-sync';
import type { CoachRequestPayload, CoachResponsePayload } from '@/types/coach-ai';

// Native action: mostra um Alert nativo e devolve a escolha ao componente web (DOM)
function confirmAction(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert('Confirmar', message, [
      { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Confirmar', style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}

function resolveCoachEndpoint(): string | null {
  const edgeFnUrl = process.env.EXPO_PUBLIC_COACH_FUNCTION_URL?.trim();
  if (edgeFnUrl) {
    return edgeFnUrl.replace(/\/+$/, '');
  }
  const configuredBase = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configuredBase) {
    return `${configuredBase.replace(/\/+$/, '')}/api/coach`;
  }
  if (Platform.OS === 'web') {
    return '/api/coach';
  }
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const cleanHost = hostUri.replace(/^https?:\/\//, '');
    return `http://${cleanHost}/api/coach`;
  }
  return null;
}

// Native/Web bridge: encaminha a pergunta com JWT Supabase para /api/coach ou Edge Function
async function askCoach(payload: CoachRequestPayload): Promise<CoachResponsePayload> {
  const endpoint = resolveCoachEndpoint();
  if (!endpoint) {
    return {
      error:
        'Endereço do servidor da IA indisponível. Define EXPO_PUBLIC_COACH_FUNCTION_URL ou corre com npx expo start.',
    };
  }

  try {
    const token = await getAccessToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const pubKey =
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
    if (pubKey && endpoint.includes('.supabase.co/functions/')) {
      headers.apikey = pubKey;
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as CoachResponsePayload;
    if (!res.ok) {
      return {
        error: data.error || `Erro do servidor (${res.status}).`,
      };
    }
    return data;
  } catch {
    return {
      error: 'Sem ligação ao servidor da IA. Verifica a rede ou o servidor Expo.',
    };
  }
}

export default function HomeScreen() {
  const { user, signIn, signUp, signOut, deleteAccount, exitLocalMode } = useAuth();

  const pickAvatar = async (): Promise<AvatarUploadResult & { canceled?: boolean }> => {
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          return {
            error: 'Permite o acesso à galeria nas definições do telemóvel para escolheres uma foto.',
          };
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });

      if (result.canceled || !result.assets?.[0]) {
        return { canceled: true };
      }

      const asset = result.assets[0];
      const mime = asset.mimeType || 'image/jpeg';
      const dataUrl = asset.base64
        ? `data:${mime};base64,${asset.base64}`
        : asset.uri;

      if (!dataUrl) {
        return { error: 'Não foi possível ler a fotografia selecionada.' };
      }

      if (user) {
        return uploadAvatar(dataUrl);
      }
      return { url: dataUrl };
    } catch (err) {
      console.warn('[image-picker] pickAvatar:', err);
      return { error: 'Não foi possível abrir a galeria de fotos.' };
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0A1128' }} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <FitPlanMobile
        confirmAction={confirmAction}
        askCoach={askCoach}
        getAuthSession={getAuthSession}
        signIn={signIn}
        signUp={signUp}
        signOut={signOut}
        deleteAccount={deleteAccount}
        openLogin={exitLocalMode}
        openLegal={() => router.push('/legal' as Href)}
        loadUserState={loadCloudUserState}
        saveUserState={saveCloudUserState}
        uploadAvatar={uploadAvatar}
        pickAvatar={pickAvatar}
        loadLeaderboard={loadLeaderboard}
        configureReminder={configureWorkoutReminder}
        testReminder={sendTestWorkoutNotification}
        requestGpsPermission={requestGpsPermission}
        getGpsSample={getCurrentGpsSample}
        syncCoachTeam={syncCoachTeam}
        joinTeamByCode={joinTeamByCode}
        fetchTeamSnapshot={fetchTeamSnapshot}
        leaveTeamInCloud={leaveTeamInCloud}
        removeTeamMember={removeTeamMember}
        syncAthleteTeamProgress={syncAthleteTeamProgress}
        dom={{
          style: { flex: 1, backgroundColor: '#0A1128' },
          domStorageEnabled: true,
          showsVerticalScrollIndicator: false,
          showsHorizontalScrollIndicator: false,
          bounces: false,
          overScrollMode: 'never',
        }}
      />
    </SafeAreaView>
  );
}
