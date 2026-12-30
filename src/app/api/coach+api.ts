import type {
  CoachAthleteContext,
  CoachChatTurn,
  CoachRequestPayload,
} from '@/types/coach-ai';

const DEFAULT_MODEL = 'gemini-2.5-flash';
const MAX_HISTORY_TURNS = 12;

function buildSystemInstruction(ctx?: CoachAthleteContext): string {
  const lines = [
    'És o Coach IA da FitPlan, um treinador desportivo e de preparação física.',
    'Responde SEMPRE em Português de Portugal (PT-PT), de forma clara, prática, motivadora e concisa (ideal para ler num ecrã de telemóvel, 2 a 5 frases ou uma lista curta).',
    'Foca-te em treino, técnica, corrida, nutrição desportiva, suplementação básica, prevenção de lesões e recuperação.',
    'Se o atleta mencionar dor persistente, lesão aguda ou sintomas médicos, recomenda sempre avaliação por um médico ou fisioterapeuta.',
  ];

  if (ctx) {
    const profile: string[] = [];
    if (ctx.name) profile.push(`Nome: ${ctx.name}`);
    if (ctx.sport) profile.push(`Modalidade principal: ${ctx.sport}`);
    if (ctx.sports && ctx.sports.length > 1) {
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
    if (ctx.improve && ctx.improve.length > 0) {
      profile.push(`Focos a melhorar: ${ctx.improve.join(', ')}`);
    }
    if (ctx.limits && ctx.limits.length > 0) {
      profile.push(`Limitações / lesões: ${ctx.limits.join(', ')}`);
    }
    if (ctx.planSections && ctx.planSections.length > 0) {
      profile.push(`Secções ativas no plano: ${ctx.planSections.join(', ')}`);
    }

    if (profile.length > 0) {
      lines.push('', 'Perfil atual do atleta:', ...profile.map((item) => `- ${item}`));
    }
  }

  return lines.join('\n');
}

function sanitizeHistory(history?: CoachChatTurn[]): CoachChatTurn[] {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (item): item is CoachChatTurn =>
        Boolean(item) &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
    )
    .slice(-MAX_HISTORY_TURNS)
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 1500),
    }));
}

async function verifySupabaseBearer(request: Request): Promise<Response | null> {
  if ((process.env.EXPO_PUBLIC_AUTH_MODE || '').trim().toLowerCase() === 'local') {
    return null;
  }

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || '';
  const supabaseKey =
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    '';

  const configured =
    Boolean(supabaseUrl) &&
    Boolean(supabaseKey) &&
    !supabaseUrl.includes('teu-projeto') &&
    !supabaseKey.includes('cola_aqui');

  // Se o Supabase ainda não estiver configurado (modo local), permite pedidos sem JWT
  if (!configured) return null;

  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return Response.json(
      { error: 'Sessão necessária. Inicia sessão para usar o Coach IA.' },
      { status: 401 }
    );
  }

  try {
    const verifyRes = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/user`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!verifyRes.ok) {
      return Response.json(
        { error: 'Sessão inválida ou expirada. Volta a iniciar sessão.' },
        { status: 401 }
      );
    }
    return null;
  } catch {
    return Response.json(
      { error: 'Não foi possível validar a tua sessão no servidor.' },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const authError = await verifySupabaseBearer(request);
  if (authError) return authError;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return Response.json(
      {
        error:
          'A chave GEMINI_API_KEY não está configurada no servidor. Adiciona-a ao ficheiro .env e reinicia o Expo.',
      },
      { status: 503 }
    );
  }

  let body: CoachRequestPayload;
  try {
    body = (await request.json()) as CoachRequestPayload;
  } catch {
    return Response.json({ error: 'Pedido JSON inválido.' }, { status: 400 });
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    return Response.json({ error: 'Escreve uma pergunta para o Coach.' }, { status: 400 });
  }

  const history = sanitizeHistory(body.history);
  const contents = [
    ...history.map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    {
      role: 'user',
      parts: [{ text: message.slice(0, 1500) }],
    },
  ];

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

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
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 600,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text().catch(() => '');
      console.error('[api/coach] Gemini API error:', geminiRes.status, errText);
      const status = geminiRes.status === 429 ? 429 : 502;
      const errorMsg =
        geminiRes.status === 429
          ? 'Limite de pedidos da IA atingido. Tenta novamente dentro de alguns segundos.'
          : 'Não foi possível obter resposta do serviço de IA neste momento.';
      return Response.json({ error: errorMsg }, { status });
    }

    const data = (await geminiRes.json()) as {
      candidates?: {
        content?: {
          parts?: { text?: string }[];
        };
      }[];
    };

    const reply = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();

    if (!reply) {
      return Response.json(
        { error: 'O Coach não devolveu texto. Tenta reformular a pergunta.' },
        { status: 502 }
      );
    }

    return Response.json({ reply });
  } catch (err) {
    console.error('[api/coach] Unexpected error:', err);
    return Response.json(
      { error: 'Erro de ligação ao serviço de IA.' },
      { status: 502 }
    );
  }
}
