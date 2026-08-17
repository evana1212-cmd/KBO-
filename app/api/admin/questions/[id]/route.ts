import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { getAllQuestions, saveAllQuestions } from "@/lib/questions";
import { validateQuestionInput } from "@/lib/questionValidation";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const validation = validateQuestionInput({ ...record, id });
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const existing = getAllQuestions();
  const index = existing.findIndex((q) => q.id === id);
  if (index === -1) {
    return NextResponse.json({ error: "문제를 찾을 수 없습니다." }, { status: 404 });
  }

  const updated = [...existing];
  updated[index] = validation.value;
  saveAllQuestions(updated);

  return NextResponse.json({ question: validation.value });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const { id } = await params;
  const existing = getAllQuestions();
  const updated = existing.filter((q) => q.id !== id);
  if (updated.length === existing.length) {
    return NextResponse.json({ error: "문제를 찾을 수 없습니다." }, { status: 404 });
  }

  saveAllQuestions(updated);
  return NextResponse.json({ ok: true });
}
