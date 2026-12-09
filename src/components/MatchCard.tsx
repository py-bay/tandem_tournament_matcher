import { useState } from 'react';
import type { Match, Team } from '../lib/types';
import { useTournament } from '../context/TournamentContext';
import { Check, Pencil, X } from 'lucide-react';
import clsx from 'clsx';
import { fmtPoints } from '../lib/format';
import { firstBoardOf, scoreMatch, type Board } from '../lib/scoring';

interface MatchCardProps {
    match: Match;
    teamA: Team;
    teamB: Team;
}

function ChoiceButton({ selected, onClick, title, subtitle }: { selected: boolean; onClick: () => void; title: string; subtitle?: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={clsx(
                "min-h-14 px-2 py-2 rounded-lg border-2 text-center transition-colors flex flex-col items-center justify-center",
                selected
                    ? "bg-blue-500 border-blue-500 text-white"
                    : "bg-white border-slate-200 text-slate-700 active:bg-slate-100 hover:border-blue-300"
            )}
        >
            <span className="font-semibold text-sm leading-tight break-words w-full">{title}</span>
            {subtitle && <span className={clsx("text-xs", selected ? "text-blue-100" : "text-slate-400")}>{subtitle}</span>}
        </button>
    );
}

function BoardInput({ label, playerA, playerB, value, onChange }: {
    label: string; playerA: string; playerB: string; value: number | null; onChange: (v: number) => void;
}) {
    return (
        <div className="space-y-2">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
            <div className="grid grid-cols-3 gap-2">
                <ChoiceButton selected={value === 1} onClick={() => onChange(1)} title={playerA} subtitle="gewinnt" />
                <ChoiceButton selected={value === 0.5} onClick={() => onChange(0.5)} title="Remis" />
                <ChoiceButton selected={value === 0} onClick={() => onChange(0)} title={playerB} subtitle="gewinnt" />
            </div>
        </div>
    );
}

