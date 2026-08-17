import { NextResponse } from "next/server";
import { createQuizSession } from "@/lib/quizSession";
import { isValidNickname, sanitizeNickname } from "@/lib/profanity";
import { FAVORITE_TEAMS, type FavoriteTeam } from "@/lib/types";

function isFavoriteTeam(value: unknown): value is FavoriteTeam {
  return typeof value === "string" && (FAVORITE_TEAMS as string[]).includes(value);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const nicknameRaw = typeof record.nickname === "string" ? record.nickname : "";

  const validation = isValidNickname(nicknameRaw);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.reason }, { status: 400 });
  }

  if (!isFavoriteTeam(record.team)) {
    return NextResponse.json({ error: "응원하는 팀을 선택해 주세요." }, { status: 400 });
  }

  const nickname = sanitizeNickname(nicknameRaw);
  const { sessionId, questions } = createQuizSession(nickname, record.team);

  return NextResponse.json({ sessionId, nickname, team: record.team, questions });
}
