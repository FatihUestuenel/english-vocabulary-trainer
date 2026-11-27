# Einrichtung

Diese Anleitung beschreibt, was man braucht, um die Anwendung zu starten.
Technische Hintergründe stehen in [TECHNICAL_DESCRIPTION.md](TECHNICAL_DESCRIPTION.md).

## 1. Voraussetzungen

**Für den normalen Start (Docker):**

| Was | Hinweis |
|---|---|
| Docker Desktop (Windows/macOS) oder Docker Engine mit Compose (Linux) | einzige Software-Voraussetzung. Kein Node.js, kein Angular, kein `npm install` nötig. |
| Internetverbindung beim ersten Start | Docker lädt die Basis-Images und die Pakete herunter (einige Minuten). |
| Freie Ports **3000**, **4200** und **5432** | Läuft darauf schon etwas anderes, startet der Dienst nicht. |
| Der Projektordner | per Git oder als ZIP. |

**Nur für die lokale Entwicklung ohne Docker-Container (optional):**
Node.js und npm. Getestet mit Node.js v26; die Docker-Images verwenden Node 24.

## 2. Anwendung starten (Docker)

1. Docker Desktop starten und warten, bis es läuft.
2. Im Projektordner ausführen:

   ```bash
   docker-compose up
   ```

   Beim ersten Start werden die Images für Backend und Frontend automatisch gebaut. Das Terminal bleibt
   offen und zeigt die Logs. Mit `docker-compose up -d` läuft alles im Hintergrund.
3. Im Browser öffnen: **http://localhost:4200**

**Windows-Alternative:** Doppelklick auf `start.bat`. Die Datei startet bei Bedarf Docker Desktop, startet
die Anwendung und öffnet den Browser. `stop.bat` beendet alles.

## 3. Prüfen, ob alles läuft

| Prüfung | Erwartung |
|---|---|
| http://localhost:4200 | Weboberfläche mit drei Tabs: Vokabeltabelle, Quiz und Dokumentation |
| http://localhost:3000/api/health | `{"status":"ok"}` |
| http://localhost:3000/api/vocabulary | JSON-Liste mit den Vokabeln |
| `docker-compose ps` | drei Dienste (`db` mit Status *healthy*, `backend`, `frontend`) |

## 4. Stoppen und zurücksetzen

| Ziel | Befehl |
|---|---|
| Stoppen (Daten bleiben erhalten) | `docker-compose down` |
| Stoppen und **alle Daten löschen**, Datenbank mit den Startdaten neu anlegen | `docker-compose down -v` |
| Nach Änderungen am Code neu bauen und starten | `docker-compose up --build` |

`db/init.sql` wird nur beim allerersten Start mit leerer Datenbank ausgeführt. Änderungen daran
werden erst nach `docker-compose down -v` wirksam.

## 5. Lokale Entwicklung (optional)

Backend und Frontend laufen direkt auf dem Rechner, nur die Datenbank in Docker. Dafür zuerst den
Docker-Stack stoppen (`docker-compose down`), da dieselben Ports verwendet werden.

```bash
npm install               # einmalig, installiert Backend und Frontend (npm Workspaces)
docker-compose up -d db   # nur die Datenbank, Port 5432
npm run backend:up        # Backend mit automatischem Neustart, http://localhost:3000
npm run frontend:up       # Angular-Dev-Server, http://localhost:4200
```

Frontend-Tests: `cd frontend` und dann `npx ng test --watch=false`. Was getestet wird und wie die Tests
funktionieren, steht in TECHNICAL_DESCRIPTION.md, Abschnitt 9.

## 6. Konfiguration

Es ist keine Konfiguration nötig. Alle Standardwerte sind für den lokalen Betrieb gesetzt.
Die Datenbank-Zugangsdaten (Benutzer, Passwort und Datenbankname jeweils `okr_app`) stehen in
`docker-compose.yml`. Das Backend liest `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` und
`PORT` aus Umgebungsvariablen (Details in TECHNICAL_DESCRIPTION.md, Abschnitt 8).

## 7. Häufige Probleme

| Problem | Ursache und Lösung |
|---|---|
| `failed to connect to the docker API` / `cannot find the file specified` | Docker Desktop läuft nicht. Starten und warten, bis es bereit ist. |
| `port is already allocated` oder `address already in use` | Ein anderes Programm nutzt Port 3000, 4200 oder 5432. Programm beenden, oder lokale Entwicklung (`npm run …`) stoppen. |
| Seite zeigt „Cannot reach the server" | Backend läuft nicht. `docker-compose ps` und `docker-compose logs backend` prüfen. |
| Neue Startdaten erscheinen nicht | `init.sql` läuft nur bei leerer Datenbank. `docker-compose down -v` und neu starten. |
| Codeänderung ist nicht sichtbar | Images wurden nicht neu gebaut. `docker-compose up --build` verwenden. |
