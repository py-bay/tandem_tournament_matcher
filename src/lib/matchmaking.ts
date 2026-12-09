import type { Team, Match, Round } from './types';

export function generateRound(roundNumber: number, teams: Team[], previousRounds: Round[], mode: 'swiss' | 'round_robin' = 'swiss', totalRounds?: number): Match[] {
    if (mode === 'round_robin') {
        return generateRoundRobin(roundNumber, teams);
    } else {
        return generateSwissRound(roundNumber, teams, previousRounds, totalRounds);
    }
}

function generateRoundRobin(roundNumber: number, teams: Team[]): Match[] {
    // Stable sort to ensure consistent indices
    const sortedTeams = [...teams].filter(t => t.active).sort((a, b) => a.id.localeCompare(b.id));

    if (sortedTeams.length % 2 !== 0) {
        // Add a dummy team for Bye logic if needed, or just handle odd count
        // For simplicity, let's treat the "Bye" as a virtual team if we want to show it,
        // or just skip the pairing.
        // The user wants to see the Bye usually.
        // Let's add a placeholder for the algorithm
        // But we can't easily add a "fake" team that matches the Team interface without clutter.
        // Let's just use indices.
    }

    const n = sortedTeams.length;
    const isOdd = n % 2 !== 0;

    // Indices 0 to totalSlots - 1
    // If isOdd, the last slot is the "Bye" slot.

    const matches: Match[] = [];

    // Berger table / Circle method
    // Fixed position: 0
    // Rotating positions: 1 .. totalSlots - 1

    // For round r (1-based):
    // Shift amount = r - 1

    // Map current positions to original indices
    // Position 0 is always index 0 (if not odd? If odd, index 0 is just a team)
    // Actually, let's just use the standard algorithm:
    // Array of team indices: [0, 1, 2, ..., n-1] (plus a -1 for bye if odd)

    const indices = sortedTeams.map((_, i) => i);
    if (isOdd) indices.push(-1); // -1 represents Bye

    const numTeams = indices.length; // Now even
    const numRounds = numTeams - 1;

    // If roundNumber > numRounds, we cycle or stop? 
    // Usually Round Robin is 1 set of rounds. Double Round Robin is 2 sets.
    // Let's assume single Round Robin for now.
    // If roundNumber > numRounds, we return empty or cycle?
    // Let's cycle for "infinite" play if requested, but standard is stop.
    // But the context allows "nextRound" indefinitely.
    // Let's wrap around: (roundNumber - 1) % numRounds + 1

    const effectiveRound = (roundNumber - 1) % numRounds;

    // Rotate indices for the current round
    // We keep index 0 fixed, and rotate the rest (1..end)
    // Rotation amount = effectiveRound

    const movingIndices = indices.slice(1);
    // Rotate right by effectiveRound? Or left?
    // Standard: Rotate clockwise (right)
    // [1, 2, 3] -> shift 1 -> [3, 1, 2]

    for (let k = 0; k < effectiveRound; k++) {
        const last = movingIndices.pop();
        if (last !== undefined) movingIndices.unshift(last);
    }

    const currentIndices = [indices[0], ...movingIndices];

    // Pair: (0, N-1), (1, N-2), ...
    const half = numTeams / 2;
    for (let i = 0; i < half; i++) {
        const idx1 = currentIndices[i];
        const idx2 = currentIndices[numTeams - 1 - i];

        // If either is -1, it's a Bye
        if (idx1 === -1 || idx2 === -1) {
            const teamIdx = idx1 === -1 ? idx2 : idx1;
            const team = sortedTeams[teamIdx];
            matches.push({
                id: crypto.randomUUID(),
                round: roundNumber,
                teamAId: team.id,
                teamBId: 'BYE',
                isCompleted: true,
                result: { board1: 1, board2: 1 },
                tableNumber: 0
            });
        } else {
            const team1 = sortedTeams[idx1];
            const team2 = sortedTeams[idx2];
            matches.push({
                id: crypto.randomUUID(),
                round: roundNumber,
                teamAId: team1.id,
                teamBId: team2.id,
                isCompleted: false,
                tableNumber: matches.filter(m => m.teamBId !== 'BYE').length + 1
            });
        }
    }

    return matches;
}

function shuffle<T>(items: T[]): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Gemeinsames Rechenbudget einer Auslosung, damit sie auch bei vielen Teams sofort fertig ist. */
interface Budget { left: number }

/**
 * Lassen sich auf den noch offenen Paarungen `rounds` weitere Runden ohne
 * Wiederholung spielen? (`rounds` disjunkte perfekte Matchings in `open`)
 * Geht das Budget aus, wird optimistisch "ja" angenommen.
 */
function canContinue(open: boolean[][], rounds: number, budget: Budget): boolean {
    if (rounds === 0) return true;
    const n = open.length;
    const used = new Array<boolean>(n).fill(false);
    const matched: [number, number][] = [];

    const search = (): boolean => {
        if (--budget.left < 0) return true;
        // Team mit den wenigsten offenen Gegnern zuerst
        let best = -1;
        let bestCount = Infinity;
        for (let i = 0; i < n; i++) {
            if (used[i]) continue;
            let c = 0;
            for (let j = 0; j < n; j++) if (j !== i && !used[j] && open[i][j]) c++;
            if (c < bestCount) { best = i; bestCount = c; }
        }
        if (best === -1) {
            for (const [a, b] of matched) open[a][b] = open[b][a] = false;
            const ok = canContinue(open, rounds - 1, budget);
            for (const [a, b] of matched) open[a][b] = open[b][a] = true;
            return ok;
        }
        if (bestCount === 0) return false;
        used[best] = true;
        for (let j = 0; j < n; j++) {
            if (used[j] || !open[best][j]) continue;
            used[j] = true;
            matched.push([best, j]);
            if (search()) return true;
            matched.pop();
            used[j] = false;
        }
        used[best] = false;
        return false;
    };

    return search();
}

