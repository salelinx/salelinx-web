import type { BlogCategory, BlogLocale } from './types';

// The blog's own interface text, per blog language. The blog is not in
// messages/: its pages exist only in these three languages (the other site
// locales serve the English posts), so a full next-intl namespace would be
// three real translations and three copies of English. French uses "vous"
// and German "du", like the rest of the site.

export type PanelShot =
  | 'crosslist'
  | 'listings'
  | 'deadstock'
  | 'shipping'
  | 'offers'
  | 'relist'
  | 'linking'
  | 'automarkdown'
  | 'designer'
  | 'conversations';

type BlogCopy = {
  dateLocale: string;
  guides: string;
  category: Record<BlogCategory, { title: string; blurb: string }>;
  index: { metaTitle: string; metaDescription: string; h1: string; intro: string };
  otherLanguage?: { title: string; blurb: string };
  minRead: (minutes: number) => string;
  by: string;
  factsChecked: string;
  disclosure: string;
  photo: string;
  onUnsplash: string;
  shortAnswer: string;
  onThisPage: string;
  keepReading: string;
  cta: { title: string; body: string; trial: string; install: string; pricing: string };
  helps: { title: string; button: string; shots: Record<PanelShot, string> };
  author: {
    metaTitle: (name: string) => string;
    metaDescription: (name: string) => string;
    intro: (name: string) => string;
    method: string;
    postsHeading: (name: string) => string;
    otherLanguageHeading: string;
  };
};

