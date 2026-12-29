import React, { useRef } from 'react';
import { Plus, ArrowUp, ArrowDown, Trash2, Download, Upload, Wand2 } from 'lucide-react';
import { COLOR_SWATCHES, PRESETS, deepClone, normalizeConfig, slugifyKey } from '../lib/config.js';
import { detectUniqueValues, matchesCategory } from '../lib/domain.js';
import { downloadFile } from '../lib/utils.js';

export default function CategoriesView({
  config,
  onChangeConfig,
  apoiadores,
  onNotify,
  onGoDashboard,
}) {
  const importRef = useRef(null);

  const updateCategory = (idx, patch) => {
    const nextCats = config.categories.map((c, i) => (i === idx ? { ...c, ...patch } : c));
    onChangeConfig({ ...config, categories: nextCats });
  };

  const moveCategory = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= config.categories.length) return;
    const nextCats = [...config.categories];
    [nextCats[idx], nextCats[target]] = [nextCats[target], nextCats[idx]];
    onChangeConfig({ ...config, categories: nextCats });
  };

  const removeCategory = (idx) => {
    onChangeConfig({
      ...config,
      categories: config.categories.filter((_, i) => i !== idx),
    });
    onNotify('Categoria removida.');
  };

  const addCategory = () => {
    const n = config.categories.length + 1;
    onChangeConfig({
      ...config,
      categories: [
        ...config.categories,
        {
          id: `cat-${Date.now()}`,
          label: `Categoria ${n}`,
          key: `categoria-${n}`,
          matchType: 'range',
          min: 0,
          max: null,
          exactValues: '',
          color: COLOR_SWATCHES[(n - 1) % COLOR_SWATCHES.length].hex,
          enabled: true,
        },
      ],
    });
    onNotify('Nova categoria adicionada.', 'success');
  };

  const applyPreset = (presetKey) => {
    const p = PRESETS[presetKey];
    if (!p) return;
    onChangeConfig(deepClone(p));
    onNotify(`Preset aplicado: ${p.name}`, 'success');
  };

  const uniqueValues = apoiadores.length > 0 ? detectUniqueValues(apoiadores, config.sourceField) : [];

  const handleAutoDetect = () => {
    if (uniqueValues.length === 0) {
      onNotify('Importe um CSV (ou demo) primeiro para auto-detectar.', 'error');
      return;
    }
    const cats = uniqueValues.map((u, idx) => ({
      id: `auto-${idx}-${Date.now()}`,
      label: `Categoria ${u.value}`,
      key: slugifyKey(`${u.value}-pesetas`),
      matchType: 'exact',
      min: u.value,
      max: u.value,
      exactValues: String(u.value),
      color: COLOR_SWATCHES[idx % COLOR_SWATCHES.length].hex,
      enabled: true,
    }));
    onChangeConfig({ ...config, categories: cats });
    onNotify(`${cats.length} categoria(s) criada(s) a partir do CSV.`, 'success');
  };

  const handleAddFromValue = (val) => {
    onChangeConfig({
      ...config,
      categories: [
        {
          id: `val-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          label: `Categoria ${val}`,
          key: slugifyKey(`${val}-pesetas`),
          matchType: 'exact',
          min: Number(val),
          max: Number(val),
          exactValues: String(val),
          color: COLOR_SWATCHES[config.categories.length % COLOR_SWATCHES.length].hex,
          enabled: true,
        },
        ...config.categories,
      ],
    });
    onNotify(`Categoria exata "${val}" adicionada.`, 'success');
  };

  const handleImportJson = (file) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        onChangeConfig(normalizeConfig(parsed));
        onNotify('Configuração importada.', 'success');
      } catch {
        onNotify('Arquivo JSON inválido.', 'error');
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const countMatches = (cat) => {
    if (apoiadores.length === 0) return null;
    const field = config.sourceField;
    let n = 0;
    for (const ap of apoiadores) {
      if (matchesCategory(Number(ap[field] || 0), cat)) n++;
    }
    return n;
  };

  return (
    <div className="view-fade">
      <header className="page-header">
        <div>
          <h1 className="page-title">Categorias</h1>
          <p className="page-desc">
            Configure faixas ou valores exatos (como 7, 18 e 60+). O Dashboard e o YAML atualizam automaticamente.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              downloadFile(
                JSON.stringify(config, null, 2),
                'apoiase-categorias.json',
                'application/json;charset=utf-8'
              )
            }
          >
            <Download size={13} />
            Exportar config
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => importRef.current?.click()}
          >
            <Upload size={13} />
            Importar config
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImportJson(file);
              e.target.value = '';
            }}
          />
          <button type="button" className="btn btn-primary btn-sm" onClick={addCategory}>
            <Plus size={14} />
            Nova categoria
          </button>
        </div>
      </header>

      {/* Preset Strip */}
      <div className="preset-strip">
        <div className="preset-group">
          <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginRight: 6 }}>Presets:</span>
          {Object.entries(PRESETS).map(([key, p]) => (
            <button
              key={key}
              type="button"
              className="btn btn-sm"
              onClick={() => applyPreset(key)}
            >
              {p.name}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleAutoDetect}>
          <Wand2 size={13} />
          Auto-detectar do CSV
        </button>
      </div>

      <div className="cat-layout">
        {/* Category List */}
        <div className="cat-stack">
          {config.categories.length === 0 ? (
            <div className="empty-state">
              <div className="empty-title">Nenhuma categoria</div>
              <p className="empty-desc">Adicione uma categoria ou escolha um preset acima.</p>
              <button type="button" className="btn btn-primary" onClick={addCategory}>
                Criar primeira categoria
              </button>
            </div>
          ) : (
            config.categories.map((cat, idx) => {
              const count = countMatches(cat);
              const isExact = cat.matchType === 'exact';

              return (
                <div className={`cat-card ${cat.enabled ? '' : 'disabled'}`} key={cat.id}>
                  <div className="cat-card-top">
                    <div className="cat-card-left">
                      <span className="cat-rank">#{idx + 1}</span>
                      <label className="switch">
                        <input
                          type="checkbox"
                          checked={cat.enabled}
                          onChange={(e) => updateCategory(idx, { enabled: e.target.checked })}
                        />
                        <span className="switch-track" />
                        <span style={{ color: 'var(--ink-primary)' }}>
                          {cat.enabled ? 'Ativa' : 'Inativa'}
                        </span>
                      </label>
                      {count !== null && (
                        <span className="cat-live-pill">
                          {count} apoiador(es)
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="btn-icon"
                        disabled={idx === 0}
                        title="Subir prioridade"
                        onClick={() => moveCategory(idx, -1)}
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        disabled={idx === config.categories.length - 1}
                        title="Descer prioridade"
                        onClick={() => moveCategory(idx, 1)}
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon danger"
                        title="Remover"
                        onClick={() => removeCategory(idx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="cat-fields">
                    <div className="field">
                      <label className="field-label">Nome</label>
                      <input
                        className="input"
                        value={cat.label}
                        placeholder="Ex: Categoria 7"
                        onChange={(e) => updateCategory(idx, { label: e.target.value })}
                      />
                    </div>

                    <div className="field">
                      <label className="field-label">Chave YAML</label>
                      <input
                        className="input input-mono"
                        value={cat.key}
                        placeholder="7-pesetas"
                        onChange={(e) => updateCategory(idx, { key: e.target.value })}
                        onBlur={(e) => updateCategory(idx, { key: slugifyKey(e.target.value) })}
                      />
                    </div>

                    <div className="field">
                      <label className="field-label">Regra</label>
                      <select
                        className="select"
                        value={cat.matchType}
                        onChange={(e) => updateCategory(idx, { matchType: e.target.value })}
                      >
                        <option value="range">Faixa</option>
                        <option value="exact">Exato</option>
                      </select>
                    </div>

                    {isExact ? (
                      <div className="field">
                        <label className="field-label">Valores (ex: 7 ou 7, 8)</label>
                        <input
                          className="input input-mono"
                          value={cat.exactValues}
                          placeholder="7"
                          onChange={(e) => updateCategory(idx, { exactValues: e.target.value })}
                        />
                      </div>
                    ) : (
                      <div className="cat-range-pair">
                        <div className="field">
                          <label className="field-label">Mín.</label>
                          <input
                            type="number"
                            step="any"
                            className="input input-mono"
                            value={cat.min ?? ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateCategory(idx, {
                                min: e.target.value === '' ? null : Number(e.target.value),
                              })
                            }
                          />
                        </div>
                        <div className="field">
                          <label className="field-label">Máx.</label>
                          <input
                            type="number"
                            step="any"
                            className="input input-mono"
                            value={cat.max ?? ''}
                            placeholder="∞"
                            onChange={(e) =>
                              updateCategory(idx, {
                                max: e.target.value === '' ? null : Number(e.target.value),
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="cat-color-row">
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginRight: 6 }}>
                      Marcador
                    </span>
                    {COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        className={`swatch ${cat.color.toLowerCase() === sw.hex ? 'active' : ''}`}
                        style={{ background: sw.hex }}
                        title={sw.name}
                        onClick={() => updateCategory(idx, { color: sw.hex })}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Side Rules Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <h2 className="section-title" style={{ marginBottom: 18 }}>
              Regras gerais
            </h2>

            <div className="field" style={{ marginBottom: 18 }}>
              <label className="field-label">Campo avaliado</label>
              <select
                className="select"
                value={config.sourceField}
                onChange={(e) => onChangeConfig({ ...config, sourceField: e.target.value })}
              >
                <option value="recompensa">Recompensa</option>
                <option value="valor">Valor (R$)</option>
              </select>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={config.includeUnmatched}
                  onChange={(e) =>
                    onChangeConfig({ ...config, includeUnmatched: e.target.checked })
                  }
                />
                <span className="switch-track" />
                <span>Agrupar não categorizados</span>
              </label>
            </div>

            {config.includeUnmatched && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 18 }}>
                <div className="field">
                  <label className="field-label">Nome do grupo residual</label>
                  <input
                    className="input"
                    value={config.unmatchedLabel}
                    onChange={(e) =>
                      onChangeConfig({ ...config, unmatchedLabel: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label className="field-label">Chave YAML</label>
                  <input
                    className="input input-mono"
                    value={config.unmatchedKey}
                    onChange={(e) =>
                      onChangeConfig({ ...config, unmatchedKey: slugifyKey(e.target.value) })
                    }
                  />
                </div>
              </div>
            )}

            <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 18 }}>
              A ordem define a prioridade: cada apoiador entra na primeira categoria ativa que corresponder.
            </p>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={onGoDashboard}
            >
              Ver no Dashboard
            </button>
          </div>

          <div className="card">
            <h2 className="section-title" style={{ marginBottom: 8 }}>
              Valores no CSV
            </h2>
            {uniqueValues.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                Importe um CSV para ver os valores únicos encontrados.
              </p>
            ) : (
              <>
                <p style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Clique em um valor para criar uma categoria exata:
                </p>
                <div className="detected-chips">
                  {uniqueValues.map((u) => (
                    <button
                      key={u.value}
                      type="button"
                      className="detected-chip"
                      onClick={() => handleAddFromValue(u.value)}
                    >
                      {config.sourceField === 'valor' ? `R$ ${u.value}` : u.value}
                      <span>({u.count})</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
