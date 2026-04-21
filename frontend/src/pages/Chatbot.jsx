import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader, RefreshCw, MessageSquare } from 'lucide-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

const TypingDots = () => (
  <div style={{ display:'flex', gap:5, alignItems:'center', padding:'4px 0' }}>
    {[0,1,2].map(i => (
      <div key={i} style={{
        width:7, height:7, borderRadius:'50%',
        background:'var(--primary)',
        opacity:.4,
        animation:`typingBounce 1.2s ease-in-out ${i*0.2}s infinite`,
      }}/>
    ))}
    <style>{`
      @keyframes typingBounce {
        0%,60%,100%{ transform:translateY(0); opacity:.35; }
        30%{ transform:translateY(-5px); opacity:.9; }
      }
    `}</style>
  </div>
);

const Message = ({ msg }) => {
  const isUser = msg.role === 'user';
  return (
    <div style={{
      display:'flex',
      justifyContent: isUser ? 'flex-end' : 'flex-start',
      gap:'.6rem', marginBottom:'1.1rem', alignItems:'flex-end',
      animation:'fadeIn .3s ease',
    }}>
      {!isUser && (
        <div style={{ width:34,height:34,flexShrink:0,background:'var(--primary)',borderRadius:9,display:'flex',alignItems:'center',justifyContent:'center' }}>
          <Bot size={17} color="#D4A827"/>
        </div>
      )}
      <div style={{
        maxWidth:'72%', padding:'.75rem 1rem',
        borderRadius: isUser ? '16px 16px 3px 16px' : '16px 16px 16px 3px',
        background: isUser ? 'var(--primary)' : '#fff',
        color: isUser ? '#fff' : 'var(--text)',
        border: isUser ? 'none' : '1px solid var(--border)',
        boxShadow: isUser ? 'none' : 'var(--shadow-sm)',
        fontSize:'.875rem', lineHeight:1.7,
        whiteSpace:'pre-wrap', wordBreak:'break-word',
      }}>
        {msg.content}
      </div>
      {isUser && (
        <div style={{ width:34,height:34,flexShrink:0,background:'rgba(11,61,46,.1)',borderRadius:9,display:'flex',alignItems:'center',justifyContent:'center' }}>
          <User size={17} color="var(--primary)"/>
        </div>
      )}
    </div>
  );
};

const SUGGESTIONS = [
  'What is the nisab for Zakat?',
  'Is Zakat due on gold jewelry?',
  'How is Zakat calculated on business assets?',
  'Who is eligible to receive Zakat?',
];

