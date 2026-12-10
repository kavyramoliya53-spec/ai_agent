import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

export default function Loading({ label = 'Loading...' }) {
  return <div className="state" role="status"><Loader2 className="spin" /> <p>{label}</p></div>;
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state error" role="alert">
      <AlertTriangle />
      <p>{message}</p>
      {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="state">
      <Inbox />
      <strong>{title}</strong>
      {children}
    </div>
  );
}
