import fs from 'fs';
import { PRESETS } from '../src/lib/config.js';
import { formatDisplayName, parseApoiadoresCSV, buildSummary, toYAML } from '../src/lib/domain.js';
import { buildDemoCSV } from '../src/lib/demoData.js';

let fails = 0;
const assert = (cond, msg) => {
  if (!cond) {
    console.error('FAIL:', msg);
    fails++;
  }
};

// Name formatting parity tests
const nameCases = [
  ['Antonio Ismael Rodrigues de Melo', 'Antonio I. R. Melo'],
  ['Fabio Akita', 'Fabio Akita'],
  ['Marvin', 'Marvin'],
  ['guilherme da silva', 'Guilherme Silva'],
  ['João dos Santos da Silva', 'João S. Silva'],
  ['Victor Manuel de guedes cavalcante', 'Victor M. G. Cavalcante'],
  ['jOÃO pEDRO dINIZ', 'João P. Diniz'],
  ['de do dos', ''],
  ['  ana  clara  ritter  ', 'Ana C. Ritter'],
  ['Edson Damianni | Lançador 6 em 7', 'Edson D. |. L. 6. E. 7'],
];
for (const [inp, exp] of nameCases) {
  const got = formatDisplayName(inp);
  assert(got === exp, `formatDisplayName("${inp}") => "${got}", expected "${exp}"`);
}

// Demo CSV & presets
const demoRows = parseApoiadoresCSV(buildDemoCSV());
assert(demoRows.length === 27, `Expected 27 demo rows, got ${demoRows.length}`);

const sumDefault = buildSummary(demoRows, PRESETS['faixas-7-18'], new Date(), 30);
assert(sumDefault.groups.length === 4, `Expected 4 groups in faixas-7-18, got ${sumDefault.groups.length}`);
assert(sumDefault.duplicates['Rafa Silva']?.rows === 2, 'Expected duplicate detection for Rafa Silva');

const sumExact = buildSummary(demoRows, PRESETS['exato-7-18'], new Date(), 30);
assert(sumExact.groups.length === 4, `Expected 4 groups in exato-7-18, got ${sumExact.groups.length}`);

const sumOriginal = buildSummary(demoRows, PRESETS.original, new Date(), 30);
assert(sumOriginal.groups.length === 2, `Expected 2 groups in original preset, got ${sumOriginal.groups.length}`);

// Semicolon + BR decimals + DD/MM/YYYY
const brCsv =
  'ID;Apoiador;Email;Valor;Recompensa;Apoios Efetuados;Total Apoiado;Status da Promessa;Data da Última Mudança no Status da Promessa\n' +
  '1;Maria da Silva;m@ex.com;18,50;18;2;37,00;Ativo;01/12/2026 09:30\n' +
  '2;José do Carmo;j@ex.com;1.200,00;60;1;1.200,00;Aguardando Confirmação;20/12/2026 14:00';
const brRows = parseApoiadoresCSV(brCsv);
assert(brRows[0].valor === 18.5, `Expected 18.5, got ${brRows[0].valor}`);
assert(brRows[1].valor === 1200, `Expected 1200, got ${brRows[1].valor}`);
assert(brRows[0].displayName === 'Maria Silva', `Expected Maria Silva, got ${brRows[0].displayName}`);

// PR #3 active-recent rule
const pr3Csv =
  'ID,Apoiador,Email,Valor,Recompensa,Apoios Efetuados,Total Apoiado,Status da Promessa,Data da Última Mudança no Status da Promessa\n' +
  '1,Old Hero,o@e.com,18,18,10,180,Ativo,2024-01-01 08:00\n' +
  '2,Recent Quit,r@e.com,18,18,2,36,Desativado,2026-12-20 08:00\n' +
  '3,Old Debt,d@e.com,18,18,1,18,Inadimplente,2026-01-01 08:00';
const pr3Sum = buildSummary(parseApoiadoresCSV(pr3Csv), PRESETS['faixas-7-18'], new Date(2026, 11, 28, 23, 59), 30);
assert(pr3Sum.totals.totalAtivosRecentes === 2, `Expected 2 ativos recentes, got ${pr3Sum.totals.totalAtivosRecentes}`);
const g18 = pr3Sum.groups.find((g) => g.meta.key === '18-pesetas');
assert(g18?.lists.recentes.join(',') === 'Recent Quit', `Expected "Recent Quit", got "${g18?.lists.recentes}"`);

// YAML check
const yaml = toYAML(sumDefault.yamlObject);
assert(yaml.includes('apoia-se:') && yaml.includes('7-pesetas:') && yaml.includes('18-pesetas:'), 'YAML missing expected keys');

// Single-file dist check (when built)
if (fs.existsSync('dist/index.html')) {
  const html = fs.readFileSync('dist/index.html', 'utf8');
  assert(!/<script[^>]+src=/i.test(html), 'dist/index.html should not reference external scripts');
  assert(!/<link[^>]+rel=['"]?stylesheet/i.test(html), 'dist/index.html should not reference external stylesheets');
  console.log(`dist/index.html OK (${html.length} bytes, fully self-contained)`);
}

if (fails > 0) {
  console.error(`\nVerification failed with ${fails} error(s).`);
  process.exit(1);
}
console.log('All web app verification checks passed!');
