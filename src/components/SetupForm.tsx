import React, { useState } from 'react';
import { useTournament } from '../context/TournamentContext';
import { UserPlus, X } from 'lucide-react';

export function SetupForm() {
    const { state, addPlayer, removePlayer } = useTournament();
    const [name, setName] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim()) {
            addPlayer(name.trim());
            setName('');
        }
    };

    return (
        <div className="card space-y-4 sm:space-y-6">
            <div>
                <h2 className="text-lg font-semibold text-slate-800">1. Spieler eintragen</h2>
                <p className="text-slate-500 text-sm">Alle Teilnehmer nacheinander eintragen.</p>
            </div>

            <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Name eingeben…"
                    enterKeyHint="done"
                    autoComplete="off"
                    className="input flex-1 h-12 text-base"
                    autoFocus
                />
                <button type="submit" className="btn btn-primary h-12 shrink-0 disabled:opacity-40" disabled={!name.trim()}>
                    <UserPlus className="w-4 h-4" />
                    <span className="hidden sm:inline">Hinzufügen</span>
                </button>
            </form>

            {state.players.length > 0 && (
                <div className="text-xs text-slate-500">{state.players.length} Spieler</div>
            )}
            <div className="flex flex-wrap gap-2">
                {state.players.length === 0 && (
                    <p className="text-slate-400 text-sm italic w-full text-center py-4">Noch keine Spieler.</p>
                )}
                {state.players.map(player => (
                    <div key={player.id} className="bg-slate-100 text-slate-700 pl-3 pr-1 py-1 rounded-full text-sm font-medium flex items-center gap-1">
                        {player.name}
                        <button
                            onClick={() => removePlayer(player.id)}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 active:bg-red-50 transition-colors"
                            aria-label={`${player.name} entfernen`}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
