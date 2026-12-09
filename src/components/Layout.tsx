import React, { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Trophy, Users, LayoutDashboard, Settings, Download, Upload } from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { downloadReport, parseImport } from '../lib/exportImport';
import clsx from 'clsx';

const navItems = [
    { path: '/', icon: Settings, label: 'Setup' },
    { path: '/tournament', icon: LayoutDashboard, label: 'Runde' },
    { path: '/standings', icon: Trophy, label: 'Tabelle' },
];

export function Layout({ children }: { children: React.ReactNode }) {
    const location = useLocation();
    const { state, importState } = useTournament();
    const fileInput = useRef<HTMLInputElement>(null);

    const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try {
            const imported = parseImport(await file.text());
            const hasData = state.players.length > 0 || state.rounds.length > 0;
            if (hasData && !confirm('Den aktuellen Stand durch die Datei ersetzen?\n\nAlles, was hier gerade eingetragen ist, wird überschrieben.')) return;
            importState(imported);
            alert(`Geladen: ${imported.players.length} Spieler, ${imported.teams.length} Teams, ${imported.rounds.length} Runden.`);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Datei konnte nicht geladen werden.');
        }
    };

    const actionClass = "h-10 px-3 rounded-lg text-sm font-medium flex items-center gap-2 text-slate-600 hover:bg-slate-100 active:bg-slate-200 transition-colors";

    return (
        <div className="min-h-screen flex flex-col">
            <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
                <div className="max-w-5xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-slate-800 font-bold text-lg sm:text-xl">
                        <Users className="w-6 h-6 text-blue-500" />
                        <span>Tandem-Turnier</span>
                    </div>

                    <nav className="flex items-center gap-1">
                        {/* Desktop-Navigation */}
                        <div className="hidden sm:flex gap-1">
                            {navItems.map((item) => (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={clsx(
                                        "h-10 px-3 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors",
                                        location.pathname === item.path
                                            ? "bg-blue-50 text-blue-600"
                                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                    )}
                                >
                                    <item.icon className="w-4 h-4" />
                                    {item.label}
                                </Link>
                            ))}
                            <span className="w-px bg-slate-200 mx-1" />
                        </div>
                        <button onClick={() => downloadReport(state)} className={actionClass} title="Aktuellen Stand als Datei speichern">
                            <Download className="w-4 h-4" />
                            <span>Sichern</span>
                        </button>
                        <button onClick={() => fileInput.current?.click()} className={actionClass} title="Gespeicherten Stand aus Datei laden">
                            <Upload className="w-4 h-4" />
                            <span className="hidden sm:inline">Laden</span>
                        </button>
                        <input ref={fileInput} type="file" accept=".txt,.json,text/plain,application/json" className="hidden" onChange={handleImport} />
                    </nav>
                </div>
            </header>

            <main className="flex-1 max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-8 w-full pb-24 sm:pb-8">
                {children}
            </main>

            {/* Handy: Tab-Leiste unten */}
            <nav className="sm:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 grid grid-cols-3 pb-[env(safe-area-inset-bottom)]">
                {navItems.map((item) => {
                    const active = location.pathname === item.path;
                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={clsx(
                                "flex flex-col items-center justify-center gap-0.5 h-16 text-xs font-medium",
                                active ? "text-blue-600" : "text-slate-500 active:bg-slate-50"
                            )}
                        >
                            <item.icon className={clsx("w-6 h-6", active && "stroke-[2.5]")} />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
