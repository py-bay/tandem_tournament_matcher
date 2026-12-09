import type { Match, TournamentState } from './types';

const DATA_MARKER = '=== Ab hier Daten für den Import (bitte nicht verändern) ===';

const num = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

function table(header: string[], rows: string[][], rightAlign: boolean[]): string {
    const widths = header.map((h, i) => Math.max(h.length, ...rows.map(r => r[i].length)));
    const fmt = (cells: string[]) =>
        cells.map((c, i) => (rightAlign[i] ? c.padStart(widths[i]) : c.padEnd(widths[i]))).join('   ').trimEnd();
    return [fmt(header), widths.map(w => '-'.repeat(w)).join('   '), ...rows.map(fmt)].join('\n');
}

export function exportFileName(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `tandem-turnier-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.txt`;
}

export function buildReport(state: TournamentState): string {
    const playerName = (id: string) => state.players.find(p => p.id === id)?.name ?? '?';
    const team = (id: string) => state.teams.find(t => t.id === id);
    const lines: string[] = [];

    lines.push(`TANDEM-TURNIER – Stand ${new Date().toLocaleString('de-DE')}`);
    const modus = state.mode === 'round_robin' ? 'Jeder gegen jeden' : 'Schweizer System';
    const status = { setup: 'Vorbereitung', active: 'läuft', completed: 'beendet' }[state.status];
    const rundenInfo = state.currentRound > 0
        ? `, Runde ${state.currentRound}${state.totalRounds ? ` von ${state.totalRounds}` : ''}`
        : '';
    lines.push(`Modus: ${modus}${rundenInfo} – ${status}`);
    if (state.weightedFirstGame) lines.push('Erste Partie zählt doppelt.');
    lines.push('');

    const sortedTeams = [...state.teams].sort((a, b) =>
        b.matchPoints - a.matchPoints || b.teamScore - a.teamScore || b.buchholz - a.buchholz);
    lines.push('TEAMWERTUNG  (MP = Mannschaftspunkte, Pkt = Brettpunkte, BH = Buchholz)');
    lines.push(table(
        ['#', 'Team', 'MP', 'Pkt', 'BH'],
        sortedTeams.map((t, i) => [String(i + 1), t.name, num(t.matchPoints), num(t.teamScore), num(t.buchholz)]),
        [true, false, true, true, true],
    ));
    lines.push('');

    const sortedPlayers = [...state.players].sort((a, b) =>
        b.individualScore - a.individualScore || b.wins - a.wins);
    lines.push('SPIELERWERTUNG  (S/R/N = Siege/Remis/Niederlagen)');
    lines.push(table(
        ['#', 'Spieler', 'Pkt', 'S/R/N'],
        sortedPlayers.map((p, i) => [String(i + 1), p.name, num(p.individualScore), `${p.wins}/${p.draws}/${p.losses}`]),
        [true, false, true, true],
    ));
    lines.push('');

    const total = state.weightedFirstGame ? 3 : 2;
    const describe = (m: Match): string[] => {
        const a = team(m.teamAId);
        if (m.teamBId === 'BYE') return [`Tisch ${m.tableNumber}: ${a?.name ?? '?'} – spielfrei`];
        const b = team(m.teamBId);
        const head = `Tisch ${m.tableNumber}: ${a?.name ?? '?'}  gegen  ${b?.name ?? '?'}`;
        if (!m.isCompleted || !m.result || !a || !b) return [`${head}  – noch kein Ergebnis`];
        const r = m.result;
        const b1Max = state.weightedFirstGame && r.board1 > 1 ? 2 : 1;
        const b2Max = state.weightedFirstGame && r.board2 > 1 ? 2 : 1;
        const sA = r.board1 + r.board2;
        return [
            `${head}   ${num(sA)} : ${num(total - sA)}`,
            `    ${playerName(a.player1Id)} – ${playerName(b.player1Id)}   ${num(r.board1)} : ${num(b1Max - r.board1)}`,
            `    ${playerName(a.player2Id)} – ${playerName(b.player2Id)}   ${num(r.board2)} : ${num(b2Max - r.board2)}`,
        ];
    };
    for (const round of state.rounds) {
        lines.push(`RUNDE ${round.number}`);
        for (const m of round.matches) lines.push(...describe(m));
        lines.push('');
    }

    lines.push('');
    lines.push(DATA_MARKER);
    lines.push(JSON.stringify(state));
    return lines.join('\n') + '\n';
}

export function parseImport(text: string): TournamentState {
    const idx = text.indexOf(DATA_MARKER);
    const json = idx >= 0 ? text.slice(idx + DATA_MARKER.length) : text;
    let data: unknown;
    try {
        data = JSON.parse(json.trim());
    } catch {
        throw new Error('Die Datei enthält keine lesbaren Turnierdaten.');
    }
    const s = data as Partial<TournamentState>;
    if (!s || !Array.isArray(s.players) || !Array.isArray(s.teams) || !Array.isArray(s.rounds) || !s.status) {
        throw new Error('Die Datei sieht nicht wie ein Turnier-Export aus.');
    }
    return s as TournamentState;
}

export function downloadReport(state: TournamentState): void {
    const blob = new Blob([buildReport(state)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
