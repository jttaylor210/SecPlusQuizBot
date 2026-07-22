#!/usr/bin/env node
/**
 * Report question coverage against data/objectives.json
 * Writes docs/OBJECTIVE_COVERAGE.md and prints a summary.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const objectivesDoc = JSON.parse(
  fs.readFileSync(path.join(root, 'data', 'objectives.json'), 'utf8')
);
const questions = JSON.parse(
  fs.readFileSync(path.join(root, 'data', 'questions.json'), 'utf8')
);

const counts = {};
for (const q of questions) {
  const id = q.objectiveId;
  if (!id) continue;
  counts[id] = (counts[id] || 0) + 1;
}

const lines = [];
lines.push('# SY0-701 objective coverage');
lines.push('');
lines.push(`Exam: **${objectivesDoc.exam}** (objectives v${objectivesDoc.version})`);
lines.push('');
lines.push(objectivesDoc.disclaimer);
lines.push('');
lines.push(`Source: [Official CompTIA objectives PDF](${objectivesDoc.sourceUrl})`);
lines.push('');
lines.push(`Generated: ${new Date().toISOString().slice(0, 10)}`);
lines.push(`Questions in bank: **${questions.length}**`);
lines.push('');

const uncovered = [];
let covered = 0;
let totalObj = 0;

for (const domain of objectivesDoc.domains) {
  lines.push(`## ${domain.id} ${domain.name} (${domain.weightPercent}%)`);
  lines.push('');
  lines.push('| ID | Title | Questions |');
  lines.push('|----|-------|----------:|');
  for (const obj of domain.objectives) {
    totalObj += 1;
    const n = counts[obj.id] || 0;
    if (n > 0) covered += 1;
    else uncovered.push(obj.id);
    lines.push(`| ${obj.id} | ${obj.title} | ${n} |`);
  }
  lines.push('');
}

lines.push('## Summary');
lines.push('');
lines.push(`- Objectives with ≥1 question: **${covered}/${totalObj}**`);
lines.push(
  `- Uncovered: ${uncovered.length ? uncovered.map((id) => `\`${id}\``).join(', ') : '_none_'}`
);
lines.push('');
lines.push('## How mentors use this');
lines.push('');
lines.push('1. Pick an uncovered or thinly covered objective ID.');
lines.push('2. Skim topic hints in `data/objectives.json`.');
lines.push('3. Add a scenario question to `data/questions.json` with matching `objectiveId`.');
lines.push('4. Run `npm run coverage` and `npm run check-bank`.');
lines.push('');

const outPath = path.join(root, 'docs', 'OBJECTIVE_COVERAGE.md');
fs.writeFileSync(outPath, lines.join('\n'));

console.log(`Coverage: ${covered}/${totalObj} objectives have questions`);
if (uncovered.length) {
  console.log('Uncovered:', uncovered.join(', '));
} else {
  console.log('All numbered objectives have at least one question.');
}
console.log(`Wrote ${outPath}`);
