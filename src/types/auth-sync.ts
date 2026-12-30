export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthSessionResult {
  configured: boolean;
  user: AuthUser | null;
  error?: string;
}

export interface AuthActionResult {
  user: AuthUser | null;
  needsEmailConfirmation?: boolean;
  error?: string;
}

export interface CloudUserState {
  role?: 'atleta' | 'coach';
  avatarUrl?: string | null;
  onboarded?: boolean;
  name?: string;
  sport?: string;
  sports?: string[];
  improve?: Record<string, string[]>;
  lvl?: number;
  eq?: number;
  age?: string;
  weight?: string;
  height?: string;
  goal?: string;
  days?: number;
  sessMin?: number;
  limits?: string[];
  done?: Record<string, boolean>;
  exLoads?: Record<string, { load: number; reps: number }>;
  chat?: [string, string][];
  runHistory?: any[];
  reminder?: boolean;
  watchSync?: boolean;
  coachProfile?: any;
  roster?: any[];
  team?: any;
  scorePoints?: number;
  streakDays?: number;
  lastActivityOn?: string | null;
  subscription?: {
    tier: 'free' | 'pro';
    plan: 'monthly' | 'annual' | null;
    status: 'inactive' | 'trialing' | 'active' | 'canceled';
    expiresAt: string | null;
  };
}

export interface CloudLoadResult {
  state: CloudUserState | null;
  updatedAt?: string | null;
  error?: string;
}

export interface LeaderboardRow {
  userId: string;
  name: string;
  avatarUrl: string | null;
  points: number;
  streak: number;
  completed: number;
  runs: number;
  distanceKm: number;
  isMe: boolean;
}

export interface LeaderboardResult {
  rows: LeaderboardRow[];
  error?: string;
}

export interface AvatarUploadResult {
  url?: string;
  error?: string;
}

export interface TeamRosterMember {
  id: string;
  userId?: string | null;
  name: string;
  workouts: number;
  ovr: number;
  streak: number;
}

export interface TeamSnapshot {
  id?: string;
  code: string;
  coachName: string;
  teamName: string;
  sport: string;
  team?: boolean;
  assigned: number | null;
  sessions: number;
  roster: TeamRosterMember[];
}

export interface TeamActionResult {
  team?: TeamSnapshot | null;
  error?: string;
}

export interface CloudSaveResult {
  ok: boolean;
  updatedAt?: string;
  error?: string;
}
