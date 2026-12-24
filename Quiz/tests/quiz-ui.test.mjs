// In-memory DOM smoke tests: no browser, network, or third-party packages.
// These exercise the actual app module and event handlers, not its visual layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as core from '../quiz/quiz-core.mjs';
const bank = JSON.parse(await readFile(new URL('../quiz/data/questions.json', import.meta.url), 'utf8'));
const source = (await readFile(new URL('../quiz/app.js', import.meta.url), 'utf8')).split('\n').slice(1).join('\n');

class Element {
  constructor(tag = 'div', text = '') { this.tagName = tag; this.children = []; this.attributes = {}; this.events = {}; this._text = text; this.className = ''; this.checked = false; this.value = ''; this.selected = false; }
  append(...items) { for (const value of items) { const item = typeof value === 'object' ? value : new Element('#text', String(value)); item.parent = this; this.children.push(item); } }
  replaceChildren(...items) { this.children = []; this._text = ''; this.append(...items); }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
  async dispatch(type) { const event = {preventDefault() {}}; for (const fn of this.events[type] || []) await fn(event); }
  focus() {}
  get classList() { return {add: name => { this.className += ` ${name}`; }}; }
  matches(selector) {
    if (selector.startsWith('#')) return this.id === selector.slice(1);
    if (selector.startsWith('.')) return this.className.split(/\s+/).includes(selector.slice(1));
    const [plain, pseudo] = selector.split(':');
    const parts = plain.match(/^(\w+)(?:\[name="([^"]+)"\])?$/);
    return !!parts && this.tagName === parts[1] && (!parts[2] || this.name === parts[2]) && (!pseudo || pseudo === 'checked' && this.checked);
  }
  all() { return this.children.flatMap(c => [c, ...c.all()]); }
  querySelectorAll(selector) {
    if (selector.includes(',')) return this.all().filter(n => selector.split(',').some(s => n.matches(s.trim())));
    if (selector.includes(' ')) { const [ancestor, child] = selector.split(' '); return this.all().filter(n => n.matches(child) && (() => { let p = n.parent; while (p) { if (p.matches(ancestor)) return true; p = p.parent; } return false; })()); }
    return this.all().filter(n => n.matches(selector));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}
async function mount({blockedStorage = false, seed = null, failFetch = false} = {}) {
  const body = new Element('body');
  const app = new Element('div'); app.id = 'app'; body.append(app);
  const data = new Map(seed ? [['advanced-sql-puzzles.quiz.v1', JSON.stringify(seed)]] : []);
  const storage = {setItem(k, v) { if (blockedStorage) throw new Error('Storage blocked'); data.set(k, v); }, getItem(k) { if (blockedStorage) throw new Error('Storage blocked'); return data.get(k) || null; }, removeItem(k) { data.delete(k); }};
  const dialog = new Element('dialog'); dialog.id = 'confirm-dialog'; body.append(dialog); // showModal absent intentionally exercises confirm fallback.
  const document = {body, createElement: tag => new Element(tag), createTextNode: text => new Element('#text', text), querySelector: selector => body.querySelector(selector)};
  const window = {scrollTo() {}, confirm() { return true; }};
  const fetch = async () => ({ok: !failFetch, json: async () => structuredClone(bank)});
  const names = Object.keys(core);
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  await new AsyncFunction('document', 'window', 'localStorage', 'fetch', 'location', 'URLSearchParams', ...names, source)(document, window, storage, fetch, {search: '', reload() {}}, URLSearchParams, ...names.map(name => core[name]));
  return {app, data, state: () => JSON.parse(data.get('advanced-sql-puzzles.quiz.v1')), button: text => app.querySelectorAll('button').find(n => n.textContent === text)};
}
async function startAcid(ui, mode = 'practice') {
  for (const c of ui.app.querySelectorAll('input[name="category"]')) c.checked = c.value === 'ACID';
  for (const c of ui.app.querySelectorAll('input[name="mode"]')) c.checked = c.value === mode;
  ui.app.querySelector('#question-count').value = '10';
  await ui.app.querySelector('form').dispatch('submit');
}
test('practice flow renders, checks an answer, restores progress, finishes, and retries missed questions', async () => {
  const ui = await mount();
  assert.match(ui.app.textContent, /Think in sets/);
  await startAcid(ui);
  let state = ui.state();
  assert.equal(state.ids.length, 10);
  assert.ok(ui.button('Check answer').disabled);
  const question = bank.questions.find(q => q.id === state.ids[0]);
  for (const input of ui.app.querySelectorAll('input[name="answer"]')) input.checked = question.correctAnswers.includes(input.value);
  await ui.app.querySelector('input[name="answer"]').dispatch('change');
  assert.equal(ui.button('Check answer').disabled, false);
  await ui.button('Check answer').dispatch('click');
  assert.match(ui.app.textContent, /Correct. Nicely reasoned/);
  assert.ok(ui.app.querySelectorAll('input[name="answer"]').every(n => n.disabled));
  const resumed = await mount({seed: ui.state()});
  await resumed.button('Resume quiz').dispatch('click');
  assert.match(resumed.app.textContent, /Correct. Nicely reasoned/);
  await resumed.button('Finish quiz').dispatch('click');
  assert.match(resumed.app.textContent, /1 correct out of 10/);
  assert.match(resumed.app.textContent, /9 unanswered/);
  await resumed.button('Retry missed (9)').dispatch('click');
  state = resumed.state();
  assert.equal(state.ids.length, 9);
  assert.equal(state.ids.includes(question.id), false);
  assert.deepEqual(state.answers, {});
});
test('exam mode withholds feedback and results can expand explanations', async () => {
  const ui = await mount();
  await startAcid(ui, 'exam');
  assert.equal(ui.button('Check answer'), undefined);
  assert.equal(ui.app.querySelector('.feedback'), null);
  const input = ui.app.querySelector('input[name="answer"]'); input.checked = true;
  await input.dispatch('change');
  await ui.button('Finish quiz').dispatch('click');
  assert.equal(ui.state().status, 'results');
  const details = ui.app.querySelector('details');
  details.open = true; await details.dispatch('toggle');
  assert.match(details.textContent, /Correct answer/);
  assert.ok(details.querySelector('.review-body'));
});
test('blocked local storage does not prevent taking and scoring a quiz', async () => {
  const ui = await mount({blockedStorage: true});
  await startAcid(ui);
  assert.ok(ui.app.querySelector('.question-title'));
  await ui.button('Finish quiz').dispatch('click');
  assert.match(ui.app.textContent, /0 correct out of 10/);
});
test('a failed question request shows a recoverable error instead of an empty quiz', async () => {
  const ui = await mount({failFetch: true});
  assert.match(ui.app.textContent, /quiz couldn’t load/);
  assert.ok(ui.button('Reload quiz'));
});
