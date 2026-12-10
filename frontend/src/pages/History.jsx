import { useState } from 'react';
import { ChevronDown, Search, Trash2 } from 'lucide-react';
import ExecutionSteps from '../components/ExecutionSteps.jsx';
import Loading, { EmptyState, ErrorState } from '../components/Loading.jsx';
import { useFetch } from '../services/useFetch.js';
import { api } from '../services/api.js';
import { formatDateTime, formatDuration, toolLabel } from '../services/format.js';

export default function History() {
  const { data, error, loading, reload } = useFetch(api.history);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [actionError, setActionError] = useState('');

  async function remove(id) {
    if (!window.confirm(id ? 'Delete this item?' : 'Delete all task history?')) return;
    try {
      setActionError('');
      await api.deleteHistory(id);
      await reload();
    } catch (e) {
      setActionError(e.message);
    }
  }

  if (loading) return <Loading label="Loading history..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const needle = query.trim().toLowerCase();
  const items = data.filter(
    (h) =>
      (status === 'all' || h.status === status) &&
      `${h.task} ${h.response} ${toolLabel(h.tool)}`.toLowerCase().includes(needle),
  );

  return (
    <div className="page">
      <div className="filters">
        <label className="search">
          <Search size={16} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks" aria-label="Search tasks" />
        </label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
        </select>
        <button className="btn danger" onClick={() => remove()} disabled={!data.length}><Trash2 size={16} /> Delete all</button>
      </div>
      {actionError && <p className="alert" role="alert">{actionError}</p>}

      {items.length === 0 ? (
        <EmptyState title={data.length ? 'No matching tasks' : 'No history yet'} />
      ) : (
        items.map((h) => (
          <article className="card history" key={h.id}>
            <div className="row">
              <strong>{h.task}</strong>
              <span className={`badge ${h.status === 'success' ? 'good' : 'bad'}`}>{h.status}</span>
            </div>
            <p className="clamp">{h.response}</p>
            <div className="row">
              <small className="muted">
                {toolLabel(h.tool)} · {formatDateTime(h.createdAt)} · {formatDuration(h.durationMs)} · {h.mode}
                {h.simulated && ' · simulated'}
              </small>
              <span>
                <button className="btn" onClick={() => setOpenId(openId === h.id ? null : h.id)} aria-expanded={openId === h.id}>
                  <ChevronDown size={15} className={openId === h.id ? 'flip' : ''} /> Details
                </button>{' '}
                <button className="icon-btn" onClick={() => remove(h.id)} aria-label="Delete"><Trash2 size={16} /></button>
              </span>
            </div>
            {openId === h.id && (
              <div className="details">
                <p>{h.response}</p>
                <ul className="sources">
                  {h.sources?.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a></li>)}
                </ul>
                <ExecutionSteps steps={h.steps} />
              </div>
            )}
          </article>
        ))
      )}
    </div>
  );
}
