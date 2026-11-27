# okr-fullstack-app

Lokale, containerisierte Full-Stack-App: Postgres (Docker) + Express/TypeScript-Backend + Angular-Frontend.

## Dokumentation

- [SETUP.md](SETUP.md) – was man braucht, um die Anwendung einzurichten und zu starten
- [TECHNICAL_DESCRIPTION.md](TECHNICAL_DESCRIPTION.md) – Architektur, Docker-Aufbau, Konfiguration

## Voraussetzungen

- Node.js (getestet mit v26) und npm
- Docker Desktop (für die Postgres-Datenbank)

## Setup

```bash
npm install
```

Installiert Backend- und Frontend-Abhängigkeiten gemeinsam (npm workspaces).

## Starten (alles in Docker, ohne Installation)

```bash
docker-compose up -d --build   # DB, Backend und Frontend als Container
```

Danach `http://localhost:4200` öffnen. Backend-API: `http://localhost:3000/api/vocabulary`.
Es muss nur Docker Desktop installiert sein, kein Node.js und kein `npm install`.

## Starten (lokal, für die Entwicklung)

Drei separate Terminals/Befehle. Nicht gleichzeitig mit dem Docker-Stack laufen lassen
(gleiche Ports 3000/4200); vorher `docker-compose down`, dann nur die DB starten:

```bash
docker-compose up -d db   # nur Postgres, Port 5432
npm run backend:up        # Express-Server auf http://localhost:3000
npm run frontend:up       # Angular-Dev-Server auf http://localhost:4200
```

Danach im Browser `http://localhost:4200` öffnen – die Tabelle zeigt die Zeilen aus der
Postgres-Tabelle `vocabulary` (Seed-Daten in `db/init.sql`).

## Stoppen

```bash
docker-compose down
```

## Aufbau

- `docker-compose.yml` + `db/init.sql` – Postgres, Backend und Frontend als Container, Tabelle `vocabulary` mit Seed-Daten
- `backend/` – Express-API (`/api/vocabulary`), liest/schreibt in Postgres, mit `backend/Dockerfile`
- `frontend/` – Angular-App, ruft die API auf und rendert die Ergebnisse als Tabelle, mit `frontend/Dockerfile` (nginx)
