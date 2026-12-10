import { useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { useAgent } from '../context/AgentContext.jsx';
import { TOOL_LABELS } from '../services/format.js';

export default function Settings() {
  const { settings, updateSettings, toggleTool, clearAllChats, health, healthError, refreshHealth, busy } = useAgent();
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState('');
  const [models, setModels] = useState([]);

  async function check() {
    setChecking(true);
    const data = await refreshHealth(true);
    setModels(data?.ai.models || []);
    setChecking(false);
  }

  const ai = health?.ai;
  const options = [...new Set([...models, settings.model].filter(Boolean))];
  const aiStatus = !ai ? 'Unknown' : !ai.configured ? 'No API key' : ai.connected === true ? 'Connected' : ai.connected === false ? 'Connection failed' : 'Key set, not tested';

  return (
    <div className="page grid two">
      <section className="card">
        <h2>AI Model</h2>
        <label className="field">
          Gemini model
          <select value={settings.model} onChange={(e) => updateSettings({ model: e.target.value })}>
            <option value="">Server default{ai ? ` (${ai.model})` : ''}</option>
            {options.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <small className="muted">Press "Test connection" to list the models your key can use.</small>
        </label>
        <div className="row">
          <span>Demo Mode<br /><small className="muted">Rule-based, no Gemini key needed</small></span>
          <label className="switch">
            <input type="checkbox" checked={settings.demoMode} onChange={(e) => updateSettings({ demoMode: e.target.checked })} aria-label="Demo Mode" />
            <span />
          </label>
        </div>
        {ai && !ai.configured && <p className="alert">No Gemini key on the server, so Demo Mode is always used. Add GEMINI_API_KEY to backend/.env and restart.</p>}
      </section>

      <section className="card">
        <h2>API Connection</h2>
        <dl>
          <dt>Backend</dt><dd>{health ? 'Online' : 'Offline'}</dd>
          <dt>Gemini</dt><dd>{aiStatus}</dd>
          <dt>Web search</dt><dd>{health?.search || 'Unknown'}</dd>
          <dt>Storage</dt><dd>{health?.storage || 'Unknown'}</dd>
        </dl>
        {(healthError || ai?.error) && <p className="alert" role="alert">{healthError || ai.error}</p>}
        <button className="btn" onClick={check} disabled={checking}><RefreshCw size={16} className={checking ? 'spin' : ''} /> Test connection</button>
      </section>

      <section className="card">
        <h2>Theme</h2>
        <div className="segmented">
          {['light', 'dark'].map((t) => (
            <button key={t} className={settings.theme === t ? 'active' : ''} onClick={() => updateSettings({ theme: t })}>
              {t === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
        <h2>Data</h2>
        <button
          className="btn danger"
          disabled={busy}
          onClick={() => {
            if (!window.confirm('Delete all chat conversations in this browser?')) return;
            clearAllChats();
            setNotice('Chat history cleared.');
          }}
        >
          <Trash2 size={16} /> Clear chat history
        </button>
        {notice && <p className="muted">{notice}</p>}
      </section>

      <section className="card">
        <h2>Tool Configuration</h2>
        {Object.entries(TOOL_LABELS).map(([name, label]) => (
          <div className="row" key={name}>
            <span>{label}</span>
            <label className="switch">
              <input type="checkbox" checked={!settings.disabledTools.includes(name)} onChange={() => toggleTool(name)} aria-label={`Enable ${label}`} />
              <span />
            </label>
          </div>
        ))}
      </section>
    </div>
  );
}
