export function validateBank(bank) {
  if (!bank || bank.schemaVersion !== 1 || typeof bank.revision !== 'string' || !Array.isArray(bank.questions) || !bank.questions.length) throw new Error('Invalid question bank.');
  const seen = new Set();
  for (const q of bank.questions) {
    if (!q || typeof q.id !== 'string' || seen.has(q.id) || !q.category || !q.prompt || !q.explanation || !Array.isArray(q.choices) || q.choices.length < 2 || !Array.isArray(q.correctAnswers) || !q.correctAnswers.length) throw new Error('Invalid or duplicate question.');
    seen.add(q.id);
    const ids = new Set(q.choices.map(c => c.id));
    if (ids.size !== q.choices.length || q.choices.some(c => typeof c.text !== 'string' || !c.text.trim()) || new Set(q.correctAnswers).size !== q.correctAnswers.length || q.correctAnswers.some(id => !ids.has(id))) throw new Error(`Invalid answers for ${q.id}.`);
    if (!Array.isArray(q.contexts) || q.contexts.some(c => typeof c.text !== 'string') || !Array.isArray(q.tables) || q.tables.some(t => !Array.isArray(t.columns) || !Array.isArray(t.rows) || t.rows.some(r => !Array.isArray(r) || r.length !== t.columns.length))) throw new Error(`Invalid context for ${q.id}.`);
  }
  return bank;
}

export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function selectQuestions(questions, categories, limit, random = Math.random) {
  const selected = new Set(categories);
  const pool = questions.filter(q => selected.has(q.category));
  const count = limit === 'all' ? pool.length : Math.max(0, Math.min(pool.length, Math.floor(Number(limit) || 0)));
  return shuffle(pool, random).slice(0, count);
}

export function gradeQuestion(question, selected = []) {
  if (!Array.isArray(selected) || new Set(selected).size !== selected.length) return false;
  const expected = new Set(question.correctAnswers);
  return selected.length === expected.size && selected.every(id => expected.has(id));
}

export function summarize(questions, answers) {
  const categories = {};
  const items = questions.map(q => {
    const selected = answers[q.id] || [];
    const correct = gradeQuestion(q, selected);
    const entry = categories[q.category] ||= {total: 0, correct: 0};
    entry.total++;
    if (correct) entry.correct++;
    return {id: q.id, selected, correct, unanswered: selected.length === 0};
  });
  const correct = items.filter(i => i.correct).length;
  return {items, total: items.length, correct, percent: items.length ? Math.round(correct / items.length * 100) : 0, unanswered: items.filter(i => i.unanswered).length, categories};
}

export function createSession(bank, questions, mode, now = Date.now()) {
  return {version: 1, bankRevision: bank.revision, ids: questions.map(q => q.id), choiceOrder: Object.fromEntries(questions.map(q => [q.id, shuffle(q.choices.map(c => c.id))])), mode, index: 0, answers: {}, checked: [], status: 'active', startedAt: now};
}

export function restoreSession(raw, bank) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!value || value.version !== 1 || value.bankRevision !== bank.revision || !['practice', 'exam'].includes(value.mode) || !['active', 'results'].includes(value.status) || !Array.isArray(value.ids) || !value.ids.length || value.ids.length > bank.questions.length || new Set(value.ids).size !== value.ids.length || !Number.isInteger(value.index) || value.index < 0 || value.index >= value.ids.length || !Number.isFinite(value.startedAt)) return null;
    const bankMap = new Map(bank.questions.map(q => [q.id, q]));
    if (value.ids.some(id => !bankMap.has(id)) || !value.answers || typeof value.answers !== 'object' || Array.isArray(value.answers) || !Array.isArray(value.checked) || new Set(value.checked).size !== value.checked.length || value.checked.some(id => !value.ids.includes(id))) return null;
    if (!value.choiceOrder || typeof value.choiceOrder !== 'object') return null;
    const choiceOrder = {};
    for (const id of value.ids) {
      const order = value.choiceOrder[id];
      const q = bankMap.get(id);
      if (!Array.isArray(order) || order.length !== q.choices.length || new Set(order).size !== order.length || order.some(c => !q.choices.some(choice => choice.id === c))) return null;
      choiceOrder[id] = [...order];
    }
    const answers = {};
    for (const [id, selected] of Object.entries(value.answers)) {
      if (!value.ids.includes(id) || !Array.isArray(selected) || new Set(selected).size !== selected.length || selected.some(choice => !bankMap.get(id).choices.some(c => c.id === choice))) return null;
      answers[id] = [...selected];
    }
    // Reconstruct only supported fields; never trust saved scores or HTML.
    return {version: 1, bankRevision: bank.revision, ids: [...value.ids], choiceOrder, mode: value.mode, status: value.status, index: value.index, startedAt: value.startedAt, answers, checked: value.mode === 'practice' ? [...value.checked] : []};
  } catch { return null; }
}
