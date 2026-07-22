const fs = require('fs');
const path = require('path');
const { pickWeightedDomain, DOMAIN_KEYS } = require('./domains');

let questions = [];
let byDomain = {};
let byId = {};

function loadQuestions() {
  const file = path.join(__dirname, '..', '..', 'data', 'questions.json');
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  questions = raw;
  byDomain = {};
  byId = {};
  for (const q of questions) {
    byId[q.id] = q;
    if (!byDomain[q.domain]) byDomain[q.domain] = [];
    byDomain[q.domain].push(q);
  }
  return questions.length;
}

function getById(id) {
  return byId[id] || null;
}

/** Simple seeded PRNG for deterministic duel shuffles */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Return a copy of the question with shuffled choices and updated answer letter.
 * If seedStr is provided, shuffle is deterministic (duel opponents see the same order).
 */
function prepareQuestion(q, seedStr = null) {
  if (!q || !Array.isArray(q.choices) || q.choices.length < 2) return q;

  const answerIdx = (q.answer || 'A').toUpperCase().charCodeAt(0) - 65;
  const correctText = q.choices[answerIdx];
  if (correctText === undefined) {
    return { ...q, choices: [...q.choices] };
  }

  const choices = [...q.choices];
  const rng = seedStr ? mulberry32(hashSeed(seedStr)) : Math.random;

  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }

  const newIdx = choices.indexOf(correctText);
  return {
    ...q,
    choices,
    answer: String.fromCharCode(65 + newIdx),
    correctText,
  };
}

function pickQuestion(domain, excludeIds = new Set()) {
  const poolDomain = domain && domain !== 'mixed' ? domain : pickWeightedDomain();
  let pool = (byDomain[poolDomain] || []).filter((q) => !excludeIds.has(q.id));

  if (pool.length === 0) {
    pool = questions.filter((q) => !excludeIds.has(q.id));
  }
  if (pool.length === 0) {
    pool = questions.slice();
  }
  if (pool.length === 0) return null;

  return pool[Math.floor(Math.random() * pool.length)];
}

function pickSessionQuestions(count, domain = 'mixed', shuffleSeedPrefix = null) {
  const selected = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const q = pickQuestion(domain, used);
    if (!q) break;
    used.add(q.id);
    const seed = shuffleSeedPrefix ? `${shuffleSeedPrefix}:${q.id}` : null;
    selected.push(prepareQuestion(q, seed));
  }
  return selected;
}

function getPreparedById(id, seedStr = null) {
  const q = getById(id);
  if (!q) return null;
  return prepareQuestion(q, seedStr);
}

function getBankStats() {
  const counts = {};
  for (const key of DOMAIN_KEYS) {
    counts[key] = (byDomain[key] || []).length;
  }
  return { total: questions.length, byDomain: counts };
}

function getAnswerLetterDistribution(list = questions) {
  const counts = { A: 0, B: 0, C: 0, D: 0 };
  for (const q of list) {
    const letter = (q.answer || '').toUpperCase();
    if (counts[letter] !== undefined) counts[letter] += 1;
  }
  return counts;
}

module.exports = {
  loadQuestions,
  getById,
  getPreparedById,
  prepareQuestion,
  pickQuestion,
  pickSessionQuestions,
  getBankStats,
  getAnswerLetterDistribution,
};
