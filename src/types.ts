/** 1 = yes, 0 = no, null = depends or unsure (carries no information). */
export type Fact = 0 | 1 | null;

export interface Question {
  id: string;
  text: string;
}

export interface Technique {
  name: string;
  desc: string;
  /** One Fact for every question id. */
  a: Record<string, Fact>;
}

export interface KnowledgeBase {
  questions: Question[];
  techniques: Technique[];
}

export type Answer = "yes" | "no" | "unknown";

/** Either an answer to a question, or the player rejecting a guess. */
export type HistoryEntry = { q: string; ans: Answer } | { reject: string };
