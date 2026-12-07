// @ts-nocheck
'use dom';

import React, { useState, useEffect, useRef } from 'react';
import { LOGO_FULL } from '../constants/logo';
import { IMG_BASKET, IMG_GYM, IMG_ATHLETE } from '../constants/images';

// ── 0. ARMAZENAMENTO SEGURO RESILIENTE A WEBVIEWS ──
const storage = (() => {
  try {
    const ls = typeof window !== 'undefined' ? window.localStorage : null;
    if (ls) {
      const probe = '__ft_probe__';
      ls.setItem(probe, '1');
      ls.removeItem(probe);
      return ls;
    }
  } catch { }
  const mem = new Map();
  return {
    getItem: (k: string) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k: string, v: string) => { mem.set(k, String(v)); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => { mem.clear(); },
  };
})();

// ── 1. ÍCONES VETORIAIS SVG DO DESIGN (INCLUI STRAVA & RUNNING) ──
const P: Record<string, string> = {
  plano: '<path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z"/><path d="m9 15 2 2 4-4"/>',
  rank: '<path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8"/>',
  coach: '<path d="M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1H10l-4 4v-4H5a1 1 0 01-1-1V6a1 1 0 011-1z"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  fire: '<path d="M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  ok: '<path d="m6 12 4 4 8-8"/>',
  warn: '<path d="M12 4 3 20h18L12 4zM12 10v4M12 17v.5"/>',
  gravar: '<circle cx="12" cy="12" r="9" stroke="currentColor"/><circle cx="12" cy="12" r="4" fill="currentColor"/>',
  play: '<polygon points="8 5 19 12 8 19 8 5" fill="currentColor"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  trophy: '<path d="M6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2M4 22h16M10 14.66V17c0 .55-.45 1-1 1H8c-.55 0-1 .45-1 1v1c0 .55.45 1 1 1h8c.55 0 1-.45 1-1v-1c0-.55-.45-1-1-1h-1c-.55 0-1-.45-1-1v-2.34M7 3h10v6a5 5 0 0 1-10 0V3z"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a4.5 4.5 0 0 0 0-9H7a4 4 0 0 1 0-8h11"/><circle cx="18" cy="5" r="3"/>',
  satellite: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"/><circle cx="12" cy="12" r="3"/>',
  atletas: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a5 5 0 015-5h2a5 5 0 015 5v1"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14h1a4 4 0 014 4v2"/>',
};

const Icon = ({ name, size = 22 }: { name: string; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: P[name] || '' }}
  />
);

// ── 2. DADOS DO PLANO: MULTIDESPORTO VS CORRIDA (STRAVA) ──
const BASKETBALL_D = [
  {
    n: 'Musculação',
    c: 'var(--lime)',
    g: 'Força',
    it: [
      ['Supino plano com barra ou halteres', '4 séries × 10–12 reps · sobrecarga máxima'],
      ['Press de ombros com halteres', '3 × 10–12 · amplitude total'],
      ['Extensões de tríceps na polia', '3 × 12–15 · contração máxima'],
      ['Aberturas com halteres', '3 × 12 · estiramento controlado'],
      ['Elevações laterais ligeiras', '3 × 15 · sem balanço do tronco'],
      ['Prancha abdominal isométrica', '3 × 45 s · core ativo'],
    ],
  },
  {
    n: 'Treino técnico',
    c: 'var(--coral)',
    g: 'Drible',
    it: [
      ['Drills de drible estático a 2 bolas', '15 min · precisão motora'],
      ['Form shooting a 1–2 m do cesto', '20 min · repetição consistente', 'Lançamento +0.8'],
      ['Mobilidade e ativação dinâmica', '10 min · flexibilidade funcional', 'Drible +0.5'],
    ],
  },
  {
    n: 'Salto e pliometria',
    c: 'var(--ice)',
    g: 'Salto',
    it: [
      ['Spanish squat isométrico', '4 × 45 s · banda grossa atrás do joelho', 0, 1],
      ['Box step-downs controlados', '3 × 10 por perna · descida de 3 s, sem impacto', 0, 1],
      ['Pogo hops em solo macio', '3 × 15 · baixa amplitude, sem dor no tendão'],
      ['Wall sit isométrico com calcanhar alto', '3 × 45 s · fortalece o tendão'],
    ],
  },
  {
    n: 'Recuperação',
    c: 'var(--lime)',
    g: 'Resistência',
    it: [
      ['Libertação miofascial com rolo', '10 min · gémeos, quadríceps, banda iliotibial e glúteos'],
      ['Alongamentos estáticos e mobilidade', '10 min · respiração diafragmática profunda'],
      ['Banho de contraste frio/quente', '6 min · reduz a inflamação'],
    ],
  },
  {
    n: 'Nutrição',
    c: 'var(--coral)',
    g: 'Resistência',
    it: [
      ['Pequeno-almoço de alta energia', 'Omelete (3 claras + 1 ovo), espinafres, chá verde'],
      ['Almoço de performance', '160 g de peixe grelhado, batata-doce, salada'],
      ['Lanche pré-treino (60–90 min antes)', 'Iogurte grego, nozes, banana'],
      ['Jantar de reparação', 'Salmão ou carne magra, legumes salteados, abacate'],
    ],
  },
  {
    n: 'Suplementos',
    c: 'var(--ice)',
    g: 'Resistência',
    it: [
      ['Creatina monohidratada (5 g)', 'Diário · potência neuromuscular', 0, 1],
      ['Whey isolada (30 g)', 'Logo após o treino'],
      ['Colagénio + vitamina C (15 g)', '45 min antes dos saltos · reforça o tendão', 0, 1],
      ['Magnésio bisglicinato (300 mg)', 'Antes de deitar · sono profundo'],
    ],
  },
];

const RUNNING_D = [
  {
    n: 'Corrida e ritmo',
    c: 'var(--strava)',
    g: 'Pace',
    it: [
      ['Aquecimento dinâmico e trote suave', '10 min · ativação de passadas e mobilidade'],
      ['Treino de Ritmo / Fartlek Strava (5 km)', 'Alternar 500m ritmo 4:50/km com 200m trote', 'Pace +1.2'],
      ['Tiros de velocidade (6 × 150m)', 'Máxima aceleração e impulsão dos pés', 'Pace +0.9'],
      ['Arrefecimento e volta à calma', '8 min · trote de regeneração e respiração'],
    ],
  },
  {
    n: 'Fortalecimento de pernas',
    c: 'var(--lime)',
    g: 'Força Pernas',
    it: [
      ['Agachamento búlgaro unilateral', '3 séries × 10 reps/perna · equilíbrio e força'],
      ['Elevação excêntrica de gémeos e sóleo', '4 × 15 reps · descida de 4s, protege tendão', 0, 1],
      ['Ponte de glúteos e posterior', '3 × 12 reps · propulsão mecânica da passada'],
      ['Prancha e core anti-rotação', '3 × 45 s · estabilidade e postura de corrida'],
    ],
  },
  {
    n: 'Técnica e cadência',
    c: 'var(--ice)',
    g: 'Cadência',
    it: [
      ['Drills de cadência 180 spm', '3 × 45 s · contacto no médio-pé, sem aterragem no calcanhar'],
      ['A-Skips e skipping dinâmico', '12 min · reatividade elástica do tornozelo', 0, 1],
      ['Mobilidade de anca e flexores', '10 min · amplitude e soltura de passada'],
    ],
  },
  {
    n: 'Recuperação do corredor',
    c: 'var(--lime)',
    g: 'Recuperação',
    it: [
      ['Libertação miofascial com rolo', '12 min · gémeos, banda iliotibial e fáscia plantar'],
      ['Alongamentos estáticos profundos', '10 min · isquiotibiais e quadríceps'],
      ['Banho de contraste ou imersão fria', '6 min · redução de microlesões por impacto'],
    ],
  },
  {
    n: 'Nutrição & Eletrólitos',
    c: 'var(--coral)',
    g: 'Resistência',
    it: [
      ['Pré-corrida: Hidratos de rápida absorção', 'Banana com mel ou torrada com compota (60m antes)'],
      ['Hidratação com sais minerais', '500 ml de água com eletrólitos antes da saída'],
      ['Pós-corrida: Janela anabólica', 'Iogurte grego com fruta ou batido de proteína'],
      ['Jantar reparador', 'Salmão fresco, batata-doce e vegetais ricos em magnésio'],
    ],
  },
  {
    n: 'Suplementos de endurance',
    c: 'var(--ice)',
    g: 'Resistência',
    it: [
      ['Eletrólitos e sais minerais', 'Durante e após corridas superiores a 40 minutos'],
      ['Beta-Alanina (3 g)', 'Tampão do ácido lático e resistência à fadiga'],
      ['Colagénio hidrolisado + Vitamina C (15 g)', '45 min antes da corrida · proteção articular', 0, 1],
      ['Magnésio bisglicinato (300 mg)', 'Antes de deitar · prevenção de cãibras noturnas'],
    ],
  },
];

const RUNNING_DAYS = [
  ['2ª', 'Segunda-feira', 'Sessão Strava: 5 km ritmo e velocidade'],
  ['3ª', 'Terça-feira', 'Fortalecimento de pernas e core', 4],
  ['4ª', 'Quarta-feira', 'Tiros de cadência e aceleração', 3],
  ['5ª', 'Quinta-feira', 'Recuperação ativa e regeneração', -1],
  ['6ª', 'Sexta-feira', 'Longão de fim de semana (8 km)', 5],
];

const SCH = [
  ['08:00', 'Refeição pré-treino e hidratação'],
  ['10:00', 'Aquecimento e ativação de passadas'],
  ['11:00', 'Sessão principal de corrida'],
  ['12:30', 'Shake pós-treino e reposição'],
  ['17:00', 'Recuperação ativa e rolo de espuma'],
];

// Radar & atributos
const BASKETBALL_AX = ['Drible', 'Lançamento', 'Salto', 'Força', 'Resistência'];
const BASKETBALL_VALS = [74, 76, 72, 78, 79];

const RUNNING_AX = ['Pace / Vel', 'Resistência', 'Cadência', 'Força Pernas', 'Recuperação'];
const RUNNING_VALS = [82, 88, 80, 76, 84];

const BASKETBALL_LG = [
  ['Lucas “Skywalker” Mendes', 'Porto', 18, 89],
  ['Diogo “Sniper” Silva', 'Lisboa', 12, 85],
  ['Tiago “Flash” Santos', 'Coimbra', 9, 81],
  ['Tito (tu)', 'A tua cidade', 0, 78],
  ['André “Dunk” Ferreira', 'Braga', 6, 77],
  ['Rafael “Lockdown” Costa', 'Faro', 5, 73],
];

const RUNNING_LG = [
  ['Pedro “Marathon” Pires', 'Lisboa', 24, 91],
  ['Sofia “Cadence” Ramos', 'Porto', 19, 86],
  ['Gonçalo “Sub-4” Martins', 'Coimbra', 14, 83],
  ['Tito (tu)', 'A tua cidade', 0, 80],
  ['Beatriz “Trail” Lopes', 'Braga', 9, 77],
  ['João Vieira', 'Faro', 6, 74],
];

const R: Record<string, string> = {
  'Como aquecer?':
    'Começa com 5 minutos de mobilidade de anca e tornozelo e depois faz 2 séries leves dos exercícios do dia. Só avanças para os saltos quando o joelho estiver quente e sem dor.',
  'O que comer pré-treino?':
    'Hidratos fáceis de digerir e pouca gordura, 60 a 90 minutos antes. O teu plano sugere iogurte grego com banana e nozes.',
  'Dor no joelho':
    'Reduz a carga e fica pelos exercícios isométricos do plano (spanish squat e wall sit). Se a dor continuar ou piorar, fala com um fisioterapeuta antes de voltar a saltar.',
  'Qual o meu ritmo ideal de corrida?':
    'Para corridas contínuas em Zona 2, corre a um ritmo em que consigas falar sem perder o fôlego. Para treinos intervalados (Fartlek), aperta o ritmo para 4:45–5:00/km nos tiros!',
  'Como melhorar a cadência?':
    'Tenta manter 175 a 180 passos por minuto. Passadas mais curtas reduzem a força de impacto no joelho em até 20%.',
};

const LV = [
  '2–3 séries, cargas moderadas',
  '3–4 séries, progressão semanal',
  '4–5 séries, cargas pesadas e drop sets',
];
const EQ = ['Elásticos e peso corporal', 'Halteres e banco', 'Equipamento completo'];

// Recolha de dados (onboarding)
const SPORTS = ['Corrida', 'Basquetebol', 'Futebol', 'Voleibol'];
const IMPROVE: Record<string, string[]> = {
  Corrida: ['Ritmo / velocidade', 'Resistência', 'Cadência', 'Ganho de força', 'Recuperação', 'Prevenir lesões'],
  Basquetebol: ['Drible', 'Lançamento', 'Melhoria de salto', 'Ganho de força', 'Resistência', 'Defesa'],
  Futebol: ['Velocidade', 'Remate', 'Passe', 'Melhoria de salto', 'Ganho de força', 'Resistência', 'Agilidade'],
  Voleibol: ['Melhoria de salto', 'Serviço', 'Receção', 'Bloco', 'Ganho de força', 'Agilidade'],
};
const GOALS = ['Melhorar o desempenho', 'Ganhar força', 'Melhorar o salto', 'Perder peso', 'Ganhar massa muscular', 'Mais resistência'];
const LIMITS = ['Joelho', 'Costas', 'Tornozelo', 'Ombro', 'Tendões', 'Nenhuma'];
const OB_STEPS = 6;

// ── MODO COACH: modalidades de equipa, pontuação e dados de demonstração ──
const TEAM_SPORTS = ['Basquetebol', 'Futebol', 'Voleibol'];
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const genCode = () => {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)];
  return `FP-${s}`;
};
// Pontuação combinada: 30% treinos concluídos, 30% assiduidade, 25% OVR, 15% sequência de dias
const athleteParts = (a: any, sessions: number) => ({
  treinos: Math.min(100, a.workouts * 5),
  assiduidade: sessions ? Math.min(100, (a.workouts / sessions) * 100) : 0,
  ovr: Math.min(99, a.ovr),
  sequencia: Math.min(100, a.streak * 10),
});
const athleteScore = (a: any, sessions: number) => {
  const p = athleteParts(a, sessions);
  return Math.round(0.3 * p.treinos + 0.3 * p.assiduidade + 0.25 * p.ovr + 0.15 * p.sequencia);
};
const readRegistry = (): Record<string, any> => {
  try { return JSON.parse(storage.getItem('ft_teams')) || {}; } catch { return {}; }
};
const DEMO_TEAM = {
  code: 'DEMO',
  coachName: 'Treinador Demo',
  teamName: 'Dragões Sub-18',
  sport: 'Basquetebol',
  assigned: 0,
  sessions: 6,
  roster: [
    { id: 'd1', name: 'Lucas Mendes', ovr: 74, workouts: 6, streak: 6 },
    { id: 'd2', name: 'Diogo Silva', ovr: 72, workouts: 5, streak: 4 },
    { id: 'd3', name: 'Tiago Santos', ovr: 70, workouts: 5, streak: 5 },
    { id: 'd4', name: 'André Ferreira', ovr: 68, workouts: 4, streak: 2 },
    { id: 'd5', name: 'Rafael Costa', ovr: 71, workouts: 6, streak: 6 },
    { id: 'd6', name: 'Miguel Rocha', ovr: 66, workouts: 3, streak: 0 },
    { id: 'd7', name: 'João Pinto', ovr: 69, workouts: 4, streak: 3 },
    { id: 'd8', name: 'Pedro Alves', ovr: 65, workouts: 2, streak: 1 },
  ],
};

// Helper geométrico do radar
const pt = (i: number, r: number): [number, number] => {
  const a = ((-90 + 72 * i) * Math.PI) / 180;
  return [+(120 + r * Math.cos(a)).toFixed(1), +(105 + r * Math.sin(a)).toFixed(1)];
};

// Traçado realista do circuito GPS da corrida (320x180)
const ROUTE_PTS: [number, number][] = [
  [45, 145], [58, 125], [78, 105], [105, 90], [135, 82],
  [168, 76], [200, 68], [235, 58], [265, 52], [282, 65],
  [272, 92], [255, 115], [232, 134], [200, 146], [165, 150],
  [130, 146], [95, 148], [65, 152], [45, 145],
];

// Cálculo de distância Haversine para GPS real
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Formatadores Strava
const formatTime = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

