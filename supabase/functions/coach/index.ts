// Supabase Edge Function: FitPlan Coach IA (Produção)
// Deploy:
//   supabase secrets set GEMINI_API_KEY=AIzaSy...
//   supabase functions deploy coach
// Depois define EXPO_PUBLIC_COACH_FUNCTION_URL=https://<ref>.supabase.co/functions/v1/coach

// @ts-nocheck — Executa no runtime Deno das Supabase Edge Functions
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DEFAULT_MODEL = 'gemini-2.5-flash';
const MAX_HISTORY_TURNS = 12;
const DAILY_LIMIT = Number(Deno.env.get('COACH_DAILY_LIMIT') || '20');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function buildSystemInstruction(ctx?: Record<string, any>): string {
  const lines = [
    'És o Coach IA da FitPlan, um treinador desportivo e de preparação física.',
    'Responde SEMPRE em Português de Portugal (PT-PT), de forma clara, prática, motivadora e concisa (2 a 5 frases ou lista curta).',
    'Foca-te em treino, técnica, corrida, nutrição desportiva, suplementação básica, prevenção de lesões e recuperação.',
    'Se o atleta mencionar dor persistente, lesão aguda ou sintomas médicos, recomenda sempre avaliação por um médico ou fisioterapeuta.',
  ];

  if (ctx) {
    const profile: string[] = [];
    if (ctx.name) profile.push(`Nome: ${ctx.name}`);
    if (ctx.sport) profile.push(`Modalidade principal: ${ctx.sport}`);
    if (Array.isArray(ctx.sports) && ctx.sports.length > 1) {
      profile.push(`Outras modalidades: ${ctx.sports.join(', ')}`);
    }
    if (ctx.level) profile.push(`Nível: ${ctx.level}`);
    if (ctx.goal) profile.push(`Objetivo: ${ctx.goal}`);
    if (ctx.equipment) profile.push(`Equipamento: ${ctx.equipment}`);
    if (ctx.daysPerWeek) profile.push(`Treinos por semana: ${ctx.daysPerWeek}`);
    if (ctx.sessionMinutes) profile.push(`Duração por sessão: ${ctx.sessionMinutes} min`);
    if (ctx.age) profile.push(`Idade: ${ctx.age}`);
    if (ctx.weight) profile.push(`Peso: ${ctx.weight} kg`);
    if (ctx.height) profile.push(`Altura: ${ctx.height} cm`);
    if (Array.isArray(ctx.improve) && ctx.improve.length > 0) {
      profile.push(`Focos a melhorar: ${ctx.improve.join(', ')}`);
    }
    if (Array.isArray(ctx.limits) && ctx.limits.length > 0) {
      profile.push(`Limitações / lesões: ${ctx.limits.join(', ')}`);
    }
    if (Array.isArray(ctx.planSections) && ctx.planSections.length > 0) {
      profile.push(`Secções ativas no plano: ${ctx.planSections.join(', ')}`);
    }
    if (profile.length > 0) {
      lines.push('', 'Perfil atual do atleta:', ...profile.map((item) => `- ${item}`));
    }
  }

  return lines.join('\n');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Método não suportado.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  const authHeader = req.headers.get('Authorization') || '';

  if (!authHeader.startsWith('Bearer ')) {
    return json({ error: 'Sessão necessária. Inicia sessão para usar o Coach IA.' }, 401);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) {
    return json({ error: 'Sessão inválida ou expirada. Volta a iniciar sessão.' }, 401);
  }

  // Limite diário por utilizador (protege custos da API Gemini)
  try {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const { data: convs } = await supabase
      .from('chat_conversations')
      .select('id')
      .eq('user_id', userData.user.id);
    const convIds = (convs || []).map((c: any) => c.id);
    if (convIds.length > 0) {
      const { count } = await supabase
        .from('chat_messages')
        .select('id', { count: 'exact', head: true })
        .in('conversation_id', convIds)
        .eq('role', 'user')
        .gte('created_at', startOfDay.toISOString());
      if ((count || 0) >= DAILY_LIMIT) {
        return json(
          {
            error: `Atingiste o limite diário de ${DAILY_LIMIT} perguntas ao Coach IA. Volta amanhã!`,
          },
          429
        );
      }
    }
  } catch {
    // Não bloqueia se a tabela ainda não existir
  }

  const apiKey = (Deno.env.get('GEMINI_API_KEY') || '').trim();
  if (!apiKey) {
    return json(
      { error: 'GEMINI_API_KEY não configurada nos secrets da Edge Function.' },
      503
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Pedido JSON inválido.' }, 400);
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    return json({ error: 'Escreve uma pergunta para o Coach.' }, 400);
  }

  const history = Array.isArray(body.history)
    ? body.history
        .filter(
          (item: any) =>
            item &&
            (item.role === 'user' || item.role === 'model') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
        .slice(-MAX_HISTORY_TURNS)
        .map((item: any) => ({
          role: item.role,
          parts: [{ text: item.text.trim().slice(0, 1500) }],
        }))
    : [];

  const model = (Deno.env.get('GEMINI_MODEL') || DEFAULT_MODEL).trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  try {
    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: buildSystemInstruction(body.context) }],
        },
        contents: [
          ...history,
          { role: 'user', parts: [{ text: message.slice(0, 1500) }] },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 600,
        },
      }),
    });

    if (!geminiRes.ok) {
      const status = geminiRes.status === 429 ? 429 : 502;
      return json(
        {
          error:
            geminiRes.status === 429
              ? 'Limite de pedidos da IA atingido. Tenta novamente dentro de alguns segundos.'
              : 'Não foi possível obter resposta do serviço de IA neste momento.',
        },
        status
      );
    }

    const data = await geminiRes.json();
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((p: any) => p.text ?? '')
      .join('')
      .trim();

    if (!reply) {
      return json({ error: 'O Coach não devolveu texto. Tenta reformular a pergunta.' }, 502);
    }

    return json({ reply });
  } catch {
    return json({ error: 'Erro de ligação ao serviço de IA.' }, 502);
  }
});
