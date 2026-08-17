import "server-only";

const BANNED_SUBSTRINGS = [
  "씨발",
  "시발",
  "개새끼",
  "병신",
  "좆",
  "지랄",
  "새끼",
  "fuck",
  "shit",
  "bitch",
  "asshole",
];

export function isValidNickname(nickname: string): { ok: true } | { ok: false; reason: string } {
  const trimmed = nickname.trim();
  if (trimmed.length < 1) {
    return { ok: false, reason: "닉네임을 입력해 주세요." };
  }
  if (trimmed.length > 12) {
    return { ok: false, reason: "닉네임은 12자 이하로 입력해 주세요." };
  }
  const lower = trimmed.toLowerCase();
  if (BANNED_SUBSTRINGS.some((w) => lower.includes(w))) {
    return { ok: false, reason: "닉네임에 부적절한 단어가 포함되어 있습니다." };
  }
  return { ok: true };
}

export function sanitizeNickname(nickname: string): string {
  return nickname.trim().slice(0, 12);
}
