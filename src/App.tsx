import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { TournamentProvider, useTournament } from './context/TournamentContext';
import { Layout } from './components/Layout';
import { SetupForm } from './components/SetupForm';
import { TeamBuilder } from './components/TeamBuilder';
import { MatchCard } from './components/MatchCard';
import { StandingsTable } from './components/StandingsTable';
import { Trophy, AlertCircle, ArrowRight, Flag, Trash2 } from 'lucide-react';
import clsx from 'clsx';

function ResetButton() {
  const { resetTournament } = useTournament();
  return (
    <button onClick={resetTournament} className="h-11 px-4 rounded-lg btn-danger inline-flex items-center gap-2 font-medium">
      <Trash2 className="w-4 h-4" />
      Turnier zurücksetzen
    </button>
  );
}

function SetupPage() {
  const { state } = useTournament();

  if (state.status === 'active' || state.status === 'completed') {
    const active = state.status === 'active';
    return (
      <div className="space-y-6">
        <div className={clsx(
          "border rounded-xl p-4 space-y-3",
          active ? "bg-blue-50 border-blue-200" : "bg-green-50 border-green-200"
        )}>
          <div className="flex items-start gap-3">
            {active ? <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" /> : <Trophy className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />}
            <div>
              <h3 className={clsx("font-semibold", active ? "text-blue-900" : "text-green-900")}>
                {active ? 'Turnier läuft' : 'Turnier beendet'}
              </h3>
              <p className={clsx("text-sm mt-1", active ? "text-blue-700" : "text-green-700")}>
                {active
                  ? 'Spieler und Teams können jetzt nicht mehr geändert werden. Ergebnisse trägst du unter „Runde“ ein.'
                  : 'Für ein neues Turnier unten zurücksetzen. Vorher wird automatisch eine Sicherung heruntergeladen.'}
              </p>
            </div>
          </div>
          {active && (
            <Link to="/tournament" className="btn btn-primary justify-center h-11 w-full sm:w-auto sm:inline-flex">
              Zur aktuellen Runde <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
        <StandingsTable />
        <div className="pt-4 border-t border-slate-200">
          <ResetButton />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="text-center space-y-1 sm:space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Turnier vorbereiten</h1>
        <p className="text-slate-500">Spieler eintragen, Zweierteams bilden, los geht’s.</p>
      </div>
      <div className="grid md:grid-cols-2 gap-4 sm:gap-8 items-start">
        <SetupForm />
        <TeamBuilder />
      </div>
    </div>
  );
}

function TournamentPage() {
  const { state, nextRound } = useTournament();
  const currentRound = state.rounds.find(r => r.number === state.currentRound);

  if (state.status === 'setup') {
    return (
      <div className="text-center py-12">
        <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Trophy className="w-8 h-8 text-slate-400" />
        </div>
        <h2 className="text-xl font-semibold text-slate-800">Turnier noch nicht gestartet</h2>
        <p className="text-slate-500 mt-2 mb-6">Erst im Setup Spieler und Teams anlegen.</p>
        <Link to="/" className="btn btn-primary inline-flex h-11">Zum Setup</Link>
      </div>
    );
  }

  if (state.status === 'completed') {
    return (
      <div className="space-y-6">
        <div className="bg-green-50 border border-green-200 rounded-xl p-6 sm:p-8 text-center">
          <Trophy className="w-14 h-14 text-green-600 mx-auto mb-3" />
          <h2 className="text-2xl sm:text-3xl font-bold text-green-900 mb-1">Turnier beendet!</h2>
          <p className="text-green-700">Glückwunsch an die Sieger!</p>
        </div>
        <StandingsTable />
      </div>
    );
  }

  if (!currentRound) return null;

  const realMatches = currentRound.matches.filter(m => m.teamBId !== 'BYE');
  const done = realMatches.filter(m => m.isCompleted).length;
  const allCompleted = currentRound.matches.every(m => m.isCompleted);

  let maxRounds: number | undefined = state.totalRounds;
  if (state.mode === 'round_robin') {
    const n = state.teams.filter(t => t.active).length;
    maxRounds = n % 2 === 0 ? n - 1 : n;
  }
  const isLastRound = maxRounds !== undefined && state.currentRound >= maxRounds;

  const handleNext = () => {
    const msg = isLastRound
      ? 'Turnier jetzt beenden?\n\nDanach können keine Ergebnisse mehr geändert werden.'
      : `Runde ${state.currentRound} abschließen und Runde ${state.currentRound + 1} auslosen?\n\nDanach können Ergebnisse dieser Runde nicht mehr geändert werden.`;
    if (confirm(msg)) {
      nextRound();
      window.scrollTo({ top: 0 });
    }
  };

  const sorted = [...currentRound.matches].sort((a, b) =>
    Number(a.teamBId === 'BYE') - Number(b.teamBId === 'BYE') || a.tableNumber - b.tableNumber);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Runde {state.currentRound}{maxRounds ? <span className="text-slate-400 font-normal"> von {maxRounds}</span> : null}
          </h2>
          <p className="text-sm text-slate-500">{done} von {realMatches.length} Ergebnissen eingetragen</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-3 sm:gap-4">
        {sorted.map(match => {
          const teamA = state.teams.find(t => t.id === match.teamAId);
          const teamB = state.teams.find(t => t.id === match.teamBId) || { id: 'BYE', name: 'spielfrei', player1Id: '', player2Id: '', teamScore: 0, matchPoints: 0, buchholz: 0, matchesPlayed: 0, active: false };
          if (!teamA) return null;
          return <MatchCard key={match.id} match={match} teamA={teamA} teamB={teamB} />;
        })}
      </div>

      {currentRound.matches.length === 0 && (
        <p className="text-center text-slate-500 italic">Keine Partien in dieser Runde.</p>
      )}

      <div className="pt-2">
        <button
          onClick={handleNext}
          disabled={!allCompleted}
          className="w-full h-14 btn btn-primary justify-center text-lg disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isLastRound ? <><Flag className="w-5 h-5" /> Turnier beenden</> : <>Nächste Runde auslosen <ArrowRight className="w-5 h-5" /></>}
        </button>
        {!allCompleted && (
          <p className="text-center text-xs text-slate-400 mt-2">Erst wenn alle Ergebnisse eingetragen sind.</p>
        )}
      </div>
    </div>
  );
}

function StandingsPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <h2 className="text-2xl font-bold text-slate-800">Tabelle</h2>
      <StandingsTable />
    </div>
  );
}

export default function App() {
  return (
    <TournamentProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<SetupPage />} />
            <Route path="/tournament" element={<TournamentPage />} />
            <Route path="/standings" element={<StandingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </TournamentProvider>
  );
}
