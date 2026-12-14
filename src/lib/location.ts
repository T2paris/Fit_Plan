import { Platform } from 'react-native';
import * as Location from 'expo-location';

export interface GpsSampleResult {
  latitude?: number;
  longitude?: number;
  altitude_m?: number | null;
  accuracy_m?: number | null;
  recorded_at?: string;
  error?: string;
}

export async function requestGpsPermission(): Promise<{ granted: boolean; error?: string }> {
  if (Platform.OS === 'web') {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      return { granted: true };
    }
    return { granted: false, error: 'Geolocalização não suportada neste browser.' };
  }

  try {
    const existing = await Location.getForegroundPermissionsAsync();
    if (existing.status === 'granted') return { granted: true };
    const req = await Location.requestForegroundPermissionsAsync();
    if (req.status === 'granted') return { granted: true };
    return {
      granted: false,
      error: 'Permite o acesso à localização nas definições do telemóvel para gravar corridas por GPS.',
    };
  } catch {
    return { granted: false, error: 'Não foi possível pedir permissão de localização.' };
  }
}

export async function getCurrentGpsSample(): Promise<GpsSampleResult> {
  if (Platform.OS === 'web') {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return { error: 'GPS indisponível neste browser.' };
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            altitude_m: pos.coords.altitude,
            accuracy_m: pos.coords.accuracy,
            recorded_at: new Date(pos.timestamp).toISOString(),
          }),
        () => resolve({ error: 'Não foi possível obter sinal GPS.' }),
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 2000 }
      );
    });
  }

  try {
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
    });
    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      altitude_m: pos.coords.altitude,
      accuracy_m: pos.coords.accuracy,
      recorded_at: new Date(pos.timestamp).toISOString(),
    };
  } catch {
    return { error: 'Sem sinal GPS neste momento.' };
  }
}
