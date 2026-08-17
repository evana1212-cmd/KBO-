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

// Vercel(서버리스) 환경에서는 요청마다 다른 인스턴스가 처리될 수 있어
// 메모리(globalThis) 기반 세션 저장은 유지되지 않는다. 대신 세션 데이터를
// 서버 비밀키로 서명(HMAC)한 토큰으로 만들어 클라이언트가 들고 있게 하고,
// 제출 시 서명을 검증해 위변조 여부만 확인하는 무상태(stateless) 방식으로 바꾼다.
// 별도로 QUIZ_SESSION_SECRET을 설정하지 않으면 이미 존재하는 ADMIN_PASSWORD를
// 재사용하므로, Vercel 환경 변수를 추가로 설정하지 않아도 바로 동작한다.
const SESSION_SECRET =
  process.env.QUIZ_SESSION_SECRET || process.env.ADMIN_PASSWORD || "dev-only-insecure-secret";

function sign(payload: string): string {
  return crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
}

function encodeSession(data: SessionData): string {
  const payload = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeSession(token: string): SessionData | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  let expected: string;
  try {
    expected = sign(payload);
  } catch {
    return null;
  }

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionData;
    if (typeof data.createdAt !== "number" || Date.now() - data.createdAt > TTL_MS) return null;
    return data;
  } catch {
    return null;
  }
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createQuizSession(
  nickname: string,
  team: FavoriteTeam
): {
  sessionId: string;
  questions: PublicQuestion[];
} {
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

  const sessionId = encodeSession({
    createdAt: Date.now(),
    nickname,
    team,
    questionOrder,
    choiceOrder,
  });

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
  const session = decodeSession(sessionId);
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

  const totalScore = categoryScores.LG + categoryScores.LOTTE + categoryScores.KBO_GENERAL;

  return {
    ok: true,
    result: { nickname: session.nickname, team: session.team, totalScore, categoryScores, details },
  };
}
