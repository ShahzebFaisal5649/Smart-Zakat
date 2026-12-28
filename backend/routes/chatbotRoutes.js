const express = require('express');
const axios = require('axios');

const router = express.Router();

const SYSTEM_PROMPT = `You help people understand Zakat and related Fiqh.
Answer questions about calculation, nisab, zakatable assets and eligible recipients.
Keep answers short, respectful and clear, mention where the schools of thought differ,
and recommend a qualified local scholar for complex cases.
Politely redirect questions unrelated to Zakat or Islamic finance.`;

async function askGemini(question) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const { data } = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: question }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
    },
    { headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY }, timeout: 30000 }
  );
  return data?.candidates?.[0]?.content?.parts?.[0]?.text;
}

async function askGroq(question) {
  const { data } = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: question }],
      max_tokens: 1024,
      temperature: 0.4,
    },
    { headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, timeout: 30000 }
  );
  return data?.choices?.[0]?.message?.content;
}

router.post('/', async (req, res) => {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!message) return res.status(400).json({ message: 'Message is required.' });
  if (message.length > 1000) return res.status(400).json({ message: 'Message too long. Maximum 1000 characters.' });

  // Gemini first, Groq as fallback for any failure including quota errors.
  const providers = [
    process.env.GEMINI_API_KEY && ['gemini', askGemini],
    process.env.GROQ_API_KEY && ['groq', askGroq],
  ].filter(Boolean);
  if (providers.length === 0) {
    return res.status(503).json({ message: 'The AI assistant is not configured on this server.' });
  }

  for (const [provider, ask] of providers) {
    try {
      const response = await ask(message);
      if (response) return res.json({ response, provider });
    } catch (err) {
      console.error(`Chatbot ${provider} error: ${err.response?.status || ''} ${err.message}`);
    }
  }
  res.status(502).json({ message: 'The AI assistant is unavailable right now. Please try again later.' });
});

module.exports = router;
