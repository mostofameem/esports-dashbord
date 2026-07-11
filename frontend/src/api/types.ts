/**
 * TypeScript types mirroring backend DTOs.
 *
 * Field names follow the snake_case columns from
 * `V1__create_core_tables.sql` converted to camelCase
 * (e.g. `avatar_url` -> `avatarUrl`, `group_id` -> `groupId`).
 *
 * Enum unions match the CHECK constraints in the migration.
 */

// ---------------------------------------------------------------------------
// Enums (string-union types — `erasableSyntaxOnly` forbids TS `enum`)
// ---------------------------------------------------------------------------

export type PlayerStatus = "NONE" | "SAFE" | "IN_RACE" | "ELIMINATED";

export type TournamentStatus = "DRAFT" | "ACTIVE" | "COMPLETED";

export type Stage = "REGISTRATION" | "GROUP_STAGE" | "KNOCKOUT" | "COMPLETED";

export type MatchStage =
  | "GROUP"
  | "QUARTERFINAL"
  | "SEMIFINAL"
  | "THIRD_PLACE"
  | "FINAL";

export type MatchStatus = "UPCOMING" | "LIVE" | "COMPLETED" | "CANCELLED";

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------

export interface Player {
  id: number;
  name: string;
  avatarUrl: string | null;
  groupId: number | null;

  // Cached standings columns — recomputed by StandingsService.
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;

  // Cached discipline columns — recomputed by StandingsService (group-stage only).
  yellowCards: number;
  redCards: number;
  fairPlayPoints: number;

  rank: number | null;
  status: PlayerStatus;

  createdAt: string;
}

export interface PlayerStats {
  playerId: number;
  playerName: string;
  playerAvatarUrl: string | null;
  recentMatches: MatchSummary[];
  /** Cumulative points after each played match — empty for now. */
  performanceChart: number[][];
}

export interface MatchSummary {
  matchId: number;
  stage: string;
  status: string;
  opponentId: number | null;
  opponentName: string | null;
  opponentAvatarUrl: string | null;
  scoreFor: number | null;
  scoreAgainst: number | null;
  result: string | null;
}

// ---------------------------------------------------------------------------
// Group — named `GroupData` to avoid colliding with the reserved word `group`
// and JS's own `Function`/`Object` groupings. Mirrors `group_table`.
// ---------------------------------------------------------------------------

export interface GroupData {
  id: number;
  name: string;
  tournamentId: number;
  orderIdx: number;
}

export interface GroupWithPlayers extends GroupData {
  players: Player[];
}

// ---------------------------------------------------------------------------
// Standings
// ---------------------------------------------------------------------------

export interface StandingRow {
  player: Player;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  yellowCards: number;
  redCards: number;
  fairPlayPoints: number;
  rank: number;
  status: PlayerStatus;
}

// ---------------------------------------------------------------------------
// Tournament
// ---------------------------------------------------------------------------

export interface Tournament {
  id: number;
  name: string;
  status: TournamentStatus;
  currentStage: Stage;
  startedAt: string | null;
  endedAt: string | null;
  championPlayerId: number | null;
}

// ---------------------------------------------------------------------------
// Match
// ---------------------------------------------------------------------------

export interface Match {
  id: number;
  stage: MatchStage;
  groupId: number | null;
  playerAId: number;
  playerBId: number;
  playerAName: string;
  playerBName: string;
  playerAAvatarUrl: string | null;
  playerBAvatarUrl: string | null;
  scoreA: number | null;
  scoreB: number | null;
  winnerId: number | null;
  status: MatchStatus;
  scheduledAt: string | null;
  week: number | null;
  day: number | null;
  displayOrder: number;
  yellowA: number;
  yellowB: number;
  redA: number;
  redB: number;
}

export interface Goal {
  id: number;
  matchId: number;
  playerId: number;
  playerName: string;
  minute: number | null;
  ownGoal: boolean;
}

/** Lightweight goal summary as embedded in MatchDetail. */
export interface GoalSummary {
  playerId: number;
  playerName: string;
  minute: number | null;
  ownGoal: boolean;
}

export interface MatchDetail extends Match {
  motmPlayerId: number | null;
  motm: Player | null;
  notes: string | null;
  goals: GoalSummary[];
}

// ---------------------------------------------------------------------------
// Dashboard (GET /api/public/tournament)
// ---------------------------------------------------------------------------

