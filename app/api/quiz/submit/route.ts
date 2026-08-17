import { NextResponse } from "next/server";
import { submitQuizSession } from "@/lib/quizSession";
import { addLeaderboardEntry } from "@/lib/leaderboardStore";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const sessionId = typeof record.sessionId === "string" ? record.sessionId : "";
  const rawAnswers =
    record.answers && typeof record.answers === "object" ? (record.answers as Record<string, unknown>) : {};

  if (!sessionId) {
    return NextResponse.json({ error: "세션 정보가 없습니다." }, { status: 400 });
  }

  const answers: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawAnswers)) {
    if (typeof value === "string") answers[key] = value;
  }

  const result = submitQuizSession(sessionId, answers);
  if (!result.ok) {
    return NextResponse.json(
      { error: "퀴즈 세션을 찾을 수 없습니다. 처음부터 다시 시작해 주세요." },
      { status: 400 }
    );
  }

  const entry = await addLeaderboardEntry(
    result.result.nickname,
    result.result.team,
    result.result.totalScore,
    result.result.categoryScores
  );

  return NextResponse.json({
    entryId: entry.id,
    nickname: entry.nickname,
    team: entry.team,
    totalScore: result.result.totalScore,
    categoryScores: result.result.categoryScores,
    details: result.result.details,
  });
}
