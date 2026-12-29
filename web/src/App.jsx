import React, { useMemo, useState } from 'react';
import {
  Upload,
  LayoutDashboard,
  SlidersHorizontal,
  Search,
  Download,
  Menu,
  X,
} from 'lucide-react';
import {
  clearHistory,
  loadConfig,
  loadHistory,
  loadPrefs,
  pushHistory,
  saveConfig,
  savePrefs,
} from './lib/config.js';
import { buildSummary, parseApoiadoresCSV, toYAML } from './lib/domain.js';
import { buildDemoCSV } from './lib/demoData.js';
import { copyText, downloadFile, todayInputValue } from './lib/utils.js';
import ImportView from './components/ImportView.jsx';
import DashboardView from './components/DashboardView.jsx';
import CategoriesView from './components/CategoriesView.jsx';
import SearchView from './components/SearchView.jsx';
import ExportView from './components/ExportView.jsx';
import DossierDrawer from './components/DossierDrawer.jsx';

export default function App() {
  const [view, setView] = useState('import');
  const [mobileMenu, setMobileMenu] = useState(false);

  const [config, setConfig] = useState(() => loadConfig());
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [history, setHistory] = useState(() => loadHistory());

  const [pendingFile, setPendingFile] = useState(null); // { name, size, approxLines, text }
  const [fileName, setFileName] = useState('');
  const [isDemo, setIsDemo] = useState(false);
  const [apoiadores, setApoiadores] = useState([]);
  const [referenceDate, setReferenceDate] = useState(() => todayInputValue());
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedSupporter, setSelectedSupporter] = useState(null);
  const [toasts, setToasts] = useState([]);

  const notify = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  };

  const handleCopy = async (text) => {
    try {
      await copyText(text);
      notify('Copiado para a área de transferência.', 'success');
    } catch {
      notify('Não foi possível copiar.', 'error');
    }
  };

  const handleConfigChange = (next) => {
    setConfig(next);
    saveConfig(next);
  };

  const updatePrefs = (patch) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePrefs(next);
  };

  const summary = useMemo(() => {
    if (apoiadores.length === 0) return null;
    const [y, m, d] = referenceDate.split('-').map(Number);
    const refDate = y && m && d ? new Date(y, m - 1, d, 23, 59, 59) : new Date();
    return buildSummary(apoiadores, config, refDate, prefs.daysFilter);
  }, [apoiadores, config, referenceDate, prefs.daysFilter]);

  const handleSelectFile = (file) => {
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const approxLines = Math.max(0, text.split(/\r?\n/).filter(Boolean).length - 1);
      setPendingFile({ name: file.name, size: file.size, approxLines, text });
    };
    reader.onerror = () => setErrorMsg('Não foi possível ler o arquivo selecionado.');
    reader.readAsText(file, 'UTF-8');
  };

  const runImport = (csvText, name, demo = false) => {
    setErrorMsg('');
    try {
      const parsed = parseApoiadoresCSV(csvText);
      const [y, m, d] = referenceDate.split('-').map(Number);
      const refDate = y && m && d ? new Date(y, m - 1, d, 23, 59, 59) : new Date();
      const s = buildSummary(parsed, config, refDate, prefs.daysFilter);

      setApoiadores(parsed);
      setFileName(name);
      setIsDemo(demo);
      setHistory(
        pushHistory({
          fileName: demo ? `[Demo] ${name}` : name,
          at: new Date().toLocaleString('pt-BR'),
          total: parsed.length,
          ativos: s.totals.totalApoiadores,
          days: prefs.daysFilter,
        })
      );
      notify(`${parsed.length} registros processados.`, 'success');
      setView('dashboard');
    } catch (err) {
      setErrorMsg(err?.message || 'Erro ao ler o arquivo CSV.');
      notify('Falha ao processar CSV.', 'error');
    }
  };

  const handleLoadDemo = () => {
    const csv = buildDemoCSV();
    setPendingFile({
      name: 'apoiadores-demo.csv',
      size: csv.length,
      approxLines: 27,
      text: csv,
    });
    runImport(csv, 'apoiadores-demo.csv', true);
  };

  const handleClearSession = () => {
    setPendingFile(null);
    setApoiadores([]);
    setFileName('');
    setIsDemo(false);
    setErrorMsg('');
    notify('Sessão limpa.');
  };

  const handleDownloadYaml = () => {
    if (!summary) return;
    downloadFile(
      toYAML(summary.yamlObject),
      `apoiase-${referenceDate}.yaml`,
      'text/yaml;charset=utf-8'
    );
    notify('YAML baixado.', 'success');
  };

  const goTo = (nextView) => {
    setView(nextView);
    setMobileMenu(false);
  };

  const enabledCats = config.categories.filter((c) => c.enabled).length;
  const dupCount = summary?.duplicateRowsCount || 0;

  const navItems = [
    { key: 'import', label: 'Importar', Icon: Upload },
    {
      key: 'dashboard',
      label: 'Dashboard',
      Icon: LayoutDashboard,
      count: summary ? summary.totals.totalApoiadores : null,
    },
    { key: 'categories', label: 'Categorias', Icon: SlidersHorizontal, count: enabledCats },
    {
      key: 'search',
      label: 'Buscar',
      Icon: Search,
      count: dupCount > 0 ? `${dupCount} dup` : null,
      warn: dupCount > 0,
    },
    { key: 'export', label: 'Exportar', Icon: Download },
  ];

  return (
    <div className="app-shell">
      {/* Mobile Header */}
      <div className="mobile-bar">
        <div className="brand-title" style={{ fontSize: 18 }}>
          Apoia-se Exporter
        </div>
        <button
          type="button"
          className="btn-icon"
          onClick={() => setMobileMenu((v) => !v)}
          aria-label="Menu"
        >
          {mobileMenu ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      <div
        className={`mobile-backdrop ${mobileMenu ? 'open' : ''}`}
        onClick={() => setMobileMenu(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${mobileMenu ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-title">Apoia-se Exporter</div>
          <div className="brand-sub">Arquivo Local</div>
        </div>

        <nav className="nav-list" aria-label="Navegação">
          {navItems.map(({ key, label, Icon, count, warn }) => (
            <button
              key={key}
              type="button"
              className={`nav-item ${view === key ? 'active' : ''}`}
              onClick={() => goTo(key)}
            >
              <span className="nav-item-inner">
                <Icon size={16} strokeWidth={1.7} />
                <span>{label}</span>
              </span>
              {count !== null && count !== undefined && (
                <span className={`nav-count ${warn ? 'warn' : ''}`}>{count}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-meta-row">
            <span>Arquivo</span>
            <strong title={fileName || 'Nenhum'}>
              {fileName ? (isDemo ? 'Demo' : fileName) : '—'}
            </strong>
          </div>
          <div className="sidebar-meta-row">
            <span>Janela</span>
            <strong>{prefs.daysFilter} dias</strong>
          </div>
          <div className="sidebar-meta-row">
            <span>Campo</span>
            <strong>{config.sourceField === 'valor' ? 'Valor' : 'Recompensa'}</strong>
          </div>
          <div className="sidebar-offline">
            <span className="offline-dot" />
            <span>100% Offline</span>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="main">
        <div className="container">
          {view === 'import' && (
            <ImportView
              pendingFile={pendingFile}
              onSelectFile={handleSelectFile}
              onProcess={() => pendingFile && runImport(pendingFile.text, pendingFile.name, false)}
              onLoadDemo={handleLoadDemo}
              onClearSession={handleClearSession}
              hasData={apoiadores.length > 0}
              daysFilter={prefs.daysFilter}
              onDaysChange={(daysFilter) => updatePrefs({ daysFilter })}
              referenceDate={referenceDate}
              onReferenceDateChange={setReferenceDate}
              sourceField={config.sourceField}
              onSourceFieldChange={(sourceField) => handleConfigChange({ ...config, sourceField })}
              history={history}
              onClearHistory={() => {
                clearHistory();
                setHistory([]);
                notify('Histórico limpo.');
              }}
              onGoCategories={() => goTo('categories')}
              errorMsg={errorMsg}
            />
          )}

          {view === 'dashboard' && (
            <DashboardView
              summary={summary}
              fileName={fileName}
              isDemo={isDemo}
              copyFormat={prefs.copyFormat}
              onCopyFormatChange={(copyFormat) => updatePrefs({ copyFormat })}
              listStyle={prefs.listStyle}
              onListStyleChange={(listStyle) => updatePrefs({ listStyle })}
              onCopy={handleCopy}
              onDownloadYaml={handleDownloadYaml}
              onGoImport={() => goTo('import')}
              onLoadDemo={handleLoadDemo}
              onGoCategories={() => goTo('categories')}
            />
          )}

          {view === 'categories' && (
            <CategoriesView
              config={config}
              onChangeConfig={handleConfigChange}
              apoiadores={apoiadores}
              onNotify={notify}
              onGoDashboard={() => goTo('dashboard')}
            />
          )}

          {view === 'search' && (
            <SearchView
              summary={summary}
              referenceDate={referenceDate}
              onSelectSupporter={setSelectedSupporter}
              onGoImport={() => goTo('import')}
              onNotify={notify}
            />
          )}

          {view === 'export' && (
            <ExportView
              summary={summary}
              apoiadores={apoiadores}
              referenceDate={referenceDate}
              onCopy={handleCopy}
              onGoImport={() => goTo('import')}
              onNotify={notify}
            />
          )}
        </div>
      </main>

      {/* Supporter Dossier Drawer */}
      <DossierDrawer
        supporter={selectedSupporter}
        duplicateInfo={
          selectedSupporter && summary ? summary.duplicates[selectedSupporter.displayName] : null
        }
        onClose={() => setSelectedSupporter(null)}
        onCopy={handleCopy}
      />

      {/* Toasts */}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div className={`toast ${t.type}`} key={t.id}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
