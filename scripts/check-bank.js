#!/usr/bin/env node
/**
 * Authoring QA for the Sec+ question bank.
 * Fails if raw answer letters are heavily skewed (>40% any letter),
 * if runtime shuffle cannot redistribute letters,
 * if the right answer is too often the longest choice (guessable without studying),
 * if a question has repeated choices or too much text for Discord,
 * or if any question objectiveId is missing from objectives.json.
 */
const fs = require('fs');
const path = require('path');
const {
  loadQuestions,
  getAnswerLetterDistribution,
  prepareQuestion,
  getBankStats,
} = require('../src/quiz/questions');

const MAX_RAW_SHARE = 0.4;
const MAX_LONGEST_SHARE = 0.35;
const MAX_CHOICES_LENGTH = 1024; // Discord's limit for one embed field
const SHUFFLE_TRIALS = 500;

function loadObjectiveIds() {
  const doc = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'data', 'objectives.json'), 'utf8')
  );
  const ids = new Set();
  for (const d of doc.domains) {
    for (const o of d.objectives) ids.add(o.id);
  }
  return ids;
}

function main() {
  const n = loadQuestions();
  const stats = getBankStats();
  const dist = getAnswerLetterDistribution();
  const objectiveIds = loadObjectiveIds();
  const bank = require('../data/questions.json');

  console.log(`Bank: ${n} questions`, stats.byDomain);
  console.log('Raw answer letters:', dist);
  console.log(`Objectives defined: ${objectiveIds.size}`);

  let failed = false;
  for (const [letter, count] of Object.entries(dist)) {
    const share = n ? count / n : 0;
    if (share > MAX_RAW_SHARE) {
      console.error(
        `FAIL: raw answer ${letter} is ${(share * 100).toFixed(1)}% (limit ${MAX_RAW_SHARE * 100}%). Rebalance questions.json.`
      );
      failed = true;
    }
  }

  for (const q of bank) {
    if (!q.objectiveId) {
      console.error(`FAIL: ${q.id} missing objectiveId`);
      failed = true;
      continue;
    }
    if (!objectiveIds.has(q.objectiveId)) {
      console.error(`FAIL: ${q.id} has unknown objectiveId ${q.objectiveId}`);
      failed = true;
    }
  }

  let longestIsRight = 0;
  for (const q of bank) {
    const lengths = q.choices.map((c) => c.length);
    const right = lengths[q.answer.toUpperCase().charCodeAt(0) - 65];
    if (lengths.filter((len) => len >= right).length === 1) longestIsRight += 1;

    if (new Set(q.choices).size !== 4) {
      console.error(`FAIL: ${q.id} needs four different choices`);
      failed = true;
    }
    const field = q.choices.map((c) => `**A.** ${c}`).join('\n');
    if (field.length > MAX_CHOICES_LENGTH) {
      console.error(`FAIL: ${q.id} choices are ${field.length} characters (limit ${MAX_CHOICES_LENGTH})`);
      failed = true;
    }
  }
  const longestShare = n ? longestIsRight / n : 0;
  console.log(`Right answer is the longest choice: ${(longestShare * 100).toFixed(1)}%`);
  if (longestShare > MAX_LONGEST_SHARE) {
    console.error(
      `FAIL: the right answer is the longest choice too often (limit ${MAX_LONGEST_SHARE * 100}%). Make the wrong choices as full as the right one.`
    );
    failed = true;
  }

  const sampleId = bank[0].id;
  const raw = bank[0];
  const shuffleCounts = { A: 0, B: 0, C: 0, D: 0 };
  for (let i = 0; i < SHUFFLE_TRIALS; i++) {
    const prep = prepareQuestion(raw);
    shuffleCounts[prep.answer] += 1;
  }
  console.log(`Shuffle distribution over ${SHUFFLE_TRIALS} trials (sample ${sampleId}):`, shuffleCounts);
  const nonzero = Object.values(shuffleCounts).filter((c) => c > 0).length;
  if (nonzero < 3) {
    console.error('FAIL: prepareQuestion shuffle does not vary answer letter enough.');
    failed = true;
  }

  const served = { A: 0, B: 0, C: 0, D: 0 };
  for (const q of bank) {
    const prep = prepareQuestion(q);
    served[prep.answer] += 1;
  }
  console.log('One-pass served letters (runtime shuffle once each):', served);

  if (failed) process.exit(1);
  console.log('check-bank OK');
}

main();
