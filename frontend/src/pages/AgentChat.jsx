import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import ChatMessage from '../components/ChatMessage.jsx';
import ChatInput from '../components/ChatInput.jsx';
import ExecutionSteps from '../components/ExecutionSteps.jsx';
import { useAgent } from '../context/AgentContext.jsx';

const EXAMPLES = [
  'Calculate 250 * 45.',
  'What is the current date and time?',
  'Find the weather in Ahmedabad.',
  'Search for information about React.js.',
  'Explain what artificial intelligence is.',
  'Convert 100 USD to INR.',
];

export default function AgentChat() {
  const { chats, active, selectChat, startChat, clearChat, run, busy, sendMessage } = useAgent();
  const [picked, setPicked] = useState(null);
  const bottom = useRef(null);
  const running = busy && run?.chatId === active.id;

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [active.messages.length, running]);
  useEffect(() => { setPicked(null); }, [run, active.id]);

  const lastSteps = [...active.messages].reverse().find((m) => m.steps)?.steps;
  const steps = picked || (run?.chatId === active.id ? run.steps : lastSteps);

  return (
    <div className="chat-layout">
      <section className="card chat">
        <div className="chat-toolbar">
          <select value={active.id} onChange={(e) => selectChat(e.target.value)} aria-label="Conversation history">
            {chats.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <button className="btn" onClick={startChat} disabled={busy}><Plus size={16} /> New</button>
          <button className="btn" onClick={clearChat} disabled={busy || !active.messages.length}><Trash2 size={16} /> Clear</button>
        </div>

        <div className="messages" aria-live="polite">
          {active.messages.length === 0 && (
            <div className="welcome">
              <h2>What should the agent do?</h2>
              <p className="muted">Pick an example or type your own task.</p>
              <div className="chips">
                {EXAMPLES.map((e) => <button key={e} disabled={busy} onClick={() => sendMessage(e)}>{e}</button>)}
              </div>
            </div>
          )}
          {active.messages.map((m) => <ChatMessage key={m.id} message={m} onShowSteps={setPicked} />)}
          {running && (
            <div className="message assistant">
              <div className="bubble typing" aria-label="Agent is working"><i /><i /><i /></div>
            </div>
          )}
          <div ref={bottom} />
        </div>

        <ChatInput onSend={sendMessage} disabled={busy} />
      </section>

      <section className="card execution">
        <h2>Agent Execution</h2>
        <ExecutionSteps steps={steps} />
      </section>
    </div>
  );
}
