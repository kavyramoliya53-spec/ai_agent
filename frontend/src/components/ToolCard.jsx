import { ArrowLeftRight, Calculator, Clock, CloudSun, Search, Wrench } from 'lucide-react';

const ICONS = { ArrowLeftRight, Calculator, Clock, CloudSun, Search };

export default function ToolCard({ tool, enabled, demo, onToggle }) {
  const Icon = ICONS[tool.icon] || Wrench;
  const status = !enabled ? ['Disabled', ''] : demo && tool.name === 'weather' ? ['Simulated', 'warn'] : ['Available', 'good'];
  return (
    <article className={`card tool ${enabled ? '' : 'off'}`}>
      <div className="row">
        <span className="stat-icon"><Icon size={20} /></span>
        <label className="switch">
          <input type="checkbox" checked={enabled} onChange={onToggle} aria-label={`Enable ${tool.label}`} />
          <span />
        </label>
      </div>
      <h3>{tool.label}</h3>
      <p className="muted">{tool.description}</p>
      <div className="row">
        <span className={`badge ${status[1]}`}>{status[0]}</span>
        <small className="muted">Used {tool.usageCount}×</small>
      </div>
      <small className="muted">Provider: {demo && tool.name === 'weather' ? 'Sample data' : tool.provider}</small>
    </article>
  );
}
