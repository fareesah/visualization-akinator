import "./style.css";
import raw from "./data/techniques.json";
import { evaluate, posterior, validate } from "./engine";
import type { Answer, HistoryEntry, KnowledgeBase, Question } from "./types";

const kb = raw as unknown as KnowledgeBase;
const stage = document.getElementById("stage")!;
const guesses = document.getElementById("guesses")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let history: HistoryEntry[] = [];
let done = false;
let current: Question | null = null;
let revealed = -1; // history length for which the "Thinking…" pause has already played

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function render(): void {
  const { p, order, top, asked, question } = evaluate(kb, history);
  const t = kb.techniques[top];
  const n = asked.size;
  current = question;
  const nav = `<div class="nav"><button data-act="back" ${history.length ? "" : "disabled"}>Back</button><button data-act="restart">Restart</button></div>`;

  if (done) {
    stage.innerHTML = `<p class="muted">Got it in ${n} ${n === 1 ? "question" : "questions"}.</p>
      <h2>${esc(t.name)}</h2><p>${esc(t.desc)}</p>
      <div class="row"><button class="fill" data-act="restart">Play again</button></div>${nav}`;
  } else if (p[top] === 0) {
    stage.innerHTML = `<h2>I’m stumped.</h2>
      <p>I’ve ruled out every technique I know. Add this one to <code>src/data/techniques.json</code> to teach me.</p>
      <div class="row"><button class="fill" data-act="restart">Start over</button></div>${nav}`;
  } else if (question) {
    stage.innerHTML = `<p class="muted">Question ${n + 1}</p><h2>${esc(question.text)}</h2>
      <div class="row">
        <button class="fill big" data-a="yes">Yes</button>
        <button class="big" data-a="no">No</button>
        <button class="quiet" data-a="unknown">Don’t know</button>
      </div>${nav}`;
  } else if (revealed !== history.length && !reduced) {
    stage.innerHTML = `<h2 class="pulse">Thinking…</h2>`;
    const len = history.length;
    setTimeout(() => {
      if (history.length === len) {
        revealed = len;
        render();
      }
    }, 700);
  } else {
    const pct = Math.round(p[top] * 100);
    stage.innerHTML = `<p class="muted">${pct >= 60 ? "I think it’s" : "I’m not sure, but my best guess is"}</p>
      <h2>${esc(t.name)}</h2><p>${esc(t.desc)}</p>
      <p class="muted">Confidence: ${pct}%</p>
      <div class="row"><button class="fill big" data-act="right">Yes, that’s it</button><button class="big" data-act="wrong">Not quite</button></div>${nav}`;
  }

  guesses.innerHTML =
    p[top] === 0
      ? ""
      : `<h3>Current guesses</h3>` +
        order
          .slice(0, 5)
          .map((i) => {
            const pc = Math.round(p[i] * 100);
            return `<div class="bar"><span>${esc(kb.techniques[i].name)}</span><span>${pc}%</span><div class="track"><div class="fillbar" style="width:${pc}%"></div></div></div>`;
          })
          .join("");
}

function answer(ans: Answer): void {
  if (!current || done) return;
  history = [...history, { q: current.id, ans }];
  render();
}

function act(name: string): void {
  if (name === "back") {
    history = history.slice(0, -1);
    done = false;
  } else if (name === "restart") {
    history = [];
    done = false;
    revealed = -1;
  } else if (name === "right") {
    done = true;
  } else if (name === "wrong") {
    const p = posterior(kb, history);
    history = [...history, { reject: kb.techniques[p.indexOf(Math.max(...p))].name }];
  }
  render();
}

stage.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.a) answer(b.dataset.a as Answer);
  else if (b.dataset.act) act(b.dataset.act);
});

addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "y") answer("yes");
  else if (k === "n") answer("no");
  else if (k === "d") answer("unknown");
});

const problems = validate(kb);
if (problems.length) {
  stage.innerHTML = `<h2>The technique data has errors</h2><ul>${problems.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
} else {
  render();
}
