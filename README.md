# Anni Anabol 🦊💪

Pixel-Home-Workout-Studio fürs iPhone (PWA). Anni tippt im Studio auf die **Fitnessmatte** oder das **Sofa**, der Pixel-Avatar läuft hin und macht die Übung vor – Anni macht mit und trägt Wiederholungen bzw. Halte-Zeit ein. Dazu gibt es Trainingsplan mit automatischer Steigerung, Kalender, Dashboard und Push-Erinnerungen.

## Ordner

| Pfad | Inhalt |
|---|---|
| `js/data/exercises.js` | **Übungen, Stationen und Standard-Plan** – hier werden Übungen ergänzt/geändert |
| `js/studio/` | Pixel-Grafik: Raum (`room.js`), Avatar-Sprites (`sprites.js`), Posen/Animationen (`poses.js`), Renderer (`avatar.js`), Szene (`scene.js`) |
| `js/*.js` | Tracker, Plan, Kalender, Dashboard, Speicher, Push |
| `worker/` | Erinnerungs-Server (Cloudflare Worker) |
| `tools/` | lokaler Server, Icon-Generator, Posen-Vorschau |

Alle Trainingsdaten liegen **nur auf dem iPhone** (localStorage). Unter *Plan → Daten* gibt es Sicherung/Wiederherstellung als JSON.

## Lokal testen

```powershell
node tools/serve.mjs
```
Dann http://localhost:5173 öffnen (Handy-Ansicht im Browser).

Posen-Vorschau aller Übungen als Bild: `node tools/pose-sheet.mjs posen.png`
Icons neu erzeugen: `node tools/make-icons.mjs`

## Neue Übung hinzufügen

1. In `js/data/exercises.js` einen Eintrag in `EXERCISES` anlegen (`station`, `type: 'reps'|'hold'`, `target`, `anim`).
2. In `js/studio/poses.js` zwei Posen + einen Eintrag in `ANIMS` und `SPOTS` anlegen (oder eine vorhandene Animation wiederverwenden).
3. `node tools/pose-sheet.mjs posen.png` zur Kontrolle.

## Veröffentlichen (GitHub Pages)

Die App läuft unter **https://mile1982.github.io/anni-anabol/** (Repo `mile1982/anni-anabol`, Pages aus `main`).

Nach Änderungen: committen, `CACHE` in `sw.js` erhöhen, dann

```powershell
bash tools/publish.sh "Kurze Beschreibung"
```

Das Skript veröffentlicht den Stand von `main` ohne Notizen und Rohgrafiken (`PLAN.md`, `SITZUNGSNOTIZEN.md`, `assets/raw`) und mit der anonymen GitHub-Adresse als Autor. Nach 1–2 Minuten ist die neue Version online.

**Auf dem iPhone:** Adresse in **Safari** öffnen → *Teilen* → *Zum Home-Bildschirm*. Ab jetzt immer über das Icon starten.

Nach Änderungen an der App die Versionsnummer `CACHE` in `sw.js` erhöhen, damit das iPhone die neue Version sicher lädt.

## Push-Server (Erinnerungen)

Einmalig, mit einem kostenlosen Cloudflare-Konto:

```powershell
cd worker
npx wrangler login
npx wrangler kv namespace create SUBS
```
1. Die ausgegebene `id` in `worker/wrangler.toml` bei `HIER_KV_ID_EINTRAGEN` eintragen.
2. In `wrangler.toml` `VAPID_SUBJECT` auf die GitHub-Pages-Adresse setzen (Apple verlangt eine echte Adresse) und optional `ALLOWED_ORIGIN` auf `https://DEIN-NAME.github.io`.
3. Privaten Schlüssel als Secret hinterlegen – der Wert steht in `worker/.dev.vars` (Zeile `VAPID_PRIVATE_JWK=…`, nur den JSON-Teil kopieren). Diese Datei **nie** committen.
   ```powershell
   npx wrangler secret put VAPID_PRIVATE_JWK
   ```
4. Veröffentlichen:
   ```powershell
   npx wrangler deploy
   ```
5. Die angezeigte Worker-Adresse in `js/config.js` bei `WORKER_URL` eintragen, committen, pushen.
6. Auf dem iPhone (App vom Home-Bildschirm gestartet): *Plan → Erinnerungen aktivieren* → *Test-Nachricht*.

Der Worker prüft alle 5 Minuten, ob eine Trainingszeit erreicht ist, und schickt dann eine Nachricht – außer Anni hat an dem Tag schon trainiert.

Tests der Push-Verschlüsselung und Zeitplan-Logik: `node worker/test/webpush.test.mjs`
