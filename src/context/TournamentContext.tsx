import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Player, Team, TournamentState, MatchResult } from '../lib/types';
import { generateRound } from '../lib/matchmaking';
import { computeStats, migrateState } from '../lib/scoring';
import { downloadReport } from '../lib/exportImport';

interface TournamentContextType {
    state: TournamentState;
    addPlayer: (name: string) => void;
    removePlayer: (id: string) => void;
    createTeams: (pairs: [string, string][]) => void;
    startTournament: (mode: 'swiss' | 'round_robin', totalRounds?: number) => void;
    nextRound: () => void;
    submitMatchResult: (matchId: string, result: MatchResult) => void;
    disbandTeam: (teamId: string) => void;
    resetTournament: () => void;
    toggleWeightedFirstGame: () => void;
    importState: (state: TournamentState) => void;
}

const TournamentContext = createContext<TournamentContextType | undefined>(undefined);

const INITIAL_STATE: TournamentState = {
    name: 'Tandem Tournament',
    players: [],
    teams: [],
    rounds: [],
    currentRound: 0,
    status: 'setup',
    mode: 'swiss',
    weightedFirstGame: false,
};

/** Gespeicherten/importierten Stand ins aktuelle Format bringen und Wertungen neu berechnen. */
function loadState(saved: Partial<TournamentState>): TournamentState {
    return computeStats(migrateState({ ...INITIAL_STATE, ...saved }));
}

export function TournamentProvider({ children }: { children: React.ReactNode }) {
    const [state, setState] = useState<TournamentState>(() => {
        try {
            const saved = localStorage.getItem('tandem_tournament_state');
            return saved ? loadState(JSON.parse(saved)) : INITIAL_STATE;
        } catch {
            return INITIAL_STATE;
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem('tandem_tournament_state', JSON.stringify(state));
        } catch {
            // z. B. privater Modus: App funktioniert weiter, Sicherung über "Sichern"
        }
    }, [state]);

    const addPlayer = (name: string) => {
        const newPlayer: Player = {
            id: crypto.randomUUID(),
            name,
            individualScore: 0,
            matchesPlayed: 0,
            wins: 0,
            losses: 0,
            draws: 0,
        };
        setState(prev => ({ ...prev, players: [...prev.players, newPlayer] }));
    };

    const removePlayer = (id: string) => {
        setState(prev => ({
            ...prev,
            players: prev.players.filter(p => p.id !== id)
        }));
    };

    const createTeams = (pairs: [string, string][]) => {
        const newTeams: Team[] = pairs.map(([p1Id, p2Id]) => {
            const p1 = state.players.find(p => p.id === p1Id);
            const p2 = state.players.find(p => p.id === p2Id);
            return {
                id: crypto.randomUUID(),
                name: `${p1?.name} & ${p2?.name}`,
                player1Id: p1Id,
                player2Id: p2Id,
                teamScore: 0,
                matchPoints: 0,
                buchholz: 0,
                matchesPlayed: 0,
                active: true
            };
        });
        setState(prev => ({ ...prev, teams: [...prev.teams, ...newTeams] }));
    };

    const disbandTeam = (teamId: string) => {
        setState(prev => ({
            ...prev,
            teams: prev.teams.filter(t => t.id !== teamId)
        }));
    };

    const startTournament = (mode: 'swiss' | 'round_robin', totalRounds?: number) => {
        if (state.teams.length < 2) return;

        // For Round Robin, total rounds is usually teams.length - 1 (if even) or teams.length (if odd)
        // But we can let the generator handle the logic or just pass it through.
        // If mode is round_robin, we might ignore totalRounds or use it as a limit.

        const round1 = generateRound(1, state.teams, [], mode, totalRounds);
        setState(prev => ({
            ...prev,
            status: 'active',
            currentRound: 1,
            mode,
            totalRounds,
            rounds: [{ number: 1, matches: round1, isCompleted: false }]
        }));
    };

    const submitMatchResult = (matchId: string, result: MatchResult) => {
        setState(prev => {
            const newRounds = prev.rounds.map(r => ({
                ...r,
                matches: r.matches.map(m => m.id === matchId ? { ...m, result, isCompleted: true } : m)
            }));

            // Check if round is complete
            const currentRoundObj = newRounds.find(r => r.number === prev.currentRound);
            if (currentRoundObj) {
                currentRoundObj.isCompleted = currentRoundObj.matches.every(m => m.isCompleted);
            }

            const stateWithResults = { ...prev, rounds: newRounds };
            return computeStats(stateWithResults);
        });
    };

    const nextRound = () => {
        setState(prev => {
            // Check limits
            let maxRounds = Infinity;
            if (prev.mode === 'swiss' && prev.totalRounds) {
                maxRounds = prev.totalRounds;
            } else if (prev.mode === 'round_robin') {
                const n = prev.teams.filter(t => t.active).length;
                maxRounds = n % 2 === 0 ? n - 1 : n;
            }

            if (prev.currentRound >= maxRounds) {
                return { ...prev, status: 'completed' };
            }

            const nextRoundNum = prev.currentRound + 1;
            const newMatches = generateRound(nextRoundNum, prev.teams, prev.rounds, prev.mode, prev.totalRounds);
            return {
                ...prev,
                currentRound: nextRoundNum,
                rounds: [...prev.rounds, { number: nextRoundNum, matches: newMatches, isCompleted: false }]
            };
        });
    };

    const resetTournament = () => {
        const answer = prompt(
            'Turnier komplett löschen?\n\n' +
            'Alle Spieler, Teams und Ergebnisse gehen verloren. ' +
            'Vorher wird automatisch eine Sicherungsdatei heruntergeladen.\n\n' +
            'Zum Bestätigen bitte RESET eintippen:'
        );
        if (answer === null) return;
        if (answer.trim().toUpperCase() !== 'RESET') {
            alert('Nicht gelöscht – es wurde nicht RESET eingetippt.');
            return;
        }
        downloadReport(state);
        setState(INITIAL_STATE);
    };

    const toggleWeightedFirstGame = () => {
        setState(prev => {
            const newState = { ...prev, weightedFirstGame: !prev.weightedFirstGame };
            return computeStats(newState);
        });
    };

    const importState = (imported: TournamentState) => {
        setState(loadState(imported));
    };

    return (
        <TournamentContext.Provider value={{ importState, state, addPlayer, removePlayer, createTeams, startTournament, nextRound, submitMatchResult, disbandTeam, resetTournament, toggleWeightedFirstGame }}>
            {children}
        </TournamentContext.Provider>
    );
}

export function useTournament() {
    const context = useContext(TournamentContext);
    if (context === undefined) {
        throw new Error('useTournament must be used within a TournamentProvider');
    }
    return context;
}
