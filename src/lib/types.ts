export interface Player {
  id: string;
  name: string;
  individualScore: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface Team {
  id: string;
  name: string; // "Player A & Player B" or custom
  player1Id: string;
  player2Id: string;
  teamScore: number; // Primary ranking metric
  matchPoints: number; // 2 for win, 1 for draw, 0 for loss (Match outcome)
  buchholz: number; // Tie-breaker
  matchesPlayed: number;
  active: boolean;
}

export interface MatchResult {
  board1: number; // Sicht Team A, ungewichtet: 1 = Sieg, 0.5 = Remis, 0 = Niederlage
  board2: number;
  firstBoard?: 'board1' | 'board2'; // zuerst beendete Partie (zählt doppelt, wenn weightedFirstGame)
  firstBoardGuessed?: boolean; // aus altem Spielstand übernommen, firstBoard nur angenommen
}

export interface Match {
  id: string;
  round: number;
  teamAId: string;
  teamBId: string;
  result?: MatchResult;
  isCompleted: boolean;
  tableNumber: number;
}

export interface Round {
  number: number;
  matches: Match[];
  isCompleted: boolean;
}

export interface TournamentState {
  name: string;
  players: Player[];
  teams: Team[];
  rounds: Round[];
  currentRound: number;
  status: 'setup' | 'active' | 'completed';
  mode: 'swiss' | 'round_robin';
  totalRounds?: number;
  weightedFirstGame?: boolean;
}
