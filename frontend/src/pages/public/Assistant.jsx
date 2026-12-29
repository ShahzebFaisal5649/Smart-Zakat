import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '../../lib/api';
import { Link } from 'react-router-dom';
import { Masthead } from '../../components/ui';

const SUGGESTIONS = ['What is the nisab for Zakat?', 'Is Zakat due on gold jewellery?', 'How is Zakat worked out on business stock?', 'Who can receive Zakat?'];

export default function Assistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const log = useRef(null);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' }); }, [messages, busy]);

  const ask = async (text) => {
    const message = text.trim();
    if (!message || busy) return;
    setInput('');
    setBusy(true);
    setMessages((m) => [...m, { me: true, text: message }]);
    try {
      const r = await api('/assistant', { method: 'POST', body: { message } });
      setMessages((m) => [...m, { text: r.answer, source: r.source }]);
    } catch (e) {
      setMessages((m) => [...m, { text: e.message, source: 'error' }]);
    }
    setBusy(false);
  };

  return (
    <>
    <Masthead title="Ask about Zakat">General guidance only. It is not a religious ruling.</Masthead>
    <div className="container section assistant">
      <aside className="panel">
        <h2>Common questions</h2>
        <div className="ask-list">{SUGGESTIONS.map((s) => <button key={s} type="button" disabled={busy} onClick={() => ask(s)}>{s}</button>)}</div>
        <p className="muted small-text">Prefer to read? <Link to="/learn">Open the guides</Link>, or <Link to="/calculator">work out your own figure</Link>.</p>
      </aside>
      <div className="panel chat">
        <div className="chat-log" ref={log} aria-live="polite">
          {messages.length === 0 && <div className="bubble">Assalam o alaikum. Ask about nisab, what counts as zakatable wealth, or who can receive Zakat.</div>}
          {messages.map((m, i) => (
            <div key={i} className={`bubble ${m.me ? 'me' : ''} ${m.source === 'error' ? 'bad' : ''}`}>
              {m.text}
              {m.source === 'guides' && <small>From the site’s guides</small>}
              {m.source === 'ai' && <small>Written by an AI model. Please verify.</small>}
            </div>
          ))}
          {busy && <div className="bubble typing"><i /><i /><i /></div>}
        </div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
          <input aria-label="Your question" maxLength="800" placeholder="Type your question" value={input} onChange={(e) => setInput(e.target.value)} />
          <button className="btn primary" disabled={busy || !input.trim()} aria-label="Send"><Send size={16} /></button>
        </form>
      </div>
    </div>
    </>
  );
}
