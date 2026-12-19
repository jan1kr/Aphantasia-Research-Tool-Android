# Imagery-Radar – eigenständige App

Neue Studien zu Aphantasie, Mental Imagery, Eyetracking und Imagery-Training, direkt aus PubMed.
Läuft ohne Claude, ohne Konto, ohne API-Schlüssel. Speichert alles nur auf deinem Gerät.

## Was die App kann
- Sucht beim Öffnen (spätestens alle 12 Stunden) und auf Knopfdruck neue Studien in PubMed.
- Filter nach Thema, Suche, „Nur neue“.
- Pro Studie: Originaltitel, Autor:innen, Journal, Datum, Art, englischer Abstract zum Aufklappen.
- „Kern“-Zeile (→ Wirkung, ↔ Zusammenhang) nur, wenn der Titel sie eindeutig hergibt.
- „Paper öffnen“ (über die DOI) und „PubMed“ öffnen im Browser.
- Reiter: Aphantasie, Mental Imagery, Eyetracking, Training (inkl. Future Event Specificity Training u. ä., sofern Ergebnisse zu episodischem Gedächtnis, Imagery oder Vividness), Moralische Entscheidungen, EEG, Classics (alles, was du nach Zotero › Classics geschickt hast) und Zotero (Einstellungen).
- **Zotero:** An jeder Studie Knöpfe für deine Sammlungen; die zum Thema passende Sammlung und Classics stehen vorn.

## In Zotero übernehmen (direkt in eine Sammlung)
1. Auf zotero.org/settings/keys einen privaten Schlüssel anlegen: Name z. B. „Imagery-Radar“, Zugriff nur auf deine Bibliothek, Häkchen bei Schreibrecht.
2. In der App: Reiter „Zotero“ › Schlüssel einfügen › „Verbinden“. Die App holt deine Nutzer-ID und deine Sammlungen selbst.
3. Voreingestellt sind „Eyetracking Studien“, „Trainingsstudien“, „Moralische Entscheidungen“, „EEG“ und „Classics“. Per Häkchen wählst du, welche Sammlungen als Knöpfe an jeder Studie erscheinen.
4. An einer Studie auf „→ Sammlung“ tippen: Sie landet mit Autor:innen, Abstract, DOI, PMID und Schlagwörtern in dieser Sammlung. Ein ✓ zeigt, was schon drin ist.
Den Schlüssel nie weitergeben; „Schlüssel entfernen“ löscht ihn vom Gerät, auf zotero.org kannst du ihn jederzeit ungültig machen.

## Auf dem Android-Handy installieren
Die App muss einmal über https erreichbar sein, damit Chrome sie als App installiert:
1. Den Ordner bei einem kostenlosen Hoster ablegen, z. B. GitHub Pages
   (neues Repository, alle Dateien hochladen, Settings › Pages › Branch „main“ auswählen).
2. Die Adresse in Chrome auf dem Handy öffnen › Menü ⋮ › „App installieren“ / „Zum Startbildschirm hinzufügen“.
3. Die App erscheint mit eigenem Symbol in der App-Liste und startet in einem eigenen Fenster, auch offline mit den zuletzt geladenen Studien.

Optional, wenn du eine APK-Datei willst: Die gehostete Adresse bei pwabuilder.com eingeben und das Android-Paket erzeugen.
Eine APK installierst du dann am Play Store vorbei – nur aus eigener, vertrauenswürdiger Quelle.

## Sicherheit
- Ohne Zotero braucht die App keinen Schlüssel und kein Konto. Mit Zotero liegt dein Zotero-Schlüssel nur im Speicher dieses Geräts, wird nur im Kopf der Anfrage an api.zotero.org gesendet (nie in einer Adresse) und lässt sich jederzeit entfernen.
- Die App darf technisch nur mit PubMed (eutils.ncbi.nlm.nih.gov) und Zotero (api.zotero.org) sprechen (Content-Security-Policy).
- Titel und Abstracts werden nur als Text angezeigt, nicht als Code.
- Gespeichert wird nur lokal im Browser des Geräts. Löschen der Website-Daten in Chrome löscht auch Markierungen und den Zotero-Schlüssel;
  wichtige Studien gehören deshalb nach Zotero.
- Die Seite ist öffentlich, wenn du sie hostest. Sie enthält keine privaten Daten; deine Projekte und Markierungen liegen nur auf deinem Gerät.
