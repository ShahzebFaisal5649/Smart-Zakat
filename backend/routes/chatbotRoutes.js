const express = require('express');
const router  = express.Router();
const axios   = require('axios');

// ─── @desc  Chat with AI for Zakat/Fiqh questions ─────────────────────────────
// ─── @route POST /api/chatbot ─────────────────────────────────────────────────
// ─── @access Public (rate-limited in server.js) ───────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ message: 'Message is required.' });
    }
    const trimmed = message.trim();
    if (trimmed.length === 0) {
      return res.status(400).json({ message: 'Message cannot be empty.' });
    }
    if (trimmed.length > 1000) {
      return res.status(400).json({ message: 'Message too long. Maximum 1000 characters.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ message: 'AI service is not configured.' });
    }

    const systemPrompt = `You are an Islamic scholar specializing in Zakat and Fiqh (Islamic jurisprudence).
Your role is to:
1. Answer questions about Zakat calculations, nisab thresholds, and eligible assets
2. Explain Zakat rules according to major Islamic schools of thought
3. Provide guidance based on Quran and authentic Hadith references
4. Help users understand who is eligible to receive Zakat
5. Explain different types of Zakat (Zakat al-Mal, Zakat al-Fitr, etc.)

Keep responses clear, concise, and respectful. If a question is not related to Zakat or Islamic finance,
politely redirect to relevant Zakat topics. Always recommend consulting a local scholar for complex matters.

User question: ${trimmed}`;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        contents: [{ parts: [{ text: systemPrompt }] }],
        generationConfig: {
          temperature:    0.7,
          maxOutputTokens: 1024,
          topP:           0.9
        }
      },
      { headers: { 'Content-Type': 'application/json' }, timeout: 30000 }
    );

    const candidates = response.data?.candidates;
    if (!candidates || candidates.length === 0) {
      return res.status(503).json({ message: 'AI returned no response. Please try again.' });
    }

    const aiResponse = candidates[0].content.parts[0].text;
    res.json({ response: aiResponse });

  } catch (error) {
    console.error('Chatbot error:', error.response?.data || error.message);

    if (error.response?.status === 429) {
      return res.status(429).json({ message: 'AI service quota exceeded. Please try again later.' });
    }
    if (error.code === 'ECONNABORTED') {
      return res.status(504).json({ message: 'AI service timed out. Please try again.' });
    }

    // Fallback to Groq if Gemini fails
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      try {
        const groqRes = await axios.post(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            model: 'llama3-8b-8192',
            messages: [
              {
                role: 'system',
                content: 'You are an Islamic scholar specializing in Zakat and Fiqh. Answer Zakat-related questions based on Quran and Hadith. Be concise and helpful.'
              },
              { role: 'user', content: req.body.message.trim() }
            ],
            max_tokens: 1024,
            temperature: 0.7
          },
          {
            headers: {
              'Authorization': `Bearer ${groqKey}`,
              'Content-Type':  'application/json'
            },
            timeout: 30000
          }
        );
        const fallbackResponse = groqRes.data.choices[0].message.content;
        return res.json({ response: fallbackResponse, provider: 'groq' });
      } catch (groqErr) {
        console.error('Groq fallback error:', groqErr.message);
      }
    }

    res.status(500).json({ message: 'Failed to get AI response. Please try again.' });
  }
});

module.exports = router;
