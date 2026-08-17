"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Category = "LG" | "LOTTE" | "KBO_GENERAL";

interface PublicQuestion {
  id: string;
  category: Category;
  question: string;
  choices: string[];
}

interface StoredSession {
  sessionId: string;
  nickname: string;
  team: "LG" | "LOTTE";
  questions: PublicQuestion[];
}

const CATEGORY_LABEL: Record<Category, string> = {
  LG: "LG 트윈스",
  LOTTE: "롯데 자이언츠",
  KBO_GENERAL: "KBO 일반상식",
};

const CATEGORY_STYLE: Record<Category, string> = {
  LG: "bg-red-50 text-red-700 border border-red-200",
  LOTTE: "bg-orange-50 text-orange-700 border border-orange-200",
  KBO_GENERAL: "bg-slate-100 text-slate-700 border border-slate-300",
};

export default function QuizPage() {
  const router = useRouter();
  const [session, setSession] = useState<StoredSession | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("quiz-session");
    if (!raw) {
      router.replace("/");
      return;
    }
    try {
      const parsed = JSON.parse(raw) as StoredSession;
      if (!parsed.questions || parsed.questions.length === 0) throw new Error("empty");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing from browser-only sessionStorage on mount
      setSession(parsed);
    } catch {
      router.replace("/");
    }
  }, [router]);

  const total = session?.questions.length ?? 0;
  const current = session?.questions[index];
  const isLast = index === total - 1;
  const selected = current ? answers[current.id] : undefined;

  async function submitQuiz() {
    if (!session) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: session.sessionId, answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "채점에 실패했습니다.");
        setConfirming(false);
        return;
      }
      sessionStorage.setItem("quiz-result", JSON.stringify(data));
      sessionStorage.removeItem("quiz-session");
      router.push("/result");
    } catch {
      setError("네트워크 오류가 발생했습니다.");
      setConfirming(false);
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelect(choice: string) {
    if (!current) return;
    setAnswers((prev) => ({ ...prev, [current.id]: choice }));
  }

  function handleNext() {
    if (!current || !selected) return;
    if (isLast) {
      setConfirming(true);
    } else {
      setIndex((i) => i + 1);
    }
  }

  if (!session || !current) {
    return (
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <p className="text-neutral-500">불러오는 중...</p>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col px-6 py-8">
      <div className="mx-auto w-full max-w-sm space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm text-neutral-500">
            <span>
              {index + 1} / {total}
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${CATEGORY_STYLE[current.category]}`}>
              {CATEGORY_LABEL[current.category]}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-200">
            <div
              className="h-full rounded-full bg-blue-700 transition-all"
              style={{ width: `${((index + 1) / total) * 100}%` }}
            />
          </div>
        </div>

        <h2 className="text-lg font-bold leading-snug">{current.question}</h2>

        <div className="space-y-3">
          {current.choices.map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => handleSelect(choice)}
              className={`w-full rounded-xl border px-4 py-4 text-left text-base transition ${
                selected === choice
                  ? "border-blue-700 bg-blue-50 font-semibold text-blue-800"
                  : "border-neutral-300 bg-white hover:border-neutral-400"
              }`}
            >
              {choice}
            </button>
          ))}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="button"
          onClick={handleNext}
          disabled={!selected}
          className="w-full rounded-xl bg-blue-700 px-4 py-3 text-base font-semibold text-white transition disabled:opacity-40"
        >
          {isLast ? "채점하기" : "다음"}
        </button>
      </div>

      {confirming && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 px-6">
          <div className="w-full max-w-xs space-y-4 rounded-2xl bg-white p-6 text-center shadow-xl">
            <p className="text-base font-semibold">
              다 풀었습니다.
              <br />
              채점하시겠습니까?
            </p>
            <p className="text-xs text-neutral-500">채점 후에는 답을 수정할 수 없어요.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={submitting}
                className="flex-1 rounded-xl border border-neutral-300 px-4 py-3 text-sm font-semibold"
              >
                다시 확인
              </button>
              <button
                type="button"
                onClick={submitQuiz}
                disabled={submitting}
                className="flex-1 rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {submitting ? "채점 중..." : "채점하기"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
