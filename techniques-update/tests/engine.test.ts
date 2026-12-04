import { describe, expect, it } from "vitest";
import raw from "../src/data/techniques.json";
import { evaluate, posterior, validate } from "../src/engine";
import type { Answer, HistoryEntry, KnowledgeBase, Question, Technique } from "../src/types";

const kb = raw as unknown as KnowledgeBase;

/** Answers exactly as the technique's own facts say; unsure facts become "unknown". */
const truthful = (t: Technique) => (q: Question): Answer => {
  const v = t.a[q.id];
  return v === null ? "unknown" : v === 1 ? "yes" : "no";
};

/** Plays a whole game, the way the UI does, and returns the final state. */
function play(answer: (q: Question) => Answer, history: HistoryEntry[] = []) {
  for (;;) {
    const e = evaluate(kb, history);
    if (!e.question) return { ...e, history };
    history = [...history, { q: e.question.id, ans: answer(e.question) }];
  }
}

describe("knowledge base", () => {
  it("has no validation problems", () => {
    expect(validate(kb)).toEqual([]);
  });

  it("reports duplicates, missing facts and unknown questions", () => {
    const bad: KnowledgeBase = {
      questions: [{ id: "x", text: "?" }],
      techniques: [
        { name: "A", desc: "", a: {} },
        { name: "A", desc: "", a: { x: 1, y: 0 } },
      ],
    };
    const report = validate(bad).join("\n");
    expect(report).toMatch(/Duplicate technique/);
    expect(report).toMatch(/missing a value/);
    expect(report).toMatch(/not a known question/);
  });
});

describe("engine", () => {
  it("opens with a question that genuinely splits the techniques", () => {
    const id = evaluate(kb, []).question!.id;
    const facts = kb.techniques.map((t) => t.a[id]);
    expect(facts.filter((f) => f === 1).length).toBeGreaterThanOrEqual(3);
    expect(facts.filter((f) => f === 0).length).toBeGreaterThanOrEqual(3);
  });

  it.each(kb.techniques.map((t) => [t.name, t] as const))("identifies %s from truthful answers", (name, t) => {
    const result = play(truthful(t));
    expect(kb.techniques[result.top].name).toBe(name);
    expect(result.p[result.top]).toBeGreaterThan(0.8); // confident, not just a lucky tie-break
  });

  it("never asks the same question twice", () => {
    const { history } = play(truthful(kb.techniques[0]));
    const ids = history.flatMap((h) => ("q" in h ? [h.q] : []));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("treats “Don’t know” as no information", () => {
    expect(posterior(kb, [{ q: "dead", ans: "unknown" }])).toEqual(posterior(kb, []));
  });

  it("keeps every technique possible after one wrong answer", () => {
    const p = posterior(kb, [{ q: "dead", ans: "no" }]); // wrong for the Golgi stain
    expect(p.every((x) => x > 0)).toBe(true);
  });

  it("can recover from one wrong answer", () => {
    const golgi = kb.techniques.find((t) => t.name === "Golgi stain")!;
    const result = play(truthful(golgi), [{ q: "dead", ans: "no" }]);
    expect(kb.techniques[result.top].name).toBe("Golgi stain");
  });

  it("drops a rejected guess to zero and keeps probabilities summing to 1", () => {
    const first = evaluate(kb, []);
    const p = posterior(kb, [{ reject: kb.techniques[first.top].name }]);
    expect(p[first.top]).toBe(0);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
});
