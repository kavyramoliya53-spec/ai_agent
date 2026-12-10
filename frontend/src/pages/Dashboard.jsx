import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, ListChecks, Wrench, XCircle } from 'lucide-react';
import StatCard from '../components/StatCard.jsx';
import Loading, { EmptyState, ErrorState } from '../components/Loading.jsx';
import { useAgent } from '../context/AgentContext.jsx';
import { useFetch } from '../services/useFetch.js';
import { api } from '../services/api.js';
import { formatDateTime, formatDuration, toolLabel } from '../services/format.js';

const load = async () => {
  const [history, tools] = await Promise.all([api.history(), api.tools()]);
  return { history, tools };
};

export default function Dashboard() {
  const { data, error, loading, reload } = useFetch(load);
  const { settings, isDemo, health, busy } = useAgent();

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { history, tools } = data;
  const success = history.filter((h) => h.status === 'success').length;
  const available = tools.filter((t) => !settings.disabledTools.includes(t.name)).length;
  const most = Math.max(1, ...tools.map((t) => t.usageCount));

  return (
    <div className="page">
      <div className="grid stats">
        <StatCard label="Total Tasks" value={history.length} icon={ListChecks} />
        <StatCard label="Successful Executions" value={success} icon={CheckCircle2} tone="good" />
        <StatCard label="Failed Executions" value={history.length - success} icon={XCircle} tone="bad" />
        <StatCard label="Available Tools" value={`${available} / ${tools.length}`} icon={Wrench} />
      </div>

      <div className="grid two">
        <section className="card">
          <h2><Activity size={18} /> Agent Status</h2>
          <dl>
            <dt>State</dt><dd><span className="badge good">{busy ? 'Working' : 'Ready'}</span></dd>
            <dt>Mode</dt><dd>{isDemo ? 'Demo (rule-based)' : 'Live (Gemini)'}</dd>
            <dt>Model</dt><dd>{isDemo ? 'None' : settings.model || health?.ai.model}</dd>
            <dt>History storage</dt><dd>{health?.storage || 'Unknown'}</dd>
          </dl>
          <Link className="btn primary" to="/chat">Give the agent a task</Link>
        </section>

        <section className="card">
          <h2>Tool Usage</h2>
          {tools.map((t) => (
            <div className="bar-row" key={t.name}>
              <span>{t.label}</span>
              <div className="progress"><span style={{ width: `${(t.usageCount / most) * 100}%` }} /></div>
              <b>{t.usageCount}</b>
            </div>
          ))}
        </section>
      </div>

      <div className="grid two">
        <section className="card">
          <h2>Recent Activities</h2>
          {history.length === 0 ? (
            <EmptyState title="No activity yet"><p>Run your first task to see it here.</p></EmptyState>
          ) : (
            <ul className="feed">
              {history.slice(0, 5).map((h) => (
                <li key={h.id}>
                  <span className={`dot-sm ${h.status === 'success' ? 'good' : 'bad'}`} />
                  <div><strong>{h.task}</strong><small className="muted">{formatDateTime(h.createdAt)}</small></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Recent Execution History</h2>
          {history.length === 0 ? (
            <EmptyState title="No executions yet" />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Tool</th><th>Status</th><th>Duration</th></tr></thead>
                <tbody>
                  {history.slice(0, 6).map((h) => (
                    <tr key={h.id}>
                      <td>{toolLabel(h.tool)}</td>
                      <td><span className={`badge ${h.status === 'success' ? 'good' : 'bad'}`}>{h.status}</span></td>
                      <td>{formatDuration(h.durationMs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Link to="/history">View all history</Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
