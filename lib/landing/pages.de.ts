import type { LandingPage } from './pages';

// German versions of some /features/<slug> pages, for sellers in Germany.
// Translations of the English pages in lib/landing/pages.ts, with what only
// holds in the UK taken out (eBay UK's fees for private sellers, the UK
// postage set-up). Pages not listed here stay English-only under /de and
// canonicalize to the English URL. tests/landing-translations.test.ts checks
// every slug exists in English and every guide exists in content/blog/de.

export const LANDING_PAGES_DE: LandingPage[] = [
  {
    slug: 'crosslist',
    navLabel: 'Crosslisting für Vinted, Depop und eBay',
    metaTitle: 'Crosslisting zwischen Vinted, Depop und eBay mit einem Klick',
    metaDescription:
      'Kopiere Anzeigen zwischen Vinted, Depop und eBay in jede Richtung und in großen Mengen. Fotos, Titel, Preis, Größe, Marke und Kategorie werden übernommen.',
    title: 'Crosslisting zwischen Vinted, Depop und eBay, in jede Richtung',
    intro:
      'SaleLinx kopiert jede Anzeige, die du schon auf Vinted, Depop oder eBay hast, auf die beiden anderen Plattformen. Wähle die Artikel aus, klicke einmal, und SaleLinx legt die Kopien im Hintergrund an, als Entwurf, den du prüfst. Kein Formular zum Ausfüllen, kein Editor zum Beaufsichtigen und keine Obergrenze dafür, wie viele Artikel du auf einmal schickst.',
    steps: [
      'Installiere die Chrome-Erweiterung SaleLinx und melde dich bei Vinted und Depop an. eBay verbindest du einmal in den Einstellungen; lass beim Kopieren zu eBay einen Tab mit deiner eBay-Seite offen.',
      'Öffne den Tab Crosslist und wähle, von wo nach wo kopiert wird: Vinted, Depop oder eBay, in jede Richtung.',
      'Markiere die gewünschten Anzeigen. Der Filter für nicht verknüpfte Anzeigen blendet aus, was du schon kopiert hast, damit nichts doppelt landet.',
      'Prüfe jeden Artikel in der Übersicht und klicke auf Crosslist. Jede Kopie wird als Entwurf gespeichert, auch auf eBay, außer du schaltest „Sofort posten“ ein. SaleLinx zeigt dir die eBay-Gebühr, bevor dort etwas online geht.',
    ],
    points: [
      {
        title: 'Kategorien, Größen und Artikelmerkmale für dich übersetzt',
        body: 'Vinted, Depop und eBay haben unterschiedliche Kategorien, Größensysteme und Zustandsangaben, und eBay verlangt zusätzlich Artikelmerkmale. SaleLinx übersetzt alles, füllt die Merkmale aus und rechnet den Preis um, wenn deine Shops verschiedene Währungen nutzen. Würde eBay einen Artikel trotzdem ablehnen, zeigt seine Zeile, was noch fehlt.',
      },
      {
        title: 'Auf einer Plattform verkauft, auf den anderen weg',
        body: 'Mit Pro und Business ist jede Kopie mit ihrem Original verknüpft. Wird der Artikel auf Vinted, Depop oder eBay verkauft, nimmt SaleLinx die anderen Anzeigen herunter, damit du ihn nicht zweimal verkaufst. Es prüft alle paar Minuten, solange Chrome offen ist, also nicht sofort.',
      },
      {
        title: 'Einen ganzen Shop umziehen',
        body: 'Du willst einen bestehenden Bestand übertragen? Zeige nur nicht verknüpfte Anzeigen, wähle alle aus und starte einen einzigen Durchgang.',
      },
    ],
    faq: [
      {
        q: 'Kann ich von Vinted zu eBay oder von eBay zu Vinted kopieren?',
        a: 'Ja. Wähle eine beliebige Plattform als Quelle und eine andere als Ziel, ein Klick tauscht beide: Jede Richtung zwischen Vinted, Depop und eBay läuft über dasselbe Tool.',
      },
      {
        q: 'Auf welcher eBay-Seite werden die Anzeigen eingestellt?',
        a: 'Auf der, die du in den SaleLinx-Einstellungen wählst: eBay.de, eBay.at, eBay.fr, eBay.co.uk und weitere unterstützte eBay-Seiten.',
      },
      {
        q: 'Wie funktioniert das Kopieren zu eBay?',
        a: 'Verbinde dein eBay-Konto einmal in den Einstellungen und lass einen Tab mit deiner eBay-Seite offen, angemeldet. Kopien werden als eBay-Entwürfe gespeichert. Schaltest du „Sofort posten“ ein, gehen sie als Festpreisanzeigen online, und SaleLinx zeigt vorher die eBay-Gebühr und was noch fehlt.',
      },
      {
        q: 'Verlieren meine Fotos an Qualität?',
        a: 'Nein. Es werden die Originaldateien auf die andere Plattform hochgeladen, keine Screenshots.',
      },
      {
        q: 'Was kostet das Crosslisting?',
        a: 'Du kannst kostenlos anfangen: Das Basic-Paket enthält ein paar Crosslists im Monat, ohne Karte. Bezahlte Pakete beginnen bei 8,99 € im Monat, mit 14 Tagen kostenlosem Test. Das Herunternehmen verkaufter Artikel gehört zu Pro und Business.',
      },
      {
        q: 'Gibt es eine Grenze, wie viele Artikel ich kopieren kann?',
        a: 'Jedes Paket enthält ein monatliches Crosslist-Kontingent, das auf der Preisseite steht. Kopien zu oder von eBay zählen genauso. Innerhalb davon ist die Größe eines Durchgangs nicht begrenzt.',
      },
    ],
    doc: { label: 'Anleitung Crosslist', path: '/docs/inventory/crosslist' },
    guides: ['auf-vinted-und-ebay-gleichzeitig-verkaufen', 'vinted-gebuehren'],
  },
  {
    slug: 'vinted-to-ebay',
    navLabel: 'Vinted zu eBay kopieren',
    metaTitle: 'Vinted-Anzeigen in großen Mengen zu eBay kopieren',
    metaDescription:
      'Kopiere deine Vinted-Anzeigen in großen Mengen zu eBay. Fotos, Größe, Marke und Zustand übernommen, Kategorie und Merkmale ausgefüllt, Gebühren vorab angezeigt.',
    title: 'Kopiere deine Vinted-Anzeigen zu eBay',
    intro:
      'Viele Vinted-Verkäufer könnten auf eBay mehr Käufer erreichen, aber jede Anzeige noch einmal in eBays Formular einzutippen, lohnt sich kaum. SaleLinx kopiert die Vinted-Anzeigen, die du auswählst, direkt in dein eBay-Konto. Es ermittelt die eBay-Kategorie, füllt die Artikelmerkmale aus, die eBay verlangt, lädt die Originalfotos hoch und zeigt dir vor dem Veröffentlichen für jeden Artikel die eBay-Gebühr.',
    steps: [
      'Installiere die Chrome-Erweiterung SaleLinx, melde dich bei Vinted an und verbinde dein eBay-Konto einmal in den Einstellungen, mit deiner eBay-Seite. Lass auf beiden Seiten einen Tab offen.',
      'Öffne den Tab Crosslist, mit Vinted als Quelle und eBay als Ziel.',
      'Markiere die gewünschten Anzeigen. Der Filter für nicht verknüpfte Anzeigen blendet aus, was schon auf eBay ist.',
      'Prüfe jeden Artikel in der Übersicht und klicke auf Crosslist. Die Kopien werden als eBay-Entwürfe gespeichert. Schalte „Sofort posten“ ein, um sie zum Festpreis online zu stellen, nachdem du die eBay-Gebühr gesehen hast.',
    ],
    points: [
      {
        title: 'Artikelmerkmale für dich ausgefüllt',
        body: 'eBay fragt nach Marke, Farbe, Größe, Abteilung und mehr. SaleLinx übernimmt sie aus der Vinted-Anzeige, und eine Zeile, die eBay noch ablehnen würde, zeigt dir, was fehlt.',
      },
      {
        title: 'Die eBay-Seite deiner Wahl',
        body: 'SaleLinx stellt auf der eBay-Seite ein, die du in den Einstellungen wählst, zum Beispiel eBay.de oder eBay.at, und rechnet den Preis um, wenn dein Vinted-Shop eine andere Währung nutzt.',
      },
      {
        title: 'Funktioniert auch andersherum',
        body: 'Wähle eBay als Quelle und Vinted als Ziel, um eBay-Bestand auf Vinted zu bringen. Kopien auf Vinted werden als Entwurf gespeichert, den du prüfst und veröffentlichst.',
      },
    ],
    faq: [
      {
        q: 'Muss eBay in einem Tab offen sein?',
        a: 'Ja, während du dorthin kopierst. eBay-Entwürfe werden über deine eBay-Seite gespeichert, also lass dort einen Tab offen, angemeldet, und einen auf Vinted. Fehlt einer, bietet der Crosslist-Tab einen Knopf zum Öffnen an.',
      },
      {
        q: 'Berechnet eBay mir Gebühren für die Anzeigen?',
        a: 'Das hängt von deinem eBay-Konto und der eBay-Seite ab. SaleLinx zeigt vor dem Veröffentlichen für jeden Artikel die Gebühr, die eBay nennt.',
      },
      {
        q: 'Sieht SaleLinx mein eBay-Passwort?',
        a: 'Nein. Du meldest dich auf eBays eigener Seite an und kannst SaleLinx den Zugriff in deinem eBay-Konto jederzeit entziehen.',
      },
    ],
    doc: { label: 'Anleitung Crosslist', path: '/docs/inventory/crosslist' },
    guides: ['auf-vinted-und-ebay-gleichzeitig-verkaufen', 'vinted-gebuehren'],
  },
  {
    slug: 'ebay-bulk-edit',
    navLabel: 'eBay-Massenbearbeitung',
    metaTitle: 'eBay-Anzeigen gesammelt bearbeiten: Preise, Titel und Fotos',
    metaDescription:
      'Bearbeite viele eBay-Anzeigen auf einmal. Ändere Preise um einen Betrag oder Prozentsatz, schreibe Titel und Beschreibungen neu und tausche Fotos, mit einem Speichern.',
    title: 'Bearbeite deine eBay-Anzeigen gesammelt',
    intro:
      'eBays eigener Editor öffnet immer nur eine Anzeige. SaleLinx lädt deine eBay-Anzeigen in ein Raster neben deinen Vinted- und Depop-Bestand, damit du eine Auswahl gemeinsam änderst und alle Änderungen mit einem Speichern an eBay schickst.',
    steps: [
      'Installiere die Chrome-Erweiterung SaleLinx und verbinde dein eBay-Konto einmal in den Einstellungen.',
      'Öffne Meine Anzeigen und filtere nach eBay. Deine aktiven Anzeigen und die in den letzten 60 Tagen verkauften oder beendeten werden angezeigt.',
      'Wähle die Anzeigen aus und klicke auf Bearbeiten. Ändere jede Karte einzeln oder wende eine Änderung auf alle an.',
      'Speichere die Änderungen. Sie gehen direkt an eBay.',
    ],
    points: [
      {
        title: 'Preise um Betrag oder Prozentsatz ändern',
        body: 'Setze einen neuen Preis oder erhöhe und senke die Preise der ganzen Auswahl um einen festen Betrag oder einen Prozentsatz.',
      },
      {
        title: 'Jedes Feld auf einer Karte',
        body: 'Jede eBay-Karte enthält Titel, Beschreibung, Preis, Menge, Fotos, Kategorie, Zustand, Artikelmerkmale und die Einstellungen für Preisvorschläge.',
      },
      {
        title: 'Beenden und neu einstellen im selben Editor',
        body: 'Eine aktive Anzeige lässt sich beenden und eine beendete wieder zum Verkauf stellen, beides im selben Editor.',
      },
    ],
    faq: [
      {
        q: 'Kann ich auf eBay einen Mindestbetrag für Preisvorschläge festlegen?',
        a: 'Ja. Auf jeder Karte kannst du Preisvorschläge mit einem Mindestbetrag erlauben, und gewerbliche Verkäufer können auch einen Preis für die automatische Annahme festlegen.',
      },
      {
        q: 'Wie oft prüft SaleLinx eBay auf Änderungen?',
        a: 'Höchstens alle 15 Minuten. Der eBay-Aktualisieren-Knopf holt deine Anzeigen sofort.',
      },
    ],
    doc: { label: 'Anleitung Meine Anzeigen', path: '/docs/inventory/listings' },
    guides: ['auf-vinted-und-ebay-gleichzeitig-verkaufen'],
  },
  {
    slug: 'auto-accept-offers',
    navLabel: 'Angebote automatisch annehmen',
    metaTitle: 'Angebote auf Vinted und Depop automatisch annehmen',
    metaDescription:
      'Nimm Vinted- und Depop-Angebote automatisch an, wenn sie deinen Mindestprozentsatz und Mindestpreis erreichen. Geprüft wird alle 5 bis 60 Minuten.',
    title: 'Angebote auf Vinted und Depop automatisch annehmen',
    intro:
      'Ein Käufer, der stundenlang auf eine Antwort wartet, kauft oft woanders. SaleLinx prüft deine offenen Angebote in dem Rhythmus, den du festlegst, und nimmt alle an, die deine Regeln erfüllen. So werden gute Angebote sofort zu Verkäufen, und du kümmerst dich nur um die, die ein Gegenangebot brauchen.',
    steps: [
      'Installiere die Chrome-Erweiterung SaleLinx und melde dich bei Vinted und Depop an.',
      'Öffne den Tab Auto-Angebote und schalte die automatische Annahme ein.',
      'Lege einen Mindestprozentsatz vom Angebotspreis, einen optionalen Mindestpreis, die Plattformen und das Prüfintervall fest.',
    ],
    points: [
      {
        title: 'Zwei Regeln, beide müssen passen',
        body: 'Ein Angebot wird nur angenommen, wenn es mindestens deinem Mindestprozentsatz des Preises entspricht und deinen Mindestpreis erreicht.',
      },
      {
        title: 'Prüft so oft, wie du willst',
        body: 'Alle 5, 10, 15, 30 oder 60 Minuten. Beim Einschalten wird sofort geprüft.',
      },
      {
        title: 'Jede Entscheidung sichtbar',
        body: 'Das Panel zeigt den letzten und den nächsten Durchlauf sowie die zuletzt angenommenen Angebote.',
      },
    ],
    faq: [
      {
        q: 'Nimmt es auch niedrige Angebote an?',
        a: 'Nein. Alles unter deinem Mindestprozentsatz oder Mindestpreis bleibt für dich zum Beantworten.',
      },
      {
        q: 'Kann ich für Vinted und Depop unterschiedliche Regeln nutzen?',
        a: 'Jede Plattform läuft unabhängig, und du kannst Voreinstellungen für deine häufigsten Einstellungen speichern.',
      },
    ],
    doc: { label: 'Anleitung Auto-Angebote', path: '/docs/automate/auto-offers' },
    guides: ['vinted-gebuehren'],
  },
  {
    slug: 'automatic-price-drops',
    navLabel: 'Automatische Preissenkungen',
    metaTitle: 'Automatische Preissenkungen für Vinted und Depop',
    metaDescription:
      'Plane Preissenkungen für Vinted- und Depop-Bestand, der sich langsam verkauft. Lege Prozentsatz, Intervall und Mindestpreis fest, SaleLinx senkt die Preise für dich.',
    title: 'Automatische Preissenkungen für Vinted und Depop',
    intro:
      'Langsamer Bestand braucht einen Anstoß, und jede Preisänderung bringt eine Anzeige wieder vor die Käufer. SaleLinx senkt die Preise der Artikel, die du auswählst, in deinem Rhythmus und nie unter den Mindestpreis, den du festlegst.',
    steps: [
      'Installiere die Chrome-Erweiterung SaleLinx und melde dich bei Vinted und Depop an.',
      'Öffne den Tab Preissenkungen und füge die Anzeigen hinzu, die du beobachten willst.',
      'Lege den Prozentsatz pro Senkung, die Tage zwischen zwei Senkungen und einen optionalen Mindestpreis fest und schalte es ein.',
    ],
    points: [
      {
        title: 'Planbare Preissenkungen',
        body: 'Jede Senkung ist ein Prozentsatz des ursprünglichen Preises: Bei 10 % wird ein Artikel für 30 € in jedem Durchgang um 3 € günstiger.',
      },
      {
        title: 'Ein fester Mindestpreis',
        body: 'Lege pro Artikel einen Mindestpreis fest, dort hören die Senkungen auf.',
      },
      {
        title: 'Überspringt Verkauftes',
        body: 'Verkaufte und ausgeblendete Artikel werden bei jedem Durchlauf automatisch übersprungen.',
      },
    ],
    faq: [
      {
        q: 'Ändert eine Preissenkung sonst etwas an der Anzeige?',
        a: 'Nein. Nur der Preis ändert sich. Titel, Fotos und Beschreibung bleiben genau gleich.',
      },
    ],
    doc: { label: 'Anleitung Preissenkungen', path: '/docs/automate/price-drops' },
    guides: ['vinted-gebuehren'],
  },
];
