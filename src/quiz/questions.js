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

function pickSessionQuestions(count, domain = 'mixed') {
  const selected = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const q = pickQuestion(domain, used);
    if (!q) break;
    used.add(q.id);
    selected.push(q);
  }
  return selected;
}

function getBankStats() {
  const counts = {};
  for (const key of DOMAIN_KEYS) {
    counts[key] = (byDomain[key] || []).length;
  }
  return { total: questions.length, byDomain: counts };
}

module.exports = {
  loadQuestions,
  getById,
  pickQuestion,
  pickSessionQuestions,
  getBankStats,
};
