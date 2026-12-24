import { IS_DE } from "./site";

export function installationChecklistPL() {
  return [
    "BUDYNEK / DACH",
    "- Typ dachu (skośny/płaski) i materiał (dachówka/blacha/papa)",
    "- Liczba kondygnacji, dostęp do dachu (drabina/podnośnik)",
    "- Zdjęcia dachu i elewacji (opcjonalnie, ale bardzo pomaga)",
    "",
    "INSTALACJA / TRASY",
    "- Planowane miejsce falownika (garaż/kotłownia/pom. techniczne)",
    "- Odległość do rozdzielni / licznika (szacunkowo)",
    "- Czy jest miejsce na magazyn energii (ściana/podłoga)",
    "",
    "ELEKTRYKA",
    "- Rodzaj przyłącza (1F/3F), moc umowna (jeśli znana)",
    "- Zabezpieczenia w rozdzielni (jeśli znane), miejsce na dodatkowe aparaty",
    "- Uziemienie / instalacja odgromowa (jeśli jest)",
    "",
    "LICZNIK / OPERATOR",
    "- Operator (TAURON / PGE / ENEA / ENERGA / inny)",
    "- Czy jest licznik dwukierunkowy? (tak/nie)",
    "",
    "DODATKI",
    "- EV/ładowarka: moc i miejsce montażu (jeśli dotyczy)",
    "- Ogrzewanie (jeśli modernizacja): podłogówka/grzejniki/mieszane",
    "",
    "KONTAKT",
    "- Imię i nazwisko, telefon, email",
    "",
    "Uwaga: To lista do wstępnej wyceny. Dokładne ustalenia po wizji lokalnej / dokumentacji."
  ].join("\n");
}

/** solimax.de: та сама анкета німецькою, без польських операторів мережі. */
export function installationChecklistDE() {
  return [
    "GEBÄUDE / DACH",
    "- Dachform (Schrägdach/Flachdach) und Eindeckung (Ziegel/Blech/Bitumen)",
    "- Anzahl der Geschosse, Zugang zum Dach (Leiter/Hubbühne)",
    "- Fotos von Dach und Fassade (optional, aber sehr hilfreich)",
    "",
    "INSTALLATION / LEITUNGSWEGE",
    "- Geplanter Standort des Wechselrichters (Garage/Heizungsraum/Technikraum)",
    "- Entfernung zum Zählerschrank / Verteiler (geschätzt)",
    "- Platz für den Batteriespeicher (Wand/Boden)",
    "",
    "ELEKTRIK",
    "- Art des Hausanschlusses (1-phasig/3-phasig), Anschlussleistung (falls bekannt)",
    "- Absicherung im Zählerschrank (falls bekannt), Platz für zusätzliche Geräte",
    "- Erdung / Blitzschutz (falls vorhanden)",
    "",
    "ZÄHLER / NETZBETREIBER",
    "- Netzbetreiber (Name)",
    "- Ist ein Zweirichtungszähler vorhanden? (ja/nein)",
    "",
    "ZUSÄTZE",
    "- E-Auto/Wallbox: Leistung und Montageort (falls zutreffend)",
    "- Heizung (bei Modernisierung): Fußbodenheizung/Heizkörper/gemischt",
    "",
    "KONTAKT",
    "- Vor- und Nachname, Telefon, E-Mail",
    "",
    "Hinweis: Diese Liste dient der ersten Kostenschätzung. Verbindliche Festlegungen erfolgen nach Besichtigung vor Ort bzw. anhand der Unterlagen."
  ].join("\n");
}

export function checklistAsTextBlock() {
  return IS_DE ? installationChecklistDE() : installationChecklistPL();
}
