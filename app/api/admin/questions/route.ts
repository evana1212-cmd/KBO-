import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { getAllQuestions, saveAllQuestions } from "@/lib/questions";
import { validateQuestionInput } from "@/lib/questionValidation";

export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  return NextResponse.json({ questions: getAllQuestions() });
}

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const validation = validateQuestionInput(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const existing = getAllQuestions();
  if (existing.some((q) => q.id === validation.value.id)) {
    return NextResponse.json({ error: `이미 존재하는 ID입니다: ${validation.value.id}` }, { status: 409 });
  }

  const updated = [...existing, validation.value];
  saveAllQuestions(updated);

  return NextResponse.json({ question: validation.value }, { status: 201 });
}
