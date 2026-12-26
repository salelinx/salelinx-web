import type { LandingPage } from './pages';

// French versions of some /features/<slug> pages, for sellers in France.
// Translations of the English pages in lib/landing/pages.ts, with what only
// holds in the UK taken out (eBay UK's fees for private sellers, the UK
// postage set-up). Pages not listed here stay English-only under /fr and
// canonicalize to the English URL. tests/landing-translations.test.ts checks
// every slug exists in English and every guide exists in content/blog/fr.

export const LANDING_PAGES_FR: LandingPage[] = [
  {
    slug: 'crosslist',
    navLabel: 'Crosslister Vinted, Depop et eBay',
    metaTitle: 'Crosslister entre Vinted, Depop et eBay en un clic',
    metaDescription:
      'Copiez vos annonces entre Vinted, Depop et eBay, dans tous les sens et en lot. Photos, titre, prix, taille, marque et catégorie repris. Formule gratuite, sans carte.',
    title: 'Crosslistez entre Vinted, Depop et eBay, dans tous les sens',
    intro:
      "SaleLinx copie n'importe quelle annonce que vous avez déjà sur Vinted, Depop ou eBay vers les deux autres. Choisissez les articles, cliquez une fois, et SaleLinx crée les copies en arrière-plan, enregistrées en brouillon pour que vous les vérifiiez. Pas de formulaire à remplir, pas d'éditeur à surveiller, et pas de limite au nombre d'articles par lot.",
    steps: [
      "Installez l'extension Chrome SaleLinx et connectez-vous à Vinted et Depop. Pour eBay, reliez votre compte une fois dans les Paramètres et gardez un onglet ouvert sur votre site eBay pendant la copie.",
      "Ouvrez l'onglet Crosslist et choisissez d'où et vers où copier : Vinted, Depop ou eBay, dans n'importe quel sens.",
      'Cochez les annonces voulues. Le filtre des annonces non liées masque ce que vous avez déjà copié, pour ne rien envoyer deux fois.',
      "Vérifiez chaque article à l'étape de relecture, puis cliquez sur Crosslist. Chaque copie est enregistrée en brouillon, sur eBay aussi, sauf si vous activez « Publier tout de suite ». SaleLinx affiche les frais eBay avant toute mise en ligne sur eBay.",
    ],
    points: [
      {
        title: 'Catégories, tailles et caractéristiques traduites pour vous',
        body: "Vinted, Depop et eBay n'ont ni les mêmes catégories, ni les mêmes tailles, ni les mêmes états, et eBay demande aussi des caractéristiques d'objet. SaleLinx fait la correspondance, remplit les caractéristiques et convertit le prix si vos boutiques sont dans des devises différentes. Si eBay refusait encore un article, sa ligne indique ce qu'il reste à compléter.",
      },
      {
        title: 'Vendu sur un site, retiré des autres',
        body: "Avec les formules Pro et Business, chaque copie est liée à son original. Quand l'article se vend sur Vinted, Depop ou eBay, SaleLinx retire les autres annonces pour que vous ne le vendiez pas deux fois. Il vérifie toutes les quelques minutes tant que Chrome est ouvert : ce n'est donc pas instantané.",
      },
      {
        title: 'Déplacer toute une boutique',
        body: 'Vous transférez un catalogue existant ? Affichez les annonces non liées, sélectionnez tout et lancez la copie en une seule fois.',
      },
    ],
    faq: [
      {
        q: "Puis-je copier de Vinted vers eBay, ou d'eBay vers Vinted ?",
        a: "Oui. Choisissez n'importe quelle marketplace comme source et n'importe quelle autre comme destination, et un bouton inverse les deux : tous les sens entre Vinted, Depop et eBay passent par le même outil.",
      },
      {
        q: 'Sur quel site eBay les annonces sont-elles publiées ?',
        a: 'Sur celui que vous choisissez dans les Paramètres de SaleLinx : eBay.fr, eBay.de, eBay.it, eBay.es, eBay.co.uk et les autres sites eBay pris en charge.',
      },
      {
        q: 'Comment fonctionne la copie vers eBay ?',
        a: "Reliez votre compte eBay une fois dans les Paramètres et gardez un onglet ouvert sur votre site eBay, connecté. Les copies sont enregistrées en brouillon sur eBay. Si vous activez « Publier tout de suite », elles sont mises en ligne en annonces à prix fixe, et SaleLinx affiche d'abord les frais eBay et ce qu'il reste à compléter.",
      },
      {
        q: 'Mes photos perdent-elles en qualité ?',
        a: "Non. Ce sont les fichiers photo d'origine qui sont envoyés à l'autre marketplace, pas des captures d'écran.",
      },
      {
        q: 'Combien coûte le crosslister ?',
        a: "Vous pouvez commencer gratuitement : la formule Basic comprend quelques crosslists par mois, sans carte bancaire. Les formules payantes commencent à 8,99 € par mois, avec un essai gratuit de 14 jours. Le retrait des annonces à la vente est inclus dans Pro et Business.",
      },
      {
        q: "Y a-t-il une limite au nombre d'articles ?",
        a: "Chaque formule comprend un nombre de crosslists par mois, indiqué sur la page des tarifs. Les copies vers ou depuis eBay comptent comme les autres. Dans cette limite, la taille d'un lot n'est pas limitée.",
      },
    ],
    doc: { label: 'Guide Crosslist', path: '/docs/inventory/crosslist' },
    guides: ['vendre-sur-vinted-et-ebay', 'frais-vinted-vendeur'],
  },
  {
    slug: 'vinted-to-ebay',
    navLabel: 'Copier Vinted vers eBay',
    metaTitle: 'Copier ses annonces Vinted vers eBay en lot',
    metaDescription:
      'Copiez vos annonces Vinted vers eBay en lot. Photos, taille, marque et état repris, catégorie eBay et caractéristiques remplies, frais eBay affichés avant publication.',
    title: 'Copiez vos annonces Vinted vers eBay',
    intro:
      "Beaucoup de vendeurs Vinted toucheraient plus d'acheteurs sur eBay, mais ressaisir chaque annonce dans le formulaire d'eBay prend plus de temps que cela n'en vaut la peine. SaleLinx copie les annonces Vinted que vous choisissez directement sur votre compte eBay. Il trouve la catégorie eBay, remplit les caractéristiques demandées par eBay, envoie les photos d'origine et vous montre les frais eBay de chaque article avant toute publication.",
    steps: [
      "Installez l'extension Chrome SaleLinx, connectez-vous à Vinted et reliez votre compte eBay une fois dans les Paramètres, en choisissant votre site eBay. Gardez un onglet ouvert sur les deux sites.",
      "Ouvrez l'onglet Crosslist, avec Vinted comme source et eBay comme destination.",
      'Cochez les annonces voulues. Le filtre des annonces non liées masque celles déjà présentes sur eBay.',
      "Vérifiez chaque article à l'étape de relecture, puis cliquez sur Crosslist. Les copies sont enregistrées en brouillon sur eBay. Activez « Publier tout de suite » pour les mettre en ligne à prix fixe, une fois les frais eBay affichés.",
    ],
    points: [
      {
        title: 'Caractéristiques remplies pour vous',
        body: "eBay demande la marque, la couleur, la taille, le rayon et d'autres informations. SaleLinx les reprend de l'annonce Vinted, et une ligne qu'eBay refuserait encore vous indique ce qu'il manque.",
      },
      {
        title: 'Le site eBay de votre choix',
        body: "SaleLinx publie sur le site eBay choisi dans les Paramètres, par exemple eBay.fr, et convertit le prix si votre boutique Vinted est dans une autre devise.",
      },
      {
        title: "Fonctionne aussi dans l'autre sens",
        body: 'Choisissez eBay comme source et Vinted comme destination pour mettre votre stock eBay sur Vinted. Les copies vers Vinted sont enregistrées en brouillon, à vérifier puis publier.',
      },
    ],
    faq: [
      {
        q: 'eBay doit-il être ouvert dans un onglet ?',
        a: "Oui, pendant la copie. Les brouillons eBay sont enregistrés via votre site eBay : gardez-y un onglet ouvert, connecté, et un autre sur Vinted. S'il en manque un, l'onglet Crosslist propose un bouton pour l'ouvrir.",
      },
      {
        q: 'eBay va-t-il me faire payer ces annonces ?',
        a: 'Cela dépend de votre compte eBay et du site eBay utilisé. Pour chaque article, SaleLinx affiche les frais indiqués par eBay avant que vous ne publiiez.',
      },
      {
        q: 'SaleLinx voit-il mon mot de passe eBay ?',
        a: "Non. Vous vous connectez sur la page d'eBay et pouvez retirer l'accès de SaleLinx depuis votre compte eBay à tout moment.",
      },
    ],
    doc: { label: 'Guide Crosslist', path: '/docs/inventory/crosslist' },
    guides: ['vendre-sur-vinted-et-ebay', 'frais-vinted-vendeur'],
  },
  {
    slug: 'ebay-bulk-edit',
    navLabel: 'Modification en lot eBay',
    metaTitle: 'Modifier ses annonces eBay en lot : prix, titres et photos',
    metaDescription:
      "Modifiez de nombreuses annonces eBay à la fois. Changez les prix d'un montant ou d'un pourcentage, réécrivez titres et descriptions, changez les photos, en une fois.",
    title: 'Modifiez vos annonces eBay en lot',
    intro:
      "L'éditeur d'eBay ouvre une annonce à la fois. SaleLinx charge vos annonces eBay dans une seule grille, à côté de votre stock Vinted et Depop : sélectionnez un lot, modifiez-le d'un coup et envoyez tous les changements à eBay en un seul enregistrement.",
    steps: [
      "Installez l'extension Chrome SaleLinx et reliez votre compte eBay une fois dans les Paramètres.",
      "Ouvrez Mes annonces et filtrez sur eBay. Vos annonces actives, et celles vendues ou terminées depuis 60 jours, s'affichent.",
      'Sélectionnez les annonces et cliquez sur Modifier. Changez chaque fiche à la main, ou appliquez une même modification à toutes.',
      'Cliquez sur Enregistrer les modifications. Les changements partent directement chez eBay.',
    ],
    points: [
      {
        title: "Prix modifiés d'un montant ou d'un pourcentage",
        body: "Fixez un nouveau prix, ou montez et baissez les prix d'un montant fixe ou d'un pourcentage sur toute la sélection.",
      },
      {
        title: 'Tous les champs sur une fiche',
        body: "Chaque fiche eBay comprend le titre, la description, le prix, la quantité, les photos, la catégorie, l'état, les caractéristiques et les réglages d'offres.",
      },
      {
        title: 'Terminer et remettre en vente au même endroit',
        body: 'Une annonce active peut être terminée, et une annonce terminée remise en vente, depuis le même éditeur.',
      },
    ],
    faq: [
      {
        q: 'Puis-je fixer une offre minimum sur eBay ?',
        a: "Oui. Chaque fiche permet d'accepter les offres avec une offre minimum, et les vendeurs professionnels peuvent aussi fixer un prix d'acceptation automatique.",
      },
      {
        q: 'À quelle fréquence SaleLinx vérifie-t-il eBay ?',
        a: "Au plus toutes les 15 minutes. Le bouton d'actualisation eBay récupère vos annonces immédiatement.",
      },
    ],
    doc: { label: 'Guide Mes annonces', path: '/docs/inventory/listings' },
    guides: ['vendre-sur-vinted-et-ebay'],
  },
  {
    slug: 'auto-accept-offers',
    navLabel: 'Acceptation auto des offres',
    metaTitle: 'Accepter automatiquement les offres sur Vinted et Depop',
    metaDescription:
      'Acceptez automatiquement les offres Vinted et Depop qui atteignent votre pourcentage et votre prix minimum. Vérification toutes les 5 à 60 minutes.',
    title: 'Acceptez automatiquement les offres sur Vinted et Depop',
    intro:
      "Un acheteur qui attend des heures une réponse achète souvent ailleurs. SaleLinx vérifie vos offres en attente au rythme que vous fixez et accepte celles qui respectent vos règles : les bonnes offres deviennent des ventes tout de suite, et vous ne traitez que celles qui méritent une contre-offre.",
    steps: [
      "Installez l'extension Chrome SaleLinx et connectez-vous à Vinted et Depop.",
      "Ouvrez l'onglet Offres auto et activez l'acceptation automatique.",
      'Fixez un pourcentage minimum du prix demandé, un prix minimum facultatif, les marketplaces et la fréquence de vérification.',
    ],
    points: [
      {
        title: 'Deux règles, les deux doivent passer',
        body: "Une offre n'est acceptée que si elle atteint votre pourcentage minimum du prix affiché et votre prix plancher.",
      },
      {
        title: 'Vérifie aussi souvent que vous le voulez',
        body: "Toutes les 5, 10, 15, 30 ou 60 minutes. L'activation lance une vérification immédiate.",
      },
      {
        title: 'Chaque décision visible',
        body: 'Le panneau montre la dernière vérification, la prochaine et les dernières offres acceptées.',
      },
    ],
    faq: [
      {
        q: 'Va-t-il accepter des offres trop basses ?',
        a: 'Non. Tout ce qui est sous votre pourcentage minimum ou votre prix plancher vous est laissé pour une réponse à la main.',
      },
      {
        q: 'Puis-je avoir des règles différentes pour Vinted et Depop ?',
        a: 'Chaque marketplace fonctionne séparément, et vous pouvez enregistrer des préréglages pour les réglages que vous utilisez le plus.',
      },
    ],
    doc: { label: 'Guide Offres auto', path: '/docs/automate/auto-offers' },
    guides: ['frais-vinted-vendeur'],
  },
  {
    slug: 'automatic-price-drops',
    navLabel: 'Baisses de prix automatiques',
    metaTitle: 'Baisses de prix automatiques sur Vinted et Depop',
    metaDescription:
      'Programmez des baisses de prix sur le stock Vinted et Depop qui tarde à partir. Fixez un pourcentage, un intervalle et un prix minimum, SaleLinx fait le reste.',
    title: 'Des baisses de prix automatiques pour Vinted et Depop',
    intro:
      "Le stock qui dort a besoin d'un coup de pouce, et chaque changement de prix remet une annonce sous les yeux des acheteurs. SaleLinx baisse le prix des articles que vous choisissez, au rythme que vous fixez, sans jamais descendre sous le prix plancher que vous avez défini.",
    steps: [
      "Installez l'extension Chrome SaleLinx et connectez-vous à Vinted et Depop.",
      "Ouvrez l'onglet Baisses de prix et ajoutez les annonces à suivre.",
      'Fixez le pourcentage de chaque baisse, le nombre de jours entre deux baisses et un prix minimum facultatif, puis activez.',
    ],
    points: [
      {
        title: 'Des baisses prévisibles',
        body: "Chaque baisse est un pourcentage du prix d'origine : à 10 %, un article à 30 € baisse de 3 € à chaque cycle.",
      },
      {
        title: 'Un prix plancher strict',
        body: "Fixez un prix minimum par article : les baisses s'arrêtent là.",
      },
      {
        title: 'Ignore ce qui est vendu',
        body: 'Les articles vendus et masqués sont ignorés automatiquement à chaque passage.',
      },
    ],
    faq: [
      {
        q: "Une baisse de prix modifie-t-elle autre chose dans l'annonce ?",
        a: 'Non. Seul le prix change. Le titre, les photos et la description restent identiques.',
      },
    ],
    doc: { label: 'Guide Baisses de prix', path: '/docs/automate/price-drops' },
    guides: ['frais-vinted-vendeur'],
  },
];
