import React, { useRef, useState } from 'react';
import { Upload, FileText, Trash2, SlidersHorizontal, Play } from 'lucide-react';

const PRESET_DAYS = [10, 15, 30, 45, 60];

export default function ImportView({
  pendingFile,
  onSelectFile,
  onProcess,
  onLoadDemo,
  onClearSession,
  hasData,
  daysFilter,
  onDaysChange,
  referenceDate,
  onReferenceDateChange,
  sourceField,
  onSourceFieldChange,
  history,
  onClearHistory,
  onGoCategories,
  errorMsg,
}) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) onSelectFile(file);
  };

  return (
    <div className="view-fade">
      <header className="page-header">
        <div>
          <h1 className="page-title">Importar CSV</h1>
          <p className="page-desc">
            Carregue o arquivo exportado do Apoia-se. O processamento acontece localmente no navegador.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-sm" onClick={onLoadDemo}>
            <Play size={13} />
            Carregar demo
          </button>
          {hasData && (
            <button type="button" className="btn btn-danger-ghost btn-sm" onClick={onClearSession}>
              <Trash2 size={14} />
              Limpar sessão
            </button>
          )}
        </div>
      </header>

      {/* Dropzone Card */}
      <section className="section">
        <div className="card">
          <div
            className={`dropzone ${dragOver ? 'dragover' : ''} ${pendingFile ? 'ready' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onSelectFile(file);
                e.target.value = '';
              }}
            />

            <div className="dropzone-icon">
              {pendingFile ? <FileText size={20} /> : <Upload size={20} />}
            </div>

            <div className="dropzone-title">
              {pendingFile ? pendingFile.name : 'Selecione ou arraste o arquivo CSV'}
            </div>
            <div className="dropzone-sub">
              {pendingFile
                ? 'Arquivo pronto para leitura.'
                : 'Compatível com vírgula ou ponto-e-vírgula, formato BR ou US.'}
            </div>

            {pendingFile && (
              <div className="dropzone-file-meta">
                <span>≈ {pendingFile.approxLines.toLocaleString('pt-BR')} linhas</span>
                <span>·</span>
                <span>{Math.max(1, Math.round(pendingFile.size / 1024))} KB</span>
              </div>
            )}
          </div>

          {errorMsg && (
            <p style={{ marginTop: 14, color: '#cf5959', fontSize: 13 }}>{errorMsg}</p>
          )}

          <div className="import-footer-bar">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onGoCategories}>
              <SlidersHorizontal size={14} />
              Configurar categorias
            </button>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn"
                onClick={() => inputRef.current?.click()}
              >
                Escolher arquivo
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!pendingFile}
                onClick={onProcess}
              >
                Processar base
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Parameters */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Parâmetros de leitura</h2>
        </div>

        <div className="card">
          <div className="params-grid">
            <div className="field">
              <label className="field-label">Janela de ativos recentes (dias)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div className="segmented">
                  {PRESET_DAYS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`seg-btn ${daysFilter === d ? 'active' : ''}`}
                      onClick={() => onDaysChange(d)}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={1}
                  max={365}
                  className="input input-mono"
                  style={{ width: 72, padding: '6px 9px' }}
                  value={daysFilter}
                  onChange={(e) => {
                    const n = Math.max(1, Math.min(365, Math.trunc(Number(e.target.value) || 30)));
                    onDaysChange(n);
                  }}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="ref-date">Data de referência</label>
              <input
                id="ref-date"
                type="date"
                className="input input-mono"
                value={referenceDate}
                onChange={(e) => onReferenceDateChange(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="src-field">Classificar categorias por</label>
              <select
                id="src-field"
                className="select"
                value={sourceField}
                onChange={(e) => onSourceFieldChange(e.target.value)}
              >
                <option value="recompensa">Recompensa</option>
                <option value="valor">Valor (R$)</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* History */}
      {history.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Histórico recente</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClearHistory}>
              Limpar
            </button>
          </div>
          <div className="card" style={{ padding: '6px 24px' }}>
            <div className="history-list">
              {history.map((item, idx) => (
                <div className="history-row" key={`${item.at}-${idx}`}>
                  <div>
                    <div className="history-name">{item.fileName}</div>
                    <div className="history-sub">
                      {item.at} · janela {item.days}d
                    </div>
                  </div>
                  <div className="history-stat">
                    {item.ativos} ativos / {item.total} registros
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