const formatPace = (sec: number, dist: number) => {
  if (dist <= 0.05) return '--:--';
  const paceSec = Math.round(sec / dist);
  const m = Math.floor(paceSec / 60);
  const s = paceSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

// ── 3. COMPONENTE FITPLAN MOBILE COM SISTEMA STRAVA ──
export default function FitPlanMobile({
  confirmAction,
}: {
  confirmAction?: (message: string) => Promise<boolean>;
  dom?: import('expo/dom').DOMProps;
}) {
  // Estados de navegação
  const [tab, setTab] = useState<number>(0);
  const [day, setDay] = useState<number | null>(null);
  const [sec, setSec] = useState<number>(0);
  const [week, setWeek] = useState<number>(1);

  // Estados de perfil
  const [name, setName] = useState<string>(() => {
    try { return JSON.parse(storage.getItem('ft_name')) || 'Tito'; } catch { return 'Tito'; }
  });
  const [sport, setSport] = useState<string>(() => {
    try { return JSON.parse(storage.getItem('ft_sport')) || 'Basquetebol'; } catch { return 'Basquetebol'; }
  });
  const [lvl, setLvl] = useState<number>(() => {
    try { const v = storage.getItem('ft_lvl'); return v !== null ? Number(v) : 2; } catch { return 2; }
  });
  const [eq, setEq] = useState<number>(() => {
    try { const v = storage.getItem('ft_eq'); return v !== null ? Number(v) : 0; } catch { return 0; }
  });
  const [done, setDone] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(storage.getItem('ft_done')) || {}; } catch { return {}; }
  });

  // Estados do Chat Coach
  const [chat, setChat] = useState<[string, string][]>(() => {
    try {
      return JSON.parse(storage.getItem('ft_chat')) || [
        ['c', 'Olá! Sou o teu coach FitPlan. Pergunta-me o que quiseres sobre treino, corrida, nutrição ou recuperação.'],
      ];
    } catch {
      return [['c', 'Olá! Sou o teu coach FitPlan. Pergunta-me o que quiseres sobre treino, corrida, nutrição ou recuperação.']];
    }
  });
  const [chatInput, setChatInput] = useState<string>('');
  // Dados recolhidos no ecrã inicial
  const [obStep, setObStep] = useState<number>(0);
  const [sports, setSports] = useState<string[]>(() => {
    try { const v = JSON.parse(storage.getItem('ft_sports')); if (Array.isArray(v) && v.length) return v; } catch {}
    try { const v = JSON.parse(storage.getItem('ft_sport')); if (v) return [v]; } catch {}
    return [];
  });
  const [improve, setImprove] = useState<Record<string, string[]>>(() => {
    try { return JSON.parse(storage.getItem('ft_improve')) || {}; } catch { return {}; }
  });
  const [age, setAge] = useState<string>(() => { try { return storage.getItem('ft_age') || ''; } catch { return ''; } });
  const [weight, setWeight] = useState<string>(() => { try { return storage.getItem('ft_weight') || ''; } catch { return ''; } });
  const [height, setHeight] = useState<string>(() => { try { return storage.getItem('ft_height') || ''; } catch { return ''; } });
  const [goal, setGoal] = useState<string>(() => { try { return storage.getItem('ft_goal') || GOALS[0]; } catch { return GOALS[0]; } });
  const [days, setDays] = useState<number>(() => { try { const v = storage.getItem('ft_days'); return v !== null ? Number(v) : 4; } catch { return 4; } });
  const [sessMin, setSessMin] = useState<number>(() => { try { const v = storage.getItem('ft_sessmin'); return v !== null ? Number(v) : 60; } catch { return 60; } });
  const [limits, setLimits] = useState<string[]>(() => {
    try { return JSON.parse(storage.getItem('ft_limits')) || []; } catch { return []; }
  });
  const [onboarded, setOnboarded] = useState<boolean>(() => {
    try {
      const v = storage.getItem('ft_onboarded');
      if (v !== null) return v === '1';
      return storage.getItem('ft_name') !== null;
    } catch { return true; }
  });
  const [toastMsg, setToastMsg] = useState<string>('');
  const [toastOn, setToastOn] = useState<boolean>(false);
  const [resetPending, setResetPending] = useState<boolean>(false);
  const [reminder, setReminder] = useState<boolean>(() => {
    try { return storage.getItem('ft_reminder') === '1'; } catch { return false; }
  });
  const [watchSync, setWatchSync] = useState<boolean>(() => {
    try { return storage.getItem('ft_watch') === '1'; } catch { return false; }
  });

  // ── MODO TREINO (ecrã "Exercício N" do design) ──
  const [player, setPlayer] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [confirmEnd, setConfirmEnd] = useState<boolean>(false);

  // ── MODO COACH / EQUIPA ──
  const [role, setRole] = useState<'atleta' | 'coach'>(() => {
    try { return storage.getItem('ft_role') === 'coach' ? 'coach' : 'atleta'; } catch { return 'atleta'; }
  });
  const [coachProfile, setCoachProfile] = useState<any>(() => {
    try { return JSON.parse(storage.getItem('ft_coach')) || null; } catch { return null; }
  });
  const [roster, setRoster] = useState<any[]>(() => {
    try { return JSON.parse(storage.getItem('ft_roster')) || []; } catch { return []; }
  });
  const [team, setTeam] = useState<any>(() => {
    try { return JSON.parse(storage.getItem('ft_team')) || null; } catch { return null; }
  });
  const [obRole, setObRole] = useState<null | 'atleta' | 'coach'>(null);
  const [coStep, setCoStep] = useState<number>(0);
  const [coTeam, setCoTeam] = useState<string>('');
  const [coSport, setCoSport] = useState<string>('Basquetebol');
  const [coSize, setCoSize] = useState<string>('12');
  const [joinCode, setJoinCode] = useState<string>('');
  const [sessOpen, setSessOpen] = useState<boolean>(false);
  const [att, setAtt] = useState<Record<string, boolean>>({});
  const [newAth, setNewAth] = useState<string>('');
  const [expAth, setExpAth] = useState<string | null>(null);
  const [rankView, setRankView] = useState<'liga' | 'equipa'>('liga');

  // ── ESTADOS STRAVA RUN TRACKER ──
  const [runState, setRunState] = useState<'idle' | 'running' | 'paused' | 'finished'>('idle');
  const [runDistance, setRunDistance] = useState<number>(0);
  const [runSeconds, setRunSeconds] = useState<number>(0);
  const [runElevation, setRunElevation] = useState<number>(0);
  const [runCadence, setRunCadence] = useState<number>(168);
  const [runBpm, setRunBpm] = useState<number>(152);
  const [runSplits, setRunSplits] = useState<{ km: number; pace: string; elev: string }[]>([]);
  const [runTitle, setRunTitle] = useState<string>('Corrida com FitPlan Strava 🏃');
  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [runHistory, setRunHistory] = useState<any[]>(() => {
    try {
      return JSON.parse(storage.getItem('ft_run_history')) || [
        {
          id: 'sample-1',
          date: 'Ontem às 18:20',
          title: 'Treino de Ritmo 5 km 🏃',
          distance: '5.14',
          time: '25:42',
          pace: '5:00',
          kcal: 350,
          elev: '+38 m',
        },
      ];
    } catch {
      return [];
    }
  });

  const mainRef = useRef<HTMLDivElement>(null);

  const isRunning = sport === 'Corrida';
  const BASE_D = isRunning ? RUNNING_D : BASKETBALL_D;
  const sportImp = improve[sport] || [];
  const activeImp = sportImp.length ? sportImp : Object.values(improve).flat();
  const wantsStrength =
    role === 'coach' ||
    activeImp.some((x) => /força/i.test(x)) ||
    goal === 'Ganhar força' ||
    goal === 'Ganhar massa muscular';
  const wantsJump =
    role === 'coach' ||
    activeImp.some((x) => /salto/i.test(x)) ||
    goal === 'Melhorar o salto';
  const D = BASE_D.filter((s) => {
    if (!wantsStrength && (s.n === 'Musculação' || s.n === 'Fortalecimento de pernas')) return false;
    if (!wantsJump && s.n === 'Salto e pliometria') return false;
    return true;
  });
  const ALL = D.reduce((a, s) => a + s.it.length, 0);
  const DAYS = isRunning
    ? RUNNING_DAYS.map((d, i) => (i === 1 && !wantsStrength ? ['3ª', 'Terça-feira', 'Técnica de corrida e core', 3] : d))
    : [
        ['2ª', 'Segunda-feira', wantsStrength ? 'Força superior e fundações' : `${sport} · treino técnico e base`],
        ['3ª', 'Terça-feira', 'Habilidades técnicas', Math.min(3, ALL)],
        ['4ª', 'Quarta-feira', wantsJump ? 'Pernas pesadas e impulsão' : wantsStrength ? 'Força inferior e core' : 'Agilidade e resistência', Math.min(wantsJump ? 9 : 6, ALL)],
        ['5ª', 'Quinta-feira', 'Recuperação ativa e regeneração', -1],
        ['6ª', 'Sexta-feira', wantsStrength ? 'Puxadas, costas e potência' : 'Resistência e treino técnico', Math.min(12, ALL)],
      ];
  const ax = isRunning ? RUNNING_AX : BASKETBALL_AX;
  const vals = isRunning ? RUNNING_VALS : BASKETBALL_VALS;
  const LG = isRunning ? RUNNING_LG : BASKETBALL_LG;

  // Sincronização LocalStorage
  useEffect(() => {
    try {
      storage.setItem('ft_name', JSON.stringify(name));
      storage.setItem('ft_sport', JSON.stringify(sport));
      storage.setItem('ft_lvl', String(lvl));
      storage.setItem('ft_eq', String(eq));
      storage.setItem('ft_done', JSON.stringify(done));
      storage.setItem('ft_chat', JSON.stringify(chat));
      storage.setItem('ft_run_history', JSON.stringify(runHistory));
      storage.setItem('ft_onboarded', onboarded ? '1' : '0');
      storage.setItem('ft_sports', JSON.stringify(sports));
      storage.setItem('ft_improve', JSON.stringify(improve));
      storage.setItem('ft_age', age);
      storage.setItem('ft_weight', weight);
      storage.setItem('ft_height', height);
      storage.setItem('ft_goal', goal);
      storage.setItem('ft_days', String(days));
      storage.setItem('ft_sessmin', String(sessMin));
      storage.setItem('ft_limits', JSON.stringify(limits));
      storage.setItem('ft_reminder', reminder ? '1' : '0');
      storage.setItem('ft_watch', watchSync ? '1' : '0');
      storage.setItem('ft_role', role);
      storage.setItem('ft_coach', JSON.stringify(coachProfile));
      storage.setItem('ft_roster', JSON.stringify(roster));
      storage.setItem('ft_team', JSON.stringify(team));
    } catch {}
  }, [role, coachProfile, roster, team, reminder, watchSync, name, sport, lvl, eq, done, chat, runHistory, onboarded, sports, improve, age, weight, height, goal, days, sessMin, limits]);

  // Publica a equipa do coach no registo local para os atletas a poderem acompanhar (só leitura)
  useEffect(() => {
    if (role !== 'coach' || !coachProfile) return;
    try {
      const reg = readRegistry();
      reg[coachProfile.code] = {
        code: coachProfile.code,
        coachName: name,
        teamName: coachProfile.teamName,
        sport: coachProfile.sport,
        assigned: coachProfile.assigned,
        sessions: coachProfile.sessions,
        roster,
      };
      storage.setItem('ft_teams', JSON.stringify(reg));
    } catch {}
  }, [role, coachProfile, roster, name]);

  const [toastKey, setToastKey] = useState<number>(0);
  useEffect(() => {
    if (!toastOn) return;
    const t = setTimeout(() => setToastOn(false), 2400);
    return () => clearTimeout(t);
  }, [toastOn, toastKey]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    setToastKey((k) => k + 1);
  };

  const cnt = (i: number) => (D[i] ? D[i].it.filter((_, j) => done[`${D[i].n}-${j}`]).length : 0);
  const tot = () => D.reduce((a, _, i) => a + cnt(i), 0);
  const pc = (i: number) => (D[i] ? Math.round((100 * cnt(i)) / D[i].it.length) : 0);

  const toggleCheck = (k: string) => {
    const next = !done[k];
    const newDone = { ...done, [k]: next };
    setDone(newDone);
    const newTot = D.reduce((a, s) => a + s.it.filter((_, j) => newDone[`${s.n}-${j}`]).length, 0);
    if (next && newTot === ALL) {
      showToast('Treino concluído. Bom trabalho! 🏆');
    }
  };

  // ── MODO TREINO: séries, carga, repetições e descanso ──
  const parseEx = (detail: string) => {
    const m = /^(\d+)\s*(?:séries\s*)?×/i.exec(detail || '');
    const r = /×\s*(\d+)/.exec(detail || '');
    return { sets: m ? Number(m[1]) : 1, reps: r ? Number(r[1]) : 10 };
  };
  const fmtMS = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const startPlayer = (s = 0) => {
    const secIdx = s < D.length ? s : 0;
    const ex = parseEx(D[secIdx].it[0][1]);
    setPlayer({ sec: secIdx, idx: 0, set: 1, sets: ex.sets, reps: ex.reps, load: 20, resting: false, rest: 0, restTotal: 60, doneSets: 0, kg: 0, elapsed: 0 });
    setConfirmEnd(false);
    setSummary(null);
  };

  const finishWorkout = (p: any) => {
    setSummary({ elapsed: p.elapsed, sets: p.doneSets, kg: Math.round(p.kg), sec: p.sec });
    setPlayer(null);
    setConfirmEnd(false);
  };

  const completeSet = () => {
    if (!player) return;
    const secObj = D[player.sec] || D[0];
    const doneSets = player.doneSets + 1;
    const kg = player.kg + player.load * player.reps;
    if (player.set < player.sets) {
      setPlayer({ ...player, set: player.set + 1, doneSets, kg, resting: true, rest: 60, restTotal: 60 });
      return;
    }
    setDone((d) => ({ ...d, [`${secObj.n}-${player.idx}`]: true }));
    const next = player.idx + 1;
    if (next < secObj.it.length) {
      const ex = parseEx(secObj.it[next][1]);
      setPlayer({ ...player, idx: next, set: 1, sets: ex.sets, reps: ex.reps, doneSets, kg, resting: true, rest: 90, restTotal: 90 });
    } else {
      finishWorkout({ ...player, doneSets, kg });
      showToast('Treino concluído. Bom trabalho! 🏆');
    }
  };

  const hasPlayer = !!player;
  useEffect(() => {
    if (!hasPlayer) return;
    if (mainRef.current) mainRef.current.scrollTop = 0;
    const t = setInterval(() => {
      setPlayer((p: any) => {
        if (!p) return p;
        const rest = p.resting ? Math.max(0, p.rest - 1) : 0;
        return { ...p, elapsed: p.elapsed + 1, rest, resting: p.resting && rest > 0 };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [hasPlayer]);

  // ── LOOP DO CRONÓMETRO E GPS STRAVA ──
  useEffect(() => {
    let interval: any = null;
    if (runState === 'running') {
      interval = setInterval(() => {
        setRunSeconds((s) => s + 1);

        if (isSimulating) {
          // Incrementa distância (~0.0033 km/s = ~5:03/km)
          setRunDistance((d) => {
            const nextD = Number((d + 0.0033).toFixed(3));
            const prevKm = Math.floor(d);
            const nextKm = Math.floor(nextD);

            if (nextKm > prevKm && nextKm >= 1) {
              const splitSec = 295 + Math.floor(Math.random() * 20) - 10;
              const paceStr = `${Math.floor(splitSec / 60)}:${String(splitSec % 60).padStart(2, '0')}`;
              setRunSplits((prev) => [
                ...prev,
                { km: nextKm, pace: paceStr, elev: `+${Math.floor(nextKm * 9)} m` },
              ]);
              showToast(`🔔 Km ${nextKm} alcançado! Pace: ${paceStr} /km ⚡`);
            }
            return nextD;
          });

          // Flutuações biométricas realistas
          setRunCadence(166 + Math.floor(Math.random() * 6));
          setRunBpm(150 + Math.floor(Math.random() * 8));
          setRunElevation((e) => e + (Math.random() > 0.85 ? 1 : 0));
        }
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [runState, isSimulating]);

  // GPS Real com Geolocation API
  useEffect(() => {
    let watchId: number | null = null;
    if (runState === 'running' && !isSimulating && typeof navigator !== 'undefined' && navigator.geolocation) {
      let lastPos: { lat: number; lng: number } | null = null;
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (lastPos) {
            const delta = haversineDistance(lastPos.lat, lastPos.lng, latitude, longitude);
            if (delta > 0.001) {
              setRunDistance((prev) => Number((prev + delta).toFixed(3)));
            }
          }
          lastPos = { lat: latitude, lng: longitude };
        },
        (err) => console.warn('GPS Error', err),
        { enableHighAccuracy: true, maximumAge: 1000 }
      );
    }
    return () => {
      if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [runState, isSimulating]);

  // Concluir Corrida e Gravar
  const handleSaveRun = () => {
    const newRun = {
      id: uid(),
      date: 'Hoje às ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      title: runTitle || 'Corrida Strava 🏃',
      distance: runDistance.toFixed(2),
      time: formatTime(runSeconds),
      pace: formatPace(runSeconds, runDistance),
      kcal: Math.round(runDistance * 68),
      elev: `+${Math.max(14, runElevation)} m`,
      splits: runSplits,
    };
    setRunHistory((prev) => [newRun, ...prev]);
    showToast('🏆 Corrida guardada no teu perfil Strava!');
    setRunState('idle');
    setRunDistance(0);
    setRunSeconds(0);
    setRunElevation(0);
    setRunSplits([]);
  };

  const handleAsk = (q: string) => {
    if (!q.trim()) return;
    const newChat: [string, string][] = [...chat, ['u', q.trim()]];
    setChat(newChat);
    setChatInput('');

    setTimeout(() => {
      const reply =
        R[q] ||
        `Boa pergunta! Para o teu nível e modalidade (${sport}), foca-te em execução controlada e hidratação frequente.`;
      setChat((prev) => [...prev, ['c', reply]]);
    }, 550);
  };

  // Apaga tudo e volta ao ecrã inicial para criar um plano novo
  const wipeAll = () => {
    // O registo de equipas fica guardado para que os atletas possam entrar na equipa de um coach neste dispositivo
    let reg: string | null = null;
    try { reg = storage.getItem('ft_teams'); } catch {}
    try { storage.clear(); } catch {}
    try { if (reg) storage.setItem('ft_teams', reg); } catch {}
    setRole('atleta');
    setObRole(null);
    setCoStep(0);
    setCoTeam('');
    setCoachProfile(null);
    setRoster([]);
    setTeam(null);
    setJoinCode('');
    setSessOpen(false);
    setRankView('liga');
    setName('');
    setSports([]);
    setImprove({});
    setAge('');
    setWeight('');
    setHeight('');
    setGoal(GOALS[0]);
    setDays(4);
    setSessMin(60);
    setLimits([]);
    setObStep(0);
    setSport('Basquetebol');    setLvl(2);
    setEq(0);
    setDone({});
    setChat([['c', 'Olá! Sou o teu coach FitPlan. Pergunta-me o que quiseres sobre treino, corrida, nutrição ou recuperação.']]);
    setChatInput('');
    setRunHistory([]);
    setRunState('idle');
    setRunDistance(0);
    setRunSeconds(0);
    setRunElevation(0);
    setRunSplits([]);
    setWeek(1);
    setTab(0);
    setDay(null);
    setSec(0);
    setResetPending(false);
    setOnboarded(false);
  };

  const toggleIn = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const toggleSport = (sp: string) => {
    const next = toggleIn(sports, sp);
    setSports(next);
    if (!next.includes(sp)) setImprove((prev) => { const c = { ...prev }; delete c[sp]; return c; });
  };

  const toggleLimit = (l: string) => {
    if (l === 'Nenhuma') { setLimits(limits.includes(l) ? [] : [l]); return; }
    setLimits(toggleIn(limits.filter((x) => x !== 'Nenhuma'), l));
  };

  const obCanNext = () => {
    if (obStep === 0) return name.trim().length > 0;
    if (obStep === 1) return sports.length > 0;
    if (obStep === 2) return sports.every((sp) => (improve[sp] || []).length > 0);
    return true;
  };

  const handleCreatePlan = () => {
    if (!name.trim()) setName('Atleta');
    if (sports.length) setSport(sports[0]);
    setDone({});
    setRole('atleta');
    setOnboarded(true);
    setTab(0);
    setDay(null);
    showToast('Plano criado!');
    if (joinCode.trim()) joinTeam(joinCode);
  };

  // ── MODO COACH: criar conta, equipa, sessões e atletas ──
  const createCoach = () => {
    const nm = name.trim() || 'Coach';
    const isTeam = TEAM_SPORTS.includes(coSport);
    const n = isTeam ? Math.max(1, Math.min(40, Number(coSize) || 0)) : 0;
    const base = uid();
    const r = Array.from({ length: n }).map((_, i) => ({
      id: `a${base}${i}`,
      name: `Atleta ${i + 1}`,
      ovr: 60 + ((i * 7) % 15),
      workouts: 0,
      streak: 0,
    }));
    setName(nm);
    setSport(coSport);
    setCoachProfile({
      teamName: coTeam.trim() || (isTeam ? 'A minha equipa' : 'Os meus atletas'),
      sport: coSport,
      team: isTeam,
      code: genCode(),
      sessions: 0,
      assigned: null,
    });
    setRoster(r);
    setRole('coach');
    setOnboarded(true);
    setTab(0);
    setDay(null);
    showToast('Conta de coach criada!');
  };

  const assignWorkout = (i: number) => {
    if (!coachProfile) return;
    setCoachProfile({ ...coachProfile, assigned: i });
    showToast(`Treino atribuído: ${D[i].n}`);
  };

  const openSession = () => {
    const m: Record<string, boolean> = {};
    roster.forEach((a) => { m[a.id] = true; });
    setAtt(m);
    setSessOpen(true);
  };

  const saveSession = () => {
    setRoster(roster.map((a) => (
      att[a.id]
        ? { ...a, workouts: a.workouts + 1, streak: a.streak + 1, ovr: Math.min(99, Math.round((a.ovr + 0.6) * 10) / 10) }
        : { ...a, streak: 0 }
    )));
    setCoachProfile({ ...coachProfile, sessions: coachProfile.sessions + 1 });
    setSessOpen(false);
    showToast('Sessão registada');
  };

  const addAthlete = () => {
    const nm = newAth.trim();
    if (!nm) return;
    setRoster([...roster, { id: `a${uid()}`, name: nm, ovr: 60, workouts: 0, streak: 0 }]);
    setNewAth('');
    showToast(`${nm} adicionado`);
  };

  const removeAthlete = async (id: string) => {
    if (confirmAction) {
      const ok = await confirmAction('Remover este atleta da equipa?');
      if (!ok) return;
    }
    setRoster((r) => r.filter((a) => a.id !== id));
    setExpAth(null);
  };

  // Atleta: entrar numa equipa (só leitura)
  const joinTeam = (raw: string): boolean => {
    const c = (raw || '').trim().toUpperCase();
    if (!c) return false;
    const t = c === 'DEMO' ? DEMO_TEAM : readRegistry()[c];
    if (!t) {
      showToast('Código de equipa não encontrado');
      return false;
    }
    setTeam({ code: c });
    setJoinCode('');
    showToast(`Entraste na equipa ${t.teamName}`);
    return true;
  };

  const handleWipe = async () => {
    if (confirmAction) {
      const ok = await confirmAction('Queres mesmo sair? Os dados e o plano atuais serão apagados e vais criar um plano novo.');
      if (ok) wipeAll();
      return;
    }
    if (resetPending) {
      wipeAll();
    } else {
      setResetPending(true);
      setTimeout(() => setResetPending(false), 3000);
    }
  };

  const renderProgressBar = (p: number, c = 'var(--lime)', extraStyle = '') => (
    <div className="bar" style={extraStyle ? { marginTop: 12 } : {}}>
      <i style={{ width: `${p}%`, background: c }} />
    </div>
  );

  // Interpolação para desenhar o corredor no mapa SVG
  const getRunnerCoordinates = (): [number, number] => {
    if (runDistance <= 0) return ROUTE_PTS[0];
    const totalPts = ROUTE_PTS.length - 1;
    const progress = (runDistance % 5) / 5; // Ciclo de 5km
    const indexFloat = progress * totalPts;
    const i = Math.floor(indexFloat);
    const fraction = indexFloat - i;
    const p1 = ROUTE_PTS[i] || ROUTE_PTS[0];
    const p2 = ROUTE_PTS[i + 1] || ROUTE_PTS[totalPts];
    return [
      +(p1[0] + (p2[0] - p1[0]) * fraction).toFixed(1),
      +(p1[1] + (p2[1] - p1[1]) * fraction).toFixed(1),
    ];
  };

  // Traçado percorrido até ao momento
  const getTraveledPolyline = () => {
    if (runDistance <= 0) return `${ROUTE_PTS[0][0]},${ROUTE_PTS[0][1]}`;
    const totalPts = ROUTE_PTS.length - 1;
    const progress = Math.min(1, (runDistance % 5) / 5);
    const targetIdx = Math.floor(progress * totalPts);
    const pts = ROUTE_PTS.slice(0, targetIdx + 1);
    const [rx, ry] = getRunnerCoordinates();
    pts.push([rx, ry]);
    return pts.map((p) => p.join(',')).join(' ');
  };

  // ── VISTA 0: PLANO (COM SUPORTE A MODO STRAVA) ──
  const renderPlano = () => {
    const t = tot();
    const p = Math.round((100 * t) / ALL);
    const C = 2 * Math.PI * 34;

    return (
      <>
        <div className="top home-top">
          <div>
            <h1>Olá {name}</h1>
            <div className="streak">
              <Icon name="fire" size={11} />
              0 dias de streak
            </div>
            <small className="wk">Semana {week} · {isRunning ? 'Fase Corrida & Ritmo' : 'Fase 1'}</small>
          </div>
          <div className="avatar">{(name || 'A').trim().charAt(0).toUpperCase()}</div>
        </div>

        {isRunning ? (
          <div className="note" style={{ background: 'rgba(252,82,0,0.1)', borderColor: 'rgba(252,82,0,0.3)', color: '#FFD3CD' }}>
            <Icon name="route" size={18} />
            <span>Sistema Strava GPS Ativo: podes iniciar a gravação do percurso com cálculo de ritmo e parciais por km.</span>
          </div>
        ) : (
          <div className="note">
            <Icon name="warn" size={18} />
            <span>
              {wantsJump
                ? 'Plano adaptado para proteger o joelho e as costas: os saltos de alto impacto foram trocados por isometria.'
                : `Plano focado em ${(improve[sport] || [goal]).join(', ').toLowerCase()} — sem carga extra de ${!wantsStrength && !wantsJump ? 'musculação nem pliometria' : !wantsStrength ? 'musculação' : 'pliometria'}.`}
            </span>
          </div>
        )}

        {(improve[sport] || []).length > 0 && (
          <p className="mu" style={{ margin: '12px 2px 0' }}>
            Foco: <b style={{ color: 'var(--tx)' }}>{(improve[sport] || []).join(' · ')}</b>
          </p>
        )}

        <div className="weeks">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
            <button
              key={w}
              className={w === week ? 'on' : ''}
              onClick={() => {
                setWeek(w);
                if (w > 1) showToast(`Semana ${w} selecionada`);
              }}
            >
              S{w}
            </button>
          ))}
        </div>

        {/* HERO CARD ESTILO STRAVA PARA CORREDORES */}
        {isRunning ? (
          <div className="hero" style={{ background: 'linear-gradient(135deg, #FC5200 0%, #FF6B5B 100%)', color: '#fff' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <small style={{ color: 'rgba(255,255,255,0.85)', fontWeight: 700, letterSpacing: 1.5 }}>
                STRAVA GPS TRACKER
              </small>
              <span style={{ fontSize: 11, background: 'rgba(0,0,0,0.3)', padding: '3px 8px', borderRadius: 99, fontWeight: 700 }}>
                GPS Forte 🟢
              </span>
            </div>
            <h2 style={{ color: '#fff' }}>
              Treino de Ritmo
              <br />
              5.0 km · Fartlek
            </h2>
            <small style={{ color: 'rgba(255,255,255,0.9)' }}>
              Pace alvo: 5:00 /km · Sessão principal às 11:00
            </small>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                className="cta"
                style={{ background: '#fff', color: 'var(--strava)', flex: 1, marginTop: 0 }}
                onClick={() => {
                  setTab(1); // Vai para o ecrã de Gravação Strava
                  if (mainRef.current) mainRef.current.scrollTop = 0;
                }}
              >
                Gravar Corrida ⏱️
              </button>
              <button
                className="cta"
                style={{ background: 'rgba(0,0,0,0.35)', color: '#fff', width: 'auto', padding: '0 16px', marginTop: 0 }}
                onClick={() => { setDay(0); setSec(0); }}
              >
                Exercícios
              </button>
            </div>
          </div>
        ) : (
          <div className="hero photo" style={{ backgroundImage: `url(${sport === 'Basquetebol' ? IMG_BASKET : IMG_GYM})` }}>
            <small>Próximo treino</small>
            <h2>
              Segunda-feira
              <br />
              {wantsStrength ? 'Força superior' : D[0]?.n || sport}
            </h2>
            <small>{ALL} tarefas · sessão principal às 11:00</small>
            <button className="cta" onClick={() => startPlayer(0)}>
              {t ? 'Continuar Treino' : 'Iniciar Treino'}
            </button>
          </div>
        )}

        <h2>Sessão de hoje</h2>
        <div className="card prog">
          <svg width="96" height="96" viewBox="0 0 80 80" role="img" aria-label={`Progresso da semana ${p}%`}>
            <circle cx="40" cy="40" r="34" fill="none" stroke="var(--s2)" strokeWidth="8" />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke={isRunning ? 'var(--strava)' : 'var(--lime)'}
              strokeWidth="8"
              strokeLinecap="round"
              strokeOpacity={p ? 1 : 0}
              strokeDasharray={`${(C * p) / 100} ${C}`}
              transform="rotate(-90 40 40)"
              style={{ transition: 'stroke-dasharray .4s' }}
            />
            <text x="40" y="45" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--tx)">
              {p}%
            </text>
          </svg>
          <div className="rows">
            {D.slice(0, 3).map((s, i) => (
              <div key={s.n} className="rw">
                <span>{s.n}</span>
                <b>{pc(i)}%</b>
                {renderProgressBar(pc(i), s.c)}
              </div>
            ))}
          </div>
        </div>

        <h2>Treinos da semana</h2>
        <small>
          {t} de {ALL} tarefas concluídas
        </small>
        {DAYS.map((d, i) => (
          <button key={i} className="day" onClick={() => { setDay(i); setSec(0); }}>
            <span className="dk">{d[0]}</span>
            <span>
              <b>{d[1]}</b>
              <small>{d[2]}</small>
            </span>
            {d[3] === -1 ? (
              <span className="pill rest">Descanso</span>
            ) : (
              <span className="pill">
                {i === 0 ? t : 0}/{i === 0 ? ALL : d[3]}
              </span>
            )}
          </button>
        ))}

        <div className="tip">
          <b>Dica do treinador:</b> {isRunning ? 'aumenta a cadência para 180 passos/min para reduzir o impacto nas articulações.' : 'gere a fadiga do sistema nervoso. A intensidade máxima só compensa com boa recuperação.'}
        </div>
      </>
    );
  };

  // ── VISTA DETALHE DO DIA ──
  const renderDet = () => {
    const activeSec = sec < D.length ? sec : 0;
    const d = DAYS[day ?? 0];
    const s = D[activeSec];
    const t = tot();
    const p = Math.round((100 * t) / ALL);

    return (
      <>
        <div className="hd">
          <button className="backlink" onClick={() => setDay(null)} aria-label="Voltar">
            <Icon name="back" size={16} /> Voltar
          </button>
          <div className="top" style={{ marginTop: 10 }}>
            <div>
              <small>Semana {week} · {isRunning ? sport : 'Fase 1'}</small>
              <h1>{d[1]}</h1>
            </div>
            <span className="pill">
              {t}/{ALL}
            </span>
          </div>
          {renderProgressBar(p, isRunning ? 'var(--strava)' : 'var(--lime)', 'margin-top:12px')}
        </div>

        {day !== 0 && (
          <p className="mu" style={{ marginTop: 12 }}>
            Pré-visualização: este dia usa os exercícios de exemplo de segunda-feira.
          </p>
        )}

        <details className="card sched" open style={{ marginTop: 14, backgroundImage: `url(${IMG_ATHLETE})` }}>
          <summary>Horário sugerido</summary>
          {SCH.map((x, i) => (
            <div key={i} className="tl">
              <b>{x[0]}</b>
              <span>{x[1]}</span>
            </div>
          ))}
        </details>

        <div className="cats">
          {D.map((x, i) => (
            <button key={x.n} className={i === activeSec ? 'on' : ''} onClick={() => setSec(i)}>
              {x.n}
            </button>
          ))}
        </div>

        <div className="sec-title">
          <h2>{s.n}</h2>
          <small>{cnt(activeSec)}/{s.it.length}</small>
        </div>

        <div style={{ marginTop: 10 }}>
          {s.it.map((x, j) => {
            const k = `${s.n}-${j}`;
            const isChecked = !!done[k];
            return (
              <button
                key={j}
                className={`it ${isChecked ? 'on' : ''}`}
                onClick={() => toggleCheck(k)}
                aria-pressed={isChecked}
              >
                <span className="ck">
                  <Icon name="ok" size={16} />
                </span>
                <span>
                  <b>{x[0]}</b>
                  <span>{x[1]}</span>
                  <span className="tags">
                    <i>{x[2] || `${s.g} +0.8`}</i>
                    {x[3] ? <i className="c">Protege o tendão</i> : null}
                  </span>
                </span>
              </button>
            );
          })}
          <button className="cta coral-cta" onClick={() => startPlayer(activeSec)}>
            Iniciar Treino
          </button>
        </div>
      </>
    );
  };

  // ── VISTA STRAVA GPS RUN TRACKER (SISTEMA DE CORRIDA ESTILO STRAVA) ──
  const renderRunTracker = () => {
    const [rx, ry] = getRunnerCoordinates();
    const fullPathStr = ROUTE_PTS.map((p) => p.join(',')).join(' ');
    const traveledPathStr = getTraveledPolyline();

    // Resumo pós-corrida
    if (runState === 'finished') {
      return (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          <div className="top">
            <button className="back" onClick={() => setRunState('idle')}>
              <Icon name="back" />
            </button>
            <div>
              <small>Strava GPS Activity</small>
              <h1>Corrida Concluída! 🏆</h1>
            </div>
          </div>

          <div className="card" style={{ marginTop: 16, border: '1px solid var(--strava)', background: 'linear-gradient(160deg, #1A2549, #121B3A)' }}>
            <input
              value={runTitle}
              onChange={(e) => setRunTitle(e.target.value)}
              style={{ fontSize: 18, fontWeight: 800, background: 'transparent', border: 'none', borderBottom: '1px solid var(--line)', borderRadius: 0, padding: '4px 0', height: 'auto', marginBottom: 12, color: '#fff' }}
            />
            <small className="mu">Hoje às {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Lisboa, Portugal</small>

            {/* Mapa Preview */}
            <div style={{ margin: '14px 0', borderRadius: 16, overflow: 'hidden', border: '1px solid var(--line)' }}>
              <svg viewBox="0 0 320 180" width="100%" height="150" style={{ background: '#070C1E', display: 'block' }}>
                <path d="M0,40 Q160,20 320,60 L320,180 L0,180 Z" fill="rgba(127,168,255,0.05)" />
                <polyline points={fullPathStr} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
                <polyline points={fullPathStr} fill="none" stroke="var(--strava)" strokeWidth="4" strokeLinecap="round" />
                <circle cx={ROUTE_PTS[0][0]} cy={ROUTE_PTS[0][1]} r="6" fill="#10B981" stroke="#fff" strokeWidth="2" />
                <circle cx={ROUTE_PTS[ROUTE_PTS.length - 1][0]} cy={ROUTE_PTS[ROUTE_PTS.length - 1][1]} r="6" fill="var(--strava)" stroke="#fff" strokeWidth="2" />
              </svg>
            </div>

            {/* Banner PR Strava */}
            <div style={{ background: 'rgba(252,82,0,0.15)', border: '1px solid var(--strava)', borderRadius: 12, padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <span style={{ fontSize: 24 }}>🏆</span>
              <div>
                <b style={{ color: 'var(--strava)', fontSize: 13 }}>Recorde Pessoal nos 5 km!</b>
                <div style={{ fontSize: 11, color: 'var(--mu)' }}>Parabéns! Superaste a tua melhor marca anterior em 14 segundos.</div>
              </div>
            </div>

            {/* Métricas Principais */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, textAlign: 'center' }}>
              <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 14 }}>
                <small className="mu">DISTÂNCIA</small>
                <b style={{ display: 'block', fontSize: 24, color: 'var(--tx)', marginTop: 2 }}>{runDistance.toFixed(2)} km</b>
              </div>
              <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 14 }}>
                <small className="mu">TEMPO</small>
                <b style={{ display: 'block', fontSize: 24, color: 'var(--tx)', marginTop: 2 }}>{formatTime(runSeconds)}</b>
              </div>
              <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 14 }}>
                <small className="mu">PACE MÉDIO</small>
                <b style={{ display: 'block', fontSize: 22, color: 'var(--lime)', marginTop: 2 }}>{formatPace(runSeconds, runDistance)} /km</b>
              </div>
              <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 14 }}>
                <small className="mu">CALORIAS</small>
                <b style={{ display: 'block', fontSize: 22, color: 'var(--coral)', marginTop: 2 }}>{Math.round(runDistance * 68)} kcal</b>
              </div>
            </div>

            {/* Ganho RPG */}
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-around', fontSize: 12 }}>
              <span style={{ color: 'var(--lime)', fontWeight: 700 }}>⚡ +1.2 Pace & Vel</span>
              <span style={{ color: 'var(--coral)', fontWeight: 700 }}>🫀 +1.5 Resistência</span>
              <span style={{ color: 'var(--ice)', fontWeight: 700 }}>+150 XP</span>
            </div>
          </div>

          {/* Botões de Ação */}
          <button className="cta alt" style={{ marginTop: 16, background: 'var(--strava)' }} onClick={handleSaveRun}>
            Guardar no Feed Strava 🏃
          </button>
          <button
            className="danger"
            style={{ marginTop: 10 }}
            onClick={() => {
              setRunState('idle');
              setRunDistance(0);
              setRunSeconds(0);
              setRunSplits([]);
            }}
          >
            Descartar Corrida
          </button>
        </div>
      );
    }

    // Ecrã em direto (Idle, Running, Paused)
    return (
      <div>
        {/* Header Strava */}
        <div className="top" style={{ marginBottom: 12 }}>
          <div className="logo" style={{ background: 'var(--strava)', fontSize: 18 }}>
            🏃
          </div>
          <div>
            <small>Strava Running GPS</small>
            <h1>{runState === 'running' ? 'Corrida em Direto 🟢' : runState === 'paused' ? 'Corrida em Pausa ⏸️' : 'Gravar Corrida'}</h1>
          </div>
          <button
            className="pill"
            style={{ background: isSimulating ? 'rgba(252,82,0,0.18)' : 'var(--s2)', color: isSimulating ? 'var(--strava)' : 'var(--mu)', border: '1px solid var(--line)' }}
            onClick={() => {
              setIsSimulating(!isSimulating);
              showToast(!isSimulating ? '⚡ Modo Simulação Ativado' : '📍 GPS Real Ativado');
            }}
          >
            {isSimulating ? '⚡ Demo' : '📍 GPS'}
          </button>
        </div>

        {/* MAPA SVG INTERATIVO STRAVA */}
        <div style={{ position: 'relative', width: '100%', borderRadius: 24, overflow: 'hidden', border: '1.5px solid var(--line)', background: '#070C1E', boxShadow: '0 8px 30px rgba(0,0,0,0.5)' }}>
          <svg viewBox="0 0 320 170" width="100%" height="170" style={{ display: 'block' }}>
            {/* Grelha de ruas e rios estilo Strava Dark Mode */}
            <path d="M0,50 Q160,30 320,70 L320,170 L0,170 Z" fill="rgba(127,168,255,0.04)" />
            <line x1="0" y1="90" x2="320" y2="90" stroke="#121D3F" strokeWidth="1.5" />
            <line x1="80" y1="0" x2="80" y2="170" stroke="#121D3F" strokeWidth="1" />
            <line x1="220" y1="0" x2="220" y2="170" stroke="#121D3F" strokeWidth="1" />
            
            {/* Percurso planeado (tracejado) */}
            <polyline points={fullPathStr} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="3" strokeDasharray="4 4" />

            {/* Percurso percorrido (laranja Strava com brilho neon) */}
            {runDistance > 0 && (
              <polyline points={traveledPathStr} fill="none" stroke="var(--strava)" strokeWidth="4.5" strokeLinecap="round" />
            )}

            {/* Ponto de partida */}
            <circle cx={ROUTE_PTS[0][0]} cy={ROUTE_PTS[0][1]} r="6" fill="#10B981" stroke="#fff" strokeWidth="2" />
            <text x={ROUTE_PTS[0][0] - 12} y={ROUTE_PTS[0][1] + 16} fill="var(--mu)" fontSize="9" fontWeight="700">0k</text>

            {/* Marcadores de Km */}
            {ROUTE_PTS.map((p, idx) => {
              if (idx > 0 && idx % 3 === 0 && idx < 16) {
                const kmMark = Math.floor(idx / 3);
                return (
                  <g key={idx}>
                    <circle cx={p[0]} cy={p[1]} r="3" fill="#6366F1" stroke="#fff" strokeWidth="1" />
                    <text x={p[0] + 4} y={p[1] + 3} fill="var(--mu)" fontSize="8" fontWeight="700">{kmMark}k</text>
                  </g>
                );
              }
              return null;
            })}

            {/* Ícone Pulsante do Corredor em Tempo Real */}
            <g transform={`translate(${rx}, ${ry})`}>
              <circle cx="0" cy="0" r="11" fill="rgba(252, 82, 0, 0.25)" className="pulse-ring" />
              <circle cx="0" cy="0" r="6" fill="var(--strava)" stroke="#fff" strokeWidth="2" />
              <polygon points="0,-4 3,4 -3,4" fill="#fff" transform="rotate(45)" />
            </g>
          </svg>

          {/* Badge de sinal GPS */}
          <div style={{ position: 'absolute', top: 10, left: 12, background: 'rgba(10,17,40,0.85)', backdropFilter: 'blur(8px)', border: '1px solid var(--line)', borderRadius: 99, padding: '4px 10px', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981' }} />
            GPS: Ótimo (±3m)
          </div>

          <div style={{ position: 'absolute', top: 10, right: 12, background: 'rgba(10,17,40,0.85)', backdropFilter: 'blur(8px)', border: '1px solid var(--line)', borderRadius: 99, padding: '4px 10px', fontSize: 11, color: 'var(--mu)' }}>
            Elev: +{runElevation}m
          </div>
        </div>

        {/* HUD STRAVA: DISTÂNCIA GIGANTE */}
        <div style={{ padding: '16px 0 10px', textAlign: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--mu)', letterSpacing: 2, textTransform: 'uppercase' }}>
            DISTÂNCIA TOTAL
          </div>
          <div style={{ fontSize: 62, fontWeight: 900, color: 'var(--tx)', lineHeight: 1, margin: '4px 0', letterSpacing: -1 }}>
            {runDistance.toFixed(2)}
            <span style={{ fontSize: 24, fontWeight: 800, color: 'var(--strava)', marginLeft: 6 }}>KM</span>
          </div>
        </div>

        {/* 3 MÉTRICAS PRINCIPAIS */}
        <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center', padding: '14px 6px', marginTop: 0 }}>
          <div>
            <small className="mu" style={{ textTransform: 'uppercase', fontSize: 10, fontWeight: 700 }}>PACE MÉDIO</small>
            <b style={{ display: 'block', fontSize: 21, color: 'var(--lime)', marginTop: 4 }}>
              {formatPace(runSeconds, runDistance)}
            </b>
            <small className="mu" style={{ fontSize: 10 }}>/km</small>
          </div>
          <div>
            <small className="mu" style={{ textTransform: 'uppercase', fontSize: 10, fontWeight: 700 }}>TEMPO</small>
            <b style={{ display: 'block', fontSize: 21, color: 'var(--tx)', marginTop: 4 }}>
              {formatTime(runSeconds)}
            </b>
            <small className="mu" style={{ fontSize: 10 }}>decorrido</small>
          </div>
          <div>
            <small className="mu" style={{ textTransform: 'uppercase', fontSize: 10, fontWeight: 700 }}>CALORIAS</small>
            <b style={{ display: 'block', fontSize: 21, color: 'var(--coral)', marginTop: 4 }}>
              {Math.round(runDistance * 68)}
            </b>
            <small className="mu" style={{ fontSize: 10 }}>kcal</small>
          </div>
        </div>

        {/* BIOMETRIA SECUNDÁRIA */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 8 }}>
          <div className="card" style={{ marginTop: 0, padding: 10, textAlign: 'center' }}>
            <small className="mu" style={{ fontSize: 10 }}>Cadência</small>
            <b style={{ display: 'block', fontSize: 15, marginTop: 2 }}>{runState === 'running' ? runCadence : '--'} <span style={{ fontSize: 10, fontWeight: 400 }}>spm</span></b>
          </div>
          <div className="card" style={{ marginTop: 0, padding: 10, textAlign: 'center' }}>
            <small className="mu" style={{ fontSize: 10 }}>Freq. Cardíaca</small>
            <b style={{ display: 'block', fontSize: 15, marginTop: 2, color: 'var(--coral)' }}>{runState === 'running' ? runBpm : '--'} <span style={{ fontSize: 10, fontWeight: 400 }}>bpm</span></b>
          </div>
          <div className="card" style={{ marginTop: 0, padding: 10, textAlign: 'center' }}>
            <small className="mu" style={{ fontSize: 10 }}>Alvo</small>
            <b style={{ display: 'block', fontSize: 15, marginTop: 2, color: 'var(--ice)' }}>5.0 <span style={{ fontSize: 10, fontWeight: 400 }}>km</span></b>
          </div>
        </div>

        {/* BOTÕES DE CONTROLO DE GRAVAÇÃO */}
        <div style={{ marginTop: 18 }}>
          {runState === 'idle' && (
            <button
              className="cta"
              style={{ background: 'linear-gradient(135deg, #FC5200 0%, #FF6B5B 100%)', color: '#fff', fontSize: 16, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: '0 8px 24px rgba(252,82,0,0.4)' }}
              onClick={() => {
                setRunState('running');
                showToast('🚀 Corrida iniciada! Boa prova!');
              }}
            >
              <Icon name="play" size={20} />
              INICIAR CORRIDA STRAVA
            </button>
          )}

          {runState === 'running' && (
            <button
              className="cta"
              style={{ background: 'var(--coral)', color: '#fff', fontSize: 16, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
              onClick={() => {
                setRunState('paused');
                showToast('⏸️ Corrida em pausa');
              }}
            >
              <Icon name="pause" size={20} />
              PAUSAR CORRIDA
            </button>
          )}

          {runState === 'paused' && (
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="cta"
                style={{ flex: 1, background: 'var(--lime)', color: 'var(--bg)', marginTop: 0, height: 54, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                onClick={() => {
                  setRunState('running');
                  showToast('▶️ Corrida retomada');
                }}
              >
                <Icon name="play" size={18} />
                RETOMAR
              </button>
              <button
                className="cta"
                style={{ flex: 1, background: 'var(--coral)', color: '#fff', marginTop: 0, height: 54, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                onClick={() => {
                  setRunState('finished');
                }}
              >
                <Icon name="stop" size={18} />
                CONCLUIR
              </button>
            </div>
          )}
        </div>

        {/* TABELA DE PARCIAIS (SPLITS POR KM) */}
        {runSplits.length > 0 && (
          <div className="card" style={{ marginTop: 16 }}>
            <b style={{ display: 'block', fontSize: 13, marginBottom: 8 }}>Parciais da Corrida (Splits por Km)</b>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {runSplits.map((s, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                  <span>Km {s.km}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <small className="mu">{s.elev}</small>
                    <b style={{ color: idx === 0 ? 'var(--lime)' : 'var(--tx)', fontFamily: 'monospace' }}>{s.pace} /km</b>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* HISTÓRICO DE CORRIDAS GUARDADAS */}
        {runState === 'idle' && (
          <div style={{ marginTop: 22 }}>
            <h2>Histórico de Corridas Strava</h2>
            <small>{runHistory.length} atividades gravadas</small>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
              {runHistory.map((h, i) => (
                <div key={i} className="card" style={{ marginTop: 0, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <b style={{ fontSize: 14 }}>{h.title}</b>
                      <small className="mu" style={{ display: 'block', marginTop: 2 }}>{h.date}</small>
                    </div>
                    <span className="pill" style={{ background: 'rgba(252,82,0,0.15)', color: 'var(--strava)' }}>
                      {h.distance} km
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 12 }}>
                    <div><span className="mu">Tempo:</span> <b>{h.time}</b></div>
                    <div><span className="mu">Pace:</span> <b style={{ color: 'var(--lime)' }}>{h.pace} /km</b></div>
                    <div><span className="mu">Cal:</span> <b>{h.kcal}</b></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ── VISTA 1: RANK / RPG (ADAPTÁVEL A CORRIDA) ──
  const renderLeague = () => {
    const gr = [0.25, 0.5, 0.75, 1].map((k) => (
      <polygon
        key={k}
        points={ax.map((_, i) => pt(i, 70 * k).join(',')).join(' ')}
        fill="none"
        stroke="var(--line)"
      />
    ));
    const poly = vals.map((v, i) => pt(i, (70 * v) / 99).join(',')).join(' ');
    const dots = vals.map((v, i) => {
      const [x, y] = pt(i, (70 * v) / 99);
      return <circle key={i} cx={x} cy={y} r="4" fill="var(--lime)" />;
    });
    const lb = ax.map((n, i) => {
      const [x, y] = pt(i, 88);
      return (
        <text
          key={i}
          x={x}
          y={y + (i === 0 ? -2 : i === 1 || i === 4 ? 3 : 9)}
          textAnchor={i === 0 ? 'middle' : i < 3 ? 'start' : 'end'}
          fontSize="11"
          fill="var(--mu)"
        >
          {n}
        </text>
      );
    });

    const leaderboard = [
      LG[0],
      LG[1],
      LG[2],
      [`${name} (tu)`, 'A tua cidade', 0, isRunning ? 80 : 78],
      LG[4],
      LG[5],
    ];

    return (
      <>
        <div className="top">
          <div>
            <h1>Rank{isRunning ? ' Strava' : ''}</h1>
          </div>
          <span className="tagchip">{isRunning ? 'Corrida' : sport} · Liga</span>
        </div>

        <div className="ovr" style={isRunning ? { borderColor: 'var(--strava)' } : {}}>
          <div className="banner" style={{ backgroundImage: `url(${sport === 'Basquetebol' ? IMG_BASKET : IMG_GYM})` }} />
          <div className="ovr-body">
          <div className="row">
            <div className="who">
              <div className="avatar" style={isRunning ? { background: 'var(--strava)', color: '#fff' } : {}}>{(name || 'A').trim().charAt(0).toUpperCase()}</div>
              <div>
                <h1 style={{ fontSize: 17 }}>{name}</h1>
                <small>Nível 4 · {isRunning ? 'Maratonista de Elite' : `Lenda do ${sport.toLowerCase()}`}</small>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="n" style={isRunning ? { color: 'var(--strava)' } : {}}>{isRunning ? 80 : 78}</div>
              <small>OVR</small>
            </div>
          </div>
          <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between' }}>
            <small>Progresso para o nível 5</small>
            <small>0/100 XP</small>
          </div>
          {renderProgressBar(0, isRunning ? 'var(--strava)' : 'var(--lime)', 'margin-top:6px')}
              <div className="stats">
            <div>
              <b>#4</b>
              <small>Liga</small>
            </div>
            <div>
              <b>0 d</b>
              <small>Sequência</small>
            </div>
            <div>
              <b>{tot()}</b>
              <small>{isRunning ? 'Treinos' : 'Tarefas'}</small>
            </div>
          </div>
          </div>
        </div>

        <div className="card">
          <svg viewBox="-30 0 300 200" width="100%" role="img" aria-label="Radar de atributos">
            {gr}
            <polygon points={poly} fill={isRunning ? 'rgba(252,82,0,.18)' : 'rgba(198,244,50,.18)'} stroke={isRunning ? 'var(--strava)' : 'var(--lime)'} strokeWidth="2" />
            {dots}
            {lb}
          </svg>
        </div>

        <h2>Atributos do atleta</h2>
        <div className="card" style={{ marginTop: 8 }}>
          {ax.map((n, i) => (
            <div key={i} className="at" style={i === 0 ? { marginTop: 0 } : {}}>
              <span>{n}</span>
              <b>
                {vals[i]}
                <small> / 99</small>
              </b>
              {renderProgressBar(vals[i] / 0.99, isRunning ? (i === 0 ? 'var(--strava)' : i % 2 ? 'var(--coral)' : 'var(--lime)') : i % 2 ? 'var(--coral)' : 'var(--lime)')}
            </div>
          ))}
        </div>

        <h2>Classificação · liga 4</h2>
        {leaderboard.map((l, i) => (
          <div key={i} className={`lg ${l[0].includes('tu') ? 'me' : ''}`} style={isRunning && l[0].includes('tu') ? { borderColor: 'var(--strava)' } : {}}>
            <b className="mu">#{i + 1}</b>
            <span className="av" style={isRunning && l[0].includes('tu') ? { background: 'var(--strava)' } : {}}>{l[0][0]}</span>
            <span>
              <b>{l[0]}</b>
              <br />
              <small>
                {l[1]} · {l[2]} dias seguidos
              </small>
            </span>
            <b style={{ color: isRunning ? 'var(--strava)' : 'var(--lime)', fontSize: 18 }}>{l[3]}</b>
          </div>
        ))}
      </>
    );
  };

  // ── MODO COACH / EQUIPA ──
  const dataFor = (sp: string) => (sp === 'Corrida' ? RUNNING_D : BASKETBALL_D);
  const initial = (name || 'A').trim().charAt(0).toUpperCase();

  const rankRows = (r: any[], sessions: number) =>
    r
      .map((a) => ({ ...a, score: athleteScore(a, sessions), parts: athleteParts(a, sessions) }))
      .sort((a, b) => b.score - a.score);

  const teamStats = (r: any[], sessions: number) => ({
    att: r.length && sessions ? Math.round(r.reduce((s, x) => s + Math.min(100, (x.workouts / sessions) * 100), 0) / r.length) : 0,
    ovr: r.length ? Math.round(r.reduce((s, x) => s + x.ovr, 0) / r.length) : 0,
  });

  const renderCoachHome = () => {
    const cp = coachProfile;
    if (!cp) return null;
    const st = teamStats(roster, cp.sessions);
    const asg = cp.assigned;
    return (
      <>
        <div className="top home-top">
          <div>
            <h1>Olá {name}</h1>
            <div className="streak">Coach · {cp.sport}</div>
            <small className="wk">{cp.teamName}</small>
          </div>
          <div className="avatar">{initial}</div>
        </div>

        <div className="card codecard">
          <small>Código da equipa</small>
          <div className="code">{cp.code}</div>
          <small>Os atletas que entrarem com este código veem o progresso da equipa, só em leitura.</small>
          <button
            className="cta outline"
            onClick={() => {
              try { navigator.clipboard?.writeText(cp.code); } catch {}
              showToast('Código copiado');
            }}
          >
            Copiar código
          </button>
        </div>

        <div className="stats" style={{ marginTop: 14 }}>
          <div><b>{roster.length}</b><small>Atletas</small></div>
          <div><b>{st.att}%</b><small>Assiduidade</small></div>
          <div><b>{st.ovr}</b><small>OVR médio</small></div>
        </div>

        <h2>{cp.team ? 'Treino da equipa' : 'Treino dos atletas'}</h2>
        <small>{cp.team ? 'A app já gera o treino da modalidade. Escolhe o que a equipa faz hoje.' : 'Escolhe o treino que os atletas fazem hoje.'}</small>
        <div className="cats">
          {D.map((x, i) => (
            <button key={i} className={asg === i ? 'on' : ''} onClick={() => assignWorkout(i)}>
              {x.n}
            </button>
          ))}
        </div>

        {asg !== null && D[asg] && (
          <div className="card">
            <div className="xprow">
              <b>{D[asg].n}</b>
              <small>atribuído a {roster.length} atletas</small>
            </div>
            {D[asg].it.slice(0, 6).map((x: any) => (
              <div className="attrrow" key={x[0]}>
                <span>{x[0]}</span>
                <small>{x[1].split('·')[0].trim()}</small>
              </div>
            ))}
          </div>
        )}

        {!sessOpen ? (
          <button className="cta big" disabled={asg === null || !roster.length} onClick={openSession}>
            Registar sessão
          </button>
        ) : (
          <div className="card">
            <b>Presenças</b>
            <small style={{ display: 'block', marginTop: 2 }}>Marca quem fez o treino. Quem faltar perde a sequência.</small>
            {roster.map((a) => (
              <button
                key={a.id}
                className={`pres ${att[a.id] ? 'on' : ''}`}
                aria-pressed={!!att[a.id]}
                onClick={() => setAtt({ ...att, [a.id]: !att[a.id] })}
              >
                <span className="ck"><Icon name="ok" size={14} /></span>
                <span>{a.name}</span>
                <small>{att[a.id] ? 'Presente' : 'Faltou'}</small>
              </button>
            ))}
            <div className="modal-btns" style={{ marginTop: 14 }}>
              <button onClick={() => setSessOpen(false)}>Cancelar</button>
              <button className="ok" onClick={saveSession}>Guardar sessão</button>
            </div>
          </div>
        )}
      </>
    );
  };

  const renderRoster = () => {
    const sessions = coachProfile?.sessions || 0;
    return (
      <>
        <div className="top">
          <div>
            <h1>Atletas</h1>
            <small>{roster.length} {roster.length === 1 ? 'atleta' : 'atletas'} · acompanha cada um</small>
          </div>
        </div>

        <form className="addrow" onSubmit={(e) => { e.preventDefault(); addAthlete(); }}>
          <input value={newAth} onChange={(e) => setNewAth(e.target.value)} placeholder="Nome do novo atleta" maxLength={24} aria-label="Nome do atleta" />
          <button className="send" aria-label="Adicionar atleta">+</button>
        </form>

        {roster.length === 0 && (
          <p className="mu" style={{ marginTop: 16 }}>Ainda não tens atletas. Adiciona o primeiro acima.</p>
        )}

        {roster.map((a) => {
          const open = expAth === a.id;
          const p = athleteParts(a, sessions);
          return (
            <div className="card ath" key={a.id}>
              <button className="athhead" onClick={() => setExpAth(open ? null : a.id)} aria-expanded={open}>
                <span className="avatar sm">{(a.name || '?').charAt(0).toUpperCase()}</span>
                <span className="grow">
                  <b>{a.name}</b>
                  <small>OVR {Math.round(a.ovr)} · {a.workouts} treinos · {a.streak} dias</small>
                </span>
                <span className="pill">{athleteScore(a, sessions)}</span>
              </button>
              {open && (
                <div className="athbody">
                  <label>Nome</label>
                  <input
                    value={a.name}
                    maxLength={24}
                    onChange={(e) => setRoster(roster.map((x) => (x.id === a.id ? { ...x, name: e.target.value } : x)))}
                  />
                  {([['Treinos concluídos', p.treinos], ['Assiduidade', p.assiduidade], ['OVR', p.ovr], ['Sequência', p.sequencia]] as [string, number][]).map(([l, v]) => (
                    <div className="at" key={l}>
                      <span>{l}</span>
                      <b>{Math.round(v)}<small> / 100</small></b>
                      {renderProgressBar(v)}
                    </div>
                  ))}
                  <button className="danger" style={{ marginTop: 16 }} onClick={() => removeAthlete(a.id)}>Remover atleta</button>
                </div>
              )}
            </div>
          );
        })}
      </>
    );
  };

  const renderCoachRank = () => {
    const sessions = coachProfile?.sessions || 0;
    const rows = rankRows(roster, sessions);
    return (
      <>
        <div className="top">
          <div>
            <h1>Ranking</h1>
            <small>Progressão de cada atleta</small>
          </div>
          <span className="tagchip">{coachProfile?.teamName}</span>
        </div>
        <div className="card" style={{ marginTop: 14 }}>
          <small>Pontuação = 30% treinos concluídos · 30% assiduidade · 25% OVR · 15% sequência de dias.</small>
        </div>
        {rows.length === 0 ? (
          <p className="mu" style={{ marginTop: 16 }}>Adiciona atletas e regista sessões para veres o ranking.</p>
        ) : (
          rows.map((a, i) => (
            <div className={`card rk ${i < 3 ? 'top3' : ''}`} key={a.id}>
              <div className="rkhead">
                <b className="pos">#{i + 1}</b>
                <span className="grow">
                  <b>{a.name}</b>
                  <small>OVR {Math.round(a.ovr)} · {a.workouts} treinos · {a.streak} dias seguidos</small>
                </span>
                <b className="score">{a.score}</b>
              </div>
              <div className="mini">
                {([['Treinos', a.parts.treinos], ['Assid.', a.parts.assiduidade], ['OVR', a.parts.ovr], ['Seq.', a.parts.sequencia]] as [string, number][]).map(([l, v]) => (
                  <div key={l}>
                    <small>{l}</small>
                    {renderProgressBar(v)}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </>
    );
  };

  const renderCoachSettings = () => (
    <>
      <div className="top">
        <div>
          <h1>Ajustes</h1>
          <small>Conta de coach</small>
        </div>
      </div>
      <div className="card setcard">
        <label htmlFor="cn">Nome</label>
        <input id="cn" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
        <label htmlFor="ct">Nome da equipa</label>
        <input
          id="ct"
          value={coachProfile?.teamName || ''}
          onChange={(e) => setCoachProfile({ ...coachProfile, teamName: e.target.value })}
          maxLength={28}
        />
        <label>Modalidade</label>
        <p className="mu">{coachProfile?.sport} · {coachProfile?.team ? 'modalidade de equipa' : 'modalidade individual'}</p>
        <label>Código da equipa</label>
        <div className="code sm">{coachProfile?.code}</div>
      </div>
      <button className="danger" onClick={handleWipe}>
        {resetPending ? 'Toca outra vez para sair' : 'Fazer logout'}
      </button>
    </>
  );

  // Atleta: vista da equipa, só leitura
  const renderTeamView = () => {
    const t = team ? (team.code === 'DEMO' ? DEMO_TEAM : readRegistry()[team.code]) : null;
    if (!t) {
      return (
        <div className="card">
          <b>Equipa indisponível</b>
          <small style={{ display: 'block', margin: '4px 0 12px' }}>Esta equipa já não está disponível neste dispositivo.</small>
          <button className="danger" onClick={() => { setTeam(null); setRankView('liga'); }}>Sair da equipa</button>
        </div>
      );
    }
    const items = dataFor(t.sport);
    const asg = t.assigned !== null && t.assigned !== undefined ? items[t.assigned] : null;
    const rows = rankRows(t.roster, t.sessions);
    const st = teamStats(t.roster, t.sessions);
    return (
      <>
        <div className="top">
          <div>
            <h1>{t.teamName}</h1>
            <small>Coach {t.coachName} · {t.sport}</small>
          </div>
          <span className="tagchip">Só leitura</span>
        </div>
        <div className="stats" style={{ marginTop: 14 }}>
          <div><b>{t.roster.length}</b><small>Atletas</small></div>
          <div><b>{st.att}%</b><small>Assiduidade</small></div>
          <div><b>{t.sessions}</b><small>Sessões</small></div>
        </div>
        {asg && (
          <div className="card">
            <div className="xprow"><b>Treino da equipa</b><small>{asg.n}</small></div>
            {asg.it.slice(0, 5).map((x: any) => (
              <div className="attrrow" key={x[0]}>
                <span>{x[0]}</span>
                <small>{x[1].split('·')[0].trim()}</small>
              </div>
            ))}
          </div>
        )}
        <h2>Ranking da equipa</h2>
        {rows.map((a, i) => (
          <div className={`lg ${i === 0 ? 'me' : ''}`} key={a.id}>
            <b className="mu">#{i + 1}</b>
            <span className="av" />
            <span>
              <b>{a.name}</b>
              <br />
              <small>OVR {Math.round(a.ovr)} · {a.workouts} treinos · {a.streak} dias seguidos</small>
            </span>
            <b className="score">{a.score}</b>
          </div>
        ))}
      </>
    );
  };

  // Rank do atleta: liga, ou equipa (se tiver entrado numa)
  const renderRank = () => {
    if (!team) return renderLeague();
    return (
      <>
        <div className="seg2">
          <button className={rankView === 'liga' ? 'on' : ''} onClick={() => setRankView('liga')}>Liga</button>
          <button className={rankView === 'equipa' ? 'on' : ''} onClick={() => setRankView('equipa')}>Equipa</button>
        </div>
        {rankView === 'equipa' ? renderTeamView() : renderLeague()}
      </>
    );
  };

  // ── VISTA 2: COACH IA ──
  const renderCoach = () => (
    <div className="chat">
      <div className="top">
        <div className="avatar ia">IA</div>
        <div>
          <h1 style={{ fontSize: 17 }}>Coach com IA</h1>
          <small className="online">Assistente {isRunning ? 'de Corrida' : 'FitPlan'} · online</small>
        </div>
      </div>

      <div className="msgs">
        {chat.map((m, i) => (
          <div key={i} className={`m ${m[0]}`}>
            {m[1]}
          </div>
        ))}
      </div>

      <div className="compose">
        <small className="sug">Sugestões rápidas</small>
        <div className="chips">
          {(isRunning
            ? ['Como aquecer?', 'O que comer pré-treino?', 'Qual o meu ritmo ideal de corrida?', 'Como melhorar a cadência?']
            : ['Como aquecer?', 'O que comer pré-treino?', 'Dor no joelho']
          ).map((q) => (
            <button key={q} onClick={() => handleAsk(q)}>
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(chatInput);
          }}
        >
          <input
            id="q"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder={isRunning ? "Pergunta ao teu coach de corrida..." : "Pergunta ao teu coach"}
            aria-label="Mensagem"
            autoComplete="off"
          />
          <button type="submit" className="send" aria-label="Enviar" style={isRunning ? { background: 'var(--strava)', color: '#fff' } : {}}>
            <Icon name="send" />
          </button>
        </form>
      </div>
    </div>
  );

  // ── VISTA 3: AJUSTES ──
  const renderAjustes = () => (
    <>
      <div className="top">
        <div>
          <h1>Ajustes</h1>
          <small>Definições do atleta</small>
        </div>
      </div>

      <div className="card setcard">
      <label htmlFor="nm">Nome</label>
      <input
        id="nm"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={20}
      />

      <label>{sports.length > 1 ? 'Modalidade principal' : 'Modalidade'}</label>
      <div className="opts">
        {(sports.length ? sports : SPORTS).map((x) => (
          <button
            key={x}
            className={x === sport ? 'on' : ''}
            onClick={() => {
              setSport(x);
              setDone({});
              showToast(x === 'Corrida' ? '🏃 Modo Corrida & Strava GPS ativado!' : `Modalidade alterada para ${x}`);
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {sports.length > 1 && (
        <p className="mu" style={{ margin: '8px 2px 0' }}>Pratico também: {sports.filter((x) => x !== sport).join(', ')}</p>
      )}

      <label>Nível de experiência</label>
      <div className="opts">
        {['Iniciante', 'Intermédio', 'Avançado'].map((x, i) => (
          <button key={i} className={i === lvl ? 'on' : ''} onClick={() => setLvl(i)}>
            {x}
          </button>
        ))}
      </div>
      <p className="mu" style={{ margin: '8px 2px 0' }}>
        {LV[lvl]}
      </p>

      <label>Equipamento</label>
      <div className="opts">
        {['Mínimo', 'Casa', 'Ginásio'].map((x, i) => (
          <button key={i} className={i === eq ? 'on' : ''} onClick={() => setEq(i)}>
            {x}
          </button>
        ))}
      </div>
      <p className="mu" style={{ margin: '8px 2px 0' }}>
        {EQ[eq]}
      </p>

      <label>O que queres melhorar ({sport})</label>
      <div className="opts">
        {(IMPROVE[sport] || []).map((x) => {
          const cur = improve[sport] || [];
          const on = cur.includes(x);
          return (
            <button
              key={x}
              className={on ? 'on' : ''}
              aria-pressed={on}
              onClick={() => {
                if (on && cur.length <= 1) {
                  showToast('Escolhe pelo menos um foco');
                  return;
                }
                setImprove({ ...improve, [sport]: toggleIn(cur, x) });
                setSec(0);
              }}
            >
              {x}
            </button>
          );
        })}
      </div>

      <label>Objetivo principal</label>
      <div className="opts">
        {GOALS.map((g) => (
          <button
            key={g}
            className={g === goal ? 'on' : ''}
            aria-pressed={g === goal}
            onClick={() => {
              setGoal(g);
              setSec(0);
            }}
          >
            {g}
          </button>
        ))}
      </div>
      </div>

      <div className="card setcard toggles">
        <button className="tg" role="switch" aria-checked={reminder} onClick={() => setReminder(!reminder)}>
          <span><b>Lembrete de treino</b><small>Todos os dias nos horários de treino</small></span>
          <i className={`sw ${reminder ? 'on' : ''}`} />
        </button>
        <button className="tg" role="switch" aria-checked={watchSync} onClick={() => setWatchSync(!watchSync)}>
          <span><b>Smartwatch</b><small>Sincronizar treino e frequência cardíaca</small></span>
          <i className={`sw ${watchSync ? 'on' : ''}`} />
        </button>
      </div>

      <div className="card setcard">
        <label style={{ marginTop: 12 }}>Equipa</label>
        {team ? (
          <>
            <p className="mu" style={{ margin: '0 0 10px' }}>Estás na equipa {team.code}. Podes acompanhar o progresso da equipa no Rank, sem alterar nada.</p>
            <button className="danger" style={{ marginTop: 0 }} onClick={() => { setTeam(null); setRankView('liga'); showToast('Saíste da equipa'); }}>Sair da equipa</button>
          </>
        ) : (
          <>
            <p className="mu" style={{ margin: '0 0 10px' }}>Tens um código do teu treinador? Entra na equipa para veres o progresso do grupo.</p>
            <form className="addrow" onSubmit={(e) => { e.preventDefault(); joinTeam(joinCode); }}>
              <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Código (ex: FP-AB12)" maxLength={10} aria-label="Código da equipa" />
              <button className="send" aria-label="Entrar na equipa">→</button>
            </form>
          </>
        )}
      </div>

      <button
        className="cta alt"
        style={{ marginTop: 26, background: isRunning ? 'var(--strava)' : 'var(--lime)', color: isRunning ? '#fff' : 'var(--bg)' }}
        onClick={() => {
          showToast(`Plano atualizado para ${name || 'Atleta'}`);
        }}
      >
        Atualizar plano
      </button>

      <button className="danger" onClick={handleWipe}>
        {resetPending ? 'Toca outra vez para sair' : 'Fazer logout'}
      </button>
    </>
  );

  // ── ECRÃ DE TREINO: Exercício N (série, carga, repetições, descanso) ──
  const renderPlayer = () => {
    const p = player;
    const secObj = D[p.sec] || D[0];
    const list = secObj.it;
    const ex = list[p.idx];
    const upcoming = list.slice(p.idx + 1);
    const circ = 2 * Math.PI * 34;
    const frac = p.resting ? p.rest / p.restTotal : 0;
    const dayName = DAYS[0][1];
    const upd = (patch: any) => setPlayer({ ...p, ...patch });
    return (
      <>
        <div className="pl-top">
          <button className="pl-back" onClick={() => setConfirmEnd(true)} aria-label="Sair do treino">
            <Icon name="back" size={18} />
          </button>
          <div className="pl-title">
            <h1>Exercício {p.idx + 1}</h1>
            <small>{dayName} · {isRunning ? 'Corrida' : sport}</small>
          </div>
          <span className="timer-chip">⏱ {fmtMS(p.elapsed)}</span>
        </div>

        <div className="pl-prog">
          <small>Exercício {p.idx + 1} de {list.length}</small>
          <small>{Math.round(((p.idx + 1) / list.length) * 100)}%</small>
        </div>
        <div className="seglines">
          {list.map((_: any, i: number) => (
            <i key={i} className={i <= p.idx ? 'on' : ''} />
          ))}
        </div>

        <div className="card exc">
          <span className="tagchip">{secObj.g}</span>
          <h1 className="exname">{ex[0]}</h1>
          <div className="setrow">
            <small>Série {p.set} de {p.sets}</small>
            <span className="dots">
              {Array.from({ length: p.sets }).map((_, i) => (
                <i key={i} className={i < p.set - 1 ? 'done' : i === p.set - 1 ? 'cur' : ''} />
              ))}
            </span>
          </div>
          <div className="steppers">
            <div className="step">
              <small>Carga</small>
              <div className="ctl">
                <button onClick={() => upd({ load: Math.max(0, p.load - 1) })} aria-label="Menos carga">−</button>
                <span className="v">{p.load}<em>kg</em></span>
                <button onClick={() => upd({ load: p.load + 1 })} aria-label="Mais carga">+</button>
              </div>
            </div>
            <div className="step">
              <small>Repetições</small>
              <div className="ctl">
                <button onClick={() => upd({ reps: Math.max(1, p.reps - 1) })} aria-label="Menos repetições">−</button>
                <span className="v">{p.reps}<em>reps</em></span>
                <button onClick={() => upd({ reps: p.reps + 1 })} aria-label="Mais repetições">+</button>
              </div>
            </div>
          </div>
        </div>

        {p.resting && (
          <div className="card restcard">
            <svg width="84" height="84" viewBox="0 0 80 80" role="img" aria-label="Tempo de descanso">
              <circle cx="40" cy="40" r="34" fill="none" stroke="var(--s2)" strokeWidth="7" />
              <circle cx="40" cy="40" r="34" fill="none" stroke="var(--lime)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${circ * frac} ${circ}`} transform="rotate(-90 40 40)" />
              <text x="40" y="46" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--tx)" style={{ fontFamily: 'var(--disp)' }}>{fmtMS(p.rest)}</text>
            </svg>
            <div className="restinfo">
              <h2 style={{ margin: 0 }}>Descanso</h2>
              <small>Próxima série em {fmtMS(p.rest)}</small>
              <div className="restbtns">
                <button onClick={() => upd({ rest: Math.max(0, p.rest - 15) })}>−15s</button>
                <button onClick={() => upd({ rest: p.rest + 15, restTotal: Math.max(p.restTotal, p.rest + 15) })}>+15s</button>
                <button className="skip" onClick={() => upd({ resting: false, rest: 0 })}>Saltar</button>
              </div>
            </div>
          </div>
        )}

        <button className="cta big" onClick={completeSet}>Concluir série</button>

        {upcoming.length > 0 && (
          <>
            <h2 className="next-h">A seguir</h2>
            {upcoming.slice(0, 4).map((x: any, i: number) => (
              <div className={`nx ${i === 0 ? 'first' : ''}`} key={x[0]}>
                <span>{x[0]}</span>
                <small>{x[1].split('·')[0].trim()}</small>
              </div>
            ))}
          </>
        )}

        <button className="cta outline" onClick={() => setConfirmEnd(true)}>Terminar treino</button>
      </>
    );
  };

  // ── ECRÃ: TREINO CONCLUÍDO ──
  const renderSummary = () => {
    const sm = summary;
    const g = D[sm.sec]?.g || 'Força';
    return (
      <>
        <div className="card sumcard">
          <div className="sumck"><Icon name="ok" size={40} /></div>
          <h1>Treino concluído!</h1>
          <small>{DAYS[0][2]} · Semana {week} · Fase 1</small>
          <div className="stats">
            <div><b>{fmtMS(sm.elapsed)}</b><small>Duração</small></div>
            <div><b>{sm.sets}</b><small>Séries</small></div>
            <div><b>{sm.kg.toLocaleString('pt-PT')}</b><small>kg totais</small></div>
          </div>
        </div>
        <div className="card">
          <div className="xprow"><b>Experiência ganha</b><span className="gain">+25 XP</span></div>
          {renderProgressBar(25, 'var(--lime)', 'margin-top:10px')}
          <small>25/100 XP para o nível 5</small>
        </div>
        <div className="card">
          <b>Atributos melhorados</b>
          <div className="attrrow"><span>{g}</span><span className="gain">+0.8</span></div>
          <div className="attrrow"><span>Resistência</span><span className="gain">+0.4</span></div>
          <div className="attrrow"><span>Lançamento</span><span className="gain">+0.2</span></div>
        </div>
        <button className="cta big" onClick={() => { setSummary(null); setTab(0); setDay(null); }}>Voltar ao plano</button>
        <button className="cta outline" onClick={() => showToast('Resultado copiado para partilhar')}>Partilhar resultado</button>
      </>
    );
  };

  // Navegação: Quando Corrida está ativa, temos 5 abas com a aba Strava "Gravar"
  const navTabs = role === 'coach'
    ? [
        { id: 0, label: 'Equipa', icon: 'plano' },
        { id: 1, label: 'Atletas', icon: 'atletas' },
        { id: 2, label: 'Ranking', icon: 'rank' },
        { id: 3, label: 'Assistente', icon: 'coach' },
        { id: 4, label: 'Ajustes', icon: 'ajustes' },
      ]
    : isRunning
    ? [
        { id: 0, label: 'Plano', icon: 'plano' },
        { id: 1, label: 'Gravar', icon: 'gravar' },
        { id: 2, label: 'Rank', icon: 'rank' },
        { id: 3, label: 'Coach', icon: 'coach' },
        { id: 4, label: 'Ajustes', icon: 'ajustes' },
      ]
    : [
        { id: 0, label: 'Plano', icon: 'plano' },
        { id: 1, label: 'Rank', icon: 'rank' },
        { id: 2, label: 'Coach', icon: 'coach' },
        { id: 3, label: 'Ajustes', icon: 'ajustes' },
      ];

  return (
    <div className="app">
      {/* ── FOLHA DE ESTILOS EMBUTIDA DO NOVO DESIGN COM SUPORTE STRAVA ── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lexend:wght@300;400;500;600;700&family=Orbitron:wght@500;700;800&family=Sora:wght@400;600;700;800&display=swap');

        :root {
          --bg: #0A1128;
          --s1: #121B3A;
          --s2: #1A2549;
          --line: #26335F;
          --lime: #C6F432;
          --coral: #FF6B5B;
          --ice: #7FA8FF;
          --tx: #F5F7FF;
          --mu: #8D98BD;
          --strava: #FC5200;
          color-scheme: dark;
        }

        * {
          box-sizing: border-box;
          -webkit-tap-highlight-color: transparent;
          margin: 0;
          padding: 0;
        }

        html, body {
          height: 100%;
          width: 100%;
          margin: 0;
          padding: 0;
          background: #0A1128;
          color: var(--tx);
          font: 400 15px/1.4 Sora, system-ui, -apple-system, "Segoe UI", sans-serif;
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
        }

        button {
          font: inherit;
          color: inherit;
          background: none;
          border: 0;
          cursor: pointer;
          padding: 0;
        }

        button:focus-visible, input:focus-visible, select:focus-visible, summary:focus-visible {
          outline: 2px solid var(--lime);
          outline-offset: 2px;
        }

        .app {
          width: 100%;
          max-width: 440px;
          height: 100dvh;
          margin: 0 auto;
          background: var(--bg);
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
        }

        main {
          flex: 1;
          overflow-y: auto;
          padding: 16px 18px 28px;
          scrollbar-width: none;
        }
        main::-webkit-scrollbar { display: none; }

        h1 { font-size: 22px; font-weight: 700; margin: 0; letter-spacing: -.01em; }
        h2 { font-size: 16px; font-weight: 700; margin: 24px 0 2px; }
        small, .mu { color: var(--mu); font-size: 12.5px; }

        .card {
          background: var(--s1);
          border: 1px solid var(--line);
          border-radius: 20px;
          padding: 16px;
          margin-top: 14px;
        }

        .top { display: flex; align-items: center; gap: 12px; }
        .top > div:nth-child(2) { flex: 1; min-width: 0; }

        img.logo { object-fit: cover; background: transparent; }
        .opts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
        .opts button {
          padding: 10px 14px;
          border-radius: 99px;
          background: var(--s1);
          border: 1px solid var(--line);
          color: var(--mu);
          font-weight: 600;
          font-size: 13.5px;
        }
        .opts button.on { background: var(--lime); color: var(--bg); border-color: var(--lime); }
        .stepdots { display: flex; gap: 6px; justify-content: center; margin: 14px 0 18px; }
        .stepdots i { width: 28px; height: 4px; border-radius: 4px; background: var(--s2); }
        .stepdots i.on { background: var(--lime); }
        .cta:disabled { cursor: not-allowed; }
        .logo {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          background: var(--lime);
          color: var(--bg);
          display: grid;
          place-items: center;
          font-weight: 800;
          font-size: 21px;
          flex: none;
        }

        .streak {
          display: flex;
          gap: 6px;
          align-items: center;
          background: var(--s1);
          border: 1px solid var(--line);
          border-radius: 99px;
          padding: 7px 12px;
          font-size: 13px;
          font-weight: 600;
        }
        .streak svg { color: var(--coral); }

        .note {
          margin-top: 16px;
          padding: 12px 14px;
          border-radius: 16px;
          background: rgba(255,107,91,.1);
          border: 1px solid rgba(255,107,91,.35);
          font-size: 13px;
          color: #FFD3CD;
          display: flex;
          gap: 10px;
        }
        .note svg { flex: none; color: var(--coral); margin-top: 1px; }

        .weeks, .chips {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          margin: 16px -18px 0;
          padding: 0 18px;
          scrollbar-width: none;
        }
        .weeks::-webkit-scrollbar, .chips::-webkit-scrollbar { display: none; }

        .weeks button {
          flex: none;
          min-width: 50px;
          height: 40px;
          border-radius: 14px;
          background: var(--s1);
          border: 1px solid var(--line);
          font-weight: 600;
          color: var(--mu);
        }
        .weeks .on { background: var(--tx); color: var(--bg); border-color: var(--tx); }

        .hero {
          margin-top: 16px;
          background: var(--lime);
          color: var(--bg);
          border-radius: 28px;
          padding: 20px;
        }
        .hero small { color: rgba(10,17,40,.7); font-weight: 600; }
        .hero h2 { font-size: 25px; line-height: 1.15; margin: 6px 0 4px; }

        .cta {
          margin-top: 16px;
          width: 100%;
          height: 50px;
          border-radius: 16px;
          background: var(--bg);
          color: var(--lime);
          font-weight: 700;
        }
        .cta.alt { background: var(--lime); color: var(--bg); }

        .prog { display: flex; gap: 18px; align-items: center; }
        .rows { flex: 1; display: grid; gap: 11px; }
        .rw { display: grid; grid-template-columns: 1fr auto; gap: 5px 8px; font-size: 13px; }
        .bar { grid-column: 1/-1; height: 6px; border-radius: 9px; background: var(--s2); overflow: hidden; }
        .bar i { display: block; height: 100%; border-radius: 9px; transition: width .4s; }

        .day {
          display: grid;
          grid-template-columns: 44px 1fr auto;
          gap: 12px;
          align-items: center;
          width: 100%;
          text-align: left;
          margin-top: 10px;
          background: var(--s1);
          border: 1px solid var(--line);
          border-radius: 20px;
          padding: 14px;
        }
        .day b { display: block; }
        .dk {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          background: var(--s2);
          display: grid;
          place-items: center;
          font-weight: 700;
        }
        .pill {
          padding: 4px 10px;
          border-radius: 99px;
          font-size: 12px;
          font-weight: 600;
          background: var(--s2);
          white-space: nowrap;
        }
        .pill.rest { background: rgba(255,107,91,.15); color: var(--coral); }

        .tip {
          margin-top: 18px;
          padding: 14px;
          border-radius: 18px;
          border: 1px dashed var(--line);
          font-size: 13px;
          color: var(--mu);
        }
        .tip b { color: var(--lime); }

        .hd {
          position: sticky;
          top: -16px;
          z-index: 2;
          background: var(--bg);
          margin: -16px -18px 0;
          padding: 16px 18px 12px;
        }
        .back {
          width: 42px;
          height: 42px;
          border-radius: 14px;
          background: var(--s1);
          border: 1px solid var(--line);
          display: grid;
          place-items: center;
          flex: none;
        }

        .chips { margin-top: 14px; }
        .chips button {
          flex: none;
          padding: 9px 14px;
          border-radius: 99px;
          background: var(--s1);
          border: 1px solid var(--line);
          font-size: 13px;
          font-weight: 600;
          color: var(--mu);
        }
        .chips button.on { background: var(--lime); border-color: var(--lime); color: var(--bg); }

        summary {
          cursor: pointer;
          font-weight: 600;
          list-style: none;
          display: flex;
          justify-content: space-between;
        }
        summary::after { content: "+"; color: var(--lime); font-size: 18px; line-height: 1; }
        details[open] summary::after { content: "–"; }

        .tl { display: grid; grid-template-columns: 56px 1fr; gap: 8px; padding-top: 12px; font-size: 13.5px; }
        .tl b { color: var(--lime); }

        .it {
          display: grid;
          grid-template-columns: 30px 1fr;
          gap: 12px;
          padding: 14px 0;
          border-bottom: 1px solid var(--line);
          width: 100%;
          text-align: left;
        }
        .ck {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: 2px solid var(--mu);
          display: grid;
          place-items: center;
          color: transparent;
          transition: .15s;
        }
        .it.on .ck { background: var(--lime); border-color: var(--lime); color: var(--bg); }
        .it b { display: block; font-weight: 600; }
        .it.on b { color: var(--mu); text-decoration: line-through; }
        .it span { display: block; color: var(--mu); font-size: 13px; margin-top: 2px; }

        .tags { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
        .tags i {
          font-style: normal;
          font-size: 11.5px;
          font-weight: 600;
          padding: 3px 9px;
          border-radius: 99px;
          background: rgba(198,244,50,.12);
          color: var(--lime);
        }
        .tags i.c { background: rgba(255,107,91,.14); color: var(--coral); }

        .ovr {
          margin-top: 16px;
          border-radius: 28px;
          padding: 20px;
          background: linear-gradient(150deg, var(--s2), var(--s1));
          border: 1px solid var(--line);
        }
        .ovr .row { display: flex; justify-content: space-between; align-items: flex-end; }
        .ovr .n { font-size: 68px; font-weight: 800; line-height: .9; color: var(--lime); }

        .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 14px; }
        .stats div { text-align: center; padding: 12px 4px; border-radius: 16px; background: var(--bg); }
        .stats b { display: block; font-size: 20px; }

        .at { display: grid; grid-template-columns: 1fr auto; gap: 6px 8px; margin-top: 14px; font-size: 14px; }

        .lg {
          display: grid;
          grid-template-columns: 24px 40px 1fr auto;
          gap: 10px;
          align-items: center;
          padding: 12px;
          border-radius: 16px;
          margin-top: 8px;
          background: var(--s1);
          border: 1px solid var(--line);
        }
        .lg.me { border-color: var(--lime); background: rgba(198,244,50,.08); }
        .av { width: 40px; height: 40px; border-radius: 50%; background: var(--s2); display: grid; place-items: center; font-weight: 700; }
        .lg.me .av { background: var(--lime); color: var(--bg); }

        .chat { display: flex; flex-direction: column; min-height: 100%; }
        .msgs { flex: 1; }
        .m { max-width: 84%; padding: 12px 14px; border-radius: 18px; margin-top: 10px; font-size: 14px; }
        .m.c { background: var(--s1); border: 1px solid var(--line); border-bottom-left-radius: 6px; }
        .m.u { margin-left: auto; background: var(--lime); color: var(--bg); border-bottom-right-radius: 6px; font-weight: 600; }

        .compose {
          position: sticky;
          bottom: -28px;
          background: var(--bg);
          margin: 14px -18px -28px;
          padding: 10px 18px 16px;
        }
        .compose .chips { margin: 0 -18px 10px; }
        .compose form { display: flex; gap: 8px; }

        input, select {
          width: 100%;
          height: 48px;
          border-radius: 16px;
          background: var(--s1);
          border: 1px solid var(--line);
          color: var(--tx);
          font: inherit;
          padding: 0 14px;
        }

        .send {
          width: 48px;
          height: 48px;
          border-radius: 16px;
          background: var(--lime);
          color: var(--bg);
          display: grid;
          place-items: center;
          flex: none;
        }

        label { display: block; margin: 18px 0 8px; font-size: 13px; font-weight: 600; }
        .seg {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
          padding: 4px;
          border-radius: 16px;
          background: var(--s1);
          border: 1px solid var(--line);
        }
        .seg button {
          height: 40px;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 600;
          color: var(--mu);
        }
        .seg button.on { background: var(--lime); color: var(--bg); }

        .danger {
          margin-top: 10px;
          width: 100%;
          height: 48px;
          border-radius: 16px;
          border: 1px solid rgba(255,107,91,.45);
          color: var(--coral);
          font-weight: 600;
        }

        nav {
          display: grid;
          grid-template-columns: repeat(${role === 'coach' || isRunning ? 5 : 4}, 1fr);
          background: var(--s1);
          border-top: 1px solid var(--line);
          padding: 8px 4px calc(env(safe-area-inset-bottom, 0px) + 6px);
          flex: none;
        }
        nav button {
          display: grid;
          justify-items: center;
          gap: 3px;
          padding: 5px 0;
          font-size: 11px;
          font-weight: 600;
          color: var(--mu);
          border-radius: 14px;
        }
        nav button.on { color: ${isRunning && role !== 'coach' ? 'var(--strava)' : 'var(--lime)'}; }

        .pulse-ring {
          animation: pulseAnim 2s infinite ease-out;
          transform-origin: center;
        }
        @keyframes pulseAnim {
          0% { r: 6px; opacity: 0.9; }
          100% { r: 18px; opacity: 0; }
        }

        .toast {
          position: absolute;
          left: 50%;
          bottom: 84px;
          transform: translate(-50%, 20px);
          background: var(--tx);
          color: var(--bg);
          padding: 10px 16px;
          border-radius: 99px;
          font-size: 13px;
          font-weight: 600;
          opacity: 0;
          pointer-events: none;
          transition: .25s;
          white-space: nowrap;
          z-index: 9999;
        }
        .toast.on { opacity: 1; transform: translate(-50%, 0); }

        /* ── REDESIGN FIGMA: tipografia, cartões contornados, chips, nav flutuante, modo treino ── */
        :root { --disp: 'Orbitron', 'Lexend', Sora, system-ui, sans-serif; --bd: rgba(245,247,255,.5); }
        html, body { font-family: 'Lexend', Sora, system-ui, -apple-system, 'Segoe UI', sans-serif; font-size: 14px; }
        h1, h2, .disp { font-family: var(--disp); }
        h1 { font-size: 20px; letter-spacing: .01em; line-height: 1.2; }
        h2 { font-size: 14px; letter-spacing: .01em; margin: 22px 0 4px; }
        small, .mu { font-size: 11.5px; }
        .card { border-radius: 18px; }
        label { font-size: 12px; color: var(--mu); font-weight: 500; }
        input, select { height: 44px; border-radius: 12px; font-size: 13.5px; }

        .avatar { width: 44px; height: 44px; border-radius: 50%; background: var(--lime); color: var(--bg); display: grid; place-items: center; font: 800 20px var(--disp); flex: none; }
        .avatar.ia { width: 40px; height: 40px; font-size: 14px; }
        .home-top { align-items: flex-start; }
        .home-top h1 { font-size: 24px; margin-bottom: 6px; }
        .home-top .wk { display: block; margin-top: 8px; }
        .streak { display: inline-flex; background: var(--s2); border: 0; border-radius: 6px; padding: 3px 8px; font-size: 10px; font-weight: 500; gap: 4px; }
        .tagchip { display: inline-block; align-self: center; background: var(--s2); color: var(--lime); border-radius: 99px; padding: 4px 10px; font-size: 11px; font-weight: 500; white-space: nowrap; }
        .online { color: var(--lime); }

        .hero { border-radius: 20px; padding: 18px; }
        .hero h2 { font-size: 17px; margin: 6px 0 4px; line-height: 1.3; }
        .hero.photo { position: relative; overflow: hidden; background: var(--s1) center / cover no-repeat; color: var(--tx); border: 1px solid var(--line); }
        .hero.photo::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10,17,40,.55), rgba(10,17,40,.88)); }
        .hero.photo > * { position: relative; }
        .hero.photo small { color: rgba(245,247,255,.85); font-weight: 400; }
        .hero.photo h2 { color: var(--tx); }
        .cta { height: 48px; border-radius: 99px; font-weight: 600; font-size: 14px; }
        .hero.photo .cta, .cta.coral-cta { background: var(--coral); color: #fff; }
        .cta.big { height: 52px; background: var(--lime); color: var(--bg); margin-top: 14px; }
        .cta.outline { background: transparent; border: 1.5px solid var(--lime); color: var(--tx); margin-top: 14px; }
        .cta.coral-cta { margin: 22px auto 6px; width: 70%; display: block; }

        .weeks button { border-radius: 12px; }
        .day { border-radius: 16px; padding: 12px 14px; grid-template-columns: 36px 1fr auto; }
        .dk { width: auto; height: auto; background: none; border-radius: 0; font: 700 15px var(--disp); place-items: center start; }
        .day b { font-size: 13.5px; font-weight: 600; }
        .pill { background: var(--bg); border: 1px solid var(--line); font-size: 11px; font-weight: 500; }
        .pill.rest { background: rgba(255,107,91,.15); border-color: transparent; }
        .tip { border-style: solid; border-radius: 14px; }

        .backlink { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--mu); }
        .hd { padding-bottom: 14px; }
        .sched { position: relative; overflow: hidden; background: var(--s1) center / cover no-repeat; }
        .sched::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(10,17,40,.92), rgba(10,17,40,.55)); }
        .sched > * { position: relative; }
        .sched summary { font-family: var(--disp); font-size: 13px; }
        .tl { font-size: 12px; grid-template-columns: 48px 1fr; }
        .cats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; }
        .cats button { padding: 11px 8px; border-radius: 99px; border: 1.5px solid var(--lime); color: var(--lime); font-weight: 600; font-size: 12.5px; text-align: center; }
        .cats button.on { background: var(--lime); color: var(--bg); }
        .sec-title { display: flex; justify-content: space-between; align-items: baseline; margin-top: 18px; }
        .sec-title h2 { margin: 0; }

        .it { grid-template-columns: 22px 1fr; gap: 12px; padding: 13px 16px; margin-top: 10px; border: 1px solid var(--bd); border-radius: 18px; align-items: start; }
        .it .ck { width: 20px; height: 20px; border-radius: 6px; border: 1.5px solid var(--bd); display: grid; margin-top: 2px; }
        .it.on { border-color: var(--lime); }
        .it.on .ck { background: var(--lime); border-color: var(--lime); }
        .it b { font-size: 13px; }
        .it span span { font-size: 11.5px; }
        .tags i, .tags i.c { background: none; padding: 0; font-size: 10.5px; font-weight: 500; }

        .opts button { background: transparent; border: 1px solid var(--bd); color: var(--tx); font-weight: 500; font-size: 12.5px; padding: 9px 16px; }
        .opts button.on { background: var(--lime); border-color: var(--lime); color: var(--bg); font-weight: 600; }
        .seg { background: transparent; border: 0; padding: 0; gap: 8px; }
        .seg button { border: 1px solid var(--bd); border-radius: 99px; color: var(--tx); font-weight: 500; }
        .seg button.on { border-color: var(--lime); }
        .setcard { padding: 4px 16px 16px; }
        .setcard label:first-child { margin-top: 12px; }
        .toggles { padding: 4px 16px; }
        .tg { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; text-align: left; padding: 12px 0; }
        .tg b { display: block; font-size: 13px; font-weight: 600; }
        .sw { width: 42px; height: 24px; border-radius: 99px; background: var(--s2); border: 1px solid var(--line); position: relative; flex: none; transition: .2s; }
        .sw::after { content: ''; position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: var(--mu); transition: .2s; }
        .sw.on { background: var(--lime); border-color: var(--lime); }
        .sw.on::after { left: 20px; background: var(--bg); }
        .danger { border-radius: 99px; }

        .ovr { padding: 0; overflow: hidden; border-radius: 20px; background: var(--s1); }
        .ovr .banner { height: 86px; background: var(--s2) center / cover no-repeat; }
        .ovr-body { padding: 14px 16px 16px; }
        .ovr .row { align-items: center; }
        .ovr .who { display: flex; align-items: center; gap: 12px; }
        .ovr .n { font-family: var(--disp); font-size: 38px; }
        .stats div { border: 1px solid var(--line); background: transparent; }
        .stats b { font-family: var(--disp); font-size: 16px; }
        .lg { grid-template-columns: 22px 1fr auto; background: transparent; border: 1px solid var(--bd); border-radius: 14px; padding: 10px 14px; }
        .lg .av { display: none; }
        .lg.me { border-color: var(--lime); background: transparent; }
        .lg.me > b.mu { color: var(--lime); }

        .m.u { font-weight: 500; }
        .sug { display: block; margin: 0 0 8px; }
        .compose .chips button { background: rgba(198,244,50,.12); border-color: transparent; color: var(--lime); font-size: 12px; padding: 7px 12px; }

        nav { margin: 0 12px 10px; border: 1px solid var(--line); border-radius: 24px; padding: 8px 4px; }
        nav button { font-weight: 500; }

        .pl-top { display: flex; align-items: center; gap: 10px; }
        .pl-title { flex: 1; min-width: 0; }
        .pl-title h1 { font-size: 17px; }
        .pl-back { width: 34px; height: 34px; border-radius: 50%; background: var(--s1); border: 1px solid var(--line); display: grid; place-items: center; flex: none; }
        .timer-chip { border: 1.5px solid var(--lime); color: var(--lime); border-radius: 99px; padding: 6px 12px; font: 700 12px var(--disp); }
        .pl-prog { display: flex; justify-content: space-between; margin: 16px 0 6px; }
        .seglines { display: flex; gap: 6px; }
        .seglines i { flex: 1; height: 3px; border-radius: 3px; background: var(--s2); }
        .seglines i.on { background: var(--lime); }
        .exc { padding: 16px; }
        .exname { margin: 12px 0 8px; font-size: 20px; }
        .setrow { display: flex; align-items: center; gap: 10px; }
        .dots { display: inline-flex; gap: 5px; }
        .dots i { width: 8px; height: 8px; border-radius: 50%; background: var(--s2); border: 1px solid var(--line); }
        .dots i.done { background: var(--lime); border-color: var(--lime); }
        .dots i.cur { border-color: var(--lime); }
        .steppers { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
        .step { background: var(--bg); border: 1px solid var(--line); border-radius: 14px; padding: 10px; text-align: center; }
        .step .ctl { display: flex; align-items: center; justify-content: space-between; margin-top: 6px; }
        .step .ctl button { width: 30px; height: 30px; border-radius: 50%; background: var(--s2); border: 1px solid var(--line); font-size: 16px; line-height: 1; }
        .step .v { font: 800 24px var(--disp); }
        .step .v em { font: 400 11px 'Lexend', sans-serif; color: var(--mu); font-style: normal; margin-left: 3px; }
        .restcard { display: flex; align-items: center; gap: 16px; }
        .restinfo { flex: 1; min-width: 0; }
        .restbtns { display: flex; gap: 6px; margin-top: 10px; }
        .restbtns button { padding: 6px 10px; border-radius: 99px; background: var(--s2); font-size: 11.5px; font-weight: 500; }
        .restbtns .skip { background: var(--lime); color: var(--bg); font-weight: 600; }
        .next-h { margin-top: 20px; }
        .nx { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 8px; padding: 12px 16px; border: 1px solid var(--bd); border-radius: 14px; font-size: 12.5px; }
        .nx.first { border-color: var(--lime); }
        .sumcard { text-align: center; }
        .sumck { width: 76px; height: 76px; border-radius: 50%; background: var(--lime); color: var(--bg); display: grid; place-items: center; margin: 10px auto 12px; }
        .sumcard .stats { margin-top: 16px; }
        .xprow, .attrrow { display: flex; justify-content: space-between; align-items: center; }
        .attrrow { margin-top: 10px; font-size: 13px; }
        .gain { color: var(--lime); font-weight: 600; }

        .modal-bg { position: absolute; inset: 0; background: rgba(0,0,0,.6); display: grid; place-items: center; z-index: 50; }
        .modal { width: calc(100% - 56px); background: var(--s2); border-radius: 18px; padding: 20px; box-shadow: 0 12px 40px rgba(0,0,0,.4); }
        .modal-btns { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
        .modal-btns button { padding: 10px 16px; border-radius: 12px; font-size: 13px; font-weight: 600; }
        .modal-btns .ok { background: var(--lime); color: var(--bg); }

        /* ── MODO COACH / EQUIPA ── */
        .grow { flex: 1; min-width: 0; display: block; }
        .grow b { display: block; }
        .cta:disabled { opacity: .4; cursor: not-allowed; }
        .avatar.sm { width: 38px; height: 38px; font-size: 16px; }
        .rolecard { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; margin-top: 16px; padding: 16px; border: 1px solid var(--bd); border-radius: 18px; background: var(--s1); }
        .rolecard:hover, .rolecard:focus-visible { border-color: var(--lime); }
        .rolecard b { display: block; font: 700 14px var(--disp); margin-bottom: 4px; }
        .codecard { text-align: center; }
        .code { font: 800 28px var(--disp); letter-spacing: .12em; color: var(--lime); margin: 8px 0; }
        .code.sm { font-size: 18px; margin: 0; text-align: left; }
        .codecard .cta { margin-top: 12px; height: 42px; }
        .pres { display: grid; grid-template-columns: 22px 1fr auto; gap: 12px; align-items: center; width: 100%; text-align: left; padding: 11px 0; border-bottom: 1px solid var(--line); }
        .pres .ck { width: 20px; height: 20px; border-radius: 6px; border: 1.5px solid var(--bd); display: grid; place-items: center; color: transparent; }
        .pres.on .ck { background: var(--lime); border-color: var(--lime); color: var(--bg); }
        .addrow { display: flex; gap: 8px; margin-top: 14px; }
        .ath { padding: 0; overflow: hidden; }
        .athhead { display: flex; align-items: center; gap: 12px; width: 100%; text-align: left; padding: 12px 14px; }
        .athhead small { display: block; }
        .athbody { padding: 0 14px 14px; border-top: 1px solid var(--line); }
        .rk { padding: 12px 14px; }
        .rk.top3 { border-color: var(--lime); }
        .rkhead { display: flex; align-items: center; gap: 12px; }
        .rkhead small { display: block; }
        .pos { font: 800 15px var(--disp); color: var(--mu); min-width: 30px; }
        .rk.top3 .pos { color: var(--lime); }
        .mini { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px; }
        .mini small { font-size: 10px; display: block; margin-bottom: 4px; }
        .seg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 4px; border: 1px solid var(--line); border-radius: 99px; background: var(--s1); margin-bottom: 14px; }
        .seg2 button { height: 36px; border-radius: 99px; font-size: 13px; font-weight: 500; color: var(--mu); }
        .seg2 button.on { background: var(--lime); color: var(--bg); font-weight: 600; }
      `}</style>

      {!onboarded && !obRole ? (
        <main>
          <div style={{ textAlign: 'center' }}>
            <img src={LOGO_FULL} alt="FitPlan" style={{ width: 200, height: 'auto', borderRadius: 24 }} />
          </div>
          <h1 style={{ marginTop: 22 }}>Como queres usar a FitPlan?</h1>
          <p className="mu" style={{ margin: '6px 0 0' }}>Podes ser atleta ou treinador.</p>
          <button className="rolecard" onClick={() => setObRole('atleta')}>
            <span className="avatar"><Icon name="fire" size={22} /></span>
            <span className="grow">
              <b>Sou atleta</b>
              <small>Segue o teu plano, treina, corre e compete na liga.</small>
            </span>
          </button>
          <button className="rolecard" onClick={() => setObRole('coach')}>
            <span className="avatar"><Icon name="atletas" size={22} /></span>
            <span className="grow">
              <b>Sou coach</b>
              <small>Gere a tua equipa ou atletas, atribui o treino e acompanha a evolução de cada um.</small>
            </span>
          </button>
        </main>
      ) : !onboarded && obRole === 'coach' ? (
        <main>
          <div style={{ textAlign: 'center' }}>
            <img src={LOGO_FULL} alt="FitPlan" style={{ width: 96, height: 'auto', borderRadius: 24 }} />
          </div>
          <div className="stepdots" aria-label={`Passo ${coStep + 1} de 2`}>
            {[0, 1].map((i) => (
              <i key={i} className={i <= coStep ? 'on' : ''} />
            ))}
          </div>

          {coStep === 0 && (
            <>
              <h1>Conta de coach</h1>
              <p className="mu" style={{ margin: '6px 0 0' }}>Vais gerir atletas e acompanhar a evolução de cada um.</p>
              <label htmlFor="co-nm">Como te chamas?</label>
              <input id="co-nm" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="O teu nome" />
              <label htmlFor="co-team">Nome da equipa (opcional)</label>
              <input id="co-team" value={coTeam} onChange={(e) => setCoTeam(e.target.value)} maxLength={28} placeholder="ex: Dragões Sub-18" />
            </>
          )}

          {coStep === 1 && (
            <>
              <h1>De que modalidade és coach?</h1>
              <div className="opts">
                {SPORTS.map((sp) => (
                  <button key={sp} className={coSport === sp ? 'on' : ''} aria-pressed={coSport === sp} onClick={() => setCoSport(sp)}>
                    {sp}
                  </button>
                ))}
              </div>
              {TEAM_SPORTS.includes(coSport) ? (
                <>
                  <label htmlFor="co-size">Quantos atletas tens na equipa?</label>
                  <input id="co-size" type="number" inputMode="numeric" min={1} max={40} value={coSize} onChange={(e) => setCoSize(e.target.value)} placeholder="ex: 12" />
                  <p className="mu" style={{ margin: '8px 2px 0' }}>Modalidade de equipa: a app já gera o treino e tu monitorizas e classificas cada atleta.</p>
                </>
              ) : (
                <p className="mu" style={{ margin: '14px 2px 0' }}>Modalidade individual: adicionas os atletas depois e acompanhas a progressão de cada um.</p>
              )}
            </>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 26 }}>
            <button className="cta" style={{ background: 'var(--s2)', color: 'var(--tx)', flex: 1, marginTop: 0 }} onClick={() => (coStep > 0 ? setCoStep(coStep - 1) : setObRole(null))}>
              Voltar
            </button>
            {coStep === 0 ? (
              <button className="cta alt" style={{ flex: 2, marginTop: 0, opacity: name.trim() ? 1 : 0.4 }} disabled={!name.trim()} onClick={() => setCoStep(1)}>
                Continuar
              </button>
            ) : (
              <button className="cta alt" style={{ flex: 2, marginTop: 0, opacity: !TEAM_SPORTS.includes(coSport) || Number(coSize) > 0 ? 1 : 0.4 }} disabled={TEAM_SPORTS.includes(coSport) && !(Number(coSize) > 0)} onClick={createCoach}>
                Criar conta de coach
              </button>
            )}
          </div>
        </main>
      ) : !onboarded ? (
        <main>
          <div style={{ textAlign: 'center' }}>
            <img src={LOGO_FULL} alt="FitPlan" style={{ width: obStep === 0 ? 200 : 96, height: 'auto', borderRadius: 24 }} />
          </div>

          <div className="stepdots" aria-label={`Passo ${obStep + 1} de ${OB_STEPS}`}>
            {Array.from({ length: OB_STEPS }).map((_, i) => (
              <i key={i} className={i <= obStep ? 'on' : ''} />
            ))}
          </div>

          {obStep === 0 && (
            <>
              <h1>Vamos criar o teu plano</h1>
              <p className="mu" style={{ margin: '6px 0 0' }}>Algumas perguntas rápidas para o adaptar a ti.</p>
              <label htmlFor="ob-nm">Como te chamas?</label>
              <input id="ob-nm" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="O teu nome" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label htmlFor="ob-age">Idade</label>
                  <input id="ob-age" type="number" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} placeholder="anos" />
                </div>
                <div>
                  <label htmlFor="ob-w">Peso</label>
                  <input id="ob-w" type="number" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="kg" />
                </div>
                <div>
                  <label htmlFor="ob-h">Altura</label>
                  <input id="ob-h" type="number" inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="cm" />
                </div>
              </div>
            </>
          )}

          {obStep === 1 && (
            <>
              <h1>Que modalidades praticas?</h1>
              <p className="mu" style={{ margin: '6px 0 0' }}>Podes escolher mais do que uma.</p>
              <div className="opts">
                {SPORTS.map((sp) => (
                  <button key={sp} className={sports.includes(sp) ? 'on' : ''} aria-pressed={sports.includes(sp)} onClick={() => toggleSport(sp)}>
                    {sp}
                  </button>
                ))}
              </div>
            </>
          )}

          {obStep === 2 && (
            <>
              <h1>O que queres melhorar?</h1>
              <p className="mu" style={{ margin: '6px 0 0' }}>Escolhe o que mais te interessa em cada modalidade.</p>
              {sports.map((sp) => (
                <div key={sp}>
                  <label>{sp}</label>
                  <div className="opts">
                    {(IMPROVE[sp] || []).map((x) => (
                      <button
                        key={x}
                        className={(improve[sp] || []).includes(x) ? 'on' : ''}
                        aria-pressed={(improve[sp] || []).includes(x)}
                        onClick={() => setImprove({ ...improve, [sp]: toggleIn(improve[sp] || [], x) })}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}

          {obStep === 3 && (
            <>
              <h1>O teu nível e objetivo</h1>
              <label>Nível de experiência</label>
              <div className="seg">
                {['Iniciante', 'Intermédio', 'Avançado'].map((x, i) => (
                  <button key={i} className={i === lvl ? 'on' : ''} onClick={() => setLvl(i)}>{x}</button>
                ))}
              </div>
              <p className="mu" style={{ margin: '8px 2px 0' }}>{LV[lvl]}</p>
              <label>Objetivo principal</label>
              <div className="opts">
                {GOALS.map((g) => (
                  <button key={g} className={g === goal ? 'on' : ''} aria-pressed={g === goal} onClick={() => setGoal(g)}>{g}</button>
                ))}
              </div>
            </>
          )}

          {obStep === 4 && (
            <>
              <h1>Disponibilidade e material</h1>
              <label>Dias de treino por semana</label>
              <div className="seg">
                {[2, 3, 4, 5, 6].map((n) => (
                  <button key={n} className={n === days ? 'on' : ''} onClick={() => setDays(n)}>{n}</button>
                ))}
              </div>
              <label>Duração de cada sessão</label>
              <div className="seg">
                {[30, 45, 60, 90].map((n) => (
                  <button key={n} className={n === sessMin ? 'on' : ''} onClick={() => setSessMin(n)}>{n} min</button>
                ))}
              </div>
              <label>Equipamento</label>
              <div className="seg">
                {['Mínimo', 'Casa', 'Ginásio'].map((x, i) => (
                  <button key={i} className={i === eq ? 'on' : ''} onClick={() => setEq(i)}>{x}</button>
                ))}
              </div>
              <p className="mu" style={{ margin: '8px 2px 0' }}>{EQ[eq]}</p>
            </>
          )}

          {obStep === 5 && (
            <>
              <h1>Tens alguma lesão ou dor?</h1>
              <p className="mu" style={{ margin: '6px 0 0' }}>Vamos proteger essas zonas no teu plano.</p>
              <div className="opts">
                {LIMITS.map((l) => (
                  <button key={l} className={limits.includes(l) ? 'on' : ''} aria-pressed={limits.includes(l)} onClick={() => toggleLimit(l)}>{l}</button>
                ))}
              </div>
              <label htmlFor="ob-code">Código da equipa (opcional)</label>
              <input id="ob-code" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Tens um treinador? Escreve o código" maxLength={10} />
              <p className="mu" style={{ margin: '8px 2px 0' }}>Ao entrares numa equipa vês o progresso do grupo, só em leitura.</p>
            </>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 26 }}>
            <button className="cta" style={{ background: 'var(--s2)', color: 'var(--tx)', flex: 1, marginTop: 0 }} onClick={() => (obStep > 0 ? setObStep(obStep - 1) : setObRole(null))}>
              Voltar
            </button>
            {obStep < OB_STEPS - 1 ? (
              <button className="cta alt" style={{ flex: 2, marginTop: 0, opacity: obCanNext() ? 1 : 0.4 }} disabled={!obCanNext()} onClick={() => setObStep(obStep + 1)}>
                Continuar
              </button>
            ) : (
              <button className="cta alt" style={{ flex: 2, marginTop: 0 }} onClick={handleCreatePlan}>
                Criar plano
              </button>
            )}
          </div>
        </main>
      ) : player ? (
        <main ref={mainRef}>{renderPlayer()}</main>
      ) : summary ? (
        <main ref={mainRef}>{renderSummary()}</main>
      ) : (
      <>
      {/* Conteúdo Principal com Scroll */}
      <main ref={mainRef}>
        {role === 'coach' ? (
          <>
            {tab === 0 && renderCoachHome()}
            {tab === 1 && renderRoster()}
            {tab === 2 && renderCoachRank()}
            {tab === 3 && renderCoach()}
            {tab === 4 && renderCoachSettings()}
          </>
        ) : isRunning ? (
          <>
            {tab === 0 && (day === null ? renderPlano() : renderDet())}
            {tab === 1 && renderRunTracker()}
            {tab === 2 && renderRank()}
            {tab === 3 && renderCoach()}
            {tab === 4 && renderAjustes()}
          </>
        ) : (
          <>
            {tab === 0 && (day === null ? renderPlano() : renderDet())}
            {tab === 1 && renderRank()}
            {tab === 2 && renderCoach()}
            {tab === 3 && renderAjustes()}
          </>
        )}
      </main>

      {/* Barra de Navegação Inferior */}
      <nav id="nav">
        {navTabs.map((item) => (
          <button
            key={item.id}
            className={item.id === tab ? 'on' : ''}
            onClick={() => {
              setTab(item.id);
              setDay(null);
              setResetPending(false);
              if (mainRef.current) mainRef.current.scrollTop = 0;
            }}
          >
            <Icon name={item.icon} />
            {item.label}
          </button>
        ))}
      </nav>
      </>
      )}

      {/* Confirmação: Terminar treino? */}
      {confirmEnd && player && (
        <div className="modal-bg" role="dialog" aria-modal="true" aria-label="Terminar treino?">
          <div className="modal">
            <h2 style={{ margin: 0 }}>Terminar treino?</h2>
            <small>O progresso fica guardado e podes retomar mais tarde.</small>
            <div className="modal-btns">
              <button onClick={() => setConfirmEnd(false)}>Cancelar</button>
              <button className="ok" onClick={() => finishWorkout(player)}>Terminar</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Flutuante */}
      <div className={`toast ${toastOn ? 'on' : ''}`} role="status">
        {toastMsg}
      </div>
    </div>
  );
}
