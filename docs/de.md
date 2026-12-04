# Bosch eBike Flow

Bosch eBike Flow E-Bikes: Akkustand, Reichweite und Kilometerstand.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Bosch eBike Flow** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Die Integration nutzt die Bosch eBike Flow Cloud (Internet erforderlich, es gibt keine lokale Verbindung). Ihr Bosch-Passwort läuft nie über Gladys.

1. Öffnen Sie den Tab **Konfiguration** und drücken Sie **Anmeldung starten**.
2. Öffnen Sie die angezeigte Adresse und melden Sie sich mit Ihrem Bosch-Konto an. Der Browser endet auf einer Seite, die er nicht anzeigen kann; ihre Adresse beginnt mit `onebikeapp-ios://`: Kopieren Sie diese Adresse.
3. Fügen Sie sie in **Anmeldeadresse** ein, speichern Sie und drücken Sie **Anmeldung abschließen**. Die Adresse gilt nur einmal: Bei einem Fehler neu beginnen.
4. **Bosch-Cloud testen** prüft die Verbindung. Weitere Einstellungen: Aktualisierungsintervall (das Fahrrad meldet alle 5 Minuten) und Schwelle für schwachen Akku.

## Geräte

Jedes Fahrrad Ihres Kontos wird als ein Gerät erkannt mit: Akkustand (%), Laden, Restenergie (Wh), Reichweite (km, beste Unterstützungsstufe) und Kilometerstand (km). Die Reichweite benötigt ein ConnectModule; ohne dieses stammen die Werte von der letzten Synchronisierung der Flow-App.

## Szenen und Dashboards

- **Auslöser**: _Akku schwach_ (Stand auf oder unter der Schwelle, Variable `level`) und _Laden gestartet oder beendet_ (Variable `charging`), jeweils nach Fahrrad filterbar.
- **Aktionen**: _Fahrräder aktualisieren_ und _Akku eines Fahrrads lesen_ (Ausgaben `level`, `range`, `charging`).
- **Widget** _Fahrradstatus_: Akkuanzeige, Reichweite und Kilometerstand jedes Fahrrads, Cloud-Status und Aktualisieren-Knopf.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-bosch-ebike-flow/issues).
