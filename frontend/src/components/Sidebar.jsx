import { NavLink } from 'react-router-dom';
import { Bot, History, LayoutDashboard, Settings, Wrench, Zap, X } from 'lucide-react';

const LINKS = [
  ['/', 'Dashboard', LayoutDashboard],
  ['/chat', 'Agent Chat', Bot],
  ['/tools', 'Tools', Wrench],
  ['/history', 'History', History],
  ['/settings', 'Settings', Settings],
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && <div className="backdrop" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <span className="logo"><Zap size={18} /></span>
          AgentFlow AI
          <button className="icon-btn only-mobile" onClick={onClose} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav>
          {LINKS.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={onClose}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <p className="workflow">Understand → Decide → Use Tool → Process → Respond</p>
      </aside>
    </>
  );
}
