import { useState } from 'react';
import { Check, ChevronDown, Circle, Loader2, Minus, X } from 'lucide-react';
import { formatDuration } from '../services/format.js';

const ICONS = { completed: Check, failed: X, running: Loader2, pending: Circle, skipped: Minus };

const DEFAULT_STEPS = ['Understanding Task', 'Deciding Action', 'Using Tool', 'Processing Result', 'Generating Response'].map(
  (name, i) => ({ key: String(i), name, status: 'pending', description: 'Waiting to start' }),
);

export default function ExecutionSteps({ steps }) {
  const [open, setOpen] = useState({});
  // While a run is starting, the server has not sent every stage yet.
  const list = DEFAULT_STEPS.map((fallback, i) => steps?.[i] || fallback);
  const done = list.filter((s) => s.status !== 'pending' && s.status !== 'running').length;

  return (
    <div>
      <div className="progress"><span style={{ width: `${(done / list.length) * 100}%` }} /></div>
      <ol className="steps">
        {list.map((step, i) => {
          const Icon = ICONS[step.status];
          const expanded = Boolean(open[i]);
          return (
            <li key={i} className={step.status}>
              <button onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))} aria-expanded={expanded}>
                <span className="dot"><Icon size={14} className={step.status === 'running' ? 'spin' : ''} /></span>
                <span className="step-text">
                  <strong>{i + 1}. {step.name}</strong>
                  <small>{step.description}</small>
                  <small className="step-status">
                    {step.status[0].toUpperCase() + step.status.slice(1)}
                    {step.tool && ` · ${step.tool}`}
                    {step.durationMs != null && ` · ${formatDuration(step.durationMs)}`}
                  </small>
                </span>
                <ChevronDown size={16} className={expanded ? 'flip' : ''} />
              </button>
              {expanded && <pre>{step.details ? JSON.stringify(step.details, null, 2) : 'No details yet.'}</pre>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
