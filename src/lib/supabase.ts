import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type {
  AuthActionResult,
  AuthSessionResult,
  AuthUser,
  AvatarUploadResult,
  CloudLoadResult,
  CloudSaveResult,
  CloudUserState,
  LeaderboardResult,
  LeaderboardRow,
  TeamActionResult,
  TeamRosterMember,
  TeamSnapshot,
} from '@/types/auth-sync';

const RAW_AUTH_MODE = process.env.EXPO_PUBLIC_AUTH_MODE ?? '';
const RAW_SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const RAW_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const RAW_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

// Trocar para `false` quando o projeto Supabase estiver ativo na cloud
const FORCE_LOCAL_STORAGE = true;

export function isLocalStorageMode(): boolean {
  if (FORCE_LOCAL_STORAGE) return true;
  return RAW_AUTH_MODE.trim().toLowerCase() === 'local';
}

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  const dashMatch = /^https?:\/\/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i.exec(trimmed);
  if (dashMatch) {
    return `https://${dashMatch[1]}.supabase.co`;
  }
  return trimmed;
}

const SUPABASE_URL = normalizeSupabaseUrl(RAW_SUPABASE_URL);
const SUPABASE_KEY = (RAW_PUBLISHABLE_KEY || RAW_ANON_KEY).trim();

const isPlaceholder = (v: string) =>
  !v || v.includes('teu-projeto') || v.includes('cola_aqui');

export function isSupabaseConfigured(): boolean {
  if (isLocalStorageMode()) return true;
  return !isPlaceholder(SUPABASE_URL) && !isPlaceholder(SUPABASE_KEY);
}

// Adapter seguro para Web (inclusive SSR) e Native (AsyncStorage)
const authStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return null;
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    }
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(key, value);
      } catch {}
      return;
    }
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.removeItem(key);
      } catch {}
      return;
    }
    await AsyncStorage.removeItem(key);
  },
};

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (isLocalStorageMode() || !isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        storage: authStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

// ── Armazenamento Local (quando EXPO_PUBLIC_AUTH_MODE=local) ──

const LOCAL_ACCOUNTS_KEY = 'fp_local_accounts_v1';
const LOCAL_SESSION_KEY = 'fp_local_session_v1';
const LOCAL_TEAMS_KEY = 'fp_local_teams_v1';
const localAuthListeners = new Set<(user: AuthUser | null) => void>();

interface LocalAccountRecord {
  id: string;
  email: string;
  password: string;
}

async function readLocalJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await authStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeLocalJson(key: string, value: unknown): Promise<void> {
  try {
    await authStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function notifyLocalAuth(user: AuthUser | null) {
  for (const fn of localAuthListeners) {
    try {
      fn(user);
    } catch {}
  }
}

function translateAuthError(message?: string): string {
  const m = (message || '').toLowerCase();
  if (m.includes('invalid login credentials')) {
    return 'Email ou palavra-passe incorretos.';
  }
  if (m.includes('email not confirmed')) {
    return 'Confirma primeiro o teu email através do link que enviámos.';
  }
  if (m.includes('user already registered') || m.includes('already been registered')) {
    return 'Já existe uma conta registada com este email.';
  }
  if (m.includes('password should be at least')) {
    return 'A palavra-passe deve ter pelo menos 6 caracteres.';
  }
  if (m.includes('unable to validate email') || m.includes('invalid email')) {
    return 'Indica um endereço de email válido.';
  }
  if (m.includes('rate limit') || m.includes('too many requests')) {
    return 'Demasiadas tentativas. Aguarda alguns segundos e tenta novamente.';
  }
  if (m.includes('json parse error') || m.includes('unexpected end of input')) {
    return 'Resposta inválida do Supabase. Verifica se o projeto está ativo no dashboard e reinicia o Expo com -c.';
  }
  return message || 'Não foi possível concluir a autenticação.';
}

export function subscribeAuthState(onChange: (user: AuthUser | null) => void): () => void {
  if (isLocalStorageMode()) {
    localAuthListeners.add(onChange);
    return () => {
      localAuthListeners.delete(onChange);
    };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const u = session?.user;
    onChange(u ? { id: u.id, email: u.email || '' } : null);
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

export async function getAccessToken(): Promise<string | null> {
  if (isLocalStorageMode()) return null;
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export async function getAuthSession(): Promise<AuthSessionResult> {
  if (isLocalStorageMode()) {
    const session = await readLocalJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
    return { configured: true, user: session };
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { configured: false, user: null };
  }
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      return { configured: true, user: null, error: translateAuthError(error.message) };
    }
    const u = data.session?.user;
    return {
      configured: true,
      user: u ? { id: u.id, email: u.email || '' } : null,
    };
  } catch {
    return {
      configured: true,
      user: null,
      error: 'Sem ligação ao servidor de autenticação.',
    };
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthActionResult> {
  if (isLocalStorageMode()) {
    const cleanEmail = email.trim().toLowerCase();
    const accounts = await readLocalJson<LocalAccountRecord[]>(LOCAL_ACCOUNTS_KEY, []);
    const found = accounts.find((a) => a.email === cleanEmail && a.password === password);
    if (!found) {
      return { user: null, error: 'Email ou palavra-passe incorretos.' };
    }
    const user: AuthUser = { id: found.id, email: found.email };
    await writeLocalJson(LOCAL_SESSION_KEY, user);
    notifyLocalAuth(user);
    return { user };
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      user: null,
      error: 'Supabase ainda não configurado no ficheiro .env.',
    };
  }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { user: null, error: translateAuthError(error.message) };
    }
    const u = data.user;
    return {
      user: u ? { id: u.id, email: u.email || email.trim() } : null,
    };
  } catch {
    return { user: null, error: 'Erro de rede ao iniciar sessão.' };
  }
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<AuthActionResult> {
  if (isLocalStorageMode()) {
    const cleanEmail = email.trim().toLowerCase();
    const accounts = await readLocalJson<LocalAccountRecord[]>(LOCAL_ACCOUNTS_KEY, []);
    if (accounts.some((a) => a.email === cleanEmail)) {
      return { user: null, error: 'Já existe uma conta registada com este email.' };
    }
    const newAccount: LocalAccountRecord = {
      id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      email: cleanEmail,
      password,
    };
    await writeLocalJson(LOCAL_ACCOUNTS_KEY, [...accounts, newAccount]);
    const user: AuthUser = { id: newAccount.id, email: newAccount.email };
    await writeLocalJson(LOCAL_SESSION_KEY, user);
    notifyLocalAuth(user);
    return { user };
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      user: null,
      error: 'Supabase ainda não configurado no ficheiro .env.',
    };
  }
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) {
      return { user: null, error: translateAuthError(error.message) };
    }
    const u = data.user;
    if (u && !data.session) {
      return {
        user: null,
        needsEmailConfirmation: true,
      };
    }
    return {
      user: u ? { id: u.id, email: u.email || email.trim() } : null,
    };
  } catch {
    return { user: null, error: 'Erro de rede ao criar conta.' };
  }
}

export async function resetPasswordForEmail(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  if (isLocalStorageMode()) {
    return {
      ok: false,
      error: 'Recuperação por email disponível apenas quando o Supabase estiver ativo.',
    };
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase ainda não configurado no ficheiro .env.' };
  }
  try {
    const redirectTo =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? `${window.location.origin}/reset-password`
        : Linking.createURL('reset-password');

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) {
      return { ok: false, error: translateAuthError(error.message) };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Erro de rede ao enviar o email de recuperação.' };
  }
}

export async function restoreSessionFromUrl(url: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase || !url) return { ok: false };
  try {
    const hashPart = url.includes('#') ? url.split('#')[1] : '';
    const queryPart = url.includes('?') ? url.split('?')[1].split('#')[0] : '';
    const params = new URLSearchParams(hashPart || queryPart);
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const code = params.get('code');

    if (accessToken && refreshToken) {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) return { ok: false, error: translateAuthError(error.message) };
      return { ok: true };
    }
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) return { ok: false, error: translateAuthError(error.message) };
      return { ok: true };
    }
    return { ok: false };
  } catch {
    return { ok: false, error: 'Link de recuperação inválido ou expirado.' };
  }
}

