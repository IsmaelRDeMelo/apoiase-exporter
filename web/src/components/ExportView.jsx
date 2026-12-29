import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, FileText } from 'lucide-react';
import { formatDateISO, toYAML } from '../lib/domain.js';
import { downloadFile } from '../lib/utils.js';

export default function ExportView({
  summary,
  apoiadores,
  referenceDate,
  onCopy,
  onGoImport,
  onNotify,
}) {
  const [includeExtras, setIncludeExtras] = useState(false);
  const [copiedYaml, setCopiedYaml] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const yamlText = useMemo(() => (summary ? toYAML(summary.yamlObject) : ''), [summary]);

  const jsonText = useMemo(() => {
    if (!summary) return '';
    const data = includeExtras
      ? summary.enriched.map((ap) => ({
          id: ap.id,
          nome: ap.nome,
          nome_formatado: ap.displayName,
          email: ap.email,
          valor: ap.valor,
          recompensa: ap.recompensa,
          categoria: ap.categoryKey,
          status: ap.status,
          apoios_efetuados: ap.apoiosEfetuados,
          total_apoiado: ap.totalApoiado,
          data_ultima_mudanca: formatDateISO(ap.dataUltimaMudanca) || null,
        }))
      : apoiadores.map((ap) => ({ id: ap.id, nome: ap.nome, email: ap.email }));
    return JSON.stringify(data, null, 2);
  }, [summary, apoiadores, includeExtras]);

  if (!summary) {
    return (
      <div className="view-fade">
        <header className="page-header">
          <div>
            <h1 className="page-title">Exportar</h1>
            <p className="page-desc">Resumo YAML e metadados JSON.</p>
          </div>
        </header>
        <div className="empty-state">
          <div className="empty-icon">
            <FileText size={32} strokeWidth={1.3} />
          </div>
          <div className="empty-title">Nada para exportar</div>
          <p className="empty-desc">
            Importe e processe um CSV para gerar os arquivos YAML e JSON.
          </p>
          <button type="button" className="btn btn-primary" onClick={onGoImport}>
            Importar CSV
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="view-fade">
      <header className="page-header">
        <div>
          <h1 className="page-title">Exportar</h1>
          <p className="page-desc">
            Arquivos prontos no formato original, refletindo suas categorias atuais.
          </p>
        </div>
      </header>

      <div className="export-grid">
        {/* YAML */}
        <div className="card">
          <div style={{ marginBottom: 16 }}>
            <h2 className="section-title">Resumo YAML</h2>
            <p className="section-sub">Estrutura compatível com o projeto Python</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, minHeight: 34, marginBottom: 14 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={async () => {
                await onCopy(yamlText);
                setCopiedYaml(true);
                setTimeout(() => setCopiedYaml(false), 1400);
              }}
            >
              {copiedYaml ? <Check size={13} style={{ color: 'var(--sage)' }} /> : <Copy size={13} />}
              {copiedYaml ? 'Copiado' : 'Copiar'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                downloadFile(yamlText, `apoiase-${referenceDate}.yaml`, 'text/yaml;charset=utf-8');
                onNotify('YAML baixado.', 'success');
              }}
            >
              <Download size={13} />
              Baixar .yaml
            </button>
          </div>

          <pre className="code-block">{yamlText}</pre>
        </div>

        {/* JSON */}
        <div className="card">
          <div style={{ marginBottom: 16 }}>
            <h2 className="section-title">Metadados JSON</h2>
            <p className="section-sub">Auditoria por ID e e-mail</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', minHeight: 34, marginBottom: 14 }}>
            <label className="switch">
              <input
                type="checkbox"
                checked={includeExtras}
                onChange={(e) => setIncludeExtras(e.target.checked)}
              />
              <span className="switch-track" />
              <span>Campos extras</span>
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={async () => {
                  await onCopy(jsonText);
                  setCopiedJson(true);
                  setTimeout(() => setCopiedJson(false), 1400);
                }}
              >
                {copiedJson ? <Check size={13} style={{ color: 'var(--sage)' }} /> : <Copy size={13} />}
                {copiedJson ? 'Copiado' : 'Copiar'}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  downloadFile(
                    jsonText,
                    `apoiase-metadata-${referenceDate}.json`,
                    'application/json;charset=utf-8'
                  );
                  onNotify('JSON baixado.', 'success');
                }}
              >
                <Download size={13} />
                Baixar .json
              </button>
            </div>
          </div>

          <pre className="code-block">{jsonText}</pre>
        </div>
      </div>
    </div>
  );
}
