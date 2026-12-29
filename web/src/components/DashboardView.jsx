import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Check, Download, FileText, SlidersHorizontal } from 'lucide-react';
import { formatBRL, formatNamesList } from '../lib/utils.js';

function StatusDonut({ totals }) {
  const segments = [
    { label: 'Ativos', value: totals.totalApoiadores, color: '#6b9172' },
    { label: 'Pendentes', value: totals.totalPendente, color: '#c28e4b' },
    { label: 'Inadimplentes', value: totals.totalInadimplente, color: '#9e2a2b' },
    { label: 'Desativados', value: totals.totalDesativado, color: '#4d4b46' },
  ];
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 56;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="donut-layout">
      <svg width="148" height="148" viewBox="0 0 148 148" aria-label="Composição por status">
        <circle cx="74" cy="74" r={r} fill="none" stroke="#1d1d20" strokeWidth="14" />
        {segments.map((seg) => {
          if (seg.value <= 0) return null;
          const dash = (seg.value / total) * circ;
          const dashOffset = -offset;
          offset += dash;
          return (
            <circle
              key={seg.label}
              cx="74"
              cy="74"
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="14"
              strokeDasharray={`${dash} ${circ - dash}`}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 74 74)"
            >
              <title>{`${seg.label}: ${seg.value}`}</title>
            </circle>
          );
        })}
        <text
          x="74"
          y="72"
          textAnchor="middle"
          fill="#eae4d8"
          fontFamily="Georgia, serif"
          fontSize="26"
        >
          {totals.totalRegistros}
        </text>
        <text
          x="74"
          y="89"
          textAnchor="middle"
          fill="#69655d"
          fontFamily="Consolas, monospace"
          fontSize="10"
          letterSpacing="1"
        >
          TOTAL
        </text>
      </svg>

      <div className="donut-legend">
        {segments.map((seg) => (
          <div className="legend-row" key={seg.label}>
            <div className="legend-left">
              <span className="color-dot" style={{ background: seg.color }} />
              <span>{seg.label}</span>
            </div>
            <div className="legend-right">{seg.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NameListPanel({ names, copyFormat, listStyle, onCopy }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await onCopy(formatNamesList(names, copyFormat));
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  if (!names || names.length === 0) {
    return (
      <p style={{ color: 'var(--ink-muted)', fontSize: 13, padding: '8px 0' }}>
        Nenhum apoiador neste grupo.
      </p>
    );
  }

  return (
    <div>
      {listStyle === 'chips' ? (
        <div className="names-grid">
          {names.map((name, i) => (
            <span className="name-chip" key={`${name}-${i}`}>
              {name}
            </span>
          ))}
        </div>
      ) : (
        <div className="names-plain">{formatNamesList(names, copyFormat)}</div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <button type="button" className="btn btn-sm" onClick={handleCopy}>
          {copied ? <Check size={14} style={{ color: 'var(--sage)' }} /> : <Copy size={14} />}
          {copied ? 'Copiado' : `Copiar ${names.length} nome(s)`}
        </button>
      </div>
    </div>
  );
}

function CategoryCard({ group, daysFilter, copyFormat, listStyle, onCopy, collapsed, onToggle }) {
  const [tab, setTab] = useState('ativo');
  const tabs = [
    { key: 'ativo', label: 'Ativos', names: group.lists.ativo },
    { key: 'recentes', label: `Recentes (${daysFilter}d)`, names: group.lists.recentes },
    { key: 'outros', label: 'Outros status', names: group.lists.outros },
    { key: 'unicos', label: 'Nomes únicos', names: group.lists.unicos },
  ];

  const activeTab = tabs.find((t) => t.key === tab) || tabs[0];

  return (
    <article className="tier-card">
      <div className="tier-head" onClick={onToggle}>
        <div className="tier-head-left">
          <div className="tier-marker" style={{ background: group.meta.color }} />
          <div>
            <div className="tier-title">{group.meta.label}</div>
            <div className="tier-meta">
              {group.meta.ruleText} · {group.meta.key}
            </div>
          </div>
        </div>

        <div className="tier-head-right">
          <span className="tier-stat">
            <strong>{group.lists.ativo.length}</strong> ativos
          </span>
          <span className="tier-stat" style={{ color: 'var(--brass)' }}>
            {formatBRL(group.valorAtivo)}/mês
          </span>
          {collapsed ? <ChevronRight size={17} color="var(--ink-muted)" /> : <ChevronDown size={17} color="var(--ink-muted)" />}
        </div>
      </div>

      {!collapsed && (
        <div className="tier-body">
          <div className="tier-tabs-bar">
            <div className="underline-tabs">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className={`u-tab ${tab === t.key ? 'active' : ''}`}
                  onClick={() => setTab(t.key)}
                >
                  {t.label}
                  <span className="u-tab-count">{t.names.length}</span>
                </button>
              ))}
            </div>
          </div>

          <NameListPanel
            names={activeTab.names}
            copyFormat={copyFormat}
            listStyle={listStyle}
            onCopy={onCopy}
          />
        </div>
      )}
    </article>
  );
}

export default function DashboardView({
  summary,
  fileName,
  isDemo,
  copyFormat,
  onCopyFormatChange,
  listStyle,
  onListStyleChange,
  onCopy,
  onDownloadYaml,
  onGoImport,
  onLoadDemo,
  onGoCategories,
}) {
  const [collapsedMap, setCollapsedMap] = useState({});
  const [summaryTab, setSummaryTab] = useState('ativos');

  if (!summary) {
    return (
      <div className="view-fade">
        <header className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-desc">Resumo por categoria, status e período.</p>
          </div>
        </header>

        <div className="empty-state">
          <div className="empty-icon">
            <FileText size={32} strokeWidth={1.3} />
          </div>
          <div className="empty-title">Nenhum dado carregado</div>
          <p className="empty-desc">
            Importe o CSV exportado do Apoia-se ou carregue a demonstração para visualizar os números.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onGoImport}>
              Importar CSV
            </button>
            <button type="button" className="btn" onClick={onLoadDemo}>
              Carregar demo
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { totals, groups, sumario } = summary;
  const maxCount = Math.max(1, ...groups.map((g) => g.rawCount));

  const summaryTabs = [
    { key: 'ativos', label: 'Ativos', names: sumario.ativos },
    { key: 'recentes', label: `Recentes (${totals.diasFiltro}d)`, names: sumario.recentes },
    { key: 'lista_completa', label: 'Lista completa', names: sumario.lista_completa },
  ];
  const activeSummary = summaryTabs.find((t) => t.key === summaryTab) || summaryTabs[0];

  const allCollapsed = groups.length > 0 && groups.every((g) => collapsedMap[g.meta.id]);

  return (
    <div className="view-fade">
      <header className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-desc">
            {isDemo ? 'Demonstração · ' : ''}
            {fileName} · {totals.totalRegistros} registros · janela de {totals.diasFiltro} dias
          </p>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-sm" onClick={onGoCategories}>
            <SlidersHorizontal size={13} />
            Categorias
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onDownloadYaml}>
            <Download size={13} />
            Baixar YAML
          </button>
        </div>
      </header>

      {/* KPIs */}
      <section className="section">
        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-label">Apoiadores ativos</span>
            <span className="kpi-value accent-sage">{totals.totalApoiadores}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Aguardando confirmação</span>
            <span className="kpi-value accent-amber">{totals.totalPendente}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Inadimplentes</span>
            <span className="kpi-value accent-crimson">{totals.totalInadimplente}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Ativos recentes ({totals.diasFiltro}d)</span>
            <span className="kpi-value">{totals.totalAtivosRecentes}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Recebido no mês atual</span>
            <span className="kpi-value accent-brass">{formatBRL(totals.totalRecebidoMesAtual)}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Recebido no mês anterior</span>
            <span className="kpi-value">{formatBRL(totals.totalRecebidoMesAnterior)}</span>
          </div>
        </div>
      </section>

      {/* Charts */}
      <section className="section">
        <div className="charts-grid">
          <div className="card">
            <div className="section-head" style={{ marginBottom: 20 }}>
              <h2 className="section-title">Distribuição por categoria</h2>
            </div>
            {groups.map((g) => (
              <div className="bar-row" key={g.meta.id}>
                <div className="bar-meta">
                  <span className="bar-name">
                    <span className="color-dot" style={{ background: g.meta.color }} />
                    {g.meta.label}
                  </span>
                  <span className="bar-count">
                    {g.rawCount} reg. · {g.lists.ativo.length} ativos
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.max(g.rawCount > 0 ? 4 : 0, (g.rawCount / maxCount) * 100)}%`,
                      background: g.meta.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div className="section-head" style={{ marginBottom: 16 }}>
              <h2 className="section-title">Composição por status</h2>
            </div>
            <StatusDonut totals={totals} />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Listas por categoria</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="segmented" title="Visualização dos nomes">
              <button
                type="button"
                className={`seg-btn ${listStyle === 'chips' ? 'active' : ''}`}
                onClick={() => onListStyleChange('chips')}
              >
                Grade
              </button>
              <button
                type="button"
                className={`seg-btn ${listStyle === 'text' ? 'active' : ''}`}
                onClick={() => onListStyleChange('text')}
              >
                Texto
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Cópia:</span>
              <div className="segmented" title="Formato usado ao clicar em Copiar">
                <button
                  type="button"
                  className={`seg-btn ${copyFormat === 'comma' ? 'active' : ''}`}
                  onClick={() => onCopyFormatChange('comma')}
                >
                  Vírgula
                </button>
                <button
                  type="button"
                  className={`seg-btn ${copyFormat === 'newline' ? 'active' : ''}`}
                  onClick={() => onCopyFormatChange('newline')}
                >
                  Linhas
                </button>
                <button
                  type="button"
                  className={`seg-btn ${copyFormat === 'bullet' ? 'active' : ''}`}
                  onClick={() => onCopyFormatChange('bullet')}
                >
                  Lista
                </button>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (allCollapsed) setCollapsedMap({});
                else {
                  const next = {};
                  groups.forEach((g) => (next[g.meta.id] = true));
                  setCollapsedMap(next);
                }
              }}
            >
              {allCollapsed ? 'Expandir' : 'Recolher'}
            </button>
          </div>
        </div>

        <div className="tiers-stack">
          {groups.map((g) => (
            <CategoryCard
              key={g.meta.id}
              group={g}
              daysFilter={totals.diasFiltro}
              copyFormat={copyFormat}
              listStyle={listStyle}
              onCopy={onCopy}
              collapsed={Boolean(collapsedMap[g.meta.id])}
              onToggle={() =>
                setCollapsedMap((prev) => ({ ...prev, [g.meta.id]: !prev[g.meta.id] }))
              }
            />
          ))}
        </div>
      </section>

      {/* Sumário geral */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Sumário geral</h2>
          <span className="section-sub">União deduplicada de todas as categorias</span>
        </div>

        <div className="tier-card">
          <div className="tier-body" style={{ borderTop: 'none', paddingTop: 4 }}>
            <div className="tier-tabs-bar">
              <div className="underline-tabs">
                {summaryTabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={`u-tab ${summaryTab === t.key ? 'active' : ''}`}
                    onClick={() => setSummaryTab(t.key)}
                  >
                    {t.label}
                    <span className="u-tab-count">{t.names.length}</span>
                  </button>
                ))}
              </div>
            </div>

            <NameListPanel
              names={activeSummary.names}
              copyFormat={copyFormat}
              listStyle={listStyle}
              onCopy={onCopy}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
