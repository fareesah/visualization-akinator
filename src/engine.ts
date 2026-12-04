import type { Answer, HistoryEntry, KnowledgeBase, Question, Technique } from "./types";

/** Chance an answer agrees with the true technique; the remainder allows for slips. */
export const MATCH = 0.92;
/** Stop and guess once one technique reaches this probability. */
export const CONFIDENT = 0.88;
/** Stop asking when the best remaining question gains less than this many bits. */
export const MIN_GAIN = 0.02;

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const entropy = (p: number[]) => -p.reduce((s, x) => (x > 0 ? s + x * Math.log2(x) : s), 0);

/** P(answer | technique). An unsure fact (null) is a coin flip, so it never helps or hurts. */
export function likelihood(t: Technique, questionId: string, ans: "yes" | "no"): number {
  const fact = t.a[questionId];
  if (fact === null) return 0.5;
  return (fact === 1) === (ans === "yes") ? MATCH : 1 - MATCH;
}

/** Bayesian update from a uniform prior. "Don't know" changes nothing; a rejected guess drops to zero. */
export function posterior(kb: KnowledgeBase, history: HistoryEntry[]): number[] {
  let p = kb.techniques.map(() => 1);
  for (const h of history) {
    if ("reject" in h) {
      p = p.map((x, i) => (kb.techniques[i].name === h.reject ? 0 : x));
    } else if (h.ans !== "unknown") {
      const ans: Answer = h.ans;
      p = p.map((x, i) => x * likelihood(kb.techniques[i], h.q, ans as "yes" | "no"));
    }
  }
  const total = sum(p);
  return total ? p.map((x) => x / total) : p;
}

/** The unasked question with the highest expected information gain, or null if none is worth asking. */
export function nextQuestion(kb: KnowledgeBase, p: number[], asked: Set<string>): Question | null {
  let best: { q: Question; gain: number } | null = null;
  for (const q of kb.questions) {
    if (asked.has(q.id)) continue;
    let expected = 0;
    for (const ans of ["yes", "no"] as const) {
      const post = p.map((x, i) => x * likelihood(kb.techniques[i], q.id, ans));
      const pAns = sum(post);
      expected += pAns * entropy(post.map((x) => x / pAns));
    }
    const gain = entropy(p) - expected;
    if (!best || gain > best.gain) best = { q, gain };
  }
  return best && best.gain > MIN_GAIN ? best.q : null;
}

/** Everything the UI needs for one screen. `question` is null when it is time to guess. */
export function evaluate(kb: KnowledgeBase, history: HistoryEntry[]) {
  const p = posterior(kb, history);
  const order = p.map((_, i) => i).sort((a, b) => p[b] - p[a]);
  const top = order[0];
  const asked = new Set(history.flatMap((h) => ("q" in h ? [h.q] : [])));
  const question = p[top] === 0 || p[top] >= CONFIDENT ? null : nextQuestion(kb, p, asked);
  return { p, order, top, asked, question };
}

/** Human-readable problems with the data; an empty array means the knowledge base is valid. */
export function validate(kb: KnowledgeBase): string[] {
  const problems: string[] = [];
  const ids = kb.questions.map((q) => q.id);
  const names = kb.techniques.map((t) => t.name);
  ids.forEach((id, i) => ids.indexOf(id) !== i && problems.push(`Duplicate question id “${id}”`));
  names.forEach((n, i) => names.indexOf(n) !== i && problems.push(`Duplicate technique “${n}”`));
  if (kb.techniques.length < 2) problems.push("At least two techniques are needed");
  for (const t of kb.techniques) {
    for (const id of ids) {
      const v = t.a[id];
      if (v === undefined) problems.push(`${t.name}: missing a value for “${id}”`);
      else if (v !== 0 && v !== 1 && v !== null) problems.push(`${t.name}: “${id}” must be 1, 0 or null`);
    }
    for (const id of Object.keys(t.a)) {
      if (!ids.includes(id)) problems.push(`${t.name}: “${id}” is not a known question`);
    }
  }
  return problems;
}
