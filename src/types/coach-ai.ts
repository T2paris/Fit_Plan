export interface CoachChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface CoachAthleteContext {
  name?: string;
  sport?: string;
  sports?: string[];
  level?: string;
  equipment?: string;
  goal?: string;
  daysPerWeek?: number;
  sessionMinutes?: number;
  limits?: string[];
  improve?: string[];
  age?: string;
  weight?: string;
  height?: string;
  planSections?: string[];
}

export interface CoachRequestPayload {
  message: string;
  history?: CoachChatTurn[];
  context?: CoachAthleteContext;
}

export interface CoachResponsePayload {
  reply?: string;
  error?: string;
}