const Chatbot = () => {
  const [messages, setMessages] = useState([]);
  const [input,    setInput]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages, loading]);

  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');
    setError('');
    if (textareaRef.current) { textareaRef.current.style.height = 'auto'; }
    setMessages(prev => [...prev, { role:'user', content:msg }]);
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/chatbot`, { message:msg }, { timeout:35000 });
      setMessages(prev => [...prev, { role:'bot', content:res.data.response }]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to get a response. Please try again.');
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <div style={{ background:'var(--bg)', minHeight:'calc(100vh - 68px)', display:'flex', flexDirection:'column' }}>

      {/* Header */}
      <div style={{ background:'#fff', borderBottom:'1px solid var(--border)', padding:'1rem 0' }}>
        <div className="container" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', maxWidth:820 }}>
          <div style={{ display:'flex', alignItems:'center', gap:'.75rem' }}>
            <div style={{ width:42,height:42,background:'var(--primary)',borderRadius:11,display:'flex',alignItems:'center',justifyContent:'center' }}>
              <Bot size={20} color="#D4A827"/>
            </div>
            <div>
              <h2 style={{ fontSize:'1rem', margin:0, color:'var(--primary)' }}>Zakat AI Assistant</h2>
              <p style={{ margin:0, fontSize:'.73rem', color:'var(--text-muted)' }}>Powered by Gemini · Islamic Fiqh Expert</p>
            </div>
          </div>
          {messages.length > 0 && (
            <button onClick={() => { setMessages([]); setError(''); }} className="btn btn-sm btn-secondary">
              <RefreshCw size={13}/> New Chat
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex:1, overflow:'hidden', display:'flex', justifyContent:'center' }}>
        <div style={{ width:'100%', maxWidth:820, padding:'0 1.5rem', display:'flex', flexDirection:'column', height:'calc(100vh - 190px)' }}>
          <div style={{ flex:1, overflowY:'auto', paddingTop:'1.5rem', paddingRight:'.25rem' }}>

            {messages.length === 0 && (
              <div style={{ textAlign:'center', paddingTop:'2.5rem' }}>
                <div style={{ width:68,height:68,background:'var(--primary)',borderRadius:18,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 1rem' }}>
                  <MessageSquare size={30} color="#D4A827"/>
                </div>
                <h3 style={{ color:'var(--primary)', marginBottom:'.5rem' }}>Ask About Zakat</h3>
                <p style={{ color:'var(--text-muted)', maxWidth:360, margin:'0 auto 1.75rem', fontSize:'.875rem' }}>
                  Get answers on Zakat calculations, Fiqh rulings, nisab thresholds, and eligible recipients — grounded in Quran & Hadith.
                </p>
                <div style={{ display:'flex', flexWrap:'wrap', gap:'.5rem', justifyContent:'center', maxWidth:480, margin:'0 auto' }}>
                  {SUGGESTIONS.map(s => (
                    <button key={s} onClick={() => sendMessage(s)} style={{
                      padding:'.45rem .95rem', borderRadius:20,
                      border:'1.5px solid var(--border)', background:'#fff',
                      color:'var(--text-secondary)', fontSize:'.8rem', fontWeight:500,
                      cursor:'pointer', transition:'all .15s',
                    }}
                    onMouseOver={e => { e.currentTarget.style.borderColor='var(--primary)'; e.currentTarget.style.color='var(--primary)'; }}
                    onMouseOut={e  => { e.currentTarget.style.borderColor='var(--border)';  e.currentTarget.style.color='var(--text-secondary)'; }}
                    >{s}</button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => <Message key={i} msg={m}/>)}

            {loading && (
              <div style={{ display:'flex', gap:'.6rem', marginBottom:'1.1rem', alignItems:'flex-end' }}>
                <div style={{ width:34,height:34,background:'var(--primary)',borderRadius:9,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                  <Bot size={17} color="#D4A827"/>
                </div>
                <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'16px 16px 16px 3px', padding:'.75rem 1rem', boxShadow:'var(--shadow-sm)' }}>
                  <TypingDots/>
                </div>
              </div>
            )}

            {error && (
              <div style={{ background:'var(--error-bg)', border:'1px solid #fca5a5', borderRadius:10, padding:'.7rem 1rem', color:'var(--error)', fontSize:'.85rem', marginBottom:'1rem' }}>
                {error}
              </div>
            )}
            <div ref={bottomRef}/>
          </div>

          {/* Input bar */}
          <div style={{ borderTop:'1px solid var(--border)', paddingTop:'1rem', paddingBottom:'1rem' }}>
            <div style={{ display:'flex', gap:'.6rem', alignItems:'flex-end' }}>
              <textarea
                ref={e => { inputRef.current = e; textareaRef.current = e; }}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                onInput={e => { e.target.style.height='auto'; e.target.style.height=Math.min(e.target.scrollHeight,130)+'px'; }}
                placeholder="Ask a Zakat question… (Enter to send, Shift+Enter for new line)"
                rows={1}
                disabled={loading}
                style={{
                  flex:1, padding:'.75rem 1rem', border:'1.5px solid var(--border)',
                  borderRadius:12, resize:'none', fontSize:'.875rem',
                  fontFamily:'var(--font-sans)', color:'var(--text)',
                  minHeight:44, maxHeight:130, overflowY:'auto', lineHeight:1.6,
                }}
                onFocus={e  => e.target.style.borderColor='var(--primary)'}
                onBlur={e   => e.target.style.borderColor='var(--border)'}
              />
              <button onClick={() => sendMessage()} disabled={loading || !input.trim()} style={{
                width:44,height:44,flexShrink:0,borderRadius:12,border:'none',
                background:(!input.trim()||loading)?'var(--bg-muted)':'var(--primary)',
                color:(!input.trim()||loading)?'var(--text-light)':'#fff',
                cursor:(!input.trim()||loading)?'not-allowed':'pointer',
                display:'flex',alignItems:'center',justifyContent:'center',
                transition:'all .15s',
              }}>
                {loading ? <Loader size={17} style={{ animation:'spin 1s linear infinite' }}/> : <Send size={17}/>}
              </button>
            </div>
            <p style={{ fontSize:'.7rem', color:'var(--text-light)', textAlign:'center', marginTop:'.5rem' }}>
              For complex matters, consult a qualified Islamic scholar.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
