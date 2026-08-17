import { NextResponse } from "next/server";
import { getTopEntries } from "@/lib/leaderboardStore";
import { FAVORITE_TEAMS, type FavoriteTeam } from "@/lib/types";

function isFavoriteTeam(value: string | null): value is FavoriteTeam {
  return value !== null && (FAVORITE_TEAMS as string[]).includes(value);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limitParam = Number(searchParams.get("limit") ?? "100");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(Math.trunc(limitParam), 1), 100) : 100;
  const teamParam = searchParams.get("team");
  const team = isFavoriteTeam(teamParam) ? teamParam : undefined;

  const entries = await getTopEntries(limit, team);
  return NextResponse.json({ entries });
}
