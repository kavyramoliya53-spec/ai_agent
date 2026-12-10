import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { formatTime } from '../services/format.js';

export default function ChatMessage({ message, onShowSteps }) {
  const [copied, setCopied] = useState('');
  const { role, text, error, simulated, mode, sources, attribution, warning, steps, createdAt } = message;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied('Copied');
    } catch {
      setCopied('Copy blocked');
    }
    setTimeout(() => setCopied(''), 1500);
  }

  return (
    <div className={`message ${role}`}>
      <div className={`bubble ${error ? 'error' : ''}`}>
        {simulated && <span className="badge warn">Simulated</span>}
        <p>{text}</p>
        {sources?.length > 0 && (
          <ul className="sources">
            {sources.filter((s) => /^https?:\/\//.test(s.url)).map((s) => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a></li>
            ))}
          </ul>
        )}
        {attribution && !simulated && <small className="muted">Source: {attribution}</small>}
        {warning && <small className="muted">{warning}</small>}
      </div>
      <div className="meta">
        <time>{formatTime(createdAt)}</time>
        {mode && <span>{mode === 'demo' ? 'Demo' : 'Live'}</span>}
        {role === 'assistant' && (
          <button className="link" onClick={copy}>
            {copied ? <Check size={13} /> : <Copy size={13} />} {copied || 'Copy'}
          </button>
        )}
        {steps && <button className="link" onClick={() => onShowSteps(steps)}>View steps</button>}
      </div>
    </div>
  );
}
