import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Question } from "./types";

const QUESTIONS_PATH = path.join(process.cwd(), "data", "questions.json");

let cache: Question[] | null = null;

export function getAllQuestions(): Question[] {
  if (cache) return cache;
  const raw = fs.readFileSync(QUESTIONS_PATH, "utf-8");
  const parsed = JSON.parse(raw) as Question[];
  cache = parsed;
  return parsed;
}

export function getQuestionsByCategory(): Record<Question["category"], Question[]> {
  const all = getAllQuestions();
  return {
    LG: all.filter((q) => q.category === "LG"),
    LOTTE: all.filter((q) => q.category === "LOTTE"),
    KBO_GENERAL: all.filter((q) => q.category === "KBO_GENERAL"),
  };
}

export function getQuestionById(id: string): Question | undefined {
  return getAllQuestions().find((q) => q.id === id);
}

export function saveAllQuestions(questions: Question[]): void {
  fs.writeFileSync(QUESTIONS_PATH, JSON.stringify(questions, null, 2), "utf-8");
  cache = questions;
}