export interface Dashboard {
  tournamentName: string;
  status: TournamentStatus;
  currentStage: Stage;
  nextMatch: Match | null;
  matchesPlayed: number;
  remainingMatches: number;
  totalMatches: number;
  currentLeader: { playerId: number; name: string; points: number } | null;
  currentTopScorer: {
    playerId: number;
    name: string;
    goals: number;
  } | null;
  totalGoals: number;
  totalPlayers: number;
  totalGroups: number;
  champion: { playerId: number; name: string; avatarUrl: string | null } | null;
  cards: { totalYellow: number; totalRed: number };
  fairPlayLeader: {
    playerId: number;
    name: string;
    fairPlayPoints: number;
  } | null;
}

// ---------------------------------------------------------------------------
// Statistics (GET /api/public/stats)
// ---------------------------------------------------------------------------

export interface TournamentStats {
  totalGoals: number;
  totalMatches: number;
  matchesPlayed: number;
  totalPlayers: number;
  totalGroups: number;
  avgGoalsPerMatch: number;
  biggestWin: {
    matchId: number;
    winnerName: string;
    loserName: string;
    winnerScore: number;
    loserScore: number;
  } | null;
  topScorer: PlayerStat | null;
  mostWins: PlayerStat | null;
  bestGd: PlayerStat | null;
  longestWinStreak: PlayerStat | null;
  cleanSheets: PlayerStat | null;
  mostGoalsInMatch: {
    matchId: number;
    playerAName: string;
    playerBName: string;
    totalGoals: number;
  } | null;
  cards: { totalYellow: number; totalRed: number };
  fairPlayLeader: PlayerStat | null;
}

export interface PlayerStat {
  playerId: number;
  name: string;
  value: number;
}

// ---------------------------------------------------------------------------
// Knockout bracket (GET /api/public/knockout/bracket)
// ---------------------------------------------------------------------------

export interface Bracket {
  generated: boolean;
  quarterfinals: Match[];
  semifinals: Match[];
  thirdPlace: Match | null;
  finalMatch: Match | null;
  champion: { playerId: number; name: string; avatarUrl: string | null } | null;
}

/**
 * Body for POST /api/admin/knockout/generate. Each QF pairing is two slot
 * codes like "A1" / "D2" — letter = group position (A..D), digit = finishing
 * position (1 or 2). The eight codes across all pairs must be unique.
 */
export interface BracketSeed {
  quarterfinals: { a: string; b: string }[];
}

// ---------------------------------------------------------------------------
// Top scorers (GET /api/public/scorers)
// ---------------------------------------------------------------------------

export interface TopScorerRow {
  playerId: number;
  name: string;
  avatarUrl: string | null;
  goals: number;
  matches: number;
  average: number;
  hatTricks: number;
}

export interface ScorerBreakdown {
  player: TopScorerRow;
  goals: Goal[];
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export interface LoginResponse {
  token: string;
  expiresAt: string;
}

// ---------------------------------------------------------------------------
// Query/mutation input DTOs
// ---------------------------------------------------------------------------

export interface PlayerCreateInput {
  name: string;
  groupId?: number | null;
  avatarUrl?: string | null;
}

export interface PlayerUpdateInput {
  name?: string;
  groupId?: number | null;
  avatarUrl?: string | null;
}

export interface MatchCreateInput {
  stage: MatchStage;
  groupId?: number | null;
  playerAId: number;
  playerBId: number;
  scheduledAt?: string | null;
  week?: number | null;
  day?: number | null;
}

export interface MatchUpdateInput {
  scheduledAt?: string | null;
  week?: number | null;
  day?: number | null;
  notes?: string | null;
}

export interface GoalInput {
  playerId: number;
  minute: number | null;
  ownGoal: boolean;
}

export interface ResultInput {
  scoreA: number;
  scoreB: number;
  winnerId: number | null;
  motmPlayerId: number | null;
  notes?: string | null;
  goals: GoalInput[];
  yellowA: number;
  yellowB: number;
  redA: number;
  redB: number;
}

export interface MatchFilters {
  stage?: MatchStage;
  groupId?: number;
  week?: number;
  status?: MatchStatus;
}

/**
 * Admin match listing params. {@code page} is 0-indexed. {@code size} is
 * clamped server-side to [1, 200].
 */
export interface AdminMatchQuery {
  stage?: MatchStage;
  status?: MatchStatus;
  page?: number;
  size?: number;
}

/**
 * Spring Data {@code Page<T>} shape — used by the paginated admin listing.
 * {@code content} holds the page rows; the rest drives pagination UI.
 */
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
