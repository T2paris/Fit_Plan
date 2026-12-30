export type SubscriptionTier = 'free' | 'pro';
export type BillingPlan = 'monthly' | 'annual';

export interface SubscriptionState {
  tier: SubscriptionTier;
  plan: BillingPlan | null;
  status: 'inactive' | 'trialing' | 'active' | 'canceled';
  expiresAt: string | null;
}

export const FREE_DAILY_AI_LIMIT = 5;
export const FREE_COACH_MAX_ATHLETES = 5;

export const FITPLAN_PLANS = {
  monthly: {
    id: 'fitplan_pro_monthly',
    label: 'Mensal',
    price: '€9,99',
    period: '/mês',
    sublabel: '7 dias grátis · cancela quando quiseres',
    trialDays: 7,
    badge: null as string | null,
  },
  annual: {
    id: 'fitplan_pro_annual',
    label: 'Anual',
    price: '€59,99',
    period: '/ano',
    sublabel: '€4,99/mês · 7 dias grátis',
    trialDays: 7,
    badge: 'Poupa 50%',
  },
} as const;

export const COACH_PLANS = {
  monthly: {
    id: 'fitplan_coach_monthly',
    label: 'Mensal',
    price: '€19,99',
    period: '/mês',
    sublabel: '7 dias grátis · atletas ilimitados',
    trialDays: 7,
    badge: null as string | null,
  },
  annual: {
    id: 'fitplan_coach_annual',
    label: 'Anual',
    price: '€149,99',
    period: '/ano',
    sublabel: '€12,50/mês · 7 dias grátis',
    trialDays: 7,
    badge: 'Poupa 37%',
  },
} as const;

export const DEFAULT_SUBSCRIPTION: SubscriptionState = {
  tier: 'free',
  plan: null,
  status: 'inactive',
  expiresAt: null,
};

export function isProActive(sub?: SubscriptionState | null): boolean {
  if (!sub || sub.tier !== 'pro') return false;
  if (sub.status !== 'active' && sub.status !== 'trialing') return false;
  if (sub.expiresAt) {
    const exp = Date.parse(sub.expiresAt);
    if (Number.isFinite(exp) && exp < Date.now()) return false;
  }
  return true;
}

// Em desenvolvimento/Expo Go ativa localmente o período de teste.
// Para publicação nas lojas (EAS Build), ligar a RevenueCat (`react-native-purchases`).
export async function startProSubscription(
  plan: BillingPlan,
  role: 'atleta' | 'coach' = 'atleta'
): Promise<{ ok: boolean; subscription?: SubscriptionState; message: string }> {
  const days = plan === 'annual' ? 365 : 30;
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();
  const subscription: SubscriptionState = {
    tier: 'pro',
    plan,
    status: 'trialing',
    expiresAt,
  };
  const label = role === 'coach' ? 'FitPlan Coach' : 'FitPlan Pro';
  const catalog = role === 'coach' ? COACH_PLANS : FITPLAN_PLANS;
  return {
    ok: true,
    subscription,
    message: `${label} (${catalog[plan].label}) ativado com 7 dias grátis!`,
  };
}

export async function cancelProSubscription(): Promise<{
  ok: boolean;
  subscription: SubscriptionState;
  message: string;
}> {
  return {
    ok: true,
    subscription: DEFAULT_SUBSCRIPTION,
    message: 'Voltaste ao plano FitPlan Grátis.',
  };
}
