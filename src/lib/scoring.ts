import type { Match, MatchResult, TournamentState } from './types';

export type Board = 'board1' | 'board2';

/** Das Brett, das doppelt zählt (nur relevant, wenn weightedFirstGame an ist). */
export function firstBoardOf(result: MatchResult): Board {
    return result.firstBoard ?? 'board1';
}

/** Gewicht eines Bretts: 2 für die zuerst beendete Partie im Doppel-Modus, sonst 1. */
export function boardWeight(result: MatchResult, board: Board, weighted: boolean): number {
    return weighted && firstBoardOf(result) === board ? 2 : 1;
}

export interface BoardScore {
    a: number;
    b: number;
    max: number;
}

export interface MatchScore {
    a: number;
    b: number;
    board1: BoardScore;
    board2: BoardScore;
}

/** Gewichtete Punkte für Team A und Team B, gesamt und pro Brett. */
export function scoreMatch(result: MatchResult, weighted: boolean): MatchScore {
    const board = (b: Board): BoardScore => {
        const max = boardWeight(result, b, weighted);
        const a = result[b] * max;
        return { a, b: max - a, max };
    };
    const board1 = board('board1');
    const board2 = board('board2');
    return { a: board1.a + board2.a, b: board1.b + board2.b, board1, board2 };
}

/** Spielfrei zählt wie bisher 2 Brettpunkte, unabhängig vom Modus. */
const BYE_POINTS = 2;

/**
 * Frühere Versionen haben im Doppel-Modus bereits gewichtete Werte gespeichert
 * (0/1/2 für das doppelte Brett, 0/½/1 für das andere) und nicht, welches Brett
 * doppelt zählte. Hier wird daraus das rohe Ergebnis plus `firstBoard`.
 * Sind beide Werte 0 oder 1, lässt sich das doppelte Brett nicht bestimmen:
 * dann wird Brett 1 angenommen (war die Vorauswahl) und das Ergebnis als
 * geraten markiert. Die Teampunkte sind für beide Lesarten gleich, die
 * Brettanzeige und die Einzelpunkte des Gegners nicht.
 */
function migrateLegacyResult(r: MatchResult): MatchResult {
    let firstBoard: Board = 'board1';
    let firstBoardGuessed = false;
    if (r.board1 > 1) firstBoard = 'board1';
    else if (r.board2 > 1) firstBoard = 'board2';
    else if (r.board1 === 0.5) firstBoard = 'board2';
    else if (r.board2 === 0.5) firstBoard = 'board1';
    else firstBoardGuessed = true;
    return { ...r, [firstBoard]: r[firstBoard] / 2, firstBoard, ...(firstBoardGuessed && { firstBoardGuessed }) };
}

function isLegacyWeighted(state: TournamentState, m: Match): boolean {
    return !!state.weightedFirstGame && m.teamBId !== 'BYE' && !!m.result && m.result.firstBoard === undefined;
}

export function migrateState(state: TournamentState): TournamentState {
    if (!state.rounds.some(r => r.matches.some(m => isLegacyWeighted(state, m)))) return state;
    return {
        ...state,
        rounds: state.rounds.map(r => ({
            ...r,
            matches: r.matches.map(m => isLegacyWeighted(state, m) ? { ...m, result: migrateLegacyResult(m.result!) } : m),
        })),
    };
}

/** Berechnet alle Team- und Spielerwertungen neu aus den eingetragenen Ergebnissen. */
export function computeStats(state: TournamentState): TournamentState {
    const weighted = !!state.weightedFirstGame;
    const playersMap = new Map(state.players.map(p => [p.id, { ...p, individualScore: 0, wins: 0, losses: 0, draws: 0, matchesPlayed: 0 }]));
    const teamsMap = new Map(state.teams.map(t => [t.id, { ...t, teamScore: 0, matchPoints: 0, matchesPlayed: 0, buchholz: 0 }]));
    const total = weighted ? 3 : 2;

    const addMatchPoints = (team: { matchPoints: number }, points: number) => {
        // Im Doppel-Modus sind Mannschaftspunkte = Brettpunkte
        if (weighted) team.matchPoints += points;
        else if (points > total / 2) team.matchPoints += 2;
        else if (points === total / 2) team.matchPoints += 1;
    };

    const addPlayer = (playerId: string, points: number, max: number) => {
        const p = playersMap.get(playerId);
        if (!p) return;
        p.matchesPlayed += 1;
        p.individualScore += points;
        if (points === max) p.wins += 1;
        else if (points === max / 2) p.draws += 1;
        else p.losses += 1;
    };

    for (const round of state.rounds) {
        for (const match of round.matches) {
            if (!match.isCompleted || !match.result) continue;
            const teamA = teamsMap.get(match.teamAId);

            if (match.teamBId === 'BYE') {
                if (!teamA) continue;
                teamA.teamScore += BYE_POINTS;
                teamA.matchesPlayed += 1;
                teamA.matchPoints += BYE_POINTS;
                addPlayer(teamA.player1Id, 1, 1);
                addPlayer(teamA.player2Id, 1, 1);
                continue;
            }

            const teamB = teamsMap.get(match.teamBId);
            const s = scoreMatch(match.result, weighted);

            if (teamA) {
                teamA.teamScore += s.a;
                teamA.matchesPlayed += 1;
                addMatchPoints(teamA, s.a);
                addPlayer(teamA.player1Id, s.board1.a, s.board1.max);
                addPlayer(teamA.player2Id, s.board2.a, s.board2.max);
            }
            if (teamB) {
                teamB.teamScore += s.b;
                teamB.matchesPlayed += 1;
                addMatchPoints(teamB, s.b);
                addPlayer(teamB.player1Id, s.board1.b, s.board1.max);
                addPlayer(teamB.player2Id, s.board2.b, s.board2.max);
            }
        }
    }

    // Buchholz: Summe der Brettpunkte aller Gegner
    for (const round of state.rounds) {
        for (const match of round.matches) {
            if (match.teamBId === 'BYE') continue;
            const teamA = teamsMap.get(match.teamAId);
            const teamB = teamsMap.get(match.teamBId);
            if (teamA && teamB) {
                teamA.buchholz += teamB.teamScore;
                teamB.buchholz += teamA.teamScore;
            }
        }
    }

    return {
        ...state,
        players: Array.from(playersMap.values()),
        teams: Array.from(teamsMap.values()),
    };
}
