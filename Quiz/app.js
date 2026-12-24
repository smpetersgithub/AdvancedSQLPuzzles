import {validateBank, selectQuestions, gradeQuestion, summarize, createSession, restoreSession, shuffle} from './quiz-core.mjs';

const app = document.querySelector('#app');
const STORAGE_KEY = 'advanced-sql-puzzles.quiz.v1';
const names = {'DW': 'Data warehousing', 'Key': 'Keys', 'RDBMS': 'Database fundamentals', 'NULL': 'NULL', 'ACID': 'Transactions & ACID'};
const displayCategory = category => names[category] || category;
let bank;
let questionMap;
let session = null;
let saved = null;
let reviewFilter = 'missed';
const el = (tag, className = '', text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
};
function inline(node, text) {
  // Only inline code is interpreted. All authored content stays text, never HTML.
  const pieces = String(text).split(/(`[^`]+`)/g);
  for (const piece of pieces) node.append(piece.startsWith('`') && piece.endsWith('`') ? el('code', '', piece.slice(1, -1)) : document.createTextNode(piece));
  return node;
}
function button(label, className, handler) {
  const node = el('button', `button ${className || ''}`, label);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}
function save() {
  saved = session;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(session)); } catch { /* Restricted storage must never prevent taking a quiz. */ }
}
function clearSaved() {
  saved = null;
  session = null;
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* Optional persistence. */ }
}
function focusScreen(selector = 'h1, h2') {
  window.scrollTo({top: 0, behavior: 'auto'});
  const target = app.querySelector(selector);
  if (target) { target.tabIndex = -1; target.focus({preventScroll: true}); }
}
function confirmAction(title, message, confirmText, cancelText = 'Keep working') {
  const dialog = document.querySelector('#confirm-dialog');
  if (dialog.open) return Promise.resolve(false);
  if (typeof dialog.showModal !== 'function') return Promise.resolve(window.confirm(message));
  document.querySelector('#dialog-title').textContent = title;
  document.querySelector('#dialog-message').textContent = message;
  const yes = document.querySelector('#dialog-confirm');
  const no = document.querySelector('#dialog-cancel');
  yes.textContent = confirmText;
  no.textContent = cancelText;
  dialog.returnValue = '';
  return new Promise(resolve => {
    yes.onclick = () => dialog.close('confirm');
    no.onclick = () => dialog.close('cancel');
    dialog.onclose = () => { dialog.onclose = null; resolve(dialog.returnValue === 'confirm'); };
    dialog.showModal();
    no.focus();
  });
}
function addContent(container, q) {
  for (const t of q.tables) {
    const scroll = el('div', 'table-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', t.caption || 'Question table');
    const table = el('table', 'data-table');
    table.append(el('caption', '', t.caption || 'Question data'));
    const head = el('thead');
    const row = el('tr');
    for (const title of t.columns) { const th = el('th', '', title); th.scope = 'col'; row.append(th); }
    head.append(row);
    const body = el('tbody');
    for (const values of t.rows) { const tr = el('tr'); values.forEach(value => tr.append(el('td', '', value === null ? 'NULL' : value))); body.append(tr); }
    table.append(head, body);
    scroll.append(table);
    container.append(scroll);
  }
  for (const context of q.contexts) {
    const box = el('div', 'context');
    const label = context.label || 'Question data';
    box.append(el('span', 'context-label', label));
    const pre = el('pre');
    pre.tabIndex = 0;
    pre.setAttribute('aria-label', label);
    pre.append(el('code', '', context.text));
    box.append(pre);
    container.append(box);
  }
}
function renderSetup(focus = false) {
  app.replaceChildren();
  const hero = el('section', 'hero');
  const copy = el('div', 'hero-copy');
  copy.append(el('div', 'eyebrow', 'The SQL knowledge check'));
  const heading = el('h1');
  heading.append('Think in sets.', el('br'), el('em', '', 'Test your SQL.'));
  copy.append(heading, el('p', '', 'From everyday queries to relational theory. Choose your topics, take a quiz, and understand the reasoning behind every answer.'));
  const stats = el('div', 'hero-stats');
  for (const [count, label] of [[bank.questions.length, 'questions'], [new Set(bank.questions.map(q => q.category)).size, 'topics']]) {
    const stat = el('span'); stat.append(el('strong', '', count), ` ${label}`); stats.append(stat);
  }
  stats.append(el('span', '', 'No account needed'));
  copy.append(stats);
  const art = el('div', 'hero-art');
  art.setAttribute('aria-hidden', 'true');
  const line = el('div'); line.append(el('strong', '', 'SELECT'), ' curiosity, practice');
  const line2 = el('div'); line2.append(el('strong', '', 'FROM'), ' your_next_challenge');
  const line3 = el('div'); line3.append(el('strong', '', 'WHERE'), ' learning = 1;');
  art.append(line, line2, line3);
  hero.append(copy, art);
  app.append(hero);

  if (saved) {
    const resume = el('aside', 'resume');
    const text = el('p');
    text.append(el('strong', '', saved.status === 'results' ? 'Your last quiz is saved.' : 'Pick up where you left off.'), saved.status === 'results' ? `${saved.ids.length} questions · ${saved.mode === 'practice' ? 'Practice' : 'Test'} mode` : `Question ${saved.index + 1} of ${saved.ids.length} · ${saved.mode === 'practice' ? 'Practice' : 'Test'} mode`);
    const actions = el('div', 'button-row');
    actions.append(button(saved.status === 'results' ? 'View results' : 'Resume quiz', '', () => { session = saved; session.status === 'results' ? renderResults() : renderQuiz(); }));
    actions.append(button('Discard saved quiz', 'secondary', async () => {
      if (await confirmAction('Discard saved quiz?', 'This removes the saved quiz and its answers from this browser.', 'Discard quiz', 'Keep saved quiz')) { clearSaved(); renderSetup(true); }
    }));
    resume.append(text, actions);
    app.append(resume);
  }

  const form = el('form', 'setup-grid');
  const categories = [...new Set(bank.questions.map(q => q.category))];
  const panel = el('section', 'panel');
  const title = el('div', 'section-title');
  const topicsHeading = el('h2', '', '01 / Choose your topics');
  topicsHeading.id = 'topics-title';
  panel.setAttribute('aria-labelledby', 'topics-title');
  const toggle = el('button', 'text-button', 'Clear all'); toggle.type = 'button';
  title.append(topicsHeading, toggle);
  const grid = el('div', 'category-grid');
  const checkboxes = [];
  for (const category of categories) {
    const label = el('label', 'category');
    const input = el('input'); input.type = 'checkbox'; input.checked = true; input.value = category;
    input.name = 'category';
    checkboxes.push(input);
    label.append(input, el('span', 'category-name', displayCategory(category)), el('span', 'category-count', bank.questions.filter(q => q.category === category).length));
    grid.append(label);
  }
  panel.append(title, grid, el('p', 'setup-note', 'Questions name the database dialect when its behavior matters. Many examples use SQL Server; some cover Oracle, MySQL, or relational theory.'));
  const settings = el('section', 'panel settings-panel');
  settings.append(el('h2', '', '02 / Make it yours'));
  const countField = el('div', 'field');
  const countLabel = el('label', 'field-label', 'Number of questions'); countLabel.htmlFor = 'question-count';
  const countSelect = el('select', 'select'); countSelect.id = 'question-count';
  for (const value of ['10', '20', '50', '100', 'all']) { const option = el('option', '', value === 'all' ? 'All available questions' : `${value} questions`); option.value = value; option.selected = value === '20'; countSelect.append(option); }
  countField.append(countLabel, countSelect);
  const modeField = el('fieldset', 'field choices');
  modeField.append(el('legend', 'field-label', 'How do you want to practice?'));
  const modeOptions = el('div', 'mode-options');
  for (const [value, name, description] of [['practice', 'Practice', 'Check each answer and learn as you go.'], ['exam', 'Test yourself', 'See answers and explanations at the end.']]) {
    const label = el('label', 'mode-choice');
    const input = el('input'); input.type = 'radio'; input.name = 'mode'; input.value = value; input.checked = value === 'practice';
    const text = el('span'); text.append(el('strong', '', name), el('small', '', description));
    label.append(input, text); modeOptions.append(label);
  }
  modeField.append(modeOptions);
  const start = button('Start quiz →', 'wide', () => {}); start.type = 'submit';
  const availability = el('p', 'availability'); availability.setAttribute('aria-live', 'polite');
  function updateAvailable() {
    const selected = checkboxes.filter(c => c.checked).map(c => c.value);
    const pool = bank.questions.filter(q => selected.includes(q.category));
    const size = countSelect.value === 'all' ? pool.length : Math.min(pool.length, Number(countSelect.value));
    availability.textContent = pool.length ? `${size} randomized questions from a pool of ${pool.length}.` : 'Choose at least one topic to start.';
    start.disabled = pool.length === 0;
    toggle.textContent = selected.length === categories.length ? 'Clear all' : 'Select all';
  }
  toggle.addEventListener('click', () => { const next = !checkboxes.every(c => c.checked); checkboxes.forEach(c => { c.checked = next; }); updateAvailable(); });
  checkboxes.forEach(c => c.addEventListener('change', updateAvailable)); countSelect.addEventListener('change', updateAvailable);
  settings.append(countField, modeField, start, availability);
  form.append(panel, settings);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const chosen = selectQuestions(bank.questions, checkboxes.filter(c => c.checked).map(c => c.value), countSelect.value);
    if (!chosen.length) return;
    if (saved?.status === 'active' && !await confirmAction('Start a new quiz?', 'Your new quiz will replace the unfinished quiz saved in this browser.', 'Start new quiz', 'Keep saved quiz')) return;
    session = createSession(bank, chosen, form.querySelector('input[name="mode"]:checked').value);
    save(); renderQuiz();
  });
  app.append(form);
  updateAvailable();
  if (focus) focusScreen();
}

function sessionQuestions() { return session.ids.map(id => questionMap.get(id)); }
function orderedChoices(q) { return session.choiceOrder[q.id].map(id => q.choices.find(c => c.id === id)); }
function answerLabel(q, id) { return String.fromCharCode(65 + session.choiceOrder[q.id].indexOf(id)); }
async function finishQuiz() {
  const unanswered = session.ids.filter(id => !session.answers[id]?.length).length;
  if (unanswered && !await confirmAction('Finish this quiz?', `${unanswered} ${unanswered === 1 ? 'question is' : 'questions are'} unanswered. Unanswered questions count as incorrect. You can review every explanation after finishing.`, 'Finish and see results')) return;
  session.status = 'results'; save(); reviewFilter = 'missed'; renderResults();
}
function goTo(index) {
  session.index = index; save(); renderQuiz();
}
function feedback(q, selected) {
  const correct = gradeQuestion(q, selected);
  const box = el('section', `feedback ${correct ? '' : 'wrong'}`);
  box.setAttribute('aria-label', 'Answer feedback');
  box.append(el('h3', '', correct ? 'Correct. Nicely reasoned.' : 'Not quite. Here’s why.'));
  const key = el('p', 'answer-key');
  inline(key, `Correct ${q.correctAnswers.length > 1 ? 'answers' : 'answer'}: ${q.correctAnswers.map(id => `${answerLabel(q, id)}. ${q.choices.find(c => c.id === id).text}`).join(' · ')}`);
  box.append(key, inline(el('p'), q.explanation));
  return box;
}
function renderQuiz() {
  app.replaceChildren();
  const q = questionMap.get(session.ids[session.index]);
  const selected = session.answers[q.id] || [];
  const checked = session.mode === 'practice' && session.checked.includes(q.id);
  const toolbar = el('div', 'quiz-toolbar');
  const left = el('div', 'toolbar-left'); left.append(el('h1', '', 'Your SQL quiz'), el('span', 'mode-tag', session.mode === 'practice' ? 'Practice' : 'Test yourself'));
  toolbar.append(left, button('Finish quiz', 'secondary', finishQuiz));
  const progressLine = el('div', 'progress-line');
  const progress = el('progress'); progress.max = session.ids.length; progress.value = session.index + 1; progress.setAttribute('aria-label', 'Question position');
  progressLine.append(el('span', '', `Question ${session.index + 1} of ${session.ids.length}`), progress);
  app.append(toolbar, progressLine);
  const panel = el('article', 'panel question-panel');
  const meta = el('div', 'question-meta'); meta.append(el('span', 'category-tag', displayCategory(q.category)), el('span', '', q.dialect));
  const heading = inline(el('h2', 'question-title'), q.prompt);
  panel.append(meta, heading);
  addContent(panel, q);
  const choices = el('fieldset', 'choices');
  choices.append(el('legend', '', q.correctAnswers.length > 1 ? 'Select all that apply. Full credit requires every correct choice and no others.' : 'Choose one answer.'));
  for (const c of orderedChoices(q)) {
    const isSelected = selected.includes(c.id);
    const isCorrect = q.correctAnswers.includes(c.id);
    const label = el('label', `choice ${checked && isCorrect ? 'correct' : checked && isSelected ? 'incorrect' : ''}`);
    const input = el('input'); input.type = q.correctAnswers.length > 1 ? 'checkbox' : 'radio'; input.name = 'answer'; input.value = c.id; input.checked = isSelected; input.disabled = checked;
    input.addEventListener('change', () => {
      session.answers[q.id] = [...choices.querySelectorAll('input:checked')].map(i => i.value);
      save();
      if (checkButton) checkButton.disabled = !session.answers[q.id].length;
      status.textContent = `${session.ids.filter(id => session.answers[id]?.length).length} of ${session.ids.length} answered`;
    });
    label.append(input, el('span', 'choice-letter', answerLabel(q, c.id)), inline(el('span', 'choice-text'), c.text));
    if (checked && (isCorrect || isSelected)) label.append(el('span', 'choice-mark', isCorrect ? '✓ Correct' : '✕ Your choice'));
    choices.append(label);
  }
  panel.append(choices);
  if (checked) panel.append(feedback(q, selected));
  const actions = el('div', 'question-actions');
  const back = button('← Back', 'secondary', () => goTo(session.index - 1)); back.disabled = session.index === 0;
  const right = el('div', 'button-row');
  let checkButton = null;
  const isLast = session.index === session.ids.length - 1;
  if (session.mode === 'practice' && !checked) {
    right.append(button(isLast ? 'Finish without checking' : 'Skip for now', 'ghost', () => isLast ? finishQuiz() : goTo(session.index + 1)));
    checkButton = button('Check answer', '', () => {
      if (!session.answers[q.id]?.length) return;
      session.checked.push(q.id); save(); renderQuiz();
      const target = app.querySelector('.feedback h3'); if (target) { target.tabIndex = -1; target.focus(); }
    });
    checkButton.disabled = selected.length === 0;
    right.append(checkButton);
  } else right.append(button(isLast ? 'See results →' : 'Next question →', '', () => isLast ? finishQuiz() : goTo(session.index + 1)));
  actions.append(back, right); panel.append(actions); app.append(panel);
  const nav = el('div', 'quiz-nav');
  const navLabel = el('label', 'sr-only', 'Jump to question'); navLabel.htmlFor = 'jump-question';
  const jump = el('select', 'select'); jump.id = 'jump-question';
  session.ids.forEach((id, index) => { const option = el('option', '', `Question ${index + 1}${session.answers[id]?.length ? ' · Answered' : ' · Unanswered'}`); option.value = index; option.selected = index === session.index; jump.append(option); });
  jump.addEventListener('change', () => goTo(Number(jump.value)));
  const navLeft = el('div'); navLeft.append(navLabel, jump);
  const status = el('span', 'session-status', `${session.ids.filter(id => session.answers[id]?.length).length} of ${session.ids.length} answered`);
  nav.append(navLeft, status); app.append(nav);
  focusScreen('.question-title');
}

function renderResults() {
  const questions = sessionQuestions();
  const summary = summarize(questions, session.answers);
  app.replaceChildren();
  const hero = el('section', 'score-hero');
  const number = el('div', 'score-number', `${summary.percent}%`);
  const description = el('div'); description.append(el('div', 'eyebrow', 'Quiz complete'), el('h1', '', summary.percent === 100 ? 'Every answer, understood.' : summary.percent >= 75 ? 'Keep building on it.' : 'Every question is a next step.'), el('p', '', `${summary.correct} correct out of ${summary.total} · ${summary.unanswered} unanswered. Each question is worth one point.`));
  hero.append(number, description); app.append(hero);
  const actions = el('div', 'button-row results-actions');
  const missed = summary.items.filter(i => !i.correct);
  if (missed.length) actions.append(button(`Retry missed (${missed.length})`, '', () => {
    session = createSession(bank, shuffle(missed.map(i => questionMap.get(i.id))), 'practice'); save(); renderQuiz();
  }));
  actions.append(button('Retake this quiz', missed.length ? 'secondary' : '', () => { session = createSession(bank, shuffle(questions), session.mode); save(); renderQuiz(); }));
  actions.append(button('Choose a new quiz', 'secondary', () => renderSetup(true)));
  app.append(actions);
  const grid = el('div', 'results-grid');
  const review = el('section', 'panel review-panel');
  review.append(el('h2', '', 'Review & understand'), el('p', 'review-summary', 'Revisit the reasoning. Open a question to see its data, your choices, and the explanation.'));
  const controls = el('div', 'review-controls');
  const list = el('div');
  for (const [value, title] of [['missed', `Missed (${missed.length})`], ['all', `All questions (${summary.total})`]]) {
    const label = el('label'); const input = el('input'); input.type = 'radio'; input.name = 'review-filter'; input.value = value; input.checked = reviewFilter === value;
    input.addEventListener('change', () => { reviewFilter = value; renderReviewList(); }); label.append(input, ` ${title}`); controls.append(label);
  }
  function renderReviewList() {
    list.replaceChildren();
    const items = reviewFilter === 'all' ? summary.items : missed;
    if (!items.length) list.append(el('p', 'empty', 'No missed questions. Switch to “All questions” to revisit the explanations.'));
    for (const item of items) {
      const q = questionMap.get(item.id);
      const details = el('details', 'review-item');
      const heading = el('summary'); heading.append(el('span', `review-status ${item.correct ? 'right' : ''}`, item.correct ? 'Correct' : item.unanswered ? 'Skipped' : 'Missed'), inline(el('span'), q.prompt));
      details.append(heading);
      details.addEventListener('toggle', () => {
        if (!details.open || details.querySelector('.review-body')) return;
        const body = el('div', 'review-body');
        body.append(el('p', 'question-meta', `${displayCategory(q.category)} · ${q.dialect} · Question ${q.legacyId}`));
        addContent(body, q);
        const answer = inline(el('p', 'review-answer'), `Your ${item.selected.length > 1 ? 'answers' : 'answer'}: ${item.selected.length ? item.selected.map(id => `${answerLabel(q, id)}. ${q.choices.find(c => c.id === id).text}`).join(' · ') : 'Not answered'}`);
        const key = inline(el('p', 'review-answer'), `Correct ${q.correctAnswers.length > 1 ? 'answers' : 'answer'}: ${q.correctAnswers.map(id => `${answerLabel(q, id)}. ${q.choices.find(c => c.id === id).text}`).join(' · ')}`);
        body.append(answer, key, inline(el('p'), q.explanation)); details.append(body);
      });
      list.append(details);
    }
  }
  review.append(controls, list); renderReviewList();
  const breakdown = el('aside', 'panel breakdown'); breakdown.append(el('h2', '', 'Your topics'));
  const breakdownList = el('div', 'breakdown-list');
  for (const [category, item] of Object.entries(summary.categories)) {
    const row = el('div', 'topic-score'); const title = el('div', 'topic-score-head'); title.append(el('span', '', displayCategory(category)), el('span', '', `${item.correct} / ${item.total}`));
    const progress = el('progress'); progress.max = item.total; progress.value = item.correct; progress.setAttribute('aria-label', `${displayCategory(category)}: ${item.correct} correct of ${item.total}`); row.append(title, progress); breakdownList.append(row);
  }
  breakdown.append(breakdownList); grid.append(review, breakdown); app.append(grid); focusScreen();
}

if (new URLSearchParams(location.search).get('embed') === '1') document.body.classList.add('embedded');
try {
  const response = await fetch('./data/questions.json', {cache: 'no-cache'});
  if (!response.ok) throw new Error('The question bank could not be loaded.');
  bank = validateBank(await response.json());
  questionMap = new Map(bank.questions.map(q => [q.id, q]));
  try { saved = restoreSession(localStorage.getItem(STORAGE_KEY), bank); } catch { saved = null; }
  renderSetup();
} catch (error) {
  app.replaceChildren(el('h1', '', 'The quiz couldn’t load.'), el('p', 'notice', 'Please reload the page and try again. If the problem continues, the question files may still be publishing.'));
  app.append(button('Reload quiz', '', () => location.reload()));
  console.error('Quiz initialization failed:', error);
}
