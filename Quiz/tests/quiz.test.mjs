import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateBank, selectQuestions, gradeQuestion, summarize, createSession, restoreSession, shuffle} from '../quiz/quiz-core.mjs';
const bank = JSON.parse(await readFile(new URL('../quiz/data/questions.json', import.meta.url), 'utf8'));

test('the shipped bank validates and has one question for every reviewed ID', () => {
  assert.equal(validateBank(bank), bank);
  assert.ok(bank.questions.length >= 212);
  assert.deepEqual(bank.questions.filter(q => q.legacyId >= 13 && q.legacyId <= 224).map(q => q.legacyId).sort((a,b) => a-b), Array.from({length: 212}, (_, i) => i + 13));
});
test('category selection never leaks other topics and caps the length at the pool size', () => {
  const selected = selectQuestions(bank.questions, ['ACID'], 1000, () => .5);
  assert.equal(selected.length, bank.questions.filter(q => q.category === 'ACID').length);
  assert.ok(selected.every(q => q.category === 'ACID'));
  assert.equal(new Set(selected.map(q => q.id)).size, selected.length);
  assert.deepEqual(selectQuestions(bank.questions, [], 'all'), []);
});
test('select all uses the full bank without mutating source order', () => {
  const order = bank.questions.map(q => q.id);
  const selected = selectQuestions(bank.questions, [...new Set(bank.questions.map(q => q.category))], 'all', () => .5);
  assert.equal(selected.length, bank.questions.length);
  assert.deepEqual(bank.questions.map(q => q.id), order);
  assert.deepEqual(shuffle([1, 2, 3], () => 0), [2, 3, 1]);
});
test('multi-answer grading requires exact sets and rejects extras, duplicates, and omissions', () => {
  const q = bank.questions.find(q => q.legacyId === 74);
  assert.equal(gradeQuestion(q, ['D', 'B', 'C', 'A']), true);
  assert.equal(gradeQuestion(q, ['A', 'B', 'D']), false);
  assert.equal(gradeQuestion(q, ['A', 'B', 'C', 'D', 'E']), false);
  assert.equal(gradeQuestion(q, ['A', 'A', 'C', 'D']), false);
  assert.equal(gradeQuestion(q), false);
});
test('results account for incorrect and skipped questions and correct topic denominators', () => {
  const qs = [bank.questions[0], bank.questions[1], bank.questions.find(q => q.legacyId === 74)];
  const result = summarize(qs, {[qs[0].id]: qs[0].correctAnswers, [qs[1].id]: ['A']});
  assert.equal(result.correct, 1);
  assert.equal(result.unanswered, 1);
  assert.equal(result.percent, 33);
  assert.deepEqual(result.categories.ACID, {total: 2, correct: 1});
  assert.deepEqual(result.categories.Key, {total: 1, correct: 0});
});
test('perfect and empty scores do not drift or divide by zero', () => {
  const answers = Object.fromEntries(bank.questions.map(q => [q.id, q.correctAnswers]));
  assert.equal(summarize(bank.questions, answers).percent, 100);
  assert.equal(summarize([], {}).percent, 0);
});
test('saved state roundtrips with scores recomputed from the bank', () => {
  const value = createSession(bank, bank.questions.slice(0, 3), 'practice', 123);
  value.answers[value.ids[0]] = bank.questions[0].correctAnswers;
  value.checked.push(value.ids[0]);
  value.index = 1;
  value.forgedScore = 100;
  const restored = restoreSession(JSON.stringify(value), bank);
  assert.equal(restored.index, 1);
  assert.deepEqual(restored.answers, value.answers);
  assert.deepEqual(restored.choiceOrder, value.choiceOrder);
  assert.equal(restored.forgedScore, undefined);
});
test('answer order contains every choice once, persists, and cannot be tampered with', () => {
  const s = createSession(bank, bank.questions.slice(0, 3), 'practice');
  for (const q of bank.questions.slice(0, 3)) assert.deepEqual([...s.choiceOrder[q.id]].sort(), q.choices.map(c => c.id).sort());
  const altered = structuredClone(s);
  altered.choiceOrder[s.ids[0]] = ['A', 'A', 'C', 'D'];
  assert.equal(restoreSession(altered, bank), null);
  const missing = structuredClone(s); delete missing.choiceOrder;
  assert.equal(restoreSession(missing, bank), null);
});
test('stale, corrupt, or tampered saved states are rejected', () => {
  const s = createSession(bank, bank.questions.slice(0, 3), 'practice');
  assert.equal(restoreSession('not json', bank), null);
  assert.equal(restoreSession({...s, bankRevision: 'old'}, bank), null);
  assert.equal(restoreSession({...s, ids: ['unknown']}, bank), null);
  assert.equal(restoreSession({...s, ids: [s.ids[0], s.ids[0]]}, bank), null);
  assert.equal(restoreSession({...s, index: 99}, bank), null);
  assert.equal(restoreSession({...s, answers: {[s.ids[0]]: ['unknown']}}, bank), null);
  assert.equal(restoreSession({...s, answers: {[s.ids[0]]: ['A', 'A']}}, bank), null);
});
test('exam restore cannot reveal practice feedback', () => {
  const s = createSession(bank, bank.questions.slice(0, 2), 'exam');
  s.checked = [s.ids[0]];
  assert.deepEqual(restoreSession(s, bank).checked, []);
});
test('runtime bank validation rejects duplicate IDs and broken answer references', () => {
  const duplicate = structuredClone(bank);
  duplicate.questions[1].id = duplicate.questions[0].id;
  assert.throws(() => validateBank(duplicate));
  const invalid = structuredClone(bank);
  invalid.questions[0].correctAnswers = ['Z'];
  assert.throws(() => validateBank(invalid));
});
