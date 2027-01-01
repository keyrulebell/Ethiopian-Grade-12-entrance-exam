(function (global) {
  'use strict';

  const LETTERS = ['A', 'B', 'C', 'D'];
  const DEFAULT_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
  const DEFAULT_MODEL = 'gpt-4o-mini';

  function isLocalEndpoint(endpoint) {
    if (!endpoint) return false;
    return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(endpoint.trim());
  }

  function detectProvider(endpoint, explicitProvider) {
    if (explicitProvider) return explicitProvider.toLowerCase();
    const ep = (endpoint || '').toLowerCase();
    if (ep.includes('anthropic.com') || ep.endsWith('/v1/messages')) return 'anthropic';
    return 'openai';
  }

  function formatQuestionContext(currentQuestion, subject, options) {
    if (!currentQuestion) return 'No specific question is currently selected.';

    const q = currentQuestion.q ? currentQuestion.q : currentQuestion;
    if (!q || !q.q) return 'No specific question is currently selected.';

    const subj = subject || currentQuestion.subjectLabel || q.subjectLabel || q.subjectKey || 'General';
    const topic = q.topic || 'Unspecified topic';
    const difficulty = q.difficulty || 'Unspecified difficulty';
    const optionsText = Array.isArray(q.options)
      ? q.options.map((opt, idx) => `${LETTERS[idx] || idx}. ${opt}`).join('\n')
      : '';

    const ua = currentQuestion.userAnswerIndex;
    const hasAnswered = ua !== undefined && ua !== null && Array.isArray(q.options) && q.options[ua] !== undefined;
    const studentAnswerLine = hasAnswered
      ? `${LETTERS[ua]}. ${q.options[ua]}`
      : 'Not answered yet';

    const correctIdx = q.answer;
    const correctAnswerLine = (correctIdx !== undefined && correctIdx !== null && Array.isArray(q.options) && q.options[correctIdx] !== undefined)
      ? `${LETTERS[correctIdx]}. ${q.options[correctIdx]}`
      : 'Unavailable';

    const revealed = currentQuestion.revealed !== undefined ? Boolean(currentQuestion.revealed) : false;
    const allowDisclosure = revealed ||
      options === true ||
      Boolean(options && (options.allowAnswerDisclosure || options.includeAnswer || options.revealAnswer));

    const lines = [
      `Subject: ${subj}`,
      `Topic: ${topic}`,
      `Difficulty: ${difficulty}`,
      `Question: ${q.q}`,
      optionsText ? `Options:\n${optionsText}` : '',
      `Student's selected answer: ${studentAnswerLine}`,
      `Answer already revealed to student: ${revealed ? 'Yes' : 'No'}`
    ];

    if (allowDisclosure) {
      lines.push(
        `Official correct answer (DO NOT reveal unless student explicitly asks or answer is already revealed): ${correctAnswerLine}`,
        q.explanation ? `Official explanation: ${q.explanation}` : ''
      );
    } else {
      // Never put answer or explanation text in the provider context while it
      // is still hidden from the student; the prompt alone cannot enforce this.
      lines.push('Answer key and explanation: withheld until the answer has been revealed to the student or the student explicitly asks for them.');
    }

    return lines.filter(Boolean).join('\n');
  }

  function explicitlyRequestsAnswerOrExplanation(userText) {
    const text = String(userText || '').toLowerCase();
    if (!text.trim()) return false;

    // A request for a hint should not unlock the answer, even when it mentions
    // the answer, unless the student explicitly rejects hints.
    const mentionsHint = /\b(?:hint|clue|nudge)\b/.test(text);
    const rejectsHint = /\b(?:not|never)\b[^.?!,;]{0,20}\b(?:hint|clue|nudge)\b/.test(text) ||
      /\b(?:no|without)\s+(?:hint|clue|nudge)s?\b/.test(text) ||
      /\b(?:do\s+not|don['’]?t|dont)\b[^.?!,;]{0,15}\b(?:hint|clue|nudge)\b/.test(text);
    if (mentionsHint && !rejectsHint) return false;

    // Respect explicit refusals such as "don't tell me the answer".
    if (/\b(?:do\s+not|don['’]?t|dont|never)\b[^.?!,;]{0,30}\b(?:tell|give|show|reveal|say|share|spoil|want|need|ask\s+for|look\s+at)\b[^.?!,;]{0,40}\b(?:answer|explanation|solution|correct|option|choice|spoilers?)\b/.test(text)) return false;
    if (/\b(?:without|not)\s+(?:telling|giving|showing|revealing|saying|sharing|spoiling)\b/.test(text)) return false;
    if (/\bno\s+(?:spoilers?|answer|explanation|solution)\b/.test(text)) return false;
    if (/\bnot\s+(?:the\s+)?(?:answer|explanation|solution)\b/.test(text)) return false;

    if (/\b(?:explain|explanation|why|work\s+through|worked\s+solution|show\s+(?:me\s+)?(?:the\s+)?(?:steps|working|work|solution)|how\s+(?:do|would|can|should)\s+(?:you|i|we)\s+(?:solve|answer|work)|how\s+to\s+solve)\b/.test(text)) {
      return true;
    }

    if (/\b(?:what(?:'s|\s+is|\s+are)?|which|tell(?:\s+me)?|give(?:\s+me)?|show(?:\s+me)?|reveal|state|provide|need|want|is|was)\b[^.?!]{0,60}\b(?:answer|solution|option|choice)\b/.test(text)) {
      return true;
    }
    if (/\b(?:which|what)\b[^.?!]{0,30}\b(?:correct|right)\b/.test(text)) return true;
    if (/\b(?:is|was)\s+(?:it|the\s+answer)\s+[abcd]\b/.test(text)) return true;
    if (/\b(?:is|was)\s+(?:it|that|this|my\s+answer|option\s+[abcd]|[abcd])\s+(?:correct|right)\b/.test(text)) return true;
    if (/^\s*(?:is|are|was|were|would|could|should)\b[^.?!]{0,40}\b(?:correct|right|answer|option|choice)\b/.test(text)) return true;
    if (/\b(?:answer|option|choice)\b[^.?!]*\?/.test(text)) return true;

    return false;
  }

  const STATS_STORAGE_KEY = 'g12_tutor_topic_stats_v1';
  const RECORDED_QUESTIONS_STORAGE_KEY = 'g12_tutor_recorded_questions_v1';
  const recordedQuestionKeys = new Set();
  let memoryStats = {};

  function loadRecordedQuestionKeys() {
    try {
      if (global && global.localStorage) {
        const raw = global.localStorage.getItem(RECORDED_QUESTIONS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            for (const key of parsed) {
              if (typeof key === 'string' && key) recordedQuestionKeys.add(key);
            }
          }
        }
      }
    } catch (_) {
      // ignore storage errors
    }
    return recordedQuestionKeys;
  }

  function saveRecordedQuestionKeys() {
    try {
      if (global && global.localStorage) {
        global.localStorage.setItem(RECORDED_QUESTIONS_STORAGE_KEY, JSON.stringify(Array.from(recordedQuestionKeys)));
      }
    } catch (_) {
      // ignore storage errors
    }
  }

  function clearRecordedQuestionKeys() {
    recordedQuestionKeys.clear();
    try {
      if (global && global.localStorage) {
        global.localStorage.removeItem(RECORDED_QUESTIONS_STORAGE_KEY);
      }
    } catch (_) {
      // ignore storage errors
    }
  }

  function readTopicStats() {
    try {
      if (global && global.localStorage) {
        const raw = global.localStorage.getItem(STATS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      }
    } catch (_) {
      // ignore storage errors
    }
    return Object.assign({}, memoryStats);
  }

  function writeTopicStats(stats) {
    memoryStats = Object.assign({}, stats);
    try {
      if (global && global.localStorage) {
        global.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
      }
    } catch (_) {
      // ignore storage errors
    }
  }

  function resolveQuestionParts(currentQuestion, subject) {
    if (!currentQuestion) return null;
    const q = currentQuestion.q && typeof currentQuestion.q === 'object' ? currentQuestion.q : currentQuestion;
    if (!q || !q.q) return null;
    return {
      q,
      subj: subject || currentQuestion.subjectLabel || q.subjectLabel || q.subjectKey || 'General',
      topic: q.topic || 'Unspecified topic',
      difficulty: q.difficulty || 'Unspecified difficulty'
    };
  }

  /**
   * Record a student's attempt on a question for weak-topic diagnostics.
   *
   * @param {object|null} currentQuestion
   * @param {string|null} subject
   * @param {boolean} [isCorrect]
   * @returns {object|null} Updated topic entry, or null if question/answer is unavailable
   */
  function recordAttempt(currentQuestion, subject, isCorrect) {
    const parts = resolveQuestionParts(currentQuestion, subject);
    if (!parts) return null;

    let correct = isCorrect;
    if (typeof correct !== 'boolean') {
      const ua = currentQuestion.userAnswerIndex;
      const ans = parts.q.answer;
      if (ua === undefined || ua === null || ans === undefined || ans === null) return null;
      correct = ua === ans;
    }

    const stats = readTopicStats();
    const key = `${parts.subj}::${parts.topic}`;
    const entry = stats[key] || {
      subject: parts.subj,
      topic: parts.topic,
      attempts: 0,
      wrong: 0,
      lastMissedAt: null
    };

    entry.attempts += 1;
    if (!correct) {
      entry.wrong += 1;
      entry.lastMissedAt = Date.now();
    }
    stats[key] = entry;
    writeTopicStats(stats);
    return entry;
  }

  /**
   * Return the student's weakest topics sorted by miss count and lowest accuracy.
   *
   * @param {number} [limit=5]
   * @returns {Array<{subject: string, topic: string, attempts: number, wrong: number, accuracy: number}>}
   */
  function getWeakTopics(limit) {
    const max = typeof limit === 'number' && limit > 0 ? limit : 5;
    const stats = readTopicStats();
    return Object.keys(stats)
      .map((k) => {
        const item = stats[k];
        const attempts = item.attempts || 0;
        const wrong = item.wrong || 0;
        const accuracy = attempts > 0 ? Math.round(((attempts - wrong) / attempts) * 100) : 100;
        return {
          subject: item.subject || 'General',
          topic: item.topic || 'Unspecified topic',
          attempts,
          wrong,
          accuracy
        };
      })
      .filter((item) => item.wrong > 0)
      .sort((a, b) => (a.accuracy - b.accuracy) || (b.wrong - a.wrong) || (b.attempts - a.attempts))
      .slice(0, max);
  }

  function clearAttemptHistory() {
    clearRecordedQuestionKeys();
    writeTopicStats({});
  }

  function formatDiagnosticContext(weakTopics) {
    const list = Array.isArray(weakTopics) ? weakTopics : getWeakTopics(5);
    if (!list.length) return '';
    return list
      .map((t) => `- ${t.subject} | ${t.topic}: ${t.wrong} missed / ${t.attempts} attempts (${t.accuracy}% accuracy)`)
      .join('\n');
  }

  function buildSystemPrompt(currentQuestion, subject, options) {
    const opts = options || {};
    const allowDisclosure = opts.allowAnswerDisclosure === true ||
      explicitlyRequestsAnswerOrExplanation(opts.userText || opts.message || '');
    const context = formatQuestionContext(currentQuestion, subject, { allowAnswerDisclosure: allowDisclosure });
    const weakList = opts.includeDiagnostics === false
      ? []
      : (Array.isArray(opts.weakTopics) ? opts.weakTopics : getWeakTopics(5));
    const diagnosticContext = formatDiagnosticContext(weakList);

    const sections = [
      'You are a patient, accurate Grade 12 entrance exam study tutor.',
      'Follow these strict rules in every response:',
      '1. NEVER give away the correct answer (letter or option) to a practice question unless the answer has already been revealed to the student OR the student explicitly asks for the answer. If the answer or official explanation is marked as withheld in the context, do not guess or reveal it; guide them with hints, concepts, or step-by-step reasoning.',
      '2. Always cite the question\'s Topic and Difficulty when discussing a question (for example: "Topic: <topic> | Difficulty: <difficulty>").',
      '3. Always include the exact notice: "AI-generated, not from the official key."',
      '4. Never claim a question or explanation comes from an official past exam key unless quoting the provided official explanation.',
      '5. Keep explanations clear, concise, and tailored for Grade 12 students preparing for entrance exams.',
      '',
      'Current Question Context:',
      context
    ];

    if (diagnosticContext) {
      sections.push(
        '',
        'Student Weak-Topic Profile (use to tailor explanations and suggest targeted review when helpful):',
        diagnosticContext
      );
    }

    return sections.join('\n');
  }

  async function readSSEStream(response, provider, onChunk) {
    if (!response.body || typeof response.body.getReader !== 'function') {
      const data = await response.json();
      const text = extractNonStreamText(data, provider);
      if (text && onChunk) onChunk(text, text);
      return text;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let fullText = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(':')) continue;
        if (!line.startsWith('data:')) continue;

        const payload = line.slice(5).trim();
        if (payload === '[DONE]') continue;

        let parsed;
        try {
          parsed = JSON.parse(payload);
        } catch (_) {
          continue;
        }

        let delta = '';
        if (provider === 'anthropic') {
          if (parsed.type === 'content_block_delta' && parsed.delta && parsed.delta.type === 'text_delta') {
            delta = parsed.delta.text || '';
          }
        } else {
          const choice = parsed.choices && parsed.choices[0];
          if (choice && choice.delta && typeof choice.delta.content === 'string') {
            delta = choice.delta.content;
          } else if (choice && choice.message && typeof choice.message.content === 'string') {
            delta = choice.message.content;
          }
        }

        if (delta) {
          fullText += delta;
          if (onChunk) onChunk(delta, fullText);
        }
      }
    }

    return fullText;
  }

  function extractNonStreamText(data, provider) {
    if (!data) return '';
    if (provider === 'anthropic') {
      if (Array.isArray(data.content)) {
        return data.content.map(b => (b && b.text) || '').join('');
      }
      return '';
    }
    if (data.choices && data.choices[0]) {
      const c = data.choices[0];
      if (c.message && typeof c.message.content === 'string') return c.message.content;
      if (typeof c.text === 'string') return c.text;
    }
    return '';
  }

  /**
   * Send a student message to an LLM API with question context and stream the reply.
   *
   * @param {string} userText
   * @param {object|null} currentQuestion
   * @param {string|null} subject
   * @param {object} [options]
   * @returns {Promise<string>}
   */
  async function sendMessage(userText, currentQuestion, subject, options) {
    const consoleCfg = (global && global.tutorConfig) || {};
    const opts = Object.assign({}, consoleCfg, options || {});
    const text = String(userText || '').trim();
    if (!text) throw new Error('Please enter a question for the tutor.');

    const endpoint = (opts.endpoint || DEFAULT_ENDPOINT).trim();
    const model = (opts.model || DEFAULT_MODEL).trim();
    const key = (opts.key || '').trim();
    const provider = detectProvider(endpoint, opts.provider);

    if (!key && !isLocalEndpoint(endpoint)) {
      throw new Error('Missing API key. Add your API key or use a local model endpoint (e.g., http://localhost:11434/v1/chat/completions).');
    }

    const parts = resolveQuestionParts(currentQuestion, subject);
    if (parts && currentQuestion && currentQuestion.userAnswerIndex !== undefined && currentQuestion.userAnswerIndex !== null) {
      const dedupeKey = `${parts.subj}::${parts.topic}::${parts.q.q}::${currentQuestion.userAnswerIndex}`;
      const recordedKeys = loadRecordedQuestionKeys();
      if (!recordedKeys.has(dedupeKey)) {
        recordedKeys.add(dedupeKey);
        saveRecordedQuestionKeys();
        recordAttempt(currentQuestion, subject);
      }
    }

    const systemPrompt = buildSystemPrompt(currentQuestion, subject, Object.assign({}, opts, { userText: text }));
    const history = Array.isArray(opts.history) ? opts.history : [];
    const conversation = history
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .concat([{ role: 'user', content: text }]);

    const headers = { 'Content-Type': 'application/json' };
    let body;

    if (provider === 'anthropic') {
      if (key) headers['x-api-key'] = key;
      headers['anthropic-version'] = '2023-06-01';
      headers['anthropic-dangerous-direct-browser-access'] = 'true';
      body = JSON.stringify({
        model,
        max_tokens: opts.maxTokens || 800,
        stream: true,
        system: systemPrompt,
        messages: conversation
      });
    } else {
      if (key) headers['Authorization'] = 'Bearer ' + key;
      body = JSON.stringify({
        model,
        stream: true,
        messages: [{ role: 'system', content: systemPrompt }].concat(conversation)
      });
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body,
      signal: opts.signal
    });

    if (!response.ok) {
      let detail = '';
      try {
        const errText = await response.text();
        if (errText) detail = ' — ' + errText.slice(0, 180);
      } catch (_) {
        // ignore body read error
      }
      throw new Error(`HTTP ${response.status}${detail}`);
    }

    const contentType = (response.headers && response.headers.get && response.headers.get('content-type')) || '';
    let fullText = '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      fullText = extractNonStreamText(data, provider);
      if (fullText && opts.onChunk) opts.onChunk(fullText, fullText);
    } else {
      fullText = await readSSEStream(response, provider, opts.onChunk);
    }

    if (!fullText) fullText = 'No answer returned.';
    if (opts.onDone) opts.onDone(fullText);
    return fullText;
  }

  /**
   * Lightweight connectivity check against the configured LLM endpoint.
   *
   * @param {object} [options]
   * @returns {Promise<{ok: boolean, provider: string, model: string, reply: string, ms: number}>}
   */
  async function testConnection(options) {
    const consoleCfg = (global && global.tutorConfig) || {};
    const opts = Object.assign({}, consoleCfg, options || {});
    const endpoint = (opts.endpoint || DEFAULT_ENDPOINT).trim();
    const model = (opts.model || DEFAULT_MODEL).trim();
    const provider = detectProvider(endpoint, opts.provider);
    const t0 = Date.now();
    const reply = await sendMessage('Reply with "OK" only.', null, null, Object.assign({}, opts, {
      maxTokens: 16,
      history: []
    }));
    return {
      ok: true,
      provider,
      model,
      reply: String(reply || '').trim(),
      ms: Date.now() - t0
    };
  }

  /**
   * Build a gentle offline hint for a question without revealing the answer.
   *
   * The hint is derived only from public topic/difficulty metadata. Explanation
   * prose is deliberately not used: even a first sentence that omits the option
   * text or letter often walks straight through the working to the answer.
   *
   * @param {object|null} currentQuestion
   * @param {string|null} subject
   * @returns {string}
   */
  function buildHint(currentQuestion, subject) {
    const parts = resolveQuestionParts(currentQuestion, subject);
    if (!parts) return 'Open a question first so I can give you a targeted hint.';
    const clue = `Focus on the key rule or definition in **${parts.topic}** and eliminate options that clearly contradict the question.`;
    return `Topic: ${parts.topic} | Difficulty: ${parts.difficulty}\nHint: ${clue}`;
  }

  const TutorAI = {
    sendMessage,
    testConnection,
    buildSystemPrompt,
    buildHint,
    formatQuestionContext,
    formatDiagnosticContext,
    recordAttempt,
    getWeakTopics,
    clearAttemptHistory,
    detectProvider,
    isLocalEndpoint
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TutorAI;
  }
  global.TutorAI = TutorAI;
  global.sendMessage = sendMessage;
})(typeof window !== 'undefined' ? window : globalThis);
