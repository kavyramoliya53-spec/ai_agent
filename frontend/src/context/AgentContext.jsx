import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const AgentContext = createContext(null);

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const newChat = () => ({ id: newId(), title: 'New conversation', messages: [] });

// useState that is also saved in localStorage.
function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved) return saved;
    } catch { /* storage blocked or broken: use the default */ }
    return typeof initial === 'function' ? initial() : initial;
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  }, [key, value]);
  return [value, setValue];
}

const DEFAULTS = { demoMode: false, model: '', theme: 'light', disabledTools: [] };

export function AgentProvider({ children }) {
  const [saved, setSettings] = useStored('af-settings', DEFAULTS);
  const settings = { ...DEFAULTS, ...saved };
  const [chats, setChats] = useStored('af-chats', () => [newChat()]);
  const [activeId, setActiveId] = useStored('af-active-chat', () => '');
  const [run, setRun] = useState(null); // the execution shown in the panel
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState('');

  const active = chats.find((c) => c.id === activeId) || chats[0];

  useEffect(() => { document.documentElement.dataset.theme = settings.theme; }, [settings.theme]);

  const refreshHealth = useCallback(async (check) => {
    try {
      const data = await api.health(check);
      setHealth(data);
      setHealthError('');
      return data;
    } catch (error) {
      setHealth(null);
      setHealthError(error.message);
      return null;
    }
  }, []);
  useEffect(() => { refreshHealth(); }, [refreshHealth]);

  const updateSettings = (changes) => setSettings((old) => ({ ...DEFAULTS, ...old, ...changes }));

  const toggleTool = (name) => {
    const off = settings.disabledTools;
    updateSettings({ disabledTools: off.includes(name) ? off.filter((t) => t !== name) : [...off, name] });
  };

  const patchChat = (id, change) => setChats((list) => list.map((c) => (c.id === id ? change(c) : c)));

  async function sendMessage(text) {
    const message = text.trim();
    if (!message || busy) return;
    const chatId = active.id;
    const history = active.messages.filter((m) => !m.error).slice(-8).map(({ role, text: t }) => ({ role, text: t }));
    const add = (entry) =>
      patchChat(chatId, (c) => ({
        ...c,
        title: c.messages.length ? c.title : message.slice(0, 40),
        messages: [...c.messages, { id: newId(), createdAt: new Date().toISOString(), ...entry }].slice(-100),
      }));

    add({ role: 'user', text: message });
    setBusy(true);
    setRun({ chatId, steps: [] });
    try {
      const result = await api.execute(
        {
          message,
          history,
          demoMode: settings.demoMode,
          model: settings.model,
          disabledTools: settings.disabledTools,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        (step) =>
          setRun((current) => {
            const steps = [...current.steps];
            const index = steps.findIndex((s) => s.key === step.key);
            if (index >= 0) steps[index] = step;
            else steps.push(step);
            return { ...current, steps };
          }),
      );
      setRun({ ...result, chatId });
      add({
        role: 'assistant',
        text: result.response,
        error: result.status === 'failed',
        mode: result.mode,
        simulated: result.simulated,
        sources: result.sources,
        attribution: result.attribution,
        steps: result.steps,
        warning: result.warning,
      });
    } catch (error) {
      // Connection problem: mark any unfinished stage as failed.
      setRun((current) => ({
        ...current,
        steps: current.steps.map((s) => (s.status === 'running' ? { ...s, status: 'failed', details: { error: error.message } } : s)),
      }));
      add({ role: 'assistant', text: error.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  function startChat() {
    if (!active.messages.length) return;
    const chat = newChat();
    setChats((list) => [chat, ...list].slice(0, 20));
    setActiveId(chat.id);
    setRun(null);
  }

  function clearChat() {
    patchChat(active.id, (c) => ({ ...c, title: 'New conversation', messages: [] }));
    setRun(null);
  }

  function clearAllChats() {
    const chat = newChat();
    setChats([chat]);
    setActiveId(chat.id);
    setRun(null);
  }

  const selectChat = (id) => { setActiveId(id); setRun(null); };

  const value = {
    settings, updateSettings, toggleTool,
    chats, active, selectChat, startChat, clearChat, clearAllChats,
    run, busy, sendMessage,
    health, healthError, refreshHealth,
    isDemo: settings.demoMode || (health ? !health.ai.configured : false),
  };
  return <AgentContext.Provider value={value}>{children}</AgentContext.Provider>;
}

export const useAgent = () => useContext(AgentContext);
