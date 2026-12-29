import React, { useMemo, useState } from 'react';
import { Search, Download, FileText } from 'lucide-react';
import { STATUS } from '../lib/config.js';
import { formatDateShort, toFilteredCSV } from '../lib/domain.js';
import { downloadFile, formatBRL } from '../lib/utils.js';

const STATUS_TABS = [
  { key: '__all__', label: 'Todos' },
  { key: STATUS.ATIVO, label: 'Ativos' },
  { key: STATUS.AGUARDANDO, label: 'Aguardando' },
  { key: STATUS.INADIMPLENTE, label: 'Inadimplentes' },
  { key: STATUS.DESATIVADO, label: 'Desativados' },
];

function statusDotColor(status) {
  if (status === STATUS.ATIVO) return '#6b9172';
  if (status === STATUS.AGUARDANDO) return '#c28e4b';
  if (status === STATUS.INADIMPLENTE) return '#b83435';
  return '#5c5953';
}

export default function SearchView({
  summary,
  referenceDate,
  onSelectSupporter,
  onGoImport,
  onNotify,
}) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('__all__');
  const [categoryId, setCategoryId] = useState('__all__');
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);
  const [sortKey, setSortKey] = useState('dataTs');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const filtered = useMemo(() => {
    if (!summary) return [];
    const q = query.trim().toLowerCase();
    const dups = summary.duplicates;

    const list = summary.enriched.filter((ap) => {
      if (status !== '__all__' && ap.status !== status) return false;
      if (categoryId !== '__all__' && ap.categoryId !== categoryId) return false;
      if (onlyDuplicates && !dups[ap.displayName]) return false;
      if (q) {
        const hay = `${ap.id} ${ap.nome} ${ap.displayName} ${ap.email} ${ap.categoryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = sortDir === 'desc' ? -1 : 1;
    return list.sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va || '').localeCompare(String(vb || ''), 'pt-BR') * dir;
    });
  }, [summary, query, status, categoryId, onlyDuplicates, sortKey, sortDir]);

  if (!summary) {
    return (
      <div className="view-fade">
        <header className="page-header">
          <div>
            <h1 className="page-title">Buscar</h1>
            <p className="page-desc">Pesquisa e auditoria de apoiadores.</p>
          </div>
        </header>
        <div className="empty-state">
          <div className="empty-icon">
            <FileText size={32} strokeWidth={1.3} />
          </div>
          <div className="empty-title">Sem registros</div>
          <p className="empty-desc">
            Importe um CSV para pesquisar por ID, nome, e-mail e identificar duplicidades.
          </p>
          <button type="button" className="btn btn-primary" onClick={onGoImport}>
            Importar CSV
          </button>
        </div>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortArrow = (key) => (sortKey === key ? (sortDir === 'desc' ? ' ↓' : ' ↑') : '');

  return (
    <div className="view-fade">
      <header className="page-header">
        <div>
          <h1 className="page-title">Buscar</h1>
          <p className="page-desc">
            Clique em qualquer apoiador para abrir o registro completo e conferir ID e e-mail.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-sm"
            disabled={filtered.length === 0}
            onClick={() => {
              downloadFile(
                toFilteredCSV(filtered),
                `apoiase-filtrado-${referenceDate}.csv`,
                'text/csv;charset=utf-8'
              );
              onNotify('CSV filtrado exportado.', 'success');
            }}
          >
            <Download size={13} />
            Exportar filtro
          </button>
        </div>
      </header>

      {/* Controls */}
      <div className="search-controls">
        <div className="search-box">
          <Search size={15} />
          <input
            type="search"
            className="input"
            placeholder="Buscar por ID, nome ou e-mail..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          className="select"
          style={{ width: 210 }}
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
        >
          <option value="__all__">Todas as categorias</option>
          {summary.groups.map((g) => (
            <option key={g.meta.id} value={g.meta.id}>
              {g.meta.label} ({g.rawCount})
            </option>
          ))}
        </select>

        <label className="switch">
          <input
            type="checkbox"
            checked={onlyDuplicates}
            onChange={(e) => {
              setOnlyDuplicates(e.target.checked);
              setPage(1);
            }}
          />
          <span className="switch-track" />
          <span>Duplicados</span>
        </label>
      </div>

      {/* Status Tabs */}
      <div className="status-tabs">
        {STATUS_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`u-tab ${status === t.key ? 'active' : ''}`}
            onClick={() => {
              setStatus(t.key);
              setPage(1);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table Card */}
      <div className="card-flush">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th onClick={() => toggleSort('id')}>ID{sortArrow('id')}</th>
                <th onClick={() => toggleSort('nome')}>Apoiador{sortArrow('nome')}</th>
                <th onClick={() => toggleSort('email')}>E-mail{sortArrow('email')}</th>
                <th onClick={() => toggleSort('categoryLabel')}>Categoria{sortArrow('categoryLabel')}</th>
                <th onClick={() => toggleSort('valor')}>Valor{sortArrow('valor')}</th>
                <th onClick={() => toggleSort('status')}>Status{sortArrow('status')}</th>
                <th onClick={() => toggleSort('dataTs')}>Última mudança{sortArrow('dataTs')}</th>
              </tr>
            </thead>
            <tbody>
              {slice.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--ink-muted)' }}>
                    Nenhum apoiador encontrado.
                  </td>
                </tr>
              ) : (
                slice.map((ap) => {
                  const isDup = Boolean(summary.duplicates[ap.displayName]);
                  return (
                    <tr key={`${ap.id}-${ap.email}`} onClick={() => onSelectSupporter(ap)}>
                      <td className="cell-mono" style={{ color: 'var(--ink-muted)' }}>
                        {ap.id}
                      </td>
                      <td className="cell-primary">
                        {ap.nome}
                        {isDup && <span className="dup-tag">DUP</span>}
                      </td>
                      <td className="cell-mono">{ap.email}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                          <span className="color-dot" style={{ background: ap.categoryColor }} />
                          <span>{ap.categoryLabel}</span>
                        </span>
                      </td>
                      <td className="cell-mono" style={{ color: 'var(--brass)', whiteSpace: 'nowrap' }}>
                        {formatBRL(ap.valor)}
                      </td>
                      <td>
                        <span className="status-inline">
                          <span
                            className="color-dot"
                            style={{ background: statusDotColor(ap.status) }}
                          />
                          <span>{ap.status}</span>
                        </span>
                      </td>
                      <td className="cell-mono" style={{ whiteSpace: 'nowrap' }}>{formatDateShort(ap.dataUltimaMudanca)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>
            {filtered.length} de {summary.enriched.length} registros
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Anterior
            </button>
            <span className="cell-mono">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Próxima
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
