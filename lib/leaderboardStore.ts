import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type { CategoryScores, FavoriteTeam, LeaderboardEntry } from "./types";

const LEADERBOARD_PATH = path.join(process.cwd(), "data", "leaderboard.json");

function getWriteQueue(): { current: Promise<unknown> } {
  const g = globalThis as unknown as { __leaderboardWriteQueue?: { current: Promise<unknown> } };
  if (!g.__leaderboardWriteQueue) {
    g.__leaderboardWriteQueue = { current: Promise.resolve() };
  }
  return g.__leaderboardWriteQueue;
}

async function readAll(): Promise<LeaderboardEntry[]> {
  try {
    const raw = await fs.readFile(LEADERBOARD_PATH, "utf-8");
    return JSON.parse(raw) as LeaderboardEntry[];
  } catch {
    return [];
  }
}

async function writeAll(entries: LeaderboardEntry[]): Promise<void> {
  await fs.writeFile(LEADERBOARD_PATH, JSON.stringify(entries, null, 2), "utf-8");
}

export function addLeaderboardEntry(
  nickname: string,
  team: FavoriteTeam,
  totalScore: number,
  categoryScores: CategoryScores
): Promise<LeaderboardEntry> {
  const entry: LeaderboardEntry = {
    id: crypto.randomUUID(),
    nickname,
    team,
    totalScore,
    categoryScores,
    createdAt: new Date().toISOString(),
  };

  const queue = getWriteQueue();
  const task = queue.current.then(async () => {
    const entries = await readAll();
    entries.push(entry);
    await writeAll(entries);
    return entry;
  });
  queue.current = task.catch(() => undefined);
  return task;
}

function sortEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export async function getTopEntries(
  limit: number,
  team?: FavoriteTeam
): Promise<Array<LeaderboardEntry & { rank: number }>> {
  const all = await readAll();
  const scoped = team ? all.filter((e) => e.team === team) : all;
  const entries = sortEntries(scoped);
  return entries.slice(0, limit).map((e, i) => ({ ...e, rank: i + 1 }));
}

export async function getEntryWithRank(
  entryId: string,
  team?: FavoriteTeam
): Promise<(LeaderboardEntry & { rank: number }) | null> {
  const all = await readAll();
  const scoped = team ? all.filter((e) => e.team === team) : all;
  const entries = sortEntries(scoped);
  const index = entries.findIndex((e) => e.id === entryId);
  if (index === -1) return null;
  return { ...entries[index], rank: index + 1 };
}
