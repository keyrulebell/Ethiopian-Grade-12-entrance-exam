'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const tutorSource = fs.readFileSync(path.join(__dirname, '..', 'tutor.js'), 'utf8');

function makeTutorEnv() {
  const store = {};
  let fetchImpl = async () => { throw new Error('unexpected fetch'); };
  const ctx = {
    console,
    URL,
    TextDecoder,
    TextEncoder,
    setTimeout: () => 0,
    clearTimeout: () => {},
    localStorage: {
      getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
      setItem(key, value) { store[key] = String(value); },
      removeItem(key) { delete store[key]; }
    },
    fetch: (...args) => fetchImpl(...args)
  };
  vm.createContext(ctx);
  vm.runInContext(tutorSource, ctx, { filename: 'tutor-under-test.js' });
  return {
    ctx,
    store,
    TutorAI: ctx.TutorAI,
    sendMessage: ctx.sendMessage,
    setFetch(fn) { fetchImpl = fn; }
  };
}

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => String(name).toLowerCase() === 'content-type' ? 'application/json' : null },
    json: async () => data,
    text: async () => JSON.stringify(data)
  };
}

const SECRET_EXPLANATION = 'SECRET_EXPLANATION_TOKEN divide both sides by two';
const OPTION_TOKENS = ['OPTION_ALPHA_TOKEN', 'OPTION_BETA_TOKEN', 'OPTION_GAMMA_TOKEN', 'OPTION_DELTA_TOKEN'];
const baseQuestion = {
  q: 'SECRET_STEM_TOKEN: if 2x = 10, what is x?',
  options: OPTION_TOKENS.slice(),
  answer: 1,
  explanation: SECRET_EXPLANATION,
  topic: 'Linear equations',
  difficulty: 'Foundation'
};
const wrappedQuestion = {
  q: baseQuestion,
  subjectLabel: 'Mathematics',
  userAnswerIndex: 0,
  revealed: false
};

const DISCLOSED_ANSWER = /Official correct answer(?: \([^)]*\))?: B\. OPTION_BETA_TOKEN/;
const DISCLOSED_EXPLANATION = /Official explanation: SECRET_EXPLANATION_TOKEN/;

