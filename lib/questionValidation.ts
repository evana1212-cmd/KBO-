import "server-only";
import type { Category, Question } from "./types";

const CATEGORIES: Category[] = ["LG", "LOTTE", "KBO_GENERAL"];
const DIFFICULTIES = ["EASY", "NORMAL", "HARD"] as const;

export type ValidationResult =
  | { ok: true; value: Question }
  | { ok: false; error: string };

export function validateQuestionInput(input: unknown): ValidationResult {
  if (typeof input !== "object" || input === null) {
    return { ok: false, error: "잘못된 데이터입니다." };
  }
  const r = input as Record<string, unknown>;

  const id = typeof r.id === "string" ? r.id.trim() : "";
  if (!id) return { ok: false, error: "문제 ID를 입력해 주세요." };

  const category = typeof r.category === "string" ? r.category : "";
  if (!CATEGORIES.includes(category as Category)) {
    return { ok: false, error: "카테고리를 선택해 주세요." };
  }

  const question = typeof r.question === "string" ? r.question.trim() : "";
  if (!question) return { ok: false, error: "문제 본문을 입력해 주세요." };

  const choices = Array.isArray(r.choices)
    ? r.choices.map((c) => (typeof c === "string" ? c.trim() : ""))
    : [];
  if (choices.length !== 4 || choices.some((c) => c.length === 0)) {
    return { ok: false, error: "보기 4개를 모두 입력해 주세요." };
  }

  const answerIndex = typeof r.answerIndex === "number" ? r.answerIndex : Number(r.answerIndex);
  if (![0, 1, 2, 3].includes(answerIndex)) {
    return { ok: false, error: "정답 보기를 선택해 주세요." };
  }

  const explanation = typeof r.explanation === "string" ? r.explanation.trim() : "";
  if (!explanation) return { ok: false, error: "해설을 입력해 주세요." };

  const difficulty =
    typeof r.difficulty === "string" && (DIFFICULTIES as readonly string[]).includes(r.difficulty)
      ? (r.difficulty as Question["difficulty"])
      : undefined;

  const lastVerifiedAt =
    typeof r.lastVerifiedAt === "string" && r.lastVerifiedAt.trim()
      ? r.lastVerifiedAt.trim()
      : new Date().toISOString().slice(0, 10);

  const source = typeof r.source === "string" && r.source.trim() ? r.source.trim() : undefined;

  return {
    ok: true,
    value: {
      id,
      category: category as Category,
      question,
      choices: choices as [string, string, string, string],
      answerIndex: answerIndex as 0 | 1 | 2 | 3,
      explanation,
      difficulty,
      lastVerifiedAt,
      source,
    },
  };
}
