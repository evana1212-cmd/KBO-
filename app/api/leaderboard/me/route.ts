import { NextResponse } from "next/server";
import { getEntryWithRank } from "@/lib/leaderboardStore";
import { FAVORITE_TEAMS, type FavoriteTeam } from "@/lib/types";

function isFavoriteTeam(value: string | null): value is FavoriteTeam {
  return value !== null && (FAVORITE_TEAMS as string[]).includes(value);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const entryId = searchParams.get("entryId");
  if (!entryId) {
    return NextResponse.json({ error: "entryId가 필요합니다." }, { status: 400 });
  }
  const teamParam = searchParams.get("team");
  const team = isFavoriteTeam(teamParam) ? teamParam : undefined;

  const entry = await getEntryWithRank(entryId, team);
  if (!entry) {
    return NextResponse.json({ error: "기록을 찾을 수 없습니다." }, { status: 404 });
  }

  return NextResponse.json({ entry });
}
