# English Vocabulary Trainer

Eine containerisierte Full-Stack-App zum Lernen englischer Vokabeln: Wörter mit deutscher Übersetzung
verwalten, mit einem Quiz üben und die technische Dokumentation direkt in der App lesen.

**PostgreSQL** · **Node.js / Express / TypeScript** · **Angular** · **Docker Compose**

## Schnellstart

Voraussetzung ist nur [Docker](https://www.docker.com/products/docker-desktop/). Node.js oder Angular müssen nicht installiert sein.

```bash
git clone https://github.com/FatihUestuenel/english-vocabulary-trainer.git
cd english-vocabulary-trainer
docker-compose up
```

Beim ersten Start baut Docker die Images, das dauert ein paar Minuten. Danach ist die App erreichbar:

| Adresse | Inhalt |
|---|---|
| http://localhost:4200 | Anwendung (Tab „Vocabulary") |
| http://localhost:4200/#quiz | direkt zum Quiz |
| http://localhost:4200/#docs | direkt zur technischen Dokumentation |
| http://localhost:3000/api/vocabulary | REST-API (JSON) |

Beenden mit `Strg+C` bzw. `docker-compose down`. Unter Windows geht der Start auch per Doppelklick auf `start.bat`.

## So sieht die App aus

Die Screenshots stammen aus der laufenden Anwendung (Beispielrunde).

### Vokabelliste

Wörter hinzufügen, bearbeiten und löschen. Die Datenbank enthält bereits über 130 Wörter auf B1-Niveau.

![Vokabelliste](docs/screenshots/vocabulary.png)

### Quiz

Multiple Choice mit vier Antworten, in beiden Richtungen (Englisch → Deutsch, Deutsch → Englisch) oder gemischt.
Nach jeder Antwort gibt es sofort Rückmeldung. Per Tastatur geht es mit den Tasten 1 bis 4 und Enter.

![Quiz-Frage mit Rückmeldung](docs/screenshots/quiz-question.png)

Am Ende der Runde folgt eine Auswertung mit den Wörtern, die man noch einmal ansehen sollte.

![Quiz-Auswertung](docs/screenshots/quiz-result.png)

### Dokumentation in der App

Architektur, Docker-Aufbau, Konfiguration und Tests sind auf Deutsch direkt in der Anwendung nachlesbar.

![Dokumentation](docs/screenshots/documentation.png)

## Was drinsteckt

- **Vollständiges CRUD** für Vokabeln über eine REST-API (`GET`, `POST`, `PUT`, `DELETE`)
- **Quiz** in beide Richtungen. Wörter mit gleicher Übersetzung werden korrekt behandelt.
- **Drei Container** (Datenbank, Backend, Frontend) mit Multi-Stage-Dockerfiles, Healthcheck und Startreihenfolge
- **Startdaten:** B1-Vokabeln, geprüft gegen die offizielle Cambridge-Liste (B1 Preliminary Vocabulary List, 2025)
- **Tests:** 9 Unit-Tests für die Quiz-Logik und die App-Hülle (Vitest)
- **Keine externen Ressourcen:** keine CDN-Dateien, Schriften oder Tracker, die App ruft nur ihr eigenes Backend auf

## Architektur in Kürze

```
Browser ──▶ frontend (nginx, :4200) ──▶ backend (Express, :3000) ──▶ db (PostgreSQL, :5432)
              statische Dateien          REST-API, CORS               Volume "db_data"
```

| Schicht | Technologie |
|---|---|
| Datenbank | PostgreSQL 16 |
| Backend | Node.js 24, Express 4, TypeScript, `pg` |
| Frontend | Angular 22 (Standalone-Komponenten, Signals), ausgeliefert über nginx |
| Orchestrierung | Docker Compose |

## Dokumentation

- [SETUP.md](SETUP.md): was man braucht, um die Anwendung einzurichten und zu starten, inklusive häufiger Probleme
- [TECHNICAL_DESCRIPTION.md](TECHNICAL_DESCRIPTION.md): Architektur, Docker-Aufbau, Konfiguration, Tests und bekannte Einschränkungen

## Entwicklung

Für die Arbeit am Code laufen Backend und Frontend lokal, nur die Datenbank in Docker:

```bash
npm install               # einmalig
docker-compose up -d db   # nur die Datenbank
npm run backend:up        # Backend, http://localhost:3000
npm run frontend:up       # Frontend, http://localhost:4200
```

Tests: `cd frontend && npx ng test --watch=false`. Weitere Details stehen in [SETUP.md](SETUP.md).
