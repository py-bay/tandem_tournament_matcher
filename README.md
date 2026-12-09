# Tandem-Turnier

Kleine Web-App zur Durchführung von Tandem-Schachturnieren (Zweierteams, Brett 1 & 2).

- Spieler eintragen, feste Zweierteams bilden
- Modus: Schweizer System (Rundenzahl frei) oder Jeder gegen jeden
- Optional: die zuerst beendete Partie zählt doppelt (2 + 1 Punkte pro Match)
- Ergebnis pro Brett eintragen, Tabelle für Teams und Spieler (Mannschaftspunkte, Brettpunkte, Buchholz)
- Handy-tauglich

## Daten & Sicherung

Es gibt kein Backend: der Turnierstand liegt im **localStorage des Browsers**.
Deshalb das ganze Turnier auf **einem Gerät in einem Browser** bedienen.

- **Sichern** (oben) lädt eine lesbare Textdatei herunter: Tabelle, Spielerwertung, alle Runden.
  Am Ende hängen die Rohdaten – dieselbe Datei kann über **Laden** wieder eingelesen werden,
  auch auf einem anderen Gerät.
- **Turnier zurücksetzen** (Setup-Seite) verlangt die Eingabe `RESET` und lädt vorher automatisch eine Sicherung herunter.

Empfehlung: nach jeder Runde einmal „Sichern“.

## Entwicklung

```sh
npm ci
npm run dev      # http://localhost:5173
npm run build
```

## Deployment

Docker-Image (nginx, Port 8080) und Kubernetes-Manifeste: siehe [`deploy/README.md`](deploy/README.md).
