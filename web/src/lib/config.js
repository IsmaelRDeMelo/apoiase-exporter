export const STATUS = {
  ATIVO: 'Ativo',
  DESATIVADO: 'Desativado',
  INADIMPLENTE: 'Inadimplente',
  AGUARDANDO: 'Aguardando Confirmação',
};

export const STORAGE_KEYS = {
  config: 'apoiase_re4_config_v1',
  prefs: 'apoiase_re4_prefs_v1',
  history: 'apoiase_re4_history_v1',
};

// Restrained RE4 typewriter / archive palette for category markers
export const COLOR_SWATCHES = [
  { hex: '#9e2a2b', name: 'Fita de Tinta' },
  { hex: '#a99260', name: 'Latão Antigo' },
  { hex: '#5d7d62', name: 'Erva Seca' },
  { hex: '#6c7e8c', name: 'Aço Frio' },
  { hex: '#8b7355', name: 'Pergaminho' },
  { hex: '#7a687f', name: 'Ameixa Velada' },
  { hex: '#b56e45', name: 'Cobre Oxidado' },
  { hex: '#6e6d68', name: 'Cinza Chumbo' },
];

export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function slugifyKey(text) {
  return (
    String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'categoria'
  );
}

export const PRESETS = {
  'faixas-7-18': {
    id: 'faixas-7-18',
    name: 'Faixas 7 / 18 / 60+',
    sourceField: 'recompensa',
    includeUnmatched: true,
    unmatchedLabel: 'Abaixo de 7',
    unmatchedKey: 'outros-pesetas',
    categories: [
      {
        id: 'cat-7',
        label: 'Categoria 7',
        key: '7-pesetas',
        matchType: 'range',
        min: 7,
        max: 17,
        exactValues: '7',
        color: '#6c7e8c',
        enabled: true,
      },
      {
        id: 'cat-18',
        label: 'Categoria 18',
        key: '18-pesetas',
        matchType: 'range',
        min: 18,
        max: 59,
        exactValues: '18',
        color: '#5d7d62',
        enabled: true,
      },
      {
        id: 'cat-60',
        label: 'Categoria 60+',
        key: '60-pesetas',
        matchType: 'range',
        min: 60,
        max: null,
        exactValues: '60',
        color: '#a99260',
        enabled: true,
      },
    ],
  },
  'exato-7-18': {
    id: 'exato-7-18',
    name: 'Exato 7 e 18',
    sourceField: 'recompensa',
    includeUnmatched: true,
    unmatchedLabel: 'Outros Valores',
    unmatchedKey: 'outros-pesetas',
    categories: [
      {
        id: 'ex-7',
        label: 'Categoria 7 (Exato)',
        key: '7-pesetas',
        matchType: 'exact',
        min: 7,
        max: 7,
        exactValues: '7',
        color: '#6c7e8c',
        enabled: true,
      },
      {
        id: 'ex-18',
        label: 'Categoria 18 (Exato)',
        key: '18-pesetas',
        matchType: 'exact',
        min: 18,
        max: 18,
        exactValues: '18',
        color: '#5d7d62',
        enabled: true,
      },
      {
        id: 'ex-60',
        label: 'Categoria 60+',
        key: '60-pesetas',
        matchType: 'range',
        min: 60,
        max: null,
        exactValues: '60',
        color: '#a99260',
        enabled: true,
      },
    ],
  },
  original: {
    id: 'original',
    name: 'Original (0–59 / 60+)',
    sourceField: 'recompensa',
    includeUnmatched: false,
    unmatchedLabel: 'Outros',
    unmatchedKey: 'outros-pesetas',
    categories: [
      {
        id: 'orig-low',
        label: 'Tier Baixo (0–59)',
        key: '0-59-pesetas',
        matchType: 'range',
        min: 0,
        max: 59,
        exactValues: '',
        color: '#6c7e8c',
        enabled: true,
      },
      {
        id: 'orig-prem',
        label: 'Tier Premium (60+)',
        key: '60-pesetas',
        matchType: 'range',
        min: 60,
        max: null,
        exactValues: '',
        color: '#a99260',
        enabled: true,
      },
    ],
  },
};

export function normalizeConfig(cfg) {
  const fallback = deepClone(PRESETS['faixas-7-18']);
  const cats = Array.isArray(cfg?.categories) ? cfg.categories : fallback.categories;
  return {
    sourceField: cfg?.sourceField === 'valor' ? 'valor' : 'recompensa',
    includeUnmatched: cfg?.includeUnmatched !== false,
    unmatchedLabel: String(cfg?.unmatchedLabel || 'Outros').trim() || 'Outros',
    unmatchedKey: slugifyKey(cfg?.unmatchedKey || 'outros-pesetas'),
    categories: cats.map((c, i) => ({
      id: String(c.id || `cat-${Date.now()}-${i}`),
      label: String(c.label || `Categoria ${i + 1}`),
      key: slugifyKey(c.key || c.label || `cat-${i + 1}`),
      matchType: c.matchType === 'exact' ? 'exact' : 'range',
      min: c.min === '' || c.min === null || c.min === undefined ? null : Number(c.min),
      max: c.max === '' || c.max === null || c.max === undefined ? null : Number(c.max),
      exactValues: String(c.exactValues ?? ''),
      color: /^#[0-9a-fA-F]{6}$/.test(c.color || '')
        ? c.color
        : COLOR_SWATCHES[i % COLOR_SWATCHES.length].hex,
      enabled: c.enabled !== false,
    })),
  };
}

export function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.config);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.categories)) return normalizeConfig(parsed);
    }
  } catch {
    /* ignore */
  }
  return deepClone(PRESETS['faixas-7-18']);
}

export function saveConfig(cfg) {
  try {
    localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(cfg));
  } catch {
    /* ignore */
  }
}

export function loadPrefs() {
  const defaults = { daysFilter: 30, copyFormat: 'comma', listStyle: 'chips' };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.prefs);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return defaults;
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (raw) {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    }
  } catch {
    /* ignore */
  }
  return [];
}

export function pushHistory(entry) {
  const list = [entry, ...loadHistory()].slice(0, 6);
  try {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(list));
  } catch {
    /* ignore */
  }
  return list;
}

export function clearHistory() {
  try {
    localStorage.removeItem(STORAGE_KEYS.history);
  } catch {
    /* ignore */
  }
}
