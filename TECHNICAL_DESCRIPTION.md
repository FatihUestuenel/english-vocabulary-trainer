# Technische Beschreibung – English Vocabulary Trainer

Containerisierte Full-Stack-Anwendung zur Verwaltung einer englisch-deutschen Vokabelliste (CRUD) mit
Quiz zum Üben. Diese Beschreibung ist auch als Tab „Documentation" in der Anwendung sichtbar.
Die gesamte Anwendung (Datenbank, Backend, Frontend) startet mit `docker-compose up`; auf dem Rechner
wird nur Docker benötigt. Die Einrichtung steht in [SETUP.md](SETUP.md).

## 1. Überblick

| Schicht | Technologie | Rolle |
|---|---|---|
| Datenbank | PostgreSQL 16 (Image `postgres:16-alpine`) | speichert die Vokabeln |
| Backend | Node.js 24, Express 4, TypeScript, `pg` | REST-API, greift auf die Datenbank zu |
| Frontend | Angular 22 (Standalone-Komponenten, Signals), ausgeliefert über nginx | Weboberfläche |
| Orchestrierung | Docker Compose | startet und verbindet die drei Container |

## 2. Architektur und Datenfluss

```
 Browser (Host)
   │  1. Seite laden        http://localhost:4200
   ▼
 ┌────────────────────┐
 │ frontend (nginx:80)│  liefert nur statische Dateien (HTML/JS/CSS)
 └────────────────────┘
   │  2. API-Aufrufe aus dem Browser   http://localhost:3000/api/vocabulary
   ▼
 ┌────────────────────┐
 │ backend (Express)  │  Port 3000, CORS aktiv
 └────────────────────┘
   │  3. SQL über das interne Docker-Netzwerk   Host "db", Port 5432
   ▼
 ┌────────────────────┐
 │ db (PostgreSQL)    │  Daten im Volume "db_data"
 └────────────────────┘
```

**Wichtig für das Verständnis:**

- Der Frontend-Container führt keinen Anwendungscode aus. nginx liefert nur die fertig gebauten
  Angular-Dateien. Die API-Aufrufe sendet der **Browser** auf dem Host-Rechner, nicht der Container.
- Deshalb muss der Backend-Port 3000 auf den Host veröffentlicht sein, und die Frontend-URL zeigt auf
  `http://localhost:3000` (`frontend/src/app/vocabulary.service.ts`).
- Frontend (Port 4200) und Backend (Port 3000) haben unterschiedliche Origins. Der Browser würde die
  Antworten blockieren, deshalb aktiviert das Backend CORS (`app.use(cors())`).
- Das Backend erreicht die Datenbank **nicht** über `localhost`, sondern über den Compose-Dienstnamen
  `db`. Docker Compose legt ein gemeinsames Netzwerk an, in dem sich Container über ihren Dienstnamen
  finden. Gesetzt wird das über die Umgebungsvariable `DB_HOST=db`.

## 3. Projektstruktur

```
okr-fullstack-app/
├── docker-compose.yml        Definition der drei Dienste
├── .dockerignore             schließt node_modules, dist, .angular, .git vom Build aus
├── package.json              npm-Workspace-Wurzel mit Skripten (backend:up, frontend:up, db:up)
├── package-lock.json         gemeinsame Lock-Datei für beide Workspaces
├── db/
│   └── init.sql              Schema und Startdaten
├── backend/
│   ├── Dockerfile
│   ├── package.json, tsconfig.json
│   └── src/
│       ├── index.ts          Express-App, Routen
│       └── db.ts             PostgreSQL-Connection-Pool
├── frontend/
│   ├── Dockerfile
│   ├── angular.json, package.json
│   └── src/app/
│       ├── app.ts / app.html / app.css      Hülle mit den drei Tabs
│       ├── vocabulary.service.ts            HTTP-Zugriff auf die API
│       ├── vocabulary-list/                 Ansicht „Vocabulary" (Liste, CRUD)
│       ├── quiz/                            Ansicht „Quiz" (quiz.ts) und Fragenlogik (quiz-logic.ts)
│       └── docs/                            Ansicht „Documentation"
├── start.bat / stop.bat      Doppelklick-Start und -Stopp unter Windows
├── README.md
├── SETUP.md                  Einrichtung
└── TECHNICAL_DESCRIPTION.md  dieses Dokument
```

