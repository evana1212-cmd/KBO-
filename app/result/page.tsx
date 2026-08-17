"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TEAM_LABEL, type FavoriteTeam } from "@/lib/types";

type Category = "LG" | "LOTTE" | "KBO_GENERAL";

interface QuestionDetail {
  id: string;
  category: Category;
  question: string;
  choices: string[];
  selected: string | null;
  correct: string;
  isCorrect: boolean;
  explanation: string;
}

interface SubmitResult {
  entryId: string;
  nickname: string;
  team: FavoriteTeam;
  totalScore: number;
  categoryScores: { LG: number; LOTTE: number; KBO_GENERAL: number };
  details: QuestionDetail[];
}

const CATEGORY_LABEL: Record<Category, string> = {
  LG: "LG 트윈스",
  LOTTE: "롯데 자이언츠",
  KBO_GENERAL: "KBO 일반상식",
};

export default function ResultPage() {
  const router = useRouter();
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [showWrongOnly, setShowWrongOnly] = useState(false);
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("quiz-result");
    if (!raw) {
      router.replace("/");
      return;
    }
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing from browser-only sessionStorage on mount
      setResult(JSON.parse(raw) as SubmitResult);
    } catch {
      router.replace("/");
    }
  }, [router]);

  const visibleDetails = useMemo(() => {
    if (!result) return [];
    return showWrongOnly ? result.details.filter((d) => !d.isCorrect) : result.details;
  }, [result, showWrongOnly]);

  async function handleShare() {
    if (!result) return;
    const text = `[LG·롯데·KBO 팬심 퀴즈] ${result.nickname}님, ${result.totalScore}/300점!\nLG ${result.categoryScores.LG}/100 · 롯데 ${result.categoryScores.LOTTE}/100 · KBO ${result.categoryScores.KBO_GENERAL}/100`;
    const url = typeof window !== "undefined" ? window.location.origin : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: "팬심 퀴즈 결과", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setShareMessage("결과가 클립보드에 복사되었어요.");
    } catch {
      setShareMessage("공유에 실패했어요. 직접 캡처해서 공유해 주세요.");
    }
  }

  if (!result) {
    return (
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <p className="text-neutral-500">불러오는 중...</p>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col px-6 py-8">
      <div className="mx-auto w-full max-w-sm space-y-8">
        <div className="space-y-1 text-center">
          <p className="text-sm text-neutral-500">
            {result.nickname}님의 결과 · {TEAM_LABEL[result.team]} 팬
          </p>
          <p className="text-4xl font-extrabold text-blue-700">
            {result.totalScore}
            <span className="text-lg text-neutral-400"> / 300점</span>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((cat) => (
            <div key={cat} className="rounded-xl border border-neutral-200 py-3">
              <p className="text-xs text-neutral-500">{CATEGORY_LABEL[cat]}</p>
              <p className="text-lg font-bold">
                {result.categoryScores[cat]}
                <span className="text-xs text-neutral-400">/100</span>
              </p>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <Link
            href={`/leaderboard?team=${result.team}`}
            className="flex-1 rounded-xl bg-blue-700 px-4 py-3 text-center text-sm font-semibold text-white"
          >
            {TEAM_LABEL[result.team]} 랭킹 보기
          </Link>
          <button
            type="button"
            onClick={handleShare}
            className="flex-1 rounded-xl border border-neutral-300 px-4 py-3 text-sm font-semibold"
          >
            공유하기
          </button>
        </div>
        {shareMessage && <p className="text-center text-xs text-neutral-500">{shareMessage}</p>}

        <Link href="/" className="block text-center text-sm text-neutral-500 underline">
          다시 도전하기
        </Link>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">문제별 정답 확인</h2>
            <label className="flex items-center gap-1 text-xs text-neutral-500">
              <input
                type="checkbox"
                checked={showWrongOnly}
                onChange={(e) => setShowWrongOnly(e.target.checked)}
              />
              오답만 보기
            </label>
          </div>

          {visibleDetails.length === 0 ? (
            <p className="rounded-xl border border-neutral-200 py-6 text-center text-sm text-neutral-500">
              오답이 없어요. 완벽해요!
            </p>
          ) : (
            <ul className="space-y-3">
              {visibleDetails.map((d) => (
                <li key={d.id} className="rounded-xl border border-neutral-200 p-4">
                  <div className="mb-2 flex items-center justify-between text-xs text-neutral-500">
                    <span>{CATEGORY_LABEL[d.category]}</span>
                    <span className={d.isCorrect ? "font-semibold text-blue-700" : "font-semibold text-red-600"}>
                      {d.isCorrect ? "정답" : "오답"}
                    </span>
                  </div>
                  <p className="mb-2 text-sm font-semibold">{d.question}</p>
                  <p className="text-sm text-neutral-600">
                    내가 고른 답:{" "}
                    <span className={d.isCorrect ? "text-blue-700" : "text-red-600"}>
                      {d.selected ?? "(미응답)"}
                    </span>
                  </p>
                  {!d.isCorrect && (
                    <p className="text-sm text-neutral-600">
                      정답: <span className="text-blue-700">{d.correct}</span>
                    </p>
                  )}
                  <p className="mt-2 text-xs text-neutral-500">{d.explanation}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
