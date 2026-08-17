"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FAVORITE_TEAMS, TEAM_LABEL, type FavoriteTeam } from "@/lib/types";

const TEAM_BUTTON_STYLE: Record<FavoriteTeam, string> = {
  LG: "border-red-600 bg-red-50 text-red-700",
  LOTTE: "border-orange-600 bg-orange-50 text-orange-700",
};

export default function HomePage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [team, setTeam] = useState<FavoriteTeam | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!team) {
      setError("응원하는 팀을 선택해 주세요.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/quiz/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname, team }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "시작할 수 없습니다.");
        return;
      }
      sessionStorage.setItem(
        "quiz-session",
        JSON.stringify({
          sessionId: data.sessionId,
          nickname: data.nickname,
          team: data.team,
          questions: data.questions,
        })
      );
      sessionStorage.removeItem("quiz-result");
      router.push("/quiz");
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-blue-700">LG · 롯데 · KBO 상식 퀴즈</p>
          <h1 className="text-3xl font-bold">내 팬심 레벨은?</h1>
          <p className="text-sm text-neutral-600">
            LG 트윈스 10문제, 롯데 자이언츠 10문제, KBO 일반상식 10문제.
            <br />
            총 30문제를 4지선다로 풀고, 다 풀면 한 번에 채점돼요.
          </p>
        </div>

        <form onSubmit={handleStart} className="space-y-3">
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={12}
            placeholder="닉네임을 입력하세요 (최대 12자)"
            className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-center text-base outline-none focus:border-blue-600"
          />

          <div className="space-y-2 text-left">
            <p className="text-center text-xs text-neutral-500">응원하는 팀을 선택하세요 (팀별 랭킹에 반영돼요)</p>
            <div className="grid grid-cols-2 gap-2">
              {FAVORITE_TEAMS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTeam(t)}
                  className={`rounded-xl border-2 px-4 py-3 text-sm font-semibold transition ${
                    team === t ? TEAM_BUTTON_STYLE[t] : "border-neutral-200 bg-white text-neutral-500"
                  }`}
                >
                  {TEAM_LABEL[t]}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading || nickname.trim().length === 0 || !team}
            className="w-full rounded-xl bg-blue-700 px-4 py-3 text-base font-semibold text-white transition disabled:opacity-50"
          >
            {loading ? "준비 중..." : "시작하기"}
          </button>
        </form>

        <Link href="/leaderboard" className="inline-block text-sm text-neutral-500 underline">
          전체 랭킹 보기
        </Link>
      </div>
    </main>
  );
}
