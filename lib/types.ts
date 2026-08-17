export type Category = "LG" | "LOTTE" | "KBO_GENERAL";

export const CATEGORY_ORDER: Category[] = ["LG", "LOTTE", "KBO_GENERAL"];

export const CATEGORY_LABEL: Record<Category, string> = {
  LG: "LG 트윈스",
  LOTTE: "롯데 자이언츠",
  KBO_GENERAL: "KBO 일반상식",
};

export type FavoriteTeam = "LG" | "LOTTE";

export const FAVORITE_TEAMS: FavoriteTeam[] = ["LG", "LOTTE"];

export const TEAM_LABEL: Record<FavoriteTeam, string> = {
  LG: "LG 트윈스",
  LOTTE: "롯데 자이언츠",
};

export interface Question {
  id: string;
  category: Category;
  question: string;
  choices: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty?: "EASY" | "NORMAL" | "HARD";
  lastVerifiedAt: string;
  source?: string;
}

export interface PublicQuestion {
  id: string;
  category: Category;
  question: string;
  choices: string[];
}

export interface QuestionDetail {
  id: string;
  category: Category;
  question: string;
  choices: string[];
  selected: string | null;
  correct: string;
  isCorrect: boolean;
  explanation: string;
}

export interface CategoryScores {
  LG: number;
  LOTTE: number;
  KBO_GENERAL: number;
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  team: FavoriteTeam;
  totalScore: number;
  categoryScores: CategoryScores;
  createdAt: string;
}

export interface SubmitResult {
  entryId: string;
  nickname: string;
  team: FavoriteTeam;
  totalScore: number;
  categoryScores: CategoryScores;
  details: QuestionDetail[];
}