/**
 * Paart in Tabellenreihenfolge: das beste freie Team bekommt den nächstplatzierten
 * Gegner, gegen den es noch nicht gespielt hat. Führt das weiter unten in eine
 * Sackgasse, wird zurückgegangen. Höchstens `allowedRepeats` bereits gespielte
 * Paarungen sind erlaubt. Mit `lookahead` > 0 wird eine Paarung nur genommen, wenn
 * danach noch so viele Runden ohne Wiederholung möglich bleiben.
 */
function pairUp(ids: string[], played: Set<string>, noBye: Set<string>, allowedRepeats: number, lookahead: number): [string, string][] | null {
    const budget: Budget = { left: 50_000 };
    const pairs: [string, string][] = [];
    const used = new Set<string>();

    const leafOk = () => {
        if (lookahead === 0) return true;
        const thisRound = new Set(pairs.map(([a, b]) => pairKey(a, b)));
        const open = ids.map(a => ids.map(b => a !== b && !played.has(pairKey(a, b)) && !thisRound.has(pairKey(a, b))));
        return canContinue(open, lookahead, budget);
    };

    const search = (repeatsLeft: number): boolean => {
        if (--budget.left < 0) return false;
        const top = ids.find(id => !used.has(id));
        if (!top) return leafOk();
        used.add(top);
        for (const opp of ids) {
            if (used.has(opp)) continue;
            if ((top === 'BYE' && noBye.has(opp)) || (opp === 'BYE' && noBye.has(top))) continue;
            const repeat = played.has(pairKey(top, opp));
            if (repeat && repeatsLeft === 0) continue;
            used.add(opp);
            pairs.push([top, opp]);
            if (search(repeatsLeft - (repeat ? 1 : 0))) return true;
            pairs.pop();
            used.delete(opp);
        }
        used.delete(top);
        return false;
    };

    return search(allowedRepeats) ? pairs : null;
}

function generateSwissRound(roundNumber: number, teams: Team[], previousRounds: Round[], totalRounds?: number): Match[] {
    // Nach Punkten, dann Buchholz; bei Gleichstand zufällig (erst mischen, dann stabil sortieren)
    const ranked = shuffle(teams.filter(t => t.active))
        .sort((a, b) => b.teamScore - a.teamScore || b.buchholz - a.buchholz);

    // Spielfrei wird wie ein Gegner ganz unten in der Tabelle behandelt: so bekommt es das
    // schwächste Team, und "nicht zweimal gegeneinander" heißt auch "nicht zweimal spielfrei".
    const ids = ranked.map(t => t.id);
    if (ids.length % 2 !== 0) ids.push('BYE');

    const played = new Set<string>();
    const byes = new Map<string, number>();
    for (const r of previousRounds) {
        for (const m of r.matches) {
            played.add(pairKey(m.teamAId, m.teamBId));
            if (m.teamBId === 'BYE') byes.set(m.teamAId, (byes.get(m.teamAId) ?? 0) + 1);
        }
    }
    // Erneut spielfrei nur, wer nicht schon mehr Freilose hat als andere (relevant erst bei mehr Runden als Gegnern)
    const fewestByes = Math.min(...ranked.map(t => byes.get(t.id) ?? 0));
    const noBye = new Set(ranked.filter(t => (byes.get(t.id) ?? 0) > fewestByes).map(t => t.id));

    // Wie viele Runden nach dieser noch ohne Wiederholung gehen sollen (höchstens bis jeder gegen jeden)
    const roundsLeft = Math.max(0, Math.min((totalRounds ?? roundNumber) - roundNumber, ids.length - 1 - roundNumber));

    // Erst ohne Wiederholung (mit möglichst weiter Vorausschau), sonst mit so wenigen wie
    // möglich. Mit allowedRepeats = Anzahl Paarungen ist alles erlaubt, dort gibt es sicher ein Ergebnis.
    let pairs: [string, string][] | null = null;
    for (let lookahead = roundsLeft; !pairs && lookahead >= 0; lookahead--) {
        pairs = pairUp(ids, played, noBye, 0, lookahead);
    }
    for (let allowedRepeats = 1; !pairs && allowedRepeats <= ids.length / 2; allowedRepeats++) {
        pairs = pairUp(ids, played, noBye, allowedRepeats, 0);
    }

    const matches: Match[] = [];
    for (const [a, b] of pairs ?? []) {
        if (a === 'BYE' || b === 'BYE') {
            matches.unshift({
                id: crypto.randomUUID(),
                round: roundNumber,
                teamAId: a === 'BYE' ? b : a,
                teamBId: 'BYE',
                isCompleted: true,
                result: { board1: 1, board2: 1 }, // Automatic win (2 points)
                tableNumber: 0
            });
        } else {
            matches.push({
                id: crypto.randomUUID(),
                round: roundNumber,
                teamAId: a,
                teamBId: b,
                isCompleted: false,
                tableNumber: matches.filter(m => m.teamBId !== 'BYE').length + 1
            });
        }
    }
    return matches;
}