export const BLOG_COPY: Record<BlogLocale, BlogCopy> = {
  en: {
    dateLocale: 'en-GB',
    guides: 'Guides',
    category: {
      guides: {
        title: 'Selling guides',
        blurb: 'Answers to the questions Depop, Vinted and eBay sellers ask most.',
      },
    },
    index: {
      metaTitle: 'Depop, Vinted and eBay selling tips for UK resellers',
      metaDescription:
        'Guides for UK Depop, Vinted and eBay sellers: when to list, how to get more views, what the fees really are and what HMRC expects. From the SaleLinx team.',
      h1: 'Selling tips for resellers',
      intro:
        'Practical answers: when to list, how to get seen, what the fees really are and when the taxman needs to know.',
    },
    minRead: (n) => `${n} min read`,
    by: 'By',
    factsChecked: 'Facts checked',
    disclosure:
      'We make SaleLinx, the crosslisting extension, so read our product mentions with that in mind.',
    photo: 'Photo:',
    onUnsplash: 'on Unsplash',
    shortAnswer: 'The short answer',
    onThisPage: 'On this page',
    keepReading: 'Keep reading',
    cta: {
      title: 'Spend less time listing and more time sourcing',
      body: 'SaleLinx is a Chrome extension for Depop, Vinted and eBay sellers. Crosslist between all three, keep your Depop shop fresh, handle offers and spot dead stock, all from one panel.',
      trial: 'Start your free 14-day trial',
      install: 'Add to Chrome',
      pricing: 'See pricing',
    },
    helps: {
      title: 'How SaleLinx helps',
      button: 'Try it free for 14 days',
      shots: {
        crosslist: 'The SaleLinx Crosslist tab: a grid of listings ticked for copying to another marketplace.',
        listings: 'The SaleLinx My Listings tab: Depop, Vinted and eBay listings in one table with price, views and likes.',
        deadstock: 'The SaleLinx Dead Stock tab: the value stuck in unsold stock and the listings with the least engagement.',
        shipping: 'The SaleLinx Labels tab: sold Depop and Vinted orders waiting to ship, ready to print as one PDF.',
        offers: 'The SaleLinx Offers tab: a pending offer showing the asking price, the offer and the discount, with Accept, Decline and Counter.',
        relist: 'The SaleLinx Relist tab: listings picked to relist as fresh copies.',
        linking: 'The SaleLinx Linking tab: the same item matched across Depop, Vinted and eBay.',
        automarkdown: 'The SaleLinx Price Drops tab: listings picked for gradual price drops with a floor.',
        designer: 'The SaleLinx Shop Designer: a Depop shop layout previewed on mobile and desktop.',
        conversations: 'The SaleLinx Messages tab: buyer messages from every marketplace in one inbox, names blurred.',
      },
    },
    author: {
      metaTitle: (name) => `${name}, SaleLinx seller guides`,
      metaDescription: (name) =>
        `Seller guides for Depop, Vinted and eBay written by ${name} for SaleLinx: fees, tax, crosslisting and getting more sales.`,
      intro: (name) =>
        `${name} writes seller guides for SaleLinx, the Chrome extension for people who sell on Depop, Vinted and eBay.`,
      method:
        'Every guide shows the date its figures were last checked and links to the official pages they come from: the marketplaces’ own help centres and price lists, and government guidance for tax.',
      postsHeading: (name) => `Guides by ${name}`,
      otherLanguageHeading: 'In other languages',
    },
  },
  fr: {
    dateLocale: 'fr-FR',
    guides: 'Guides',
    category: {
      guides: {
        title: 'Guides de vente',
        blurb: 'Les réponses aux questions que se posent les vendeurs Vinted et eBay.',
      },
    },
    index: {
      metaTitle: 'Guides pour vendre sur Vinted et eBay en France',
      metaDescription:
        'Guides pour les vendeurs Vinted et eBay en France : ce que coûtent vraiment les frais, comment vendre sur plusieurs sites à la fois. Par l’équipe SaleLinx.',
      h1: 'Guides pour les revendeurs',
      intro:
        'Des réponses concrètes : ce que paient le vendeur et l’acheteur, et comment vendre le même stock sur Vinted et eBay sans tout ressaisir.',
    },
    otherLanguage: {
      title: 'Guides en anglais',
      blurb: 'Écrits pour les vendeurs au Royaume-Uni : les frais et les règles cités sont britanniques.',
    },
    minRead: (n) => `${n} min de lecture`,
    by: 'Par',
    factsChecked: 'Faits vérifiés le',
    disclosure:
      'Nous développons SaleLinx, l’extension de crosslisting : gardez-le en tête quand nous en parlons.',
    photo: 'Photo :',
    onUnsplash: 'sur Unsplash',
    shortAnswer: 'En bref',
    onThisPage: 'Sur cette page',
    keepReading: 'À lire aussi',
    cta: {
      title: 'Moins de temps à publier, plus de temps à chiner',
      body: 'SaleLinx est une extension Chrome pour les vendeurs Vinted, Depop et eBay. Copiez vos annonces d’un site à l’autre, répondez aux offres et repérez le stock qui dort, depuis un seul panneau.',
      trial: 'Commencer l’essai gratuit de 14 jours',
      install: 'Ajouter à Chrome',
      pricing: 'Voir les tarifs',
    },
    helps: {
      title: 'Ce que fait SaleLinx',
      button: 'Essai gratuit de 14 jours',
      shots: {
        crosslist: 'L’onglet Crosslist de SaleLinx : une grille d’annonces cochées pour être copiées vers une autre marketplace.',
        listings: 'L’onglet Mes annonces de SaleLinx : les annonces Depop, Vinted et eBay dans un seul tableau, avec prix, vues et favoris.',
        deadstock: 'L’onglet Stock dormant de SaleLinx : la valeur du stock invendu et les annonces les moins consultées.',
        shipping: 'L’onglet Étiquettes de SaleLinx : les commandes vendues en attente d’envoi.',
        offers: 'L’onglet Offres de SaleLinx : une offre en attente avec le prix demandé, l’offre et la remise.',
        relist: 'L’onglet Republier de SaleLinx : des annonces choisies pour être republiées comme neuves.',
        linking: 'L’onglet Liens de SaleLinx : le même article retrouvé sur Depop, Vinted et eBay.',
        automarkdown: 'L’onglet Baisses de prix de SaleLinx : des annonces suivies pour des baisses progressives avec un prix plancher.',
        designer: 'Le Shop Designer de SaleLinx : la mise en page d’une boutique Depop sur mobile et ordinateur.',
        conversations: 'L’onglet Messages de SaleLinx : les messages des acheteurs de chaque marketplace dans une seule boîte, noms floutés.',
      },
    },
    author: {
      metaTitle: (name) => `${name}, guides de vente SaleLinx`,
      metaDescription: (name) =>
        `Les guides de vente Vinted, Depop et eBay écrits par ${name} pour SaleLinx : frais, crosslisting et astuces pour vendre plus.`,
      intro: (name) =>
        `${name} écrit les guides de vente de SaleLinx, l’extension Chrome pour les vendeurs Depop, Vinted et eBay.`,
      method:
        'Chaque guide indique la date à laquelle ses chiffres ont été vérifiés et renvoie aux pages officielles d’où ils viennent : les centres d’aide et grilles tarifaires des marketplaces.',
      postsHeading: (name) => `Les guides de ${name}`,
      otherLanguageHeading: 'Dans d’autres langues',
    },
  },
  de: {
    dateLocale: 'de-DE',
    guides: 'Ratgeber',
    category: {
      guides: {
        title: 'Verkaufsratgeber',
        blurb: 'Antworten auf die Fragen, die sich Verkäufer auf Vinted und eBay am häufigsten stellen.',
      },
    },
    index: {
      metaTitle: 'Ratgeber für Verkäufer auf Vinted und eBay',
      metaDescription:
        'Ratgeber für Vinted- und eBay-Verkäufer in Deutschland: was die Gebühren wirklich kosten und wie du auf mehreren Plattformen gleichzeitig verkaufst.',
      h1: 'Ratgeber für Wiederverkäufer',
      intro:
        'Konkrete Antworten: was Verkäufer und Käufer zahlen und wie du denselben Bestand auf Vinted und eBay verkaufst, ohne alles neu einzutippen.',
    },
    otherLanguage: {
      title: 'Ratgeber auf Englisch',
      blurb: 'Für Verkäufer in Großbritannien geschrieben: Gebühren und Regeln beziehen sich auf das Vereinigte Königreich.',
    },
    minRead: (n) => `${n} Min. Lesezeit`,
    by: 'Von',
    factsChecked: 'Fakten geprüft am',
    disclosure:
      'Wir entwickeln SaleLinx, die Crosslisting-Erweiterung. Behalte das im Hinterkopf, wenn wir sie erwähnen.',
    photo: 'Foto:',
    onUnsplash: 'auf Unsplash',
    shortAnswer: 'Kurz gesagt',
    onThisPage: 'Auf dieser Seite',
    keepReading: 'Weiterlesen',
    cta: {
      title: 'Weniger Zeit mit Einstellen, mehr Zeit zum Einkaufen',
      body: 'SaleLinx ist eine Chrome-Erweiterung für Verkäufer auf Vinted, Depop und eBay. Übertrage Anzeigen zwischen den Plattformen, beantworte Angebote und finde Ladenhüter, alles in einem Panel.',
      trial: '14 Tage kostenlos testen',
      install: 'Zu Chrome hinzufügen',
      pricing: 'Preise ansehen',
    },
    helps: {
      title: 'So hilft SaleLinx',
      button: '14 Tage kostenlos testen',
      shots: {
        crosslist: 'Der Crosslist-Tab von SaleLinx: ein Raster mit Anzeigen, die zum Kopieren auf eine andere Plattform markiert sind.',
        listings: 'Der Tab Meine Anzeigen von SaleLinx: Anzeigen von Depop, Vinted und eBay in einer Tabelle mit Preis, Aufrufen und Likes.',
        deadstock: 'Der Ladenhüter-Tab von SaleLinx: der Wert unverkaufter Ware und die Anzeigen mit dem geringsten Interesse.',
        shipping: 'Der Etiketten-Tab von SaleLinx: verkaufte Bestellungen, die auf den Versand warten.',
        offers: 'Der Angebote-Tab von SaleLinx: ein offenes Angebot mit Preis, Gebot und Rabatt.',
        relist: 'Der Relist-Tab von SaleLinx: Anzeigen, die als frische Kopien neu eingestellt werden.',
        linking: 'Der Verknüpfungs-Tab von SaleLinx: derselbe Artikel auf Depop, Vinted und eBay.',
        automarkdown: 'Der Preissenkungs-Tab von SaleLinx: Anzeigen für schrittweise Preissenkungen mit Mindestpreis.',
        designer: 'Der Shop Designer von SaleLinx: das Layout eines Depop-Shops auf Handy und Desktop.',
        conversations: 'Der Nachrichten-Tab von SaleLinx: Käufernachrichten aller Plattformen in einem Postfach, Namen unkenntlich.',
      },
    },
    author: {
      metaTitle: (name) => `${name}, Verkaufsratgeber von SaleLinx`,
      metaDescription: (name) =>
        `Verkaufsratgeber für Vinted, Depop und eBay von ${name} für SaleLinx: Gebühren, Crosslisting und Tipps für mehr Verkäufe.`,
      intro: (name) =>
        `${name} schreibt die Verkaufsratgeber von SaleLinx, der Chrome-Erweiterung für alle, die auf Depop, Vinted und eBay verkaufen.`,
      method:
        'Jeder Ratgeber nennt das Datum, an dem seine Zahlen zuletzt geprüft wurden, und verlinkt die offiziellen Seiten, aus denen sie stammen: die Hilfebereiche und Preislisten der Plattformen.',
      postsHeading: (name) => `Ratgeber von ${name}`,
      otherLanguageHeading: 'In anderen Sprachen',
    },
  },
};
