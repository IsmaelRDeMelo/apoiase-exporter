import React, { useEffect } from 'react';
import { X, Copy } from 'lucide-react';
import { formatDateShort } from '../lib/domain.js';
import { formatBRL } from '../lib/utils.js';

export default function DossierDrawer({ supporter, duplicateInfo, onClose, onCopy }) {
  useEffect(() => {
    if (!supporter) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [supporter, onClose]);

  if (!supporter) return null;

  const rows = [
    { label: 'Nome completo', value: supporter.nome, copy: supporter.nome },
    { label: 'Nome formatado', value: supporter.displayName, copy: supporter.displayName },
    { label: 'ID único', value: supporter.id, copy: supporter.id, mono: true },
    { label: 'E-mail', value: supporter.email, copy: supporter.email, mono: true },
    { label: 'Status', value: supporter.status },
    { label: 'Categoria', value: `${supporter.categoryLabel} (${supporter.categoryKey})` },
    { label: 'Valor mensal', value: formatBRL(supporter.valor), mono: true },
    { label: 'Recompensa (CSV)', value: String(supporter.recompensa), mono: true },
    { label: 'Apoios efetuados', value: `${supporter.apoiosEfetuados}x`, mono: true },
    { label: 'Total apoiado', value: formatBRL(supporter.totalApoiado), mono: true },
    { label: 'Última mudança', value: formatDateShort(supporter.dataUltimaMudanca), mono: true },
  ];

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer">
        <div className="drawer-head">
          <div>
            <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)', marginBottom: 6, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Registro de apoiador
            </div>
            <h2 className="drawer-title">{supporter.displayName || supporter.nome}</h2>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {duplicateInfo && (
            <div className="dossier-alert">
              Existem <strong>{duplicateInfo.rows}</strong> registros com o nome formatado{' '}
              <strong>"{supporter.displayName}"</strong> ({duplicateInfo.distinct} IDs distintos).
              Confira o ID e e-mail abaixo.
            </div>
          )}

          {rows.map((r) => (
            <div className="dossier-row" key={r.label}>
              <div style={{ minWidth: 0 }}>
                <div className="dossier-label">{r.label}</div>
                <div className={`dossier-value ${r.mono ? 'cell-mono' : ''}`}>
                  {r.value || '—'}
                </div>
              </div>
              {r.copy && (
                <button
                  type="button"
                  className="btn-icon"
                  title="Copiar"
                  onClick={() => onCopy(r.copy)}
                >
                  <Copy size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
