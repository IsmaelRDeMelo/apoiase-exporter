import { STATUS } from './config.js';

const PARTICLES = new Set(['de', 'do', 'dos', 'da', 'das', 'di', 'du']);

export const REQUIRED_COLUMNS = [
  'ID',
  'Apoiador',
  'Email',
  'Valor',
  'Recompensa',
  'Apoios Efetuados',
  'Total Apoiado',
  'Status da Promessa',
  'Data da Última Mudança no Status da Promessa',
];

function toTitleWord(word) {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

export function formatDisplayName(fullName) {
  const name = String(fullName || '').trim();
  if (!name) return '';
  const filtered = name.split(/\s+/).filter((t) => t && !PARTICLES.has(t.toLowerCase()));
  if (filtered.length === 0) return '';
  if (filtered.length === 1) return toTitleWord(filtered[0]);
  if (filtered.length === 2) return `${toTitleWord(filtered[0])} ${toTitleWord(filtered[1])}`;
  const first = toTitleWord(filtered[0]);
  const last = toTitleWord(filtered[filtered.length - 1]);
  const middles = filtered.slice(1, -1).map((m) => `${m.charAt(0).toUpperCase()}.`);
  return `${first} ${middles.join(' ')} ${last}`;
}

export function parseNumber(val, fallback = 0) {
  if (val === null || val === undefined) return fallback;
  let s = String(val).trim();
  if (!s) return fallback;
  s = s.replace(/[R$\s]/g, '');
  if (s.includes(',') && s.includes('.')) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.')
      ? s.replace(/\./g, '').replace(',', '.')
      : s.replace(/,/g, '');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
}

export function parseDate(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;

  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    const d = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    const d = new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const fallback = new Date(s);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function formatDateShort(date) {
  if (!date) return '—';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDateISO(date) {
  if (!date) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function detectDelimiter(text) {
  const nl = text.indexOf('\n');
  const line = nl === -1 ? text : text.slice(0, nl);
  let inQuotes = false;
  let commas = 0;
  let semis = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (ch === ',') commas++;
      else if (ch === ';') semis++;
    }
  }
  return semis > commas ? ';' : ',';
}

function parseCSVRows(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const delim = detectDelimiter(clean);
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function parseApoiadoresCSV(csvText) {
  const rows = parseCSVRows(csvText);
  if (rows.length < 2) {
    throw new Error('O arquivo CSV está vazio ou não possui linhas de apoiadores.');
  }

  const headers = rows[0].map((h) => String(h || '').replace(/^\uFEFF/, '').trim());
  const colMap = new Map();
  headers.forEach((h, idx) => {
    colMap.set(h, idx);
    colMap.set(h.toLowerCase(), idx);
  });

  const getIdx = (name) =>
    colMap.has(name) ? colMap.get(name) : colMap.has(name.toLowerCase()) ? colMap.get(name.toLowerCase()) : -1;

  const missing = REQUIRED_COLUMNS.filter((c) => getIdx(c) === -1);
  if (missing.length > 0) {
    throw new Error(`Colunas obrigatórias ausentes: ${missing.join(', ')}`);
  }

  const iId = getIdx('ID');
  const iNome = getIdx('Apoiador');
  const iEmail = getIdx('Email');
  const iValor = getIdx('Valor');
  const iRec = getIdx('Recompensa');
  const iApoios = getIdx('Apoios Efetuados');
  const iTotal = getIdx('Total Apoiado');
  const iStatus = getIdx('Status da Promessa');
  const iData = getIdx('Data da Última Mudança no Status da Promessa');

  const apoiadores = [];
  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    const id = String(cols[iId] || '').trim();
    const nome = String(cols[iNome] || '').trim();
    if (!id && !nome) continue;
    const dt = parseDate(cols[iData]);
    apoiadores.push({
      id,
      nome,
      displayName: formatDisplayName(nome),
      email: String(cols[iEmail] || '').trim(),
      valor: parseNumber(cols[iValor], 0),
      recompensa: Math.trunc(parseNumber(cols[iRec], 0)),
      apoiosEfetuados: Math.trunc(parseNumber(cols[iApoios], 0)),
      totalApoiado: parseNumber(cols[iTotal], 0),
      status: String(cols[iStatus] || '').trim(),
      dataUltimaMudanca: dt,
      dataTs: dt ? dt.getTime() : Number.MAX_SAFE_INTEGER,
    });
  }

  if (apoiadores.length === 0) {
    throw new Error('Nenhum registro válido encontrado após o cabeçalho.');
  }
  return apoiadores;
}

export function parseExactValues(str) {
  return String(str || '')
    .split(/[;,|\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => parseNumber(s, NaN))
    .filter((n) => Number.isFinite(n));
}

export function ruleSummaryText(cat, sourceField) {
  const unit = sourceField === 'valor' ? 'R$ ' : '';
  if (cat.matchType === 'exact') {
    const vals = parseExactValues(cat.exactValues);
    if (vals.length === 0) return 'Sem valores';
    return vals.map((v) => `${unit}${v}`).join(', ');
  }
  const hasMin = cat.min !== null && cat.min !== undefined && !Number.isNaN(cat.min);
  const hasMax = cat.max !== null && cat.max !== undefined && !Number.isNaN(cat.max);
  if (hasMin && hasMax) return `${unit}${cat.min} a ${unit}${cat.max}`;
  if (hasMin) return `${unit}${cat.min}+`;
  if (hasMax) return `até ${unit}${cat.max}`;
  return 'Todos';
}

export function matchesCategory(value, cat) {
  if (!cat.enabled) return false;
  if (cat.matchType === 'exact') {
    return parseExactValues(cat.exactValues).some((v) => Math.abs(v - value) < 1e-9);
  }
  const hasMin = cat.min !== null && cat.min !== undefined && !Number.isNaN(cat.min);
  const hasMax = cat.max !== null && cat.max !== undefined && !Number.isNaN(cat.max);
  if (hasMin && value < cat.min) return false;
  if (hasMax && value > cat.max) return false;
  return true;
}

export function resolveCategory(apoiador, config) {
  const field = config.sourceField === 'valor' ? 'valor' : 'recompensa';
  const val = Number(apoiador[field] || 0);
  for (const cat of config.categories) {
    if (matchesCategory(val, cat)) {
      return {
        id: cat.id,
        key: cat.key,
        label: cat.label,
        color: cat.color,
        ruleText: ruleSummaryText(cat, field),
        isUnmatched: false,
      };
    }
  }
  if (config.includeUnmatched) {
    return {
      id: '__unmatched__',
      key: config.unmatchedKey || 'outros-pesetas',
      label: config.unmatchedLabel || 'Outros',
      color: '#6e6d68',
      ruleText: 'Sem regra correspondente',
      isUnmatched: true,
    };
  }
  return null;
}

export function detectUniqueValues(apoiadores, sourceField) {
  const counts = new Map();
  for (const ap of apoiadores) {
    const v = sourceField === 'valor' ? ap.valor : ap.recompensa;
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value - b.value);
}

export function computeDuplicateMap(apoiadores) {
  const counts = new Map();
  const ids = new Map();
  for (const ap of apoiadores) {
    const dn = ap.displayName;
    if (!dn) continue;
    counts.set(dn, (counts.get(dn) || 0) + 1);
    if (!ids.has(dn)) ids.set(dn, new Set());
    ids.get(dn).add(ap.id || ap.email || ap.nome);
  }
  const result = {};
  for (const [dn, rows] of counts.entries()) {
    if (rows > 1) result[dn] = { rows, distinct: ids.get(dn).size };
  }
  return result;
}

export function buildSummary(apoiadores, config, referenceDate, daysFilter) {
  const ref = referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime()) ? referenceDate : new Date();
  const days = Math.max(1, Math.min(365, Math.trunc(Number(daysFilter) || 30)));
  const currentMonth = ref.getMonth();
  const currentYear = ref.getFullYear();
  const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
  const cutoffTs = ref.getTime() - days * 86400000;

  const totals = {
    totalApoiadores: 0,
    totalPendente: 0,
    totalInadimplente: 0,
    totalDesativado: 0,
    totalRegistros: apoiadores.length,
    totalRecebidoMesAtual: 0,
    totalRecebidoMesAnterior: 0,
    totalAtivosRecentes: 0,
    diasFiltro: days,
    referenceDate: ref,
  };

  const buckets = new Map();
  const ensureBucket = (meta) => {
    if (!buckets.has(meta.id)) {
      buckets.set(meta.id, {
        meta,
        rawCount: 0,
        valorAtivo: 0,
        pairs: { ativo: [], pendente: [], inadimplente: [], desativado: [] },
        recent: [],
        seen: { ativo: new Set(), pendente: new Set(), inadimplente: new Set(), desativado: new Set() },
        seenRecent: new Set(),
      });
    }
    return buckets.get(meta.id);
  };

  for (const cat of config.categories) {
    if (cat.enabled) {
      ensureBucket({
        id: cat.id,
        key: cat.key,
        label: cat.label,
        color: cat.color,
        ruleText: ruleSummaryText(cat, config.sourceField),
        isUnmatched: false,
      });
    }
  }

  const enriched = [];
  for (const ap of apoiadores) {
    const isAtivo = ap.status === STATUS.ATIVO;
    const isPend = ap.status === STATUS.AGUARDANDO;
    const isInad = ap.status === STATUS.INADIMPLENTE;
    const isDesat = ap.status === STATUS.DESATIVADO;

    if (isAtivo) totals.totalApoiadores++;
    else if (isPend) totals.totalPendente++;
    else if (isInad) totals.totalInadimplente++;
    else if (isDesat) totals.totalDesativado++;

    if ((isAtivo || isPend) && ap.dataUltimaMudanca) {
      const dt = ap.dataUltimaMudanca;
      if (dt.getMonth() === currentMonth && dt.getFullYear() === currentYear) {
        totals.totalRecebidoMesAtual += ap.valor;
      } else if (dt.getMonth() === prevMonth && dt.getFullYear() === prevYear) {
        totals.totalRecebidoMesAnterior += ap.valor;
      }
    }

    const withinPeriod = ap.dataUltimaMudanca !== null && ap.dataUltimaMudanca.getTime() >= cutoffTs;
    if (isAtivo || withinPeriod) totals.totalAtivosRecentes++;

    const catMeta = resolveCategory(ap, config);
    enriched.push({
      ...ap,
      categoryId: catMeta ? catMeta.id : '__none__',
      categoryKey: catMeta ? catMeta.key : '',
      categoryLabel: catMeta ? catMeta.label : 'Sem categoria',
      categoryColor: catMeta ? catMeta.color : '#5c5953',
    });

    if (!catMeta) continue;
    const b = ensureBucket(catMeta);
    b.rawCount++;
    if (isAtivo) b.valorAtivo += ap.valor;

    const statusKey = isAtivo ? 'ativo' : isPend ? 'pendente' : isInad ? 'inadimplente' : isDesat ? 'desativado' : null;
    if (statusKey && !b.seen[statusKey].has(ap.displayName)) {
      b.seen[statusKey].add(ap.displayName);
      b.pairs[statusKey].push({ name: ap.displayName, dateTs: ap.dataTs });
    }
    // PR #3 rule: recent list contains only non-Ativo within N days
    if (!isAtivo && withinPeriod && !b.seenRecent.has(ap.displayName)) {
      b.seenRecent.add(ap.displayName);
      b.recent.push({ name: ap.displayName, dateTs: ap.dataTs });
    }
  }

  totals.totalRecebidoMesAtual = Math.round(totals.totalRecebidoMesAtual * 100) / 100;
  totals.totalRecebidoMesAnterior = Math.round(totals.totalRecebidoMesAnterior * 100) / 100;

  const sortPairs = (arr) => arr.slice().sort((a, b) => a.dateTs - b.dateTs);
  const dedupMerge = (...lists) => {
    const seen = new Set();
    const out = [];
    for (const list of lists) {
      for (const p of list) {
        if (!seen.has(p.name)) {
          seen.add(p.name);
          out.push(p);
        }
      }
    }
    return sortPairs(out);
  };

  const groups = Array.from(buckets.values()).map((b) => {
    const ativo = sortPairs(b.pairs.ativo);
    const pendente = sortPairs(b.pairs.pendente);
    const inadimplente = sortPairs(b.pairs.inadimplente);
    const desativado = sortPairs(b.pairs.desativado);
    const outros = dedupMerge(pendente, inadimplente);
    const unicos = dedupMerge(ativo, outros);
    const recentes = sortPairs(b.recent);

    return {
      meta: b.meta,
      rawCount: b.rawCount,
      valorAtivo: Math.round(b.valorAtivo * 100) / 100,
      lists: {
        ativo: ativo.map((p) => p.name),
        recentes: recentes.map((p) => p.name),
        outros: outros.map((p) => p.name),
        unicos: unicos.map((p) => p.name),
        desativado: desativado.map((p) => p.name),
      },
    };
  });

  const uniqueNamesFromGroups = (key) => {
    const seen = new Set();
    const out = [];
    for (const g of groups) {
      for (const name of g.lists[key]) {
        if (name && !seen.has(name)) {
          seen.add(name);
          out.push(name);
        }
      }
    }
    return out;
  };

  const sumAtivos = uniqueNamesFromGroups('ativo');
  const sumRecentes = uniqueNamesFromGroups('recentes');
  const sumLista = Array.from(new Set([...sumAtivos, ...sumRecentes]));

  const duplicates = computeDuplicateMap(apoiadores);

  // Build exact YAML-compatible object
  const recompensasObj = {};
  for (const g of groups) {
    const d = {};
    if (g.lists.unicos.length) d.nomes_unicos = g.lists.unicos.join(', ');
    if (g.lists.ativo.length) d.apoiadores_com_status_ativo = g.lists.ativo.join(', ');
    if (g.lists.outros.length) d.apoiadores_com_outros_status = g.lists.outros.join(', ');
    if (g.lists.recentes.length) d.apoiadores_ativos_ultimos_n_dias = g.lists.recentes.join(', ');
    let key = g.meta.key || 'categoria';
    let suffix = 2;
    while (Object.prototype.hasOwnProperty.call(recompensasObj, key)) {
      key = `${g.meta.key}-${suffix++}`;
    }
    recompensasObj[key] = d;
  }

  const sumarioYaml = {};
  if (sumAtivos.length) sumarioYaml.ativos = sumAtivos.join(', ');
  if (sumRecentes.length) sumarioYaml.ativos_recentes = sumRecentes.join(', ');
  if (sumLista.length) sumarioYaml.lista_completa = sumLista.join(', ');

  return {
    totals,
    groups,
    sumario: {
      ativos: sumAtivos,
      recentes: sumRecentes,
      lista_completa: sumLista,
    },
    enriched,
    duplicates,
    duplicateRowsCount: enriched.filter((ap) => Boolean(duplicates[ap.displayName])).length,
    yamlObject: {
      'apoia-se': {
        total_apoiadores: totals.totalApoiadores,
        total_pendente: totals.totalPendente,
        total_inadimplente: totals.totalInadimplente,
        total_recebido_mes_atual: totals.totalRecebidoMesAtual,
        total_recebido_mes_anterior: totals.totalRecebidoMesAnterior,
        total_ativos_recentes: totals.totalAtivosRecentes,
        dias_filtro: totals.diasFiltro,
        recompensas: recompensasObj,
        sumario: sumarioYaml,
      },
    },
  };
}

function yamlEscapeKey(key) {
  return /^[a-zA-Z0-9_-]+$/.test(String(key)) ? String(key) : JSON.stringify(String(key));
}

function yamlScalar(val) {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  const s = String(val);
  if (s === '') return "''";
  if (/[\n\r:#[\]{}&*!|>'"%@`]/.test(s) || /^\s|\s$/.test(s) || /^(true|false|null|yes|no|~|-?\d+(\.\d+)?)$/i.test(s)) {
    return `'${s.replace(/'/g, "''")}'`;
  }
  return s;
}

export function toYAML(obj, indent = 0) {
  const pad = '  '.repeat(indent);
  const lines = [];
  for (const [k, v] of Object.entries(obj)) {
    const ek = yamlEscapeKey(k);
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (Object.keys(v).length === 0) lines.push(`${pad}${ek}: {}`);
      else {
        lines.push(`${pad}${ek}:`);
        lines.push(toYAML(v, indent + 1));
      }
    } else {
      lines.push(`${pad}${ek}: ${yamlScalar(v)}`);
    }
  }
  return lines.join('\n');
}

export function toFilteredCSV(rows) {
  const cell = (v) => {
    const s = String(v ?? '');
    return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const headers = [
    'ID',
    'Apoiador',
    'Nome Formatado',
    'Email',
    'Valor',
    'Recompensa',
    'Categoria',
    'Apoios Efetuados',
    'Total Apoiado',
    'Status da Promessa',
    'Data da Última Mudança no Status da Promessa',
  ];
  const lines = [headers.map(cell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.id,
        r.nome,
        r.displayName,
        r.email,
        r.valor.toFixed(2),
        r.recompensa,
        r.categoryLabel,
        r.apoiosEfetuados,
        r.totalApoiado.toFixed(2),
        r.status,
        formatDateISO(r.dataUltimaMudanca),
      ]
        .map(cell)
        .join(',')
    );
  }
  return '\uFEFF' + lines.join('\n');
}