export async function updateUserPassword(
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase não configurado.' };
  }
  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, error: translateAuthError(error.message) };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Erro de rede ao atualizar a palavra-passe.' };
  }
}

export async function deleteOwnAccount(): Promise<{ ok: boolean; error?: string }> {
  if (isLocalStorageMode()) {
    const session = await readLocalJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
    if (session) {
      const accounts = await readLocalJson<LocalAccountRecord[]>(LOCAL_ACCOUNTS_KEY, []);
      await writeLocalJson(
        LOCAL_ACCOUNTS_KEY,
        accounts.filter((a) => a.id !== session.id)
      );
      await authStorage.removeItem(`fp_local_state_${session.id}`);
    }
    await authStorage.removeItem(LOCAL_SESSION_KEY);
    notifyLocalAuth(null);
    return { ok: true };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
  try {
    const { error } = await supabase.rpc('delete_own_account');
    if (error) {
      console.warn('[supabase] delete_own_account:', error.message);
      return {
        ok: false,
        error: error.message.toLowerCase().includes('could not find the function')
          ? 'Executa supabase/delete_account.sql no SQL Editor para ativar a eliminação de conta.'
          : 'Não foi possível eliminar a conta. Tenta novamente.',
      };
    }
    await supabase.auth.signOut().catch(() => {});
    syncedRunIds.clear();
    return { ok: true };
  } catch {
    return { ok: false, error: 'Erro de ligação ao eliminar a conta.' };
  }
}

export async function signOutUser(): Promise<{ ok: boolean; error?: string }> {
  if (isLocalStorageMode()) {
    await authStorage.removeItem(LOCAL_SESSION_KEY);
    notifyLocalAuth(null);
    return { ok: true };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: true };
  try {
    const { error } = await supabase.auth.signOut();
    if (error) return { ok: false, error: translateAuthError(error.message) };
    syncedRunIds.clear();
    return { ok: true };
  } catch {
    return { ok: false, error: 'Erro ao terminar sessão.' };
  }
}

// ── Helpers para mapear entre o estado da app e o esquema relacional do Supabase ──

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const syncedRunIds = new Set<string>();

interface SportRow {
  id: number;
  slug: string;
  name: string;
}

function normalizeKey(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function findSportId(rows: SportRow[], appSportName: string): number | null {
  const target = normalizeKey(appSportName);
  const found = rows.find(
    (r) => normalizeKey(r.name) === target || normalizeKey(r.slug) === target
  );
  return found ? found.id : null;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function parseDurationToSec(timeStr: string): number {
  const parts = String(timeStr || '')
    .split(':')
    .map((p) => Number.parseInt(p, 10));
  if (parts.length === 2 && parts.every(Number.isFinite)) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

function formatRunDate(iso?: string | null): string {
  if (!iso) return 'Recente';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('pt-PT', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recente';
  }
}

export async function loadCloudUserState(): Promise<CloudLoadResult> {
  if (isLocalStorageMode()) {
    const session = await readLocalJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
    if (!session) return { state: null };
    const saved = await readLocalJson<CloudUserState | null>(`fp_local_state_${session.id}`, null);
    return { state: saved, updatedAt: new Date().toISOString() };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return { state: null };

  try {
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) return { state: null };

    const [
      profileRes,
      prefsRes,
      sportsRes,
      userSportsRes,
      improvementsRes,
      runsRes,
      convRes,
      scoreRes,
      coachTeamRes,
      memberTeamRes,
    ] = await Promise.all([
      supabase
        .from('profiles')
        .select('display_name, age, weight_kg, height_cm, avatar_path, onboarded, updated_at')
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('training_preferences')
        .select('level, equipment, goal, days_per_week, session_minutes, limitations')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase.from('sports').select('id, slug, name'),
      supabase
        .from('user_sports')
        .select('sport_id, is_primary')
        .eq('user_id', userId),
      supabase
        .from('user_improvements')
        .select('sport_id, area')
        .eq('user_id', userId),
      supabase
        .from('runs')
        .select(
          'id, title, started_at, distance_m, moving_seconds, elevation_gain_m, kcal_estimated, avg_pace_sec_per_km'
        )
        .eq('user_id', userId)
        .order('started_at', { ascending: false })
        .limit(30),
      supabase
        .from('chat_conversations')
        .select('id')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('user_scores')
        .select('total_points, completed_exercises, current_streak_days, last_activity_on')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('teams')
        .select('id, code, coach_name, team_name, sport, is_team_sport, assigned_section, sessions_count')
        .eq('coach_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('team_members')
        .select('team_id')
        .eq('user_id', userId)
        .order('joined_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const sportRows = (sportsRes.data as SportRow[] | null) || [];
    const sportNameById = new Map<number, string>(
      sportRows.map((s) => [s.id, s.name])
    );

    const state: CloudUserState = {};
    let hasMeaningfulData = false;

    if (profileRes.data) {
      const p = profileRes.data;
      if (p.display_name) state.name = p.display_name;
      if (p.age != null) state.age = String(p.age);
      if (p.weight_kg != null) state.weight = String(p.weight_kg);
      if (p.height_cm != null) state.height = String(p.height_cm);
      state.avatarUrl = avatarPublicUrl(supabase, p.avatar_path, p.updated_at);
      if (typeof p.onboarded === 'boolean') {
        state.onboarded = p.onboarded;
        if (p.onboarded) hasMeaningfulData = true;
      }
    }

    if (prefsRes.data) {
      const pr = prefsRes.data;
      hasMeaningfulData = true;
      if (typeof pr.level === 'number') state.lvl = pr.level;
      if (typeof pr.equipment === 'number') state.eq = pr.equipment;
      if (pr.goal) state.goal = pr.goal;
      if (typeof pr.days_per_week === 'number') state.days = pr.days_per_week;
      if (typeof pr.session_minutes === 'number') state.sessMin = pr.session_minutes;
      if (Array.isArray(pr.limitations)) state.limits = pr.limitations;
    }

    if (userSportsRes.data && userSportsRes.data.length > 0) {
      hasMeaningfulData = true;
      const selected: string[] = [];
      let primary: string | undefined;
      for (const row of userSportsRes.data) {
        const sName = sportNameById.get(row.sport_id);
        if (sName) {
          selected.push(sName);
          if (row.is_primary) primary = sName;
        }
      }
      if (selected.length > 0) {
        state.sports = selected;
        state.sport = primary || selected[0];
      }
    }

    if (improvementsRes.data && improvementsRes.data.length > 0) {
      const improveMap: Record<string, string[]> = {};
      for (const row of improvementsRes.data) {
        const sName = sportNameById.get(row.sport_id);
        if (!sName) continue;
        if (!improveMap[sName]) improveMap[sName] = [];
        if (!improveMap[sName].includes(row.area)) {
          improveMap[sName].push(row.area);
        }
      }
      state.improve = improveMap;
    }

    if (runsRes.data && runsRes.data.length > 0) {
      hasMeaningfulData = true;
      const runIds = runsRes.data.map((r) => r.id);
      const { data: splitsData } = await supabase
        .from('run_splits')
        .select('run_id, km, duration_seconds, elevation_gain_m')
        .in('run_id', runIds)
        .order('km', { ascending: true });

      const splitsByRun = new Map<string, { km: number; pace: string; elev: string }[]>();
      for (const sp of splitsData || []) {
        const list = splitsByRun.get(sp.run_id) || [];
        list.push({
          km: sp.km,
          pace: `${formatDuration(sp.duration_seconds)}/km`,
          elev: `+${Math.round(Number(sp.elevation_gain_m || 0))}m`,
        });
        splitsByRun.set(sp.run_id, list);
      }

      state.runHistory = runsRes.data.map((r) => {
        syncedRunIds.add(r.id);
        const distKm = Number(r.distance_m || 0) / 1000;
        const paceSec = Number(r.avg_pace_sec_per_km || 0);
        return {
          id: r.id,
          date: formatRunDate(r.started_at),
          title: r.title,
          distance: distKm.toFixed(2),
          time: formatDuration(r.moving_seconds || 0),
          pace: paceSec > 0 ? formatDuration(paceSec) : '--:--',
          kcal: r.kcal_estimated || 0,
          elev: `+${Math.round(Number(r.elevation_gain_m || 0))} m`,
          splits: splitsByRun.get(r.id) || [],
        };
      });
    }

    if (convRes.data?.id) {
      const { data: msgs } = await supabase
        .from('chat_messages')
        .select('role, content')
        .eq('conversation_id', convRes.data.id)
        .order('created_at', { ascending: true })
        .limit(50);

      if (msgs && msgs.length > 0) {
        state.chat = msgs.map((m) => [
          m.role === 'user' ? 'u' : 'c',
          m.content,
        ]);
      }
    }

    if (scoreRes.data) {
      state.scorePoints = Number(scoreRes.data.total_points || 0);
      state.streakDays = Number(scoreRes.data.current_streak_days || 0);
      state.lastActivityOn = scoreRes.data.last_activity_on ?? null;
    }

    // Restaura equipa de Coach (se este utilizador for coach)
    if (coachTeamRes.data) {
      const ct = coachTeamRes.data;
      hasMeaningfulData = true;
      state.role = 'coach';
      state.onboarded = true;
      state.coachProfile = {
        id: ct.id,
        code: ct.code,
        teamName: ct.team_name,
        sport: ct.sport,
        team: ct.is_team_sport,
        assigned: ct.assigned_section,
        sessions: ct.sessions_count || 0,
      };
      const { data: members } = await supabase
        .from('team_members')
        .select('id, user_id, name, workouts, ovr, streak')
        .eq('team_id', ct.id)
        .order('joined_at', { ascending: true });
      if (members) {
        state.roster = members.map((m) => ({
          id: m.id,
          userId: m.user_id,
          name: m.name,
          workouts: m.workouts || 0,
          ovr: m.ovr || 72,
          streak: m.streak || 0,
        }));
      }
    } else if (memberTeamRes.data?.team_id) {
      // Restaura equipa em que o atleta está inscrito
      const { data: mt } = await supabase
        .from('teams')
        .select('id, code, team_name')
        .eq('id', memberTeamRes.data.team_id)
        .maybeSingle();
      if (mt) {
        state.team = { code: mt.code, teamName: mt.team_name, teamId: mt.id };
      }
    }

    return {
      state: hasMeaningfulData || Object.keys(state).length > 0 ? state : null,
      updatedAt: profileRes.data?.updated_at ?? null,
    };
  } catch (err) {
    console.warn('[supabase] loadCloudUserState:', err);
    return { state: null, error: 'Sem ligação para carregar os teus treinos.' };
  }
}

export async function saveCloudUserState(
  state: CloudUserState
): Promise<CloudSaveResult> {
  if (isLocalStorageMode()) {
    const session = await readLocalJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
    if (!session) return { ok: false };
    await writeLocalJson(`fp_local_state_${session.id}`, state);
    return { ok: true, updatedAt: new Date().toISOString() };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false };

  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return { ok: false };
    const userId = user.id;

    // 1. Atualiza `profiles`
    const parsedAge = state.age ? Number.parseInt(state.age, 10) : null;
    const parsedWeight = state.weight ? Number.parseFloat(state.weight) : null;
    const parsedHeight = state.height ? Number.parseInt(state.height, 10) : null;

    const { error: profErr } = await supabase
      .from('profiles')
      .update({
        display_name: (state.name || user.email?.split('@')[0] || 'Atleta').trim(),
        age: Number.isFinite(parsedAge) ? parsedAge : null,
        weight_kg: Number.isFinite(parsedWeight) ? parsedWeight : null,
        height_cm: Number.isFinite(parsedHeight) ? parsedHeight : null,
        onboarded: Boolean(state.onboarded),
      })
      .eq('id', userId);

    if (profErr) {
      console.warn('[supabase] profiles update:', profErr.message);
    }

    // 2. Upsert `training_preferences`
    const { error: prefErr } = await supabase
      .from('training_preferences')
      .upsert(
        {
          user_id: userId,
          level: typeof state.lvl === 'number' ? state.lvl : 1,
          equipment: typeof state.eq === 'number' ? state.eq : 0,
          goal: state.goal || null,
          days_per_week: typeof state.days === 'number' ? state.days : 4,
          session_minutes: typeof state.sessMin === 'number' ? state.sessMin : 60,
          limitations: Array.isArray(state.limits) ? state.limits : [],
        },
        { onConflict: 'user_id' }
      );

    if (prefErr) {
      console.warn('[supabase] training_preferences upsert:', prefErr.message);
    }

    // 3. Sincroniza `user_sports` e `user_improvements` usando o catálogo `sports`
    const { data: sportsCatalog } = await supabase
      .from('sports')
      .select('id, slug, name');
    const sportRows = (sportsCatalog as SportRow[] | null) || [];

    if (sportRows.length > 0) {
      const selectedSports =
        state.sports && state.sports.length > 0
          ? state.sports
          : state.sport
          ? [state.sport]
          : [];

      const sportIds = selectedSports
        .map((name) => ({
          name,
          id: findSportId(sportRows, name),
        }))
        .filter((x): x is { name: string; id: number } => x.id !== null);

      if (sportIds.length > 0) {
        await supabase.from('user_sports').delete().eq('user_id', userId);
        const primaryKey = normalizeKey(state.sport || sportIds[0].name);
        await supabase.from('user_sports').insert(
          sportIds.map((s, idx) => ({
            user_id: userId,
            sport_id: s.id,
            is_primary:
              normalizeKey(s.name) === primaryKey || (idx === 0 && !state.sport),
          }))
        );
      }

      if (state.improve && typeof state.improve === 'object') {
        const impRows: { user_id: string; sport_id: number; area: string }[] = [];
        for (const [sportName, areas] of Object.entries(state.improve)) {
          const sid = findSportId(sportRows, sportName);
          if (!sid || !Array.isArray(areas)) continue;
          for (const area of areas) {
            impRows.push({ user_id: userId, sport_id: sid, area });
          }
        }
        await supabase.from('user_improvements').delete().eq('user_id', userId);
        if (impRows.length > 0) {
          await supabase.from('user_improvements').insert(impRows);
        }
      }
    }

    // 4. Grava novas corridas em `runs` (+ `run_splits`) sem duplicar
    if (Array.isArray(state.runHistory)) {
      for (const r of state.runHistory) {
        if (!r || !r.id || r.id === 'sample-1') continue;
        if (UUID_RE.test(String(r.id)) || syncedRunIds.has(String(r.id))) continue;

        const distKm = Number.parseFloat(String(r.distance || '0')) || 0;
        const distM = Math.round(distKm * 1000);
        const movingSec = parseDurationToSec(r.time);
        const elevMatch = String(r.elev || '0').match(/[\d.]+/);
        const elevM = elevMatch ? Number.parseFloat(elevMatch[0]) : 0;
        const avgPace = distKm > 0.05 && movingSec > 0 ? Math.round(movingSec / distKm) : null;

        const { data: insertedRun, error: runErr } = await supabase
          .from('runs')
          .insert({
            user_id: userId,
            title: String(r.title || 'Corrida FitPlan'),
            started_at: new Date(Date.now() - movingSec * 1000).toISOString(),
            ended_at: new Date().toISOString(),
            distance_m: distM,
            moving_seconds: movingSec,
            elevation_gain_m: elevM,
            kcal_estimated: Number(r.kcal) || 0,
            avg_pace_sec_per_km: avgPace,
            is_simulated: Boolean(r.isSimulated),
          })
          .select('id')
          .single();

        if (!runErr && insertedRun?.id) {
          syncedRunIds.add(String(r.id));
          syncedRunIds.add(insertedRun.id);

          if (Array.isArray(r.points) && r.points.length > 0) {
            await supabase.from('run_points').insert(
              r.points.slice(0, 1000).map((pt: any, idx: number) => ({
                run_id: insertedRun.id,
                seq: Number(pt.seq) || idx + 1,
                recorded_at: pt.recorded_at || new Date().toISOString(),
                latitude: Number(pt.latitude),
                longitude: Number(pt.longitude),
                altitude_m: pt.altitude_m != null ? Number(pt.altitude_m) : null,
                accuracy_m: pt.accuracy_m != null ? Number(pt.accuracy_m) : null,
              }))
            );
          }

          if (Array.isArray(r.splits) && r.splits.length > 0) {
            await supabase.from('run_splits').insert(
              r.splits.map((sp: any, idx: number) => {
                const spElev = String(sp.elev || '0').match(/[\d.]+/);
                return {
                  run_id: insertedRun.id,
                  km: Number(sp.km) || idx + 1,
                  duration_seconds: parseDurationToSec(
                    String(sp.pace || '').replace('/km', '')
                  ),
                  elevation_gain_m: spElev ? Number.parseFloat(spElev[0]) : 0,
                };
              })
            );
          }
        }
      }
    }

    // 5. Sincroniza mensagens novas do chat em `chat_conversations` + `chat_messages`
    if (Array.isArray(state.chat) && state.chat.length > 1) {
      let convId: string | null = null;
      const { data: existingConv } = await supabase
        .from('chat_conversations')
        .select('id')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingConv?.id) {
        convId = existingConv.id;
      } else {
        const { data: createdConv } = await supabase
          .from('chat_conversations')
          .insert({ user_id: userId, title: 'Coach FitPlan' })
          .select('id')
          .single();
        convId = createdConv?.id ?? null;
      }

      if (convId) {
        const { count } = await supabase
          .from('chat_messages')
          .select('id', { count: 'exact', head: true })
          .eq('conversation_id', convId);

        const existingCount = count || 0;
        if (state.chat.length > existingCount) {
          const newMsgs = state.chat.slice(existingCount).map(([sender, content]) => ({
            conversation_id: convId,
            role: sender === 'u' ? 'user' : 'assistant',
            content,
          }));
          if (newMsgs.length > 0) {
            await supabase.from('chat_messages').insert(newMsgs);
          }
        }
      }
    }

    // 6. Atualiza resumo de pontuação e streak real por dias consecutivos em `user_scores`
    const completedCount = state.done
      ? Object.values(state.done).filter(Boolean).length
      : 0;
    const realRuns = Array.isArray(state.runHistory)
      ? state.runHistory.filter((r) => r && r.id !== 'sample-1')
      : [];
    const totalDistM = realRuns.reduce(
      (acc, r) => acc + Math.round((Number.parseFloat(String(r.distance || '0')) || 0) * 1000),
      0
    );
    const hasActivity = completedCount > 0 || realRuns.length > 0;
    const todayIso = new Date().toISOString().slice(0, 10);
    const yesterdayIso = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    let nextStreak = Number(state.streakDays || 0);
    let nextLastActivity = state.lastActivityOn ?? null;

    if (hasActivity) {
      if (state.lastActivityOn === todayIso) {
        nextStreak = Math.max(1, nextStreak);
      } else if (state.lastActivityOn === yesterdayIso) {
        nextStreak = Math.max(1, nextStreak) + 1;
      } else {
        nextStreak = Math.max(1, nextStreak > 0 && !state.lastActivityOn ? nextStreak : 1);
      }
      nextLastActivity = todayIso;
    }

    const totalPoints = Math.max(
      Number(state.scorePoints || 0),
      completedCount * 25 + realRuns.length * 50
    );

    await supabase
      .from('user_scores')
      .upsert(
        {
          user_id: userId,
          total_points: totalPoints,
          completed_exercises: completedCount,
          real_runs: realRuns.length,
          real_distance_m: totalDistM,
          current_streak_days: nextStreak,
          last_activity_on: nextLastActivity,
        },
        { onConflict: 'user_id' }
      );

    return { ok: true, updatedAt: new Date().toISOString() };
  } catch (err) {
    console.warn('[supabase] saveCloudUserState:', err);
    return { ok: false, error: 'Sem ligação para sincronizar.' };
  }
}

// ── Fotografia de perfil (Supabase Storage, bucket público `avatars`) ──

const AVATAR_BUCKET = 'avatars';

function avatarPublicUrl(
  supabase: SupabaseClient,
  path?: string | null,
  version?: string | null
): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) return null;
  const v = version ? new Date(version).getTime() : Date.now();
  return `${data.publicUrl}?v=${v}`;
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; contentType: string } {
  const match = /^data:([^;]+);base64,(.*)$/.exec(dataUrl);
  const contentType = match ? match[1] : 'image/jpeg';
  const base64 = match ? match[2] : dataUrl;
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return { bytes, contentType };
}

export async function uploadAvatar(dataUrl: string): Promise<AvatarUploadResult> {
  if (isLocalStorageMode()) {
    const session = await readLocalJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
    if (session) {
      const saved = await readLocalJson<CloudUserState>(`fp_local_state_${session.id}`, {});
      await writeLocalJson(`fp_local_state_${session.id}`, { ...saved, avatarUrl: dataUrl });
    }
    return { url: dataUrl };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return { error: 'Inicia sessão para guardares a foto na tua conta.' };

  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return { error: 'Sessão expirada. Volta a iniciar sessão.' };

    const { bytes, contentType } = dataUrlToBytes(dataUrl);
    if (bytes.length > 2 * 1024 * 1024) {
      return { error: 'A imagem é demasiado grande (máx. 2 MB).' };
    }

    const path = `${user.id}/avatar.jpg`;
    const { error: upErr } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(path, bytes, { contentType, upsert: true, cacheControl: '3600' });

    if (upErr) {
      console.warn('[supabase] avatar upload:', upErr.message);
      return {
        error: upErr.message.toLowerCase().includes('bucket')
          ? 'Cria o bucket "avatars" no Supabase (ver supabase/ranking_avatars.sql).'
          : 'Não foi possível enviar a foto. Tenta novamente.',
      };
    }

    const { error: profErr } = await supabase
      .from('profiles')
      .update({ avatar_path: path })
      .eq('id', user.id);

    if (profErr) {
      console.warn('[supabase] avatar profile update:', profErr.message);
    }

    return { url: avatarPublicUrl(supabase, path, new Date().toISOString()) || undefined };
  } catch (err) {
    console.warn('[supabase] uploadAvatar:', err);
    return { error: 'Erro de ligação ao enviar a foto.' };
  }
}

// ── Ranking global: apenas utilizadores reais da base de dados e da MESMA modalidade ──

export async function loadLeaderboard(sportName: string): Promise<LeaderboardResult> {
  if (isLocalStorageMode()) {
    const session = await readLocalJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
    const accounts = await readLocalJson<LocalAccountRecord[]>(LOCAL_ACCOUNTS_KEY, []);
    const target = normalizeKey(sportName);
    const rows: LeaderboardRow[] = [];

    for (const acc of accounts) {
      const st = await readLocalJson<CloudUserState | null>(`fp_local_state_${acc.id}`, null);
      if (!st) continue;
      const userSports = (st.sports && st.sports.length ? st.sports : st.sport ? [st.sport] : []).map(
        normalizeKey
      );
      if (!userSports.includes(target)) continue;
      const completed = st.done ? Object.values(st.done).filter(Boolean).length : 0;
      const realRuns = Array.isArray(st.runHistory)
        ? st.runHistory.filter((r) => r && r.id !== 'sample-1')
        : [];
      const distKm = realRuns.reduce(
        (sum, r) => sum + (Number.parseFloat(String(r.distance || '0')) || 0),
        0
      );
      const pts = Math.max(Number(st.scorePoints || 0), completed * 25 + realRuns.length * 50);
      rows.push({
        userId: acc.id,
        name: st.name || acc.email.split('@')[0] || 'Atleta',
        avatarUrl: st.avatarUrl || null,
        points: pts,
        streak: Number(st.streakDays || (completed > 0 || realRuns.length > 0 ? 1 : 0)),
        completed,
        runs: realRuns.length,
        distanceKm: distKm,
        isMe: acc.id === session?.id,
      });
    }

    rows.sort((a, b) => b.points - a.points || b.streak - a.streak || a.name.localeCompare(b.name));
    return { rows };
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { rows: [], error: 'Inicia sessão para veres o ranking global.' };
  }

  try {
    const { data: userData } = await supabase.auth.getUser();
    const myId = userData.user?.id ?? null;

    const { data: sportsCatalog, error: sportsErr } = await supabase
      .from('sports')
      .select('id, slug, name');
    if (sportsErr) {
      return { rows: [], error: 'Não foi possível carregar as modalidades.' };
    }

    const sportId = findSportId((sportsCatalog as SportRow[] | null) || [], sportName);
    if (sportId === null) {
      return { rows: [], error: `A modalidade ${sportName} ainda não existe na base de dados.` };
    }

    // 1. Utilizadores inscritos nesta modalidade (filtro estrito por sport_id)
    const { data: members, error: membersErr } = await supabase
      .from('user_sports')
      .select('user_id')
      .eq('sport_id', sportId);

    if (membersErr) {
      console.warn('[supabase] leaderboard user_sports:', membersErr.message);
      return { rows: [], error: 'Sem permissão para ler o ranking (ver supabase/ranking_avatars.sql).' };
    }

    const ids = Array.from(new Set((members || []).map((m) => m.user_id as string)));
    if (ids.length === 0) return { rows: [] };

    // 2. Perfis visíveis no ranking + pontuações
    const [profilesRes, scoresRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, display_name, avatar_path, show_in_ranking, updated_at')
        .in('id', ids),
      supabase
        .from('user_scores')
        .select('user_id, total_points, completed_exercises, real_runs, real_distance_m, current_streak_days')
        .in('user_id', ids),
    ]);

    if (profilesRes.error) {
      console.warn('[supabase] leaderboard profiles:', profilesRes.error.message);
      return { rows: [], error: 'Não foi possível carregar os perfis do ranking.' };
    }

    const scoreById = new Map<string, any>(
      (scoresRes.data || []).map((s) => [s.user_id as string, s])
    );

    const rows: LeaderboardRow[] = (profilesRes.data || [])
      .filter((p) => p.show_in_ranking !== false || p.id === myId)
      .map((p) => {
        const s = scoreById.get(p.id);
        return {
          userId: p.id,
          name: p.display_name || 'Atleta',
          avatarUrl: avatarPublicUrl(supabase, p.avatar_path, p.updated_at),
          points: Number(s?.total_points || 0),
          streak: Number(s?.current_streak_days || 0),
          completed: Number(s?.completed_exercises || 0),
          runs: Number(s?.real_runs || 0),
          distanceKm: Number(s?.real_distance_m || 0) / 1000,
          isMe: p.id === myId,
        };
      })
      .sort((a, b) => b.points - a.points || b.streak - a.streak || a.name.localeCompare(b.name));

    return { rows };
  } catch (err) {
    console.warn('[supabase] loadLeaderboard:', err);
    return { rows: [], error: 'Sem ligação para carregar o ranking.' };
  }
}

// ── Equipas & Modo Coach multi-utilizador (Supabase: teams + team_members) ──

function mapTeamRow(row: any, members: any[]): TeamSnapshot {
  return {
    id: row.id,
    code: row.code,
    coachName: row.coach_name,
    teamName: row.team_name,
    sport: row.sport,
    team: row.is_team_sport,
    assigned: row.assigned_section ?? null,
    sessions: Number(row.sessions_count || 0),
    roster: (members || []).map((m) => ({
      id: m.id,
      userId: m.user_id ?? null,
      name: m.name,
      workouts: Number(m.workouts || 0),
      ovr: Number(m.ovr || 72),
      streak: Number(m.streak || 0),
    })),
  };
}

export async function syncCoachTeam(
  coachName: string,
  coachProfile: any,
  roster: TeamRosterMember[]
): Promise<TeamActionResult> {
  if (isLocalStorageMode() && coachProfile?.code) {
    const code = String(coachProfile.code).trim().toUpperCase();
    const teams = await readLocalJson<Record<string, TeamSnapshot>>(LOCAL_TEAMS_KEY, {});
    const snap: TeamSnapshot = {
      code,
      coachName: (coachName || 'Treinador').trim(),
      teamName: (coachProfile.teamName || 'Equipa FitPlan').trim(),
      sport: coachProfile.sport || 'Basquetebol',
      team: Boolean(coachProfile.team),
      assigned: coachProfile.assigned ?? null,
      sessions: Number(coachProfile.sessions || 0),
      roster: roster || [],
    };
    teams[code] = snap;
    await writeLocalJson(LOCAL_TEAMS_KEY, teams);
    return { team: snap };
  }
  const supabase = getSupabaseClient();
  if (!supabase || !coachProfile?.code) return {};

  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return {};

    const code = String(coachProfile.code).trim().toUpperCase();
    const { data: teamRow, error: teamErr } = await supabase
      .from('teams')
      .upsert(
        {
          code,
          coach_id: user.id,
          coach_name: (coachName || 'Treinador').trim(),
          team_name: (coachProfile.teamName || 'Equipa FitPlan').trim(),
          sport: coachProfile.sport || 'Basquetebol',
          is_team_sport: Boolean(coachProfile.team),
          assigned_section:
            coachProfile.assigned !== undefined ? coachProfile.assigned : null,
          sessions_count: Number(coachProfile.sessions || 0),
        },
        { onConflict: 'code' }
      )
      .select('id, code, coach_name, team_name, sport, is_team_sport, assigned_section, sessions_count')
      .single();

    if (teamErr || !teamRow) {
      if (teamErr?.code !== 'PGRST205') {
        console.warn('[supabase] syncCoachTeam:', teamErr?.message);
      }
      return { error: teamErr?.message };
    }

    // Carrega membros existentes para preservar atletas reais que entraram por código
    const { data: existingMembers } = await supabase
      .from('team_members')
      .select('id, user_id, name, workouts, ovr, streak')
      .eq('team_id', teamRow.id);

    const existingList = existingMembers || [];
    const existingIds = new Set(existingList.map((m) => m.id as string));

    // Atualiza ou insere membros geridos pelo coach
    for (const a of roster || []) {
      const payload = {
        team_id: teamRow.id,
        name: a.name,
        workouts: Number(a.workouts || 0),
        ovr: Math.min(99, Math.max(40, Math.round(Number(a.ovr || 72)))),
        streak: Number(a.streak || 0),
      };
      if (UUID_RE.test(String(a.id)) && existingIds.has(String(a.id))) {
        await supabase.from('team_members').update(payload).eq('id', a.id);
      } else {
        // Evita duplicar por nome se já existir
        const byName = existingList.find(
          (m) => m.name.toLowerCase() === a.name.toLowerCase()
        );
        if (byName) {
          await supabase.from('team_members').update(payload).eq('id', byName.id);
        } else {
          await supabase.from('team_members').insert(payload);
        }
      }
    }

    const { data: finalMembers } = await supabase
      .from('team_members')
      .select('id, user_id, name, workouts, ovr, streak')
      .eq('team_id', teamRow.id)
      .order('joined_at', { ascending: true });

    return { team: mapTeamRow(teamRow, finalMembers || []) };
  } catch (err) {
    console.warn('[supabase] syncCoachTeam:', err);
    return { error: 'Erro ao sincronizar equipa.' };
  }
}

export async function joinTeamByCode(
  rawCode: string,
  athleteName: string,
  athleteStats?: { workouts?: number; ovr?: number; streak?: number }
): Promise<TeamActionResult> {
  if (isLocalStorageMode()) {
    const code = rawCode.trim().toUpperCase();
    const teams = await readLocalJson<Record<string, TeamSnapshot>>(LOCAL_TEAMS_KEY, {});
    const t = teams[code];
    if (!t) return { error: `Nenhuma equipa encontrada com o código ${code}.` };
    const session = await readLocalJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
    if (session && !t.roster.some((m) => m.userId === session.id)) {
      t.roster.push({
        id: session.id,
        userId: session.id,
        name: (athleteName || session.email.split('@')[0] || 'Atleta').trim(),
        workouts: Number(athleteStats?.workouts || 0),
        ovr: Number(athleteStats?.ovr || 72),
        streak: Number(athleteStats?.streak || 0),
      });
      teams[code] = t;
      await writeLocalJson(LOCAL_TEAMS_KEY, teams);
    }
    return { team: t };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return { error: 'Inicia sessão para entrares numa equipa online.' };

  const code = rawCode.trim().toUpperCase();
  if (!code) return { error: 'Escreve o código da equipa.' };

  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return { error: 'Sessão expirada. Volta a iniciar sessão.' };

    const { data: teamRow, error: findErr } = await supabase
      .from('teams')
      .select('id, code, coach_name, team_name, sport, is_team_sport, assigned_section, sessions_count')
      .eq('code', code)
      .maybeSingle();

    if (findErr) {
      if (findErr.code === 'PGRST205') {
        return { error: 'Executa supabase/teams.sql no SQL Editor para ativar equipas online.' };
      }
      return { error: 'Não foi possível procurar a equipa.' };
    }

    if (!teamRow) {
      return { error: `Nenhuma equipa encontrada com o código ${code}.` };
    }

    const { error: joinErr } = await supabase.from('team_members').upsert(
      {
        team_id: teamRow.id,
        user_id: user.id,
        name: (athleteName || user.email?.split('@')[0] || 'Atleta').trim(),
        workouts: Number(athleteStats?.workouts || 0),
        ovr: Math.min(99, Math.max(40, Math.round(Number(athleteStats?.ovr || 72)))),
        streak: Number(athleteStats?.streak || 0),
      },
      { onConflict: 'team_id,user_id' }
    );

    if (joinErr) {
      console.warn('[supabase] joinTeamByCode:', joinErr.message);
      return { error: 'Não foi possível entrar na equipa.' };
    }

    const { data: members } = await supabase
      .from('team_members')
      .select('id, user_id, name, workouts, ovr, streak')
      .eq('team_id', teamRow.id)
      .order('joined_at', { ascending: true });

    return { team: mapTeamRow(teamRow, members || []) };
  } catch {
    return { error: 'Sem ligação para entrar na equipa.' };
  }
}

export async function fetchTeamSnapshot(rawCode: string): Promise<TeamActionResult> {
  if (isLocalStorageMode()) {
    const code = rawCode.trim().toUpperCase();
    const teams = await readLocalJson<Record<string, TeamSnapshot>>(LOCAL_TEAMS_KEY, {});
    return { team: teams[code] || null };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return {};
  const code = rawCode.trim().toUpperCase();
  if (!code || code === 'DEMO') return {};

  try {
    const { data: teamRow, error } = await supabase
      .from('teams')
      .select('id, code, coach_name, team_name, sport, is_team_sport, assigned_section, sessions_count')
      .eq('code', code)
      .maybeSingle();

    if (error || !teamRow) return { team: null };

    const { data: members } = await supabase
      .from('team_members')
      .select('id, user_id, name, workouts, ovr, streak')
      .eq('team_id', teamRow.id)
      .order('joined_at', { ascending: true });

    return { team: mapTeamRow(teamRow, members || []) };
  } catch {
    return { error: 'Sem ligação para carregar a equipa.' };
  }
}

export async function leaveTeamInCloud(rawCode: string): Promise<{ ok: boolean }> {
  if (isLocalStorageMode()) {
    const code = rawCode.trim().toUpperCase();
    const session = await readLocalJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
    const teams = await readLocalJson<Record<string, TeamSnapshot>>(LOCAL_TEAMS_KEY, {});
    if (session && teams[code]) {
      teams[code].roster = teams[code].roster.filter((m) => m.userId !== session.id);
      await writeLocalJson(LOCAL_TEAMS_KEY, teams);
    }
    return { ok: true };
  }
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: true };
  const code = rawCode.trim().toUpperCase();
  if (!code || code === 'DEMO') return { ok: true };

  try {
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) return { ok: true };

    const { data: teamRow } = await supabase
      .from('teams')
      .select('id')
      .eq('code', code)
      .maybeSingle();

    if (teamRow?.id) {
      await supabase
        .from('team_members')
        .delete()
        .eq('team_id', teamRow.id)
        .eq('user_id', userId);
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function removeTeamMember(
  rawCode: string,
  memberId: string
): Promise<{ ok: boolean }> {
  const code = rawCode.trim().toUpperCase();
  if (!code || !memberId) return { ok: false };

  if (isLocalStorageMode()) {
    const teams = await readLocalJson<Record<string, TeamSnapshot>>(LOCAL_TEAMS_KEY, {});
    if (teams[code]) {
      teams[code].roster = teams[code].roster.filter(
        (m) => m.id !== memberId && m.userId !== memberId
      );
      await writeLocalJson(LOCAL_TEAMS_KEY, teams);
    }
    return { ok: true };
  }

  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false };

  try {
    if (UUID_RE.test(memberId)) {
      await supabase.from('team_members').delete().eq('id', memberId);
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function syncAthleteTeamProgress(
  rawCode: string,
  stats: { name: string; workouts: number; ovr: number; streak: number }
): Promise<TeamActionResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code || code === 'DEMO') return {};

  if (isLocalStorageMode()) {
    const session = await readLocalJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
    if (!session) return {};
    const teams = await readLocalJson<Record<string, TeamSnapshot>>(LOCAL_TEAMS_KEY, {});
    const t = teams[code];
    if (!t) return {};
    const idx = t.roster.findIndex((m) => m.userId === session.id || m.id === session.id);
    const updatedMember: TeamRosterMember = {
      id: session.id,
      userId: session.id,
      name: (stats.name || session.email.split('@')[0] || 'Atleta').trim(),
      workouts: Number(stats.workouts || 0),
      ovr: Math.min(99, Math.max(40, Math.round(Number(stats.ovr || 72)))),
      streak: Number(stats.streak || 0),
    };
    if (idx >= 0) {
      t.roster[idx] = { ...t.roster[idx], ...updatedMember };
    } else {
      t.roster.push(updatedMember);
    }
    teams[code] = t;
    await writeLocalJson(LOCAL_TEAMS_KEY, teams);
    return { team: t };
  }

  const supabase = getSupabaseClient();
  if (!supabase) return {};

  try {
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) return {};

    const { data: teamRow } = await supabase
      .from('teams')
      .select('id, code, coach_name, team_name, sport, is_team_sport, assigned_section, sessions_count')
      .eq('code', code)
      .maybeSingle();

    if (!teamRow) return {};

    await supabase
      .from('team_members')
      .update({
        name: (stats.name || 'Atleta').trim(),
        workouts: Number(stats.workouts || 0),
        ovr: Math.min(99, Math.max(40, Math.round(Number(stats.ovr || 72)))),
        streak: Number(stats.streak || 0),
      })
      .eq('team_id', teamRow.id)
      .eq('user_id', userId);

    const { data: members } = await supabase
      .from('team_members')
      .select('id, user_id, name, workouts, ovr, streak')
      .eq('team_id', teamRow.id)
      .order('joined_at', { ascending: true });

    return { team: mapTeamRow(teamRow, members || []) };
  } catch {
    return {};
  }
}