export function MatchCard({ match, teamA, teamB }: MatchCardProps) {
    const { state, submitMatchResult } = useTournament();
    const [isEditing, setIsEditing] = useState(!match.isCompleted);

    // Werte pro Brett ohne Gewichtung: 1 = Team A gewinnt, 0.5 = Remis, 0 = Team B gewinnt
    const [board1, setBoard1] = useState<number | null>(match.result?.board1 ?? null);
    const [board2, setBoard2] = useState<number | null>(match.result?.board2 ?? null);
    const [firstBoard, setFirstBoard] = useState<Board>(match.result ? firstBoardOf(match.result) : 'board1');

    const getPlayerName = (id: string) => state.players.find(p => p.id === id)?.name || '?';

    // Spielfrei
    if (teamB.id === 'BYE') {
        return (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="font-semibold text-slate-800">{teamA.name}</div>
                <div className="text-sm text-slate-500 mt-1">hat in dieser Runde spielfrei (zählt als Sieg)</div>
            </div>
        );
    }

    const a1 = getPlayerName(teamA.player1Id);
    const a2 = getPlayerName(teamA.player2Id);
    const b1 = getPlayerName(teamB.player1Id);
    const b2 = getPlayerName(teamB.player2Id);

    const tableLabel = <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tisch {match.tableNumber}</span>;

    // Fertiges Ergebnis anzeigen
    if (match.isCompleted && !isEditing && match.result) {
        const weighted = !!state.weightedFirstGame;
        const s = scoreMatch(match.result, weighted);
        const doubled = (b: Board) => weighted && s[b].max === 2 ? ' (×2)' : '';

        return (
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                    {tableLabel}
                    <button
                        onClick={() => setIsEditing(true)}
                        className="h-9 px-3 -mr-2 rounded-lg text-sm text-blue-600 hover:bg-blue-50 active:bg-blue-100 inline-flex items-center gap-1"
                    >
                        <Pencil className="w-4 h-4" /> Ändern
                    </button>
                </div>
                <div className="space-y-1">
                    {[{ name: teamA.name, score: s.a, won: s.a > s.b }, { name: teamB.name, score: s.b, won: s.b > s.a }].map(t => (
                        <div key={t.name} className="flex items-center justify-between gap-3">
                            <span className={clsx("truncate", t.won ? "font-bold text-slate-900" : "text-slate-700")}>{t.name}</span>
                            <span className={clsx("text-xl tabular-nums", t.won ? "font-bold text-slate-900" : "text-slate-500")}>{fmtPoints(t.score)}</span>
                        </div>
                    ))}
                </div>
                <div className="text-xs text-slate-500 bg-slate-50 rounded-lg p-2 space-y-1">
                    <div className="flex justify-between gap-2"><span className="truncate">Brett 1{doubled('board1')}: {a1} – {b1}</span><span className="font-mono shrink-0">{fmtPoints(s.board1.a)} : {fmtPoints(s.board1.b)}</span></div>
                    <div className="flex justify-between gap-2"><span className="truncate">Brett 2{doubled('board2')}: {a2} – {b2}</span><span className="font-mono shrink-0">{fmtPoints(s.board2.a)} : {fmtPoints(s.board2.b)}</span></div>
                </div>
                {weighted && match.result.firstBoardGuessed && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                        Aus älterer Version: welche Partie zuerst fertig war, ist nicht gespeichert – Brett 1 angenommen. Bitte über „Ändern“ prüfen und speichern.
                    </p>
                )}
            </div>
        );
    }

    const canSave = board1 !== null && board2 !== null;

    const handleSubmit = () => {
        if (board1 === null || board2 === null) return;
        submitMatchResult(match.id, state.weightedFirstGame ? { board1, board2, firstBoard } : { board1, board2 });
        setIsEditing(false);
    };

    // Ungespeicherte Auswahl verwerfen
    const handleCancel = () => {
        setBoard1(match.result?.board1 ?? null);
        setBoard2(match.result?.board2 ?? null);
        setFirstBoard(match.result ? firstBoardOf(match.result) : 'board1');
        setIsEditing(false);
    };

    const weight = (b: Board) => state.weightedFirstGame ? (firstBoard === b ? ' · zählt doppelt' : ' · zählt einfach') : '';

    return (
        <div className="bg-white border-2 border-blue-200 rounded-xl p-4 shadow-sm space-y-4">
            <div className="space-y-1">
                {tableLabel}
                <div className="font-semibold text-slate-800 leading-snug">
                    {teamA.name}
                    <span className="text-slate-400 font-normal"> gegen </span>
                    {teamB.name}
                </div>
            </div>

            {state.weightedFirstGame && (
                <div className="space-y-2">
                    <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Welche Partie war zuerst fertig?</div>
                    <div className="grid grid-cols-2 gap-2">
                        <ChoiceButton selected={firstBoard === 'board1'} onClick={() => setFirstBoard('board1')} title="Brett 1" subtitle={`${a1} – ${b1}`} />
                        <ChoiceButton selected={firstBoard === 'board2'} onClick={() => setFirstBoard('board2')} title="Brett 2" subtitle={`${a2} – ${b2}`} />
                    </div>
                </div>
            )}

            <BoardInput label={`Brett 1: ${a1} – ${b1}${weight('board1')}`} playerA={a1} playerB={b1} value={board1} onChange={setBoard1} />
            <BoardInput label={`Brett 2: ${a2} – ${b2}${weight('board2')}`} playerA={a2} playerB={b2} value={board2} onChange={setBoard2} />

            <div className="flex gap-2">
                {match.isCompleted && (
                    <button
                        onClick={handleCancel}
                        className="h-12 px-4 rounded-lg border border-slate-200 text-slate-600 active:bg-slate-100 inline-flex items-center gap-1"
                    >
                        <X className="w-4 h-4" /> Abbrechen
                    </button>
                )}
                <button
                    onClick={handleSubmit}
                    disabled={!canSave}
                    className="flex-1 h-12 btn btn-primary justify-center disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <Check className="w-5 h-5" />
                    {canSave ? 'Ergebnis speichern' : 'Beide Bretter auswählen'}
                </button>
            </div>
        </div>
    );
}
