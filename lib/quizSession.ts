import "server-only";
import crypto from "node:crypto";
import { getQuestionsByCategory, getQuestionById } from "./questions";
import {
  CATEGORY_ORDER,
  type CategoryScores,
  type FavoriteTeam,
  type PublicQuestion,
  type QuestionDetail,
} from "./types";

interface SessionData {
  createdAt: number;
  nickname: string;
  team: FavoriteTeam;
  questionOrder: string[];
  choiceOrder: Record<string, number[]>;
}

const TTL_MS = 3 * 60 * 60 * 1000;

function getStore(): Map<string, SessionData> {
  const g = globalThis as unknown as { __quizSessions?: Map<string, SessionData> };
  if (!g.__quizSessions) {
    g.__quizSessions = new Map();
  }
  return g.__quizSessions;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function purgeExpired(store: Map<string, SessionData>) {
  const now = Date.now();
  for (const [id, data] of store) {
    if (now - data.createdAt > TTL_MS) {
      store.delete(id);
    }
  }
}

export function createQuizSession(
  nickname: string,
  team: FavoriteTeam
): {
  sessionId: string;
  questions: PublicQuestion[];
} {
  const store = getStore();
  purgeExpired(store);

  const byCategory = getQuestionsByCategory();
  const questionOrder: string[] = [];
  const choiceOrder: Record<string, number[]> = {};
  const publicQuestions: PublicQuestion[] = [];

  for (const category of CATEGORY_ORDER) {
    const shuffledQuestions = shuffle(byCategory[category]);
    for (const q of shuffledQuestions) {
      questionOrder.push(q.id);
      const order = shuffle([0, 1, 2, 3]);
      choiceOrder[q.id] = order;
      publicQuestions.push({
        id: q.id,
        category: q.category,
        question: q.question,
        choices: order.map((i) => q.choices[i]),
      });
    }
  }

  const sessionId = crypto.randomUUID();
  store.set(sessionId, { createdAt: Date.now(), nickname, team, questionOrder, choiceOrder });

  return { sessionId, questions: publicQuestions };
}

export type SubmitError = "NOT_FOUND";

interface SubmitOutcome {
  nickname: string;
  team: FavoriteTeam;
  totalScore: number;
  categoryScores: CategoryScores;
  details: QuestionDetail[];
}

export function submitQuizSession(
  sessionId: string,
  answers: Record<string, string>
): { ok: true; result: SubmitOutcome } | { ok: false; error: SubmitError } {
  const store = getStore();
  purgeExpired(store);

  const session = store.get(sessionId);
  if (!session) return { ok: false, error: "NOT_FOUND" };

  const categoryScores: CategoryScores = { LG: 0, LOTTE: 0, KBO_GENERAL: 0 };
  const details: QuestionDetail[] = [];

  for (const questionId of session.questionOrder) {
    const q = getQuestionById(questionId);
    if (!q) continue;

    const order = session.choiceOrder[questionId];
    const displayedChoices = order.map((i) => q.choices[i]);
    const correctText = q.choices[q.answerIndex];
    const selectedText = answers[questionId] ?? null;
    const isCorrect = selectedText !== null && selectedText === correctText;

    if (isCorrect) categoryScores[q.category] += 10;

    details.push({
      id: q.id,
      category: q.category,
      question: q.question,
      choices: displayedChoices,
      selected: selectedText,
      correct: correctText,
      isCorrect,
      explanation: q.explanation,
    });
  }

  store.delete(sessionId);

  const totalScore = categoryScores.LG + categoryScores.LOTTE + categoryScores.KBO_GENERAL;

  return {
    ok: true,
    result: { nickname: session.nickname, team: session.team, totalScore, categoryScores, details },
  };
}