test('tutor question context withholds correct answer and explanation until revealed', () => {
  const { TutorAI } = makeTutorEnv();

  const hidden = TutorAI.formatQuestionContext(wrappedQuestion, 'Mathematics');
  assert.match(hidden, /SECRET_STEM_TOKEN/);
  assert.match(hidden, /OPTION_ALPHA_TOKEN/);
  assert.match(hidden, /Student's selected answer: A\. OPTION_ALPHA_TOKEN/);
  assert.match(hidden, /Answer already revealed to student: No/);
  assert.match(hidden, /Answer key and explanation: withheld/);
  assert.doesNotMatch(hidden, /SECRET_EXPLANATION_TOKEN/);
  assert.doesNotMatch(hidden, /Official correct answer/);
  assert.doesNotMatch(hidden, /Official explanation/);

  const revealed = TutorAI.formatQuestionContext(
    Object.assign({}, wrappedQuestion, { revealed: true }), 'Mathematics');
  assert.match(revealed, /Answer already revealed to student: Yes/);
  assert.match(revealed, DISCLOSED_ANSWER);
  assert.match(revealed, DISCLOSED_EXPLANATION);

  const allowedByOption = TutorAI.formatQuestionContext(
    wrappedQuestion, 'Mathematics', { allowAnswerDisclosure: true });
  assert.match(allowedByOption, DISCLOSED_ANSWER);
  assert.match(allowedByOption, DISCLOSED_EXPLANATION);

  const allowedByBoolean = TutorAI.formatQuestionContext(wrappedQuestion, 'Mathematics', true);
  assert.match(allowedByBoolean, DISCLOSED_ANSWER);

  // No selected answer still produces a usable context without leaking.
  const unanswered = TutorAI.formatQuestionContext(
    Object.assign({}, wrappedQuestion, { userAnswerIndex: null }), 'Mathematics');
  assert.match(unanswered, /Student's selected answer: Not answered yet/);
  assert.doesNotMatch(unanswered, /Official correct answer/);
  assert.doesNotMatch(unanswered, /SECRET_EXPLANATION_TOKEN/);
});

test('tutor system prompt gates disclosure on explicit requests and names AI-generated content', () => {
  const { TutorAI } = makeTutorEnv();
  const notice = 'AI-generated, not from the official key.';

  const hiddenRequests = [
    'Give me a hint',
    'Give me a hint about the answer',
    'Can you give me a hint? I do not want the answer.',
    "Don't tell me the answer, just a hint.",
    'Do not show me the answer or explanation.',
    'Explain without telling me the answer.'
  ];
  for (const userText of hiddenRequests) {
    const prompt = TutorAI.buildSystemPrompt(wrappedQuestion, 'Mathematics', {
      userText,
      weakTopics: [],
      includeDiagnostics: false
    });
    assert.ok(prompt.includes(notice), `prompt must include required notice for: ${userText}`);
    assert.match(prompt, /Topic: Linear equations/);
    assert.match(prompt, /Difficulty: Foundation/);
    assert.match(prompt, /Answer key and explanation: withheld/i, `must withhold for: ${userText}`);
    assert.doesNotMatch(prompt, /Official correct answer/, `leaked answer for: ${userText}`);
    assert.doesNotMatch(prompt, /SECRET_EXPLANATION_TOKEN/, `leaked explanation for: ${userText}`);
  }

  const explicitRequests = [
    'What is the answer?',
    'Which option is correct?',
    'Please explain why my answer is wrong.',
    'Is B correct?',
    'Show me the worked solution.'
  ];
  for (const userText of explicitRequests) {
    const prompt = TutorAI.buildSystemPrompt(wrappedQuestion, 'Mathematics', {
      userText,
      weakTopics: [],
      includeDiagnostics: false
    });
    assert.ok(prompt.includes(notice));
    assert.match(prompt, DISCLOSED_ANSWER, `explicit request must allow disclosure: ${userText}`);
    assert.match(prompt, DISCLOSED_EXPLANATION, `explicit request must include explanation: ${userText}`);
  }

  // Explicit option flag can open disclosure for callers such as the review screen.
  const opened = TutorAI.buildSystemPrompt(wrappedQuestion, 'Mathematics', {
    userText: 'Give me a hint',
    allowAnswerDisclosure: true,
    weakTopics: [],
    includeDiagnostics: false
  });
  assert.match(opened, DISCLOSED_ANSWER);
  assert.match(opened, DISCLOSED_EXPLANATION);
});

test('tutor metadata-only offline hint never includes stem, options or explanation text', () => {
  const { TutorAI } = makeTutorEnv();
  const hint = TutorAI.buildHint(wrappedQuestion, 'Mathematics');
  assert.match(hint, /Topic: Linear equations \| Difficulty: Foundation/);
  assert.doesNotMatch(hint, /SECRET_STEM_TOKEN/);
  assert.doesNotMatch(hint, /SECRET_EXPLANATION_TOKEN/);
  OPTION_TOKENS.forEach(token => assert.ok(!hint.includes(token), `hint leaked ${token}`));

  const direct = TutorAI.buildHint(baseQuestion, 'Mathematics');
  assert.match(direct, /Linear equations/);
  assert.ok(!direct.includes('SECRET_EXPLANATION_TOKEN'));
  assert.ok(!direct.includes('SECRET_STEM_TOKEN'));

  assert.match(TutorAI.buildHint(null, null), /Open a question first/);
});

test('tutor diagnostics use recorded attempts and can be omitted from prompts', () => {
  const { TutorAI } = makeTutorEnv();

  const entry = TutorAI.recordAttempt(wrappedQuestion, 'Mathematics');
  assert.ok(entry);
  assert.equal(entry.attempts, 1);
  assert.equal(entry.wrong, 1);

  const weak = TutorAI.getWeakTopics(5);
  assert.equal(weak.length, 1);
  assert.equal(weak[0].subject, 'Mathematics');
  assert.equal(weak[0].topic, 'Linear equations');
  assert.equal(weak[0].accuracy, 0);

  const prompt = TutorAI.buildSystemPrompt(wrappedQuestion, 'Mathematics', {
    userText: 'Give me a hint',
    includeDiagnostics: true
  });
  assert.match(prompt, /Student Weak-Topic Profile/);
  assert.match(prompt, /Mathematics \| Linear equations: 1 missed \/ 1 attempts \(0% accuracy\)/);

  const withoutDiagnostics = TutorAI.buildSystemPrompt(wrappedQuestion, 'Mathematics', {
    userText: 'Give me a hint',
    includeDiagnostics: false
  });
  assert.doesNotMatch(withoutDiagnostics, /Student Weak-Topic Profile/);

  const diagnostics = TutorAI.formatDiagnosticContext([
    { subject: 'Physics', topic: 'Kinematics', wrong: 2, attempts: 4, accuracy: 50 }
  ]);
  assert.match(diagnostics, /Physics \| Kinematics: 2 missed \/ 4 attempts \(50% accuracy\)/);

  TutorAI.clearAttemptHistory();
  assert.equal(TutorAI.getWeakTopics(5).length, 0);
  assert.doesNotMatch(
    TutorAI.buildSystemPrompt(wrappedQuestion, 'Mathematics', { userText: 'Hint', includeDiagnostics: true }),
    /Student Weak-Topic Profile/
  );
});

test('tutor request payload omits hidden answers and unlocks them for explicit requests', async () => {
  const env = makeTutorEnv();
  const calls = [];
  env.setFetch(async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return jsonResponse({ choices: [{ message: { content: 'Try isolating x.' } }] });
  });

  const endpoint = 'http://localhost:11434/v1/chat/completions';
  const reply = await env.sendMessage('Give me a hint', wrappedQuestion, 'Mathematics', {
    endpoint,
    model: 'local-test'
  });
  assert.equal(reply, 'Try isolating x.');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, endpoint);
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers.Authorization, undefined,
    'local endpoint without key must not send Authorization');
  const hiddenSystem = calls[0].body.messages.find(m => m.role === 'system').content;
  assert.match(hiddenSystem, /Answer key and explanation: withheld/);
  assert.doesNotMatch(hiddenSystem, /Official correct answer/);
  assert.doesNotMatch(hiddenSystem, /SECRET_EXPLANATION_TOKEN/);
  assert.ok(calls[0].body.messages.some(m => m.role === 'user' && m.content === 'Give me a hint'));

  await env.sendMessage('Do not tell me the answer, give me a hint', wrappedQuestion, 'Mathematics', {
    endpoint,
    model: 'local-test'
  });
  const refusedSystem = calls[1].body.messages.find(m => m.role === 'system').content;
  assert.match(refusedSystem, /Answer key and explanation: withheld/);
  assert.doesNotMatch(refusedSystem, /Official correct answer/);
  assert.doesNotMatch(refusedSystem, /SECRET_EXPLANATION_TOKEN/);

  await env.sendMessage('What is the answer?', wrappedQuestion, 'Mathematics', {
    endpoint,
    model: 'local-test'
  });
  const explicitSystem = calls[2].body.messages.find(m => m.role === 'system').content;
  assert.match(explicitSystem, DISCLOSED_ANSWER);
  assert.match(explicitSystem, DISCLOSED_EXPLANATION);
});

