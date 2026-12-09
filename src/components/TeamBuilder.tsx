import { useState } from 'react';
import { useTournament } from '../context/TournamentContext';
import { Users, Play, Trash2 } from 'lucide-react';
import clsx from 'clsx';

export function TeamBuilder() {
    const { state, createTeams, disbandTeam, startTournament, toggleWeightedFirstGame } = useTournament();
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const [mode, setMode] = useState<'swiss' | 'round_robin'>('swiss');
    // Als Text, damit das Feld beim Tippen leer sein darf; gültig gemacht wird beim Verlassen und beim Start
    const [rounds, setRounds] = useState('5');
    const roundCount = Math.min(20, Math.max(1, parseInt(rounds) || 1));

    // Filter players who are already in a team
    const teamedPlayerIds = new Set(state.teams.flatMap(t => [t.player1Id, t.player2Id]));
    const availablePlayers = state.players.filter(p => !teamedPlayerIds.has(p.id));

    const toggleSelection = (id: string) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(prev => prev.filter(pid => pid !== id));
        } else {
            if (selectedIds.length < 2) {
                setSelectedIds(prev => [...prev, id]);
            }
        }
    };

    const handleCreateTeam = () => {
        if (selectedIds.length === 2) {
            createTeams([[selectedIds[0], selectedIds[1]]]);
            setSelectedIds([]);
        }
    };

    const handleStart = () => {
        const lonely = availablePlayers.length;
        const msg = `Turnier mit ${state.teams.length} Teams starten?\n\n` +
            (lonely > 0 ? `Achtung: ${lonely} Spieler ${lonely === 1 ? 'hat' : 'haben'} noch kein Team und spielen nicht mit.\n\n` : '') +
            'Danach können Spieler und Teams nicht mehr geändert werden.';
        if (!confirm(msg)) return;
        startTournament(mode, mode === 'swiss' ? roundCount : undefined);
    };

    return (
        <div className="card space-y-5 sm:space-y-6">
            <div>
                <h2 className="text-lg font-semibold text-slate-800">2. Teams bilden</h2>
                <p className="text-slate-500 text-sm">Zwei Spieler antippen, dann „Team bilden“. Der erste spielt an Brett 1.</p>
            </div>

            {/* Available Players */}
            <div className="space-y-2">
                <h3 className="text-sm font-medium text-slate-700">Noch ohne Team ({availablePlayers.length})</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {availablePlayers.length === 0 && state.players.length > 0 && (
                        <p className="text-slate-400 text-sm italic col-span-full">Alle Spieler sind in Teams.</p>
                    )}
                    {availablePlayers.length === 0 && state.players.length === 0 && (
                        <p className="text-slate-400 text-sm italic col-span-full">Erst oben Spieler eintragen.</p>
                    )}

                    {availablePlayers.map(player => (
                        <button
                            key={player.id}
                            onClick={() => toggleSelection(player.id)}
                            className={clsx(
                                "min-h-12 px-3 py-2 rounded-lg text-sm font-medium border-2 transition-all text-left flex items-center justify-between gap-2",
                                selectedIds.includes(player.id)
                                    ? "bg-blue-50 border-blue-500 text-blue-700"
                                    : "bg-white border-slate-200 text-slate-700 hover:border-blue-300 active:bg-slate-50"
                            )}
                        >
                            <span className="truncate">{player.name}</span>
                            {selectedIds.includes(player.id) && <span className="text-xs bg-blue-500 text-white rounded px-1.5 py-0.5 shrink-0">B{selectedIds.indexOf(player.id) + 1}</span>}
                        </button>
                    ))}
                </div>
            </div>

            {/* Action Area */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="text-sm text-slate-500">
                    {selectedIds.length === 2 ? (
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-slate-700">
                                {state.players.find(p => p.id === selectedIds[0])?.name} (Brett 1) & {state.players.find(p => p.id === selectedIds[1])?.name} (Brett 2)
                            </span>
                            <button
                                onClick={() => setSelectedIds(prev => [prev[1], prev[0]])}
                                className="h-8 px-2 rounded text-xs text-blue-600 bg-blue-50 active:bg-blue-100"
                                title="Brett 1 und 2 tauschen"
                            >
                                Bretter tauschen
                            </button>
                        </div>
                    ) : (
                        <span>Noch {2 - selectedIds.length} Spieler antippen</span>
                    )}
                </div>
                <button
                    onClick={handleCreateTeam}
                    disabled={selectedIds.length !== 2}
                    className="btn btn-primary h-12 justify-center w-full sm:w-auto disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <Users className="w-4 h-4" />
                    Team bilden
                </button>
            </div>

            {/* Teams List */}
            <div className="space-y-2">
                <h3 className="text-sm font-medium text-slate-700">Teams ({state.teams.length})</h3>
                <div className="space-y-2">
                    {state.teams.length === 0 && (
                        <p className="text-slate-400 text-sm italic">Noch keine Teams.</p>
                    )}
                    {state.teams.map(team => (
                        <div key={team.id} className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-1 py-2">
                            <div className="flex items-center gap-3">
                                <div className="hidden sm:block bg-white p-2 rounded-full border border-slate-200">
                                    <Users className="w-4 h-4 text-slate-400" />
                                </div>
                                <div>
                                    <div className="font-medium text-slate-800">{team.name}</div>
                                    <div className="text-xs text-slate-500">
                                        Brett 1: {state.players.find(p => p.id === team.player1Id)?.name} · Brett 2: {state.players.find(p => p.id === team.player2Id)?.name}
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => disbandTeam(team.id)}
                                className="text-slate-400 hover:text-red-500 w-11 h-11 flex items-center justify-center hover:bg-red-50 active:bg-red-50 rounded-lg transition-colors shrink-0"
                                title="Team auflösen"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Einstellungen */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
                <h3 className="text-sm font-medium text-slate-700">Einstellungen</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Modus</label>
                        <select
                            value={mode}
                            onChange={(e) => setMode(e.target.value as 'swiss' | 'round_robin')}
                            className="input h-12 text-base bg-white"
                        >
                            <option value="swiss">Schweizer System</option>
                            <option value="round_robin">Jeder gegen jeden</option>
                        </select>
                    </div>
                    {mode === 'swiss' && (
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Anzahl Runden</label>
                            <input
                                type="number"
                                min={1}
                                max={20}
                                value={rounds}
                                onChange={(e) => setRounds(e.target.value)}
                                onBlur={() => setRounds(String(roundCount))}
                                inputMode="numeric"
                                className="input h-12 text-base"
                            />
                        </div>
                    )}
                    <div className="col-span-full pt-2">
                        <label className="flex items-start gap-3 p-3 border rounded-lg hover:bg-slate-50 cursor-pointer transition-colors">
                            <input
                                type="checkbox"
                                checked={state.weightedFirstGame || false}
                                onChange={toggleWeightedFirstGame}
                                className="mt-0.5 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            <div>
                                <span className="block text-sm font-medium text-slate-700">Erste fertige Partie zählt doppelt</span>
                                <span className="block text-xs text-slate-500 mt-0.5">
                                    Die Partie, die zuerst fertig ist, bringt 2 Punkte, die andere 1 Punkt (Ergebnisse wie 3:0, 2:1 …).
                                </span>
                            </div>
                        </label>
                    </div>
                </div>
            </div>

            {/* Turnier starten */}
            <div className="pt-6 border-t border-slate-200">
                <button
                    onClick={handleStart}
                    disabled={state.teams.length < 2}
                    className="w-full btn btn-primary justify-center h-14 text-lg disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <Play className="w-5 h-5" />
                    Turnier starten
                </button>
                {state.teams.length < 2 && (
                    <p className="text-center text-xs text-slate-400 mt-2">Mindestens 2 Teams nötig.</p>
                )}
            </div>
        </div>
    );
}
