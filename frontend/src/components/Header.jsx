import { useLocation } from 'react-router-dom';
import { Menu, Moon, Sun } from 'lucide-react';
import { useAgent } from '../context/AgentContext.jsx';

const TITLES = { '/': 'Dashboard', '/chat': 'Agent Chat', '/tools': 'Tools', '/history': 'Task History', '/settings': 'Settings' };

export default function Header({ onMenu }) {
  const { pathname } = useLocation();
  const { settings, updateSettings, isDemo, healthError } = useAgent();
  const dark = settings.theme === 'dark';
  const [label, tone] = healthError ? ['Backend offline', 'bad'] : isDemo ? ['Demo Mode', 'warn'] : ['Live AI', 'good'];

  return (
    <header className="header">
      <button className="icon-btn only-mobile" onClick={onMenu} aria-label="Open menu"><Menu size={20} /></button>
      <h1>{TITLES[pathname] || 'AgentFlow AI'}</h1>
      <span className={`badge ${tone}`}>{label}</span>
      <button className="icon-btn" onClick={() => updateSettings({ theme: dark ? 'light' : 'dark' })} aria-label="Switch theme">
        {dark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </header>
  );
}
