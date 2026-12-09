import React, { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Trophy, Users, LayoutDashboard, Settings, Download, Upload } from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { buildReport, exportFileName, parseImport } from '../lib/exportImport';
import clsx from 'clsx';

export function Layout({ children }: { children: React.ReactNode }) {
    const location = useLocation();
    const { state, importState } = useTournament();
    const fileInput = useRef<HTMLInputElement>(null);

    const handleExport = () => {
        const blob = new Blob([buildReport(state)], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = exportFileName();
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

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

    const actionClass = "px-3 py-2 rounded-md text-sm font-medium flex items-center gap-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors";

    const navItems = [
        { path: '/', icon: Settings, label: 'Setup' },
        { path: '/tournament', icon: LayoutDashboard, label: 'Matches' },
        { path: '/standings', icon: Trophy, label: 'Standings' },
    ];

    return (
        <div className="min-h-screen flex flex-col">
            <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
                <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-800 font-bold text-xl">
                        <Users className="w-6 h-6 text-blue-500" />
                        <span className="hidden md:inline">TandemMaster</span>
                    </div>

                    <nav className="flex gap-1">
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                title={item.label}
                                to={item.path}
                                className={clsx(
                                    "px-3 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-colors",
                                    location.pathname === item.path
                                        ? "bg-blue-50 text-blue-600"
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                )}
                            >
                                <item.icon className="w-4 h-4" />
                                <span className="hidden sm:inline">{item.label}</span>
                            </Link>
                        ))}
                        <span className="w-px bg-slate-200 mx-1" />
                        <button onClick={handleExport} className={actionClass} title="Aktuellen Stand als Datei speichern">
                            <Download className="w-4 h-4" />
                            <span className="hidden sm:inline">Sichern</span>
                        </button>
                        <button onClick={() => fileInput.current?.click()} className={actionClass} title="Gespeicherten Stand aus Datei laden">
                            <Upload className="w-4 h-4" />
                            <span className="hidden sm:inline">Laden</span>
                        </button>
                        <input ref={fileInput} type="file" accept=".txt,.json,text/plain,application/json" className="hidden" onChange={handleImport} />
                    </nav>
                </div>
            </header>

            <main className="flex-1 max-w-5xl mx-auto px-4 py-8 w-full">
                {children}
            </main>

            <footer className="bg-white border-t border-slate-200 py-6 mt-auto">
                <div className="max-w-5xl mx-auto px-4 text-center text-slate-400 text-sm">
                    &copy; {new Date().getFullYear()} Tandem Chess Tournament Manager
                </div>
            </footer>
        </div>
    );
}
