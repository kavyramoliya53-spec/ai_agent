import { useState } from 'react';
import { Send } from 'lucide-react';

export default function ChatInput({ onSend, disabled }) {
  const [text, setText] = useState('');

  function submit(event) {
    event.preventDefault();
    if (disabled || !text.trim()) return;
    onSend(text);
    setText('');
  }

  return (
    <form className="chat-input" onSubmit={submit}>
      <textarea
        rows={1}
        value={text}
        maxLength={1000}
        placeholder="Type a task..."
        aria-label="Message"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // Enter sends, Shift+Enter makes a new line.
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
        }}
      />
      <button className="btn primary" disabled={disabled || !text.trim()}><Send size={16} /> Send</button>
    </form>
  );
}
