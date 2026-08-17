"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FAVORITE_TEAMS, TEAM_LABEL, type FavoriteTeam } from "@/lib/types";

interface LeaderboardEntry {
  id: string;
  rank: number;
  nickname: string;
  team: FavoriteTeam;
  totalScore: number;
  categoryScores: { LG: number; LOTTE: number; KBO_GENERAL: number };
  createdAt: string;
}

type Scope = "ALL" | FavoriteTeam;

const SCOPES: Scope[] = ["ALL", ...FAVORITE_TEAMS];

const SCOPE_LABEL: Record<Scope, string> = {
  ALL: "전체",
  LG: TEAM_LABEL.LG,
  LOTTE: TEAM_LABEL.LOTTE,
};

function isScope(value: string | null): value is Scope {
  return value !== null && (SCOPES as string[]).includes(value);
}

function LeaderboardContent() {
  const searchParams = useSearchParams();
  const initialScope = isScope(searchParams.get("team")) ? (searchParams.get("team") as Scope) : "ALL";

  const [scope, setScope] = useState<Scope>(initialScope);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myEntry, setMyEntry] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const teamQuery = scope === "ALL" ? "" : `&team=${scope}`;
        const res = await fetch(`/api/leaderboard?limit=100${teamQuery}`);
        const data = await res.json();
        setEntries(data.entries ?? []);
        setMyEntry(null);

        const resultRaw = sessionStorage.getItem("quiz-result");
        if (resultRaw) {
          const parsed = JSON.parse(resultRaw) as { entryId?: string };
          if (parsed.entryId) {
            const meRes = await fetch(
              `/api/leaderboard/me?entryId=${encodeURIComponent(parsed.entryId)}${teamQuery}`
            );
            if (meRes.ok) {
              const meData = await meRes.json();
              setMyEntry(meData.entry ?? null);
            }
          }
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [scope]);

  const myInTop = myEntry ? entries.some((e) => e.id === myEntry.id) : false;

  return (
    <main className="flex flex-1 flex-col px-6 py-8">
      <div className="mx-auto w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold">{SCOPE_LABEL[scope]} 랭킹</h1>
          <p className="text-sm text-neutral-500">상위 100명</p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {SCOPES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                scope === s
                  ? "border-blue-700 bg-blue-700 text-white"
                  : "border-neutral-300 bg-white text-neutral-600"
              }`}
            >
              {SCOPE_LABEL[s]}
            </button>
          ))}
        </div>

        {myEntry && !myInTop && (
          <div className="rounded-xl border border-blue-300 bg-blue-50 px-4 py-3 text-sm">
            <p className="font-semibold text-blue-800">내 순위: {myEntry.rank}위</p>
            <p className="text-blue-700">
              {myEntry.nickname} · {myEntry.totalScore}점
            </p>
          </div>
        )}

        {loading ? (
          <p className="text-center text-sm text-neutral-500">불러오는 중...</p>
        ) : entries.length === 0 ? (
          <p className="text-center text-sm text-neutral-500">
            아직 등록된 기록이 없어요. 첫 번째 도전자가 되어보세요!
          </p>
        ) : (
          <ol className="space-y-2">
            {entries.map((e) => (
              <li
                key={e.id}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                  myEntry && e.id === myEntry.id
                    ? "border-blue-500 bg-blue-50 font-semibold text-blue-800"
                    : "border-neutral-200"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-6 text-right text-neutral-500">{e.rank}</span>
                  <span>{e.nickname}</span>
                  {scope === "ALL" && (
                    <span className="text-xs text-neutral-400">{TEAM_LABEL[e.team]}</span>
                  )}
                </span>
                <span>{e.totalScore}점</span>
              </li>
            ))}
          </ol>
        )}

        <Link href="/" className="block text-center text-sm text-neutral-500 underline">
          홈으로
        </Link>
      </div>
    </main>
  );
}

export default function LeaderboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center px-6 py-12">
          <p className="text-neutral-500">불러오는 중...</p>
        </main>
      }
    >
      <LeaderboardContent />
    </Suspense>
  );
}
