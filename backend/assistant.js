import { guideAnswer } from '../shared/assistant.js';

const SYSTEM = `You help people understand Zakat and related fiqh.
Answer questions about calculation, nisab, zakatable assets and eligible recipients.
Keep answers short, respectful and clear, mention where the schools of thought differ,
and recommend a qualified local scholar for complex cases.
Politely redirect questions unrelated to Zakat or Islamic finance.`;

const post = async (url, headers, body) => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

async function gemini(question) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const data = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    { 'x-goog-api-key': process.env.GEMINI_API_KEY },
    { systemInstruction: { parts: [{ text: SYSTEM }] }, contents: [{ role: 'user', parts: [{ text: question }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 1024 } });
  return data?.candidates?.[0]?.content?.parts?.[0]?.text;
}

async function groq(question) {
  const data = await post('https://api.groq.com/openai/v1/chat/completions',
    { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    { model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant', messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: question }], max_tokens: 1024, temperature: 0.4 });
  return data?.choices?.[0]?.message?.content;
}

export async function answer(question) {
  const providers = [process.env.GEMINI_API_KEY && gemini, process.env.GROQ_API_KEY && groq].filter(Boolean);
  for (const ask of providers) {
    try {
      const text = await ask(question);
      if (text) return { answer: text, source: 'ai' };
    } catch (e) {
      console.error('Assistant provider failed:', e.message);
    }
  }
  return { answer: guideAnswer(question), source: 'guides' };
}