test('tutor provider handling, auth, errors, and streaming', async () => {
  const env = makeTutorEnv();

  // Remote OpenAI-compatible endpoints require a key before any network call.
  let fetchCount = 0;
  env.setFetch(async () => { fetchCount += 1; return jsonResponse({}); });
  await assert.rejects(
    env.sendMessage('Give me a hint', null, null, {
      endpoint: 'https://api.openai.com/v1/chat/completions'
    }),
    /Missing API key/
  );
  assert.equal(fetchCount, 0);

  // HTTP failures surface status and a bounded detail message.
  env.setFetch(async () => ({
    ok: false,
    status: 401,
    headers: { get: () => 'application/json' },
    text: async () => 'invalid api key'
  }));
  await assert.rejects(
    env.sendMessage('Give me a hint', null, null, {
      endpoint: 'http://localhost:11434/v1/chat/completions'
    }),
    /HTTP 401.*invalid api key/
  );

  // Anthropic request shape and key header.
  let anthropicCall = null;
  env.setFetch(async (url, init) => {
    anthropicCall = { url, init, body: JSON.parse(init.body) };
    return jsonResponse({ content: [{ type: 'text', text: 'Claude-style reply' }] });
  });
  const anthropicReply = await env.sendMessage('Give me a hint', wrappedQuestion, 'Mathematics', {
    endpoint: 'https://api.anthropic.com/v1/messages',
    key: 'test-anthropic-key',
    model: 'claude-test'
  });
  assert.equal(anthropicReply, 'Claude-style reply');
  assert.equal(anthropicCall.init.headers['x-api-key'], 'test-anthropic-key');
  assert.equal(anthropicCall.init.headers['anthropic-version'], '2023-06-01');
  assert.ok(anthropicCall.body.system);
  assert.doesNotMatch(anthropicCall.body.system, /SECRET_EXPLANATION_TOKEN/);
  assert.equal(anthropicCall.body.messages[anthropicCall.body.messages.length - 1].role, 'user');

  // OpenAI-compatible auth header and streaming SSE chunk handling.
  const encoder = new TextEncoder();
  const sseChunks = [
    'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"lo"}}]}\n\ndata: [DONE]\n\n'
  ];
  let openAiCall = null;
  env.setFetch(async (url, init) => {
    openAiCall = { url, init, body: JSON.parse(init.body) };
    return {
      ok: true,
      status: 200,
      headers: { get: () => 'text/event-stream' },
      body: {
        getReader() {
          return {
            async read() {
              if (!sseChunks.length) return { done: true };
              return { done: false, value: encoder.encode(sseChunks.shift()) };
            }
          };
        }
      }
    };
  });
  const seenChunks = [];
  const streamed = await env.sendMessage('Give me a hint', wrappedQuestion, 'Mathematics', {
    endpoint: 'https://api.openai.com/v1/chat/completions',
    key: 'test-openai-key',
    model: 'gpt-test',
    history: [
      { role: 'assistant', content: 'earlier reply' },
      { role: 'system', content: 'ignored role' }
    ],
    onChunk: (delta, full) => seenChunks.push([delta, full])
  });
  assert.equal(streamed, 'Hello');
  assert.deepEqual(seenChunks.map(x => x[0]), ['Hel', 'lo']);
  assert.equal(seenChunks[seenChunks.length - 1][1], 'Hello');
  assert.equal(openAiCall.init.headers.Authorization, 'Bearer test-openai-key');
  assert.equal(openAiCall.body.stream, true);
  assert.equal(openAiCall.body.model, 'gpt-test');
  const sentHistory = openAiCall.body.messages.slice(1);
  assert.deepEqual(sentHistory.map(m => m.role), ['assistant', 'user']);
  assert.equal(openAiCall.url, 'https://api.openai.com/v1/chat/completions');

  const { TutorAI } = env;
  assert.equal(TutorAI.detectProvider('https://api.anthropic.com/v1/messages'), 'anthropic');
  assert.equal(TutorAI.detectProvider('https://api.openai.com/v1/chat/completions'), 'openai');
  assert.equal(TutorAI.isLocalEndpoint('http://localhost:11434/v1/chat/completions'), true);
  assert.equal(TutorAI.isLocalEndpoint('https://api.openai.com/v1/chat/completions'), false);
});