Backend und Frontend sind als **npm Workspaces** in einem Repository organisiert. Dadurch genügt ein
`npm install` im Hauptordner, und beide Teile teilen sich eine `package-lock.json`.

## 4. Datenbank

Schema (`db/init.sql`):

| Spalte | Typ | Beschreibung |
|---|---|---|
| `id` | `SERIAL PRIMARY KEY` | automatisch vergebene ID |
| `word` | `TEXT NOT NULL` | englisches Wort oder Phrase |
| `translation` | `TEXT NOT NULL` | deutsche Übersetzung |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | Anlegezeitpunkt |

**Startdaten:** 4 Beispielwörter plus 127 Wörter auf B1-Niveau. Die Auswahl wurde gegen die offizielle
[B1 Preliminary Vocabulary List](https://www.cambridgeenglish.org/Images/506887-b1-preliminary-vocabulary-list.pdf)
von Cambridge English (2025) geprüft. Die deutschen Übersetzungen wurden selbst verfasst. Der
`INSERT` ist idempotent (`WHERE NOT EXISTS`), ein erneutes Ausführen erzeugt keine Duplikate.

**Wie `init.sql` geladen wird:** Die Datei ist in den Container nach `/docker-entrypoint-initdb.d/`
eingebunden. Das offizielle Postgres-Image führt Skripte aus diesem Ordner **nur beim allerersten Start**
aus, wenn das Datenverzeichnis leer ist. Spätere Änderungen an `init.sql` wirken erst nach dem Löschen des
Volumes (`docker-compose down -v`, siehe SETUP.md).

**Persistenz:** Die Daten liegen im benannten Volume `db_data`. Sie bleiben bei `docker-compose down`
erhalten und gehen nur bei `down -v` verloren.

## 5. Backend

REST-API mit Express (`backend/src/index.ts`).

| Methode | Pfad | Funktion | Antworten |
|---|---|---|---|
| GET | `/api/health` | Lebenszeichen | `200 {"status":"ok"}` |
| GET | `/api/vocabulary` | alle Einträge, neueste zuerst | `200` + JSON-Array |
| POST | `/api/vocabulary` | Eintrag anlegen | `201`, `400` bei fehlenden Feldern |
| PUT | `/api/vocabulary/:id` | Eintrag ändern | `200`, `400` (ungültige ID/Felder), `404` |
| DELETE | `/api/vocabulary/:id` | Eintrag löschen | `204`, `400`, `404` |

Wichtige Entscheidungen:

- **SQL-Injection-Schutz:** Alle Abfragen nutzen parametrisierte Statements (`$1`, `$2`), nie
  String-Verkettung.
- **Validierung auf dem Server:** Wörter werden auf Typ und Inhalt geprüft und getrimmt. Das Frontend
  prüft zusätzlich, verlässt sich aber nicht darauf.
- **Connection-Pool:** `db.ts` verwendet einen `pg`-Pool. Die Verbindungsdaten kommen aus
  Umgebungsvariablen und haben Standardwerte für die lokale Entwicklung.
- **ES-Module mit TypeScript:** Das Backend nutzt `"type": "module"` und `module: NodeNext`. Daher
  müssen relative Imports die Endung `.js` tragen (`import { pool } from "./db.js"`), auch wenn die
  Quelldatei `.ts` heißt.
- **Entwicklung und Produktion:** Lokal startet `tsx watch` (automatischer Neustart). Im Container wird
  mit `tsc` nach `dist/` kompiliert und mit `node dist/index.js` gestartet.

## 6. Frontend

Angular 22 mit Standalone-Komponenten und Signals (`frontend/src/app/`).

- **Aufbau:** Eine kleine Hülle (`app.ts`) zeigt drei Tabs: *Vocabulary*, *Quiz* und *Documentation*. Jede
  Ansicht ist eine eigene Standalone-Komponente. Der gewählte Tab steht im URL-Hash (`#quiz`), sodass ein
  Neuladen oder ein weitergegebener Link dieselbe Ansicht öffnet.
- `vocabulary.service.ts` kapselt alle HTTP-Aufrufe (`getAll`, `add`, `update`, `remove`) über den
  Angular-`HttpClient`.
- Die Komponenten halten ihren Zustand in Signals. Die Vokabelliste lädt nach jeder Änderung neu.
- Es werden keine externen Bibliotheken, Schriften oder CDN-Ressourcen geladen. Die Anwendung ruft
  ausschließlich das eigene Backend auf.
- **Dokumentations-Tab:** Der Inhalt ist statisch im Frontend hinterlegt (`frontend/src/app/docs/docs.html`)
  und gibt dieses Dokument auf Deutsch wieder. Bei Änderungen an der Architektur müssen beide Stellen
  angepasst werden.

### Quiz

- Multiple Choice mit vier Antworten, in den Richtungen Englisch→Deutsch, Deutsch→Englisch oder gemischt.
  Eine Runde hat bis zu 10 Fragen und endet mit einer Auswertung samt Liste der falsch beantworteten Wörter.
- Das Quiz läuft komplett im Frontend. Es nutzt denselben Endpunkt `GET /api/vocabulary` wie die Liste und
  braucht weder eine Backend-Änderung noch speichert es etwas.
- Falsche Antwortoptionen stammen aus anderen Wörtern der Liste. Wörter mit gleicher Übersetzung (z. B.
  *lack* und *shortage* → „Mangel") gelten beide als richtig und erscheinen nie als falsche Option.
- Die Fragenlogik ist eine reine Funktion (`quiz-logic.ts`) mit Unit-Tests. Die Komponente kümmert sich nur um
  Zustand und Darstellung.
- Bedienung per Tastatur: Die Tasten 1 bis 4 wählen eine Antwort, danach springt der Fokus auf „Next", sodass
  Enter weiterführt.
- Im Container wird die Anwendung mit `ng build` gebaut. Die Dateien aus `dist/frontend/browser`
  liefert nginx aus.

## 7. Docker-Aufbau

### 7.1 Dockerfiles (Multi-Stage-Builds)

Beide Dockerfiles bestehen aus zwei Stufen: Die **Build-Stufe** enthält Node.js und alle Entwicklungs-
abhängigkeiten, die **Laufzeit-Stufe** enthält nur, was zum Ausführen nötig ist. Dadurch sind die
fertigen Images klein und enthalten keinen Quellcode oder Build-Werkzeuge.

| | Build-Stufe | Laufzeit-Stufe |
|---|---|---|
| Backend | `node:24-alpine`: `npm ci`, dann `tsc` | `node:24-alpine`: `npm ci --omit=dev`, nur `dist/` kopiert, Start mit `node` |
| Frontend | `node:24-alpine`: `npm ci`, dann `ng build` | `nginx:alpine`: nur die gebauten statischen Dateien |

**Build-Kontext ist der Repository-Hauptordner** (`context: .` in der Compose-Datei), weil die
beiden Workspaces eine gemeinsame `package-lock.json` im Hauptordner nutzen. Die Dockerfiles liegen
trotzdem in `backend/` und `frontend/` (`dockerfile: backend/Dockerfile`).

**Layer-Caching:** Zuerst werden nur die `package.json`-Dateien und die Lock-Datei kopiert und die
Abhängigkeiten installiert, erst danach der Quellcode. Solange sich die Abhängigkeiten nicht ändern, wird
der langsame `npm ci`-Schritt aus dem Cache genommen und nur der Code neu gebaut.
`npm ci --workspace=<name> --include-workspace-root` installiert dabei nur den jeweils nötigen Teil.

### 7.2 docker-compose.yml

| Dienst | Image / Build | Port (Host:Container) | Besonderheiten |
|---|---|---|---|
| `db` | `postgres:16-alpine` | 5432:5432 | Healthcheck, Volume, `init.sql` eingebunden |
| `backend` | Build aus `backend/Dockerfile` | 3000:3000 | `DB_HOST=db`, wartet auf gesunde DB |
| `frontend` | Build aus `frontend/Dockerfile` | 4200:80 | startet nach dem Backend |

- **Healthcheck:** Die Datenbank meldet sich erst als gesund, wenn `pg_isready` erfolgreich ist
  (Prüfintervall 3 s, bis zu 20 Versuche).
- **Startreihenfolge:** `backend` hat `depends_on: db: condition: service_healthy`. Das Backend startet
  also erst, wenn die Datenbank Verbindungen annimmt. Beim Frontend beschränkt sich `depends_on` auf die
  Startreihenfolge, denn nginx braucht das Backend zum Starten nicht.
- **`restart: unless-stopped`:** Die Container starten nach einem Absturz oder Neustart von Docker neu.
- **Automatischer Build:** Weil `build:` angegeben ist, baut `docker-compose up` fehlende Images beim ersten
  Start selbst. Nach Codeänderungen ist `docker-compose up --build` nötig. Getestet wurde der Start
  ohne vorhandene Images und ohne `--build`.

## 8. Konfiguration

Konfiguriert wird über Umgebungsvariablen. Alle Werte haben Standardwerte, sodass die lokale Entwicklung
ohne weitere Einstellungen funktioniert.

**Backend** (`backend/src/db.ts`, `index.ts`):

| Variable | Standard | In Docker gesetzt |
|---|---|---|
| `DB_HOST` | `localhost` | `db` (Compose-Dienstname) |
| `DB_PORT` | `5432` | – |
| `DB_NAME` | `okr_app` | – |
| `DB_USER` | `okr_app` | – |
| `DB_PASSWORD` | `okr_app` | – |
| `PORT` | `3000` | – |

**Datenbank-Container:** `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` (alle `okr_app`).

**Zwei Betriebsarten:**

1. **Docker (empfohlen, Abgabe):** `docker-compose up` startet alle drei Dienste.
2. **Lokale Entwicklung:** `docker-compose up -d db` startet nur die Datenbank. Backend (`npm run backend:up`)
   und Frontend (`npm run frontend:up`) laufen direkt auf dem Rechner. Beide Betriebsarten nutzen dieselben
   Ports und dürfen nicht gleichzeitig laufen.

## 9. Tests

### 9.1 Unit-Tests

Ein **Unit-Test** ist ein kleines Stück Code, das ein anderes Stück Code automatisch prüft: Er ruft eine Funktion
oder Komponente mit festen Eingaben auf und vergleicht das Ergebnis mit dem erwarteten. Stimmt es nicht, schlägt
der Test fehl. Der Nutzen liegt vor allem bei späteren Änderungen: Wer den Code ändert, führt die Tests aus und
sieht sofort, ob etwas kaputtgegangen ist, ohne die Anwendung von Hand durchzuklicken.

**Werkzeug:** Die Tests laufen mit [Vitest](https://vitest.dev/), das über die Angular-CLI (`ng test`) eingebunden
ist. Die Komponenten werden dabei in einer simulierten Browser-Umgebung (jsdom) ausgeführt, ein echter Browser ist
nicht nötig.

**Ausführen:**

```bash
cd frontend
npx ng test --watch=false
```

Am Ende steht eine Zusammenfassung wie `Tests 9 passed (9)`. Ohne `--watch=false` bleibt der Testlauf offen und
startet bei jeder Codeänderung neu. Die Tests sind nicht Teil des Docker-Builds, sie werden von Hand oder in einer
CI-Pipeline ausgeführt.

**Vorhandene Tests (9):**

| Datei | Test | Prüft |
|---|---|---|
| `quiz/quiz-logic.spec.ts` | Optionen | Eine Frage hat genau 4 verschiedene Antworten, genau eine davon ist richtig. |
| | Richtungen | Bei Englisch→Deutsch gibt es nur englische Fragen, bei Deutsch→Englisch nur deutsche. |
| | Gleiche Übersetzung | Haben zwei Wörter dieselbe Übersetzung („Mangel"), gelten beide als richtig, und das andere erscheint nie als falsche Option. |
| | Keine Wiederholung | Dieselbe Frage kommt in einer Runde nie zweimal vor. |
| | Wenige Wörter | Gibt es weniger Wörter als Fragen, sinkt die Zahl der Fragen entsprechend. |
| | Groß-/Kleinschreibung | Die Antwortprüfung unterscheidet nicht zwischen Groß- und Kleinschreibung. |
| `app.spec.ts` | App startet | Die Komponente lässt sich erzeugen. |
| | Titel | Die Seite zeigt „English Vocabulary Trainer". |
| | Tabs | Die Ansicht „Vocabulary" erscheint zuerst, der Wechsel auf „Quiz" und „Documentation" funktioniert, und der Tab steht im URL-Hash. |

**Feste Zufallszahlen:** Das Quiz würfelt Fragen und Antworten zufällig. Damit die Tests bei jedem Lauf dasselbe
Ergebnis liefern, bekommt die Fragenlogik in den Tests einen Zufallsgenerator mit festem Startwert. So sind die Tests
reproduzierbar und werden nicht mal grün und mal rot.

**Warum die Logik eine reine Funktion ist:** `buildQuestions` in `quiz-logic.ts` hat keinen Zustand und greift
weder auf das Netzwerk noch auf Angular zu. Dadurch lässt sie sich mit wenigen Zeilen testen. Die Komponente
`quiz.ts` enthält nur Zustand und Darstellung.

**Grenzen:** Für das Backend gibt es keine Unit-Tests, ebenso keine automatisierten Browser-Tests im Repository.
Die Tests pflegen sich nicht von selbst. Ein früherer Test erwartete noch den alten Seitentitel „Tasks" und war
damit veraltet, was erst beim Ausführen auffiel.

### 9.2 Manuell durchgeführte Prüfungen

- `docker-compose up` ohne vorhandene Images baut und startet alle drei Container.
- Datenbank wird gesund, Backend antwortet auf `/api/health`, Frontend liefert HTTP 200.
- Die API liefert die Daten aus der Datenbank, das Frontend rendert sie als Tabelle (Headless-Browser).
- Create, Update und Delete wurden per API einmal vollständig durchlaufen. Ungültige Eingaben ergeben
  `400`, nicht vorhandene IDs `404`.
- `init.sql` wurde auf einer frischen Datenbank geprüft (4 Beispielwörter plus 127 B1-Wörter).
- Im echten Browser (Edge, ferngesteuert) wurde das Quiz komplett durchgespielt: Start, Antworten per Maus und
  Tastatur, Fokus auf „Next", Auswertung (die angezeigte Punktzahl stimmte mit den tatsächlichen Antworten
  überein), Richtung Deutsch→Englisch, Dokumentations-Tab, Neuladen auf `#quiz` und eine schmale
  Handy-Breite. Es traten keine Konsolenfehler auf. Dieses Testskript ist nicht Teil des Repositorys.

Nicht getestet: ein Start auf einem fremden Rechner ohne Node.js, sowie automatisierte Tests für das
Backend.

## 10. Bekannte Einschränkungen

- **Zugangsdaten im Klartext:** Die Passwörter in `docker-compose.yml` und die Standardwerte im Code sind
  nur für die lokale Entwicklung gedacht. Für einen echten Betrieb gehören sie in Secrets oder eine
  `.env`-Datei außerhalb des Repositorys.
- **Feste API-URL:** `http://localhost:3000` steht fest im Frontend-Code. Das funktioniert, solange Browser
  und Docker auf demselben Rechner laufen. Für einen Betrieb auf einem Server wäre ein nginx-Reverse-Proxy
  (`/api` → Backend) mit relativer URL die sauberere Lösung.
- **Keine Authentifizierung:** Jeder, der die API erreicht, kann Einträge lesen und ändern. CORS ist für
  alle Origins offen.
- **Datenbank-Port veröffentlicht:** Port 5432 ist zu Entwicklungszwecken auf dem Host erreichbar. Im Betrieb
  sollte er nicht veröffentlicht werden.
- **Eingeschränkte Tests:** Es gibt Unit-Tests für die Quiz-Logik und die App-Hülle, aber keine für das
  Backend und keine automatisierten Browser-Tests im Repository.
- **Doppelte Dokumentation:** Die Dokumentation steht einmal hier und einmal als Seite in der Oberfläche.
