"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORY_LABEL, CATEGORY_ORDER, type Category, type Question } from "@/lib/types";

type DraftQuestion = {
  id: string;
  category: Category;
  question: string;
  choices: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: "EASY" | "NORMAL" | "HARD" | "";
  lastVerifiedAt: string;
  source: string;
};

function emptyDraft(): DraftQuestion {
  return {
    id: "",
    category: "LG",
    question: "",
    choices: ["", "", "", ""],
    answerIndex: 0,
    explanation: "",
    difficulty: "",
    lastVerifiedAt: new Date().toISOString().slice(0, 10),
    source: "",
  };
}

function toDraft(q: Question): DraftQuestion {
  return {
    id: q.id,
    category: q.category,
    question: q.question,
    choices: [...q.choices] as [string, string, string, string],
    answerIndex: q.answerIndex,
    explanation: q.explanation,
    difficulty: q.difficulty ?? "",
    lastVerifiedAt: q.lastVerifiedAt,
    source: q.source ?? "",
  };
}

export default function AdminQuestionsPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<"new" | string | null>(null);
  const [draft, setDraft] = useState<DraftQuestion>(emptyDraft());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function loadQuestions() {
    const res = await fetch("/api/admin/questions");
    if (res.status === 401) {
      router.replace("/admin");
      return;
    }
    if (!res.ok) {
      setLoadError("문제 목록을 불러오지 못했습니다.");
      return;
    }
    const data = await res.json();
    setQuestions(data.questions ?? []);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch from admin API on mount
    loadQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreate() {
    setDraft(emptyDraft());
    setFormError(null);
    setEditing("new");
  }

  function openEdit(q: Question) {
    setDraft(toDraft(q));
    setFormError(null);
    setEditing(q.id);
  }

  async function handleSave() {
    setFormError(null);
    if (!draft.id.trim()) return setFormError("문제 ID를 입력해 주세요.");
    if (!draft.question.trim()) return setFormError("문제 본문을 입력해 주세요.");
    if (draft.choices.some((c) => !c.trim())) return setFormError("보기 4개를 모두 입력해 주세요.");
    if (!draft.explanation.trim()) return setFormError("해설을 입력해 주세요.");

    setSaving(true);
    try {
      const payload = {
        id: draft.id.trim(),
        category: draft.category,
        question: draft.question.trim(),
        choices: draft.choices.map((c) => c.trim()),
        answerIndex: draft.answerIndex,
        explanation: draft.explanation.trim(),
        difficulty: draft.difficulty || undefined,
        lastVerifiedAt: draft.lastVerifiedAt || undefined,
        source: draft.source.trim() || undefined,
      };

      const isNew = editing === "new";
      const url = isNew ? "/api/admin/questions" : `/api/admin/questions/${encodeURIComponent(String(editing))}`;
      const res = await fetch(url, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        router.replace("/admin");
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error ?? "저장에 실패했습니다.");
        return;
      }
      await loadQuestions();
      setEditing(null);
    } catch {
      setFormError("네트워크 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm(`${id} 문제를 삭제할까요? 되돌릴 수 없습니다.`)) return;
    const res = await fetch(`/api/admin/questions/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.status === 401) {
      router.replace("/admin");
      return;
    }
    if (res.ok) {
      await loadQuestions();
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin");
  }

  if (!questions) {
    return (
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <p className="text-neutral-500">{loadError ?? "불러오는 중..."}</p>
      </main>
    );
  }

  const counts = CATEGORY_ORDER.reduce<Record<Category, number>>(
    (acc, cat) => {
      acc[cat] = questions.filter((q) => q.category === cat).length;
      return acc;
    },
    { LG: 0, LOTTE: 0, KBO_GENERAL: 0 }
  );

  return (
    <main className="flex flex-1 flex-col px-6 py-8">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">문제 관리</h1>
          <button type="button" onClick={handleLogout} className="text-sm text-neutral-500 underline">
            로그아웃
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          {CATEGORY_ORDER.map((cat) => (
            <span key={cat} className="rounded-full border border-neutral-300 px-3 py-1">
              {CATEGORY_LABEL[cat]} {counts[cat]}문제
            </span>
          ))}
          <span className="rounded-full border border-neutral-300 px-3 py-1 font-semibold">
            전체 {questions.length}문제
          </span>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white"
        >
          + 새 문제 추가
        </button>

        <div className="space-y-6">
          {CATEGORY_ORDER.map((cat) => (
            <div key={cat} className="space-y-2">
              <h2 className="text-sm font-bold text-neutral-500">{CATEGORY_LABEL[cat]}</h2>
              <ul className="space-y-2">
                {questions
                  .filter((q) => q.category === cat)
                  .map((q) => (
                    <li
                      key={q.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 px-4 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          <span className="text-neutral-400">{q.id}</span> {q.question}
                        </p>
                        <p className="truncate text-xs text-neutral-500">
                          정답: {q.choices[q.answerIndex]} · 확인일 {q.lastVerifiedAt}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(q)}
                          className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold"
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(q.id)}
                          className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600"
                        >
                          삭제
                        </button>
                      </div>
                    </li>
                  ))}
                {questions.filter((q) => q.category === cat).length === 0 && (
                  <li className="rounded-xl border border-dashed border-neutral-200 px-4 py-3 text-xs text-neutral-400">
                    등록된 문제가 없습니다.
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {editing !== null && (
        <div className="fixed inset-0 flex items-start justify-center overflow-y-auto bg-black/40 px-4 py-8">
          <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">{editing === "new" ? "새 문제 추가" : "문제 수정"}</h2>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-neutral-500">문제 ID</span>
                <input
                  value={draft.id}
                  onChange={(e) => setDraft((d) => ({ ...d, id: e.target.value }))}
                  disabled={editing !== "new"}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm disabled:bg-neutral-100"
                  placeholder="예: LG-11"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-neutral-500">카테고리</span>
                <select
                  value={draft.category}
                  onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value as Category }))}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                >
                  {CATEGORY_ORDER.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABEL[cat]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-neutral-500">문제 본문</span>
                <textarea
                  value={draft.question}
                  onChange={(e) => setDraft((d) => ({ ...d, question: e.target.value }))}
                  rows={2}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </label>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-neutral-500">보기 (라디오로 정답 선택)</span>
                {draft.choices.map((choice, i) => (
                  <label key={i} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="answerIndex"
                      checked={draft.answerIndex === i}
                      onChange={() => setDraft((d) => ({ ...d, answerIndex: i as 0 | 1 | 2 | 3 }))}
                    />
                    <input
                      value={choice}
                      onChange={(e) =>
                        setDraft((d) => {
                          const choices = [...d.choices] as [string, string, string, string];
                          choices[i] = e.target.value;
                          return { ...d, choices };
                        })
                      }
                      className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      placeholder={`보기 ${i + 1}`}
                    />
                  </label>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-neutral-500">해설</span>
                <textarea
                  value={draft.explanation}
                  onChange={(e) => setDraft((d) => ({ ...d, explanation: e.target.value }))}
                  rows={2}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-neutral-500">난이도</span>
                  <select
                    value={draft.difficulty}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, difficulty: e.target.value as DraftQuestion["difficulty"] }))
                    }
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  >
                    <option value="">(선택 안 함)</option>
                    <option value="EASY">쉬움</option>
                    <option value="NORMAL">보통</option>
                    <option value="HARD">어려움</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-neutral-500">최종 확인일</span>
                  <input
                    type="date"
                    value={draft.lastVerifiedAt}
                    onChange={(e) => setDraft((d) => ({ ...d, lastVerifiedAt: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-neutral-500">출처 (선택, 내부용)</span>
                <input
                  value={draft.source}
                  onChange={(e) => setDraft((d) => ({ ...d, source: e.target.value }))}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </label>
            </div>

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                disabled={saving}
                className="flex-1 rounded-xl border border-neutral-300 px-4 py-3 text-sm font-semibold"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex-1 rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "저장 중..." : "저장"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
