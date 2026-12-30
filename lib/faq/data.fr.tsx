/* eslint-disable react/no-unescaped-entities --
   French FAQ prose: literal apostrophes (l', d', n', qu'...) are pervasive and
   correct in the JSX text below. Escaping each one would hurt readability of
   this content file with no user-facing benefit. */
import { Link } from '@/i18n/navigation';
import { CHROME_WEB_STORE_URL } from '@/lib/site';
import { AppStoreButton, DeviceInstallButton, GooglePlayButton } from '@/components/AppButtons';
import { BASIC_LIMITS } from '@/lib/basic-plan';
import type { FAQGroup } from './types';

export const FAQ_GROUPS_FR: FAQGroup[] = [
  {
    slug: 'getting-started',
    title: 'Premiers pas',
    blurb: "Installer SaleLinx, se connecter et les navigateurs pris en charge.",
    items: [
      {
        id: 'how-do-i-install',
        q: "Comment installer l'extension SaleLinx ?",
        a: (
          <>
            <p>
              Installez depuis le{' '}
              <a
                href={CHROME_WEB_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                Chrome Web Store
              </a>{' '}
              et épinglez l'extension à votre barre d'outils. Tutoriel complet avec captures d'écran dans{' '}
              <Link
                href="/docs/getting-started/install-the-extension"
                className="underline underline-offset-4"
              >
                Installer l'extension SaleLinx
              </Link>
              .
            </p>
            <DeviceInstallButton
              label="Ajouter à Chrome"
              className="mt-3 gap-2 inline-flex h-12 items-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
            />
          </>
        ),
        keywords: ['installer', 'configuration', 'chrome', 'ajouter'],
      },
      {
        id: 'which-browsers',
        q: 'Quels navigateurs SaleLinx prend-il en charge ?',
        a: (
          <p>
            Tout navigateur basé sur Chromium : Google Chrome, Microsoft Edge,
            Brave, Arc, Opera. Safari et Firefox ne sont pas pris en charge.
          </p>
        ),
        keywords: ['navigateur', 'chrome', 'edge', 'safari', 'firefox', 'brave'],
      },
      {
        id: 'phone-app',
        q: 'Existe-t-il une application SaleLinx pour iPhone et Android ?',
        a: (
          <>
            <p>
              {"Oui. L'application est sur l'App Store et Google Play, et utilise le même compte SaleLinx et la même formule que l'extension Chrome. Elle comprend Mes annonces, Crosslist, Republier, Liaison, Croissance, Designer, Envoyer des offres, Offres, Messages et Étiquettes. Statistiques, Rafraîchir, Baisses de prix et le Restockeur ne sont que dans l'extension Chrome. Plus de détails dans"}{' '}
              <Link href="/docs/getting-started/phone-app" className="underline underline-offset-4">
                SaleLinx sur votre téléphone
              </Link>
              .
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <AppStoreButton className="inline-flex h-12 items-center gap-2 rounded-xl px-5 font-medium text-ink ring-1 ring-inset ring-ink/20 transition-colors hover:bg-white" />
              <GooglePlayButton className="inline-flex h-12 items-center gap-2 rounded-xl px-5 font-medium text-ink ring-1 ring-inset ring-ink/20 transition-colors hover:bg-white" />
            </div>
          </>
        ),
        keywords: ['application', 'app', 'iphone', 'ios', 'android', 'téléphone', 'mobile'],
      },
      {
        id: 'free-trial',
        q: "Faut-il payer pour l'essayer ?",
        a: (
          <div className="space-y-2">
            <p>
              Non. Le forfait Basique est entièrement gratuit et sans carte. Vous
              pouvez modifier vos annonces Depop, Vinted et eBay en masse, consulter
              vos Statistiques et faire {BASIC_LIMITS.crosslists_per_month} crosslists et{' '}
              {BASIC_LIMITS.relists_per_month} republications par mois.
            </p>
            <p>
              Starter, le premier forfait payant, propose un essai gratuit de 14
              jours, avec les mêmes fonctionnalités mais des quotas plus bas
              (voir{' '}
              <Link href="/pricing" className="underline underline-offset-4">
                les tarifs
              </Link>
              ). Une carte bancaire est requise pour le démarrer, mais rien
              n'est débité pendant l'essai et vous pouvez annuler à tout moment
              depuis votre page de compte. Sans annulation, votre abonnement Starter
              démarre automatiquement à la fin de l'essai. Il y a un essai par
              compte SaleLinx et par boutique Depop, Vinted ou eBay.
            </p>
            <p>
              À la fin d'un essai ou d'un forfait, vous revenez sur Basique, et vos
              annonces et réglages sont conservés.
            </p>
          </div>
        ),
        keywords: ['gratuit', 'essai', 'tarifs', 'forfait', 'carte', 'basique'],
      },
    ],
  },
  {
    slug: 'billing',
    title: 'Compte et facturation',
    blurb: "Forfaits, factures, annulations et récompenses de parrainage.",
    items: [
      {
        id: 'how-to-upgrade',
        q: 'Comment passer à un forfait supérieur ?',
        a: (
          <p>
            Avec un forfait payant, ouvrez votre{' '}
            <Link href="/account" className="underline underline-offset-4">
              page compte
            </Link>
            , cliquez sur <strong>Gérer l'abonnement</strong> et choisissez le
            nouveau forfait dans le portail de facturation Stripe. Pendant
            votre essai gratuit, choisissez plutôt un forfait sur la{' '}
            <Link href="/pricing" className="underline underline-offset-4">
              page des tarifs
            </Link>{' '}
            ou cliquez sur <strong>Passer à Starter maintenant</strong> sur
            votre page compte. Cela met fin à l'essai et débite votre carte
            tout de suite, et les nouveaux quotas s'appliquent immédiatement.
          </p>
        ),
        keywords: ['surclasser', 'forfait', 'changer', 'niveau'],
      },
      {
        id: 'how-to-cancel',
        q: 'Comment annuler mon abonnement ?',
        a: (
          <p>
            Ouvrez votre{' '}
            <Link href="/account" className="underline underline-offset-4">
              page compte
            </Link>{' '}
            et cliquez sur <strong>Gérer l'abonnement</strong>. Le portail de
            facturation Stripe s'ouvre et vous pouvez y annuler. Vous gardez
            l'accès jusqu'à la fin de la période déjà payée, et vous pouvez
            revenir sur l'annulation au même endroit d'ici là. Si vous annulez
            pendant l'essai gratuit, rien ne vous est facturé.
          </p>
        ),
        keywords: ['annuler', 'désabonner', 'arrêter facturation'],
      },
      {
        id: 'change-plan-midmonth',
        q: 'Puis-je changer de forfait en cours de période de facturation ?',
        a: (
          <p>
            Oui. Pendant l'essai gratuit, choisir un forfait sur la{' '}
            <Link href="/pricing" className="underline underline-offset-4">
              page des tarifs
            </Link>{' '}
            met fin à l'essai plus tôt : votre carte est débitée pour ce
            forfait tout de suite et ses quotas s'appliquent immédiatement.
            Avec un forfait payant, tout changement se fait dans le portail de
            facturation Stripe : cliquez sur{' '}
            <strong>Gérer l'abonnement</strong> sur votre{' '}
            <Link href="/account" className="underline underline-offset-4">
              page compte
            </Link>{' '}
            et choisissez le forfait. Pour passer à un forfait inférieur,
            passez toujours par <strong>Gérer l'abonnement</strong>.
          </p>
        ),
        keywords: ['prorata', 'changer', 'déclasser', 'essai'],
      },
      {
        id: 'where-are-invoices',
        q: 'Où puis-je récupérer mes factures ?',
        a: (
          <p>
            Ouvrez votre{' '}
            <Link href="/account" className="underline underline-offset-4">
              page compte
            </Link>{' '}
            et cliquez sur <strong>Gérer l'abonnement</strong>. Le portail de
            facturation Stripe s'ouvre sur l'historique de vos factures, que
            vous pouvez télécharger une par une.
          </p>
        ),
        keywords: ['facture', 'reçu', 'taxe', 'tva'],
      },
      {
        id: 'charged-twice',
        q: "J'ai été facturé deux fois, que faire ?",
        a: (
          <p>
            C'est presque toujours un prélèvement échoué puis réessayé, pas un
            vrai doublon. Vérifiez d'abord vos factures :{' '}
            <strong>Gérer l'abonnement</strong> sur votre page compte les ouvre
            dans le portail de facturation Stripe. Si vous voyez deux
            prélèvements réussis, écrivez à{' '}
            <a
              href="mailto:support@salelinx.com"
              className="underline underline-offset-4"
            >
              support@salelinx.com
            </a>{' '}
            avec les numéros de facture et nous rembourserons le doublon.
          </p>
        ),
        keywords: ['doublon', 'remboursement', 'trop facturé', 'prélèvement'],
      },
      {
        id: 'refer-and-earn',
        q: 'Comment fonctionne le parrainage ?',
        a: (
          <p>
            Copiez votre lien depuis l'onglet <strong>Parrainage</strong> du
            panneau SaleLinx, ou depuis <strong>Parrainez un ami</strong> sur
            votre{' '}
            <Link href="/account" className="underline underline-offset-4">
              page compte
            </Link>
            . Les amis qui s'inscrivent avec ce lien obtiennent une réduction
            sur leur premier mois. Une fois qu'un ami a payé, vous gagnez du
            temps gratuit sur votre propre forfait : 1 semaine s'il choisit
            Starter, 2 semaines pour Pro, 1 mois pour Business. Il arrive sous
            forme de crédit sur votre prochaine facture SaleLinx environ une
            semaine après son premier paiement, à condition que vous ayez
            vous-même un forfait. Toutes les règles sont dans les{' '}
            <Link
              href="/legal/referral-terms"
              className="underline underline-offset-4"
            >
              conditions du programme de parrainage
            </Link>
            .
          </p>
        ),
        keywords: ['parrainage', 'parrainer', 'inviter', 'ami', 'récompense', 'crédit', 'réduction'],
      },
    ],
  },
  {
    slug: 'troubleshooting',
    title: 'Dépannage',
    blurb: "Solutions aux problèmes les plus courants.",
    items: [
      {
        id: 'panel-not-appearing',
        q: "Le panneau SaleLinx n'apparaît pas sur Depop, Vinted ou eBay",
        a: (
          <div className="space-y-2">
            <p>
              Le panneau s'ouvre depuis le lanceur SaleLinx, en bas à gauche de
              chaque page Depop, Vinted et eBay (ou là où vous l'avez déplacé en
              dernier) : cliquez dessus, ou appuyez sur
              Alt+S (le raccourci par défaut) dans l'un de ces onglets.
              L'icône SaleLinx de la barre d'outils Chrome ouvre seulement une
              petite fenêtre pour se connecter. Si vous ne voyez pas le
              lanceur :
            </p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Rafraîchissez l'onglet de la marketplace. Les onglets déjà ouverts
                quand vous avez installé ou mis à jour SaleLinx doivent être
                rafraîchis.
              </li>
              <li>
                Vérifiez que SaleLinx est activé : ouvrez chrome://extensions et
                regardez son interrupteur.
              </li>
              <li>
                Toujours rien ?{' '}
                <Link
                  href="/help/support"
                  className="underline underline-offset-4"
                >
                  Contactez l'assistance
                </Link>
                .
              </li>
            </ol>
          </div>
        ),
        keywords: ['panneau', 'manquant', 'pas visible', 'lanceur', 'depop', 'vinted', 'ebay'],
      },
      {
        id: 'update-available',
        q: "SaleLinx indique qu'une mise à jour est disponible ou que j'ai des versions de retard",
        a: (
          <p>
            Chrome met SaleLinx à jour tout seul. Quand une nouvelle version
            est téléchargée, le panneau affiche une bannière qui l'annonce :
            cliquez sur <strong>Recharger pour mettre à jour</strong> et la
            page se rafraîchit sur la nouvelle version. Si le panneau indique
            que vous avez une ou plusieurs versions de retard, Chrome n'a pas
            encore récupéré la mise à jour. Cliquez sur{' '}
            <strong>Ouvrir la page des extensions</strong> (ou allez sur
            chrome://extensions), activez le <strong>Mode développeur</strong>{' '}
            en haut à droite, cliquez sur <strong>Mettre à jour</strong>, puis
            rafraîchissez vos onglets Depop, Vinted et eBay.
          </p>
        ),
        keywords: ['mise à jour', 'version', 'retard', 'obsolète', 'recharger'],
      },
      {
        id: 'in-use-another-device',
        q: 'SaleLinx indique être utilisé sur un autre appareil',
        a: (
          <p>
            Vous pouvez être connecté sur plusieurs appareils, mais un seul à
            la fois peut utiliser SaleLinx. Si le panneau affiche{' '}
            <strong>Utilisé sur un autre appareil</strong>, cliquez sur{' '}
            <strong>Utiliser ici</strong> pour continuer ici : l'autre appareil
            est déconnecté de SaleLinx. Si vous venez de fermer vos onglets
            de marketplace sur l'autre appareil, la place se libère aussi
            d'elle-même en 10 minutes environ. Si vous ne reconnaissez pas
            l'autre appareil, reprenez la main puis changez votre mot de passe
            depuis votre{' '}
            <Link href="/account" className="underline underline-offset-4">
              page compte
            </Link>
            .
          </p>
        ),
        keywords: ['appareil', 'autre appareil', 'ordinateur', 'utiliser ici', 'partagé'],
      },
      {
        id: 'salelinx-temporarily-down',
        q: 'SaleLinx indique être temporairement indisponible',
        a: (
          <p>
            Le panneau n'arrive pas à joindre nos serveurs pour le moment.
            Depop, Vinted et eBay ne sont pas touchés : vous pouvez continuer à
            utiliser les trois sites normalement, et vos annonces y restent
            intactes. Le message disparaît tout seul dès que SaleLinx est de
            nouveau joignable, inutile donc de réinstaller, de vous déconnecter
            ou de réinitialiser votre mot de passe, même si l'écran de
            connexion affiche le même message. À partir de la version 1.1.12,
            il couvre tout le panneau et propose un bouton{' '}
            <strong>Fermer SaleLinx</strong> ; les versions précédentes
            l'affichent sous forme de bannière en haut du panneau.
          </p>
        ),
        keywords: ['panne', 'indisponible', 'hors service', 'ne fonctionne pas', 'hors ligne'],
      },
      {
        id: 'cant-sign-in',
        q: "Je suis déconnecté et je ne peux pas me reconnecter",
        a: (
          <p>
            Réinitialisez votre mot de passe sur{' '}
            <Link
              href="/auth/forgot-password"
              className="underline underline-offset-4"
            >
              salelinx.com/auth/forgot-password
            </Link>
            . Si vous vous êtes inscrit avec Google, il n'y a pas de mot de
            passe à réinitialiser : utilisez le bouton{' '}
            <strong>Continuer avec Google</strong> sur la page de connexion.
            Votre compte site web et votre compte extension sont identiques,
            donc la reconnexion fonctionne sur les deux.
          </p>
        ),
        keywords: ['mot de passe', 'connexion', 'réinitialiser', 'verrouillé', 'google'],
      },
      {
        id: 'open-a-marketplace-tab',
        q: "SaleLinx me demande d'ouvrir un onglet Depop ou Vinted",
        a: (
          <p>
            SaleLinx passe par vos propres sessions Depop et Vinted connectées,
            donc une fonctionnalité Depop ou Vinted a besoin qu'un onglet de sa
            marketplace soit ouvert quelque part dans Chrome. N'importe quelle
            fenêtre convient, et ce n'est pas forcément l'onglet que vous
            regardez. Cliquez sur <strong>Ouvrir Depop</strong> ou{' '}
            <strong>Ouvrir Vinted</strong> dans le message, ou ouvrez le site
            vous-même ; le crosslisting entre Depop et Vinted a besoin des
            deux. Le crosslisting vers eBay a aussi besoin d'un onglet ouvert
            sur votre site eBay, connecté, car les brouillons eBay y sont
            enregistrés. Si un onglet est
            ouvert mais que SaleLinx vous demande de le recharger (par exemple
            après que Chrome l'a mis en veille pour économiser la mémoire),
            cliquez sur <strong>Recharger l'onglet Depop</strong> ou{' '}
            <strong>Recharger l'onglet Vinted</strong>. À partir de la version
            1.1.12, <strong>Mes annonces</strong> propose aussi d'ouvrir
            l'onglet manquant lors d'un rafraîchissement ; les versions
            précédentes demandaient de recharger un onglet même quand aucun
            n'était ouvert.
          </p>
        ),
        keywords: ['onglet', 'ouvrir', 'recharger', 'depop', 'vinted', 'ebay'],
      },
      {
        id: 'wrong-marketplace-account',
        q: 'SaleLinx indique que je suis connecté à Depop ou Vinted avec un autre compte',
        a: (
          <p>
            SaleLinx fonctionne uniquement avec les comptes Depop et Vinted qui
            lui sont liés, et met en pause les fonctions de cette marketplace
            tant que le site est connecté à un autre compte. Pour corriger,
            déconnectez-vous de Depop ou Vinted, reconnectez-vous avec le
            compte lié et rechargez l'onglet. Si vous voulez plutôt que
            SaleLinx utilise l'autre compte, ouvrez{' '}
            <strong>Paramètres</strong> dans le panneau, cliquez sur{' '}
            <strong>Délier</strong> sous{' '}
            <strong>Comptes de plateformes</strong>, puis sur{' '}
            <strong>Lier</strong> pour le compte avec lequel vous êtes
            connecté. eBay fonctionne différemment : SaleLinx utilise toujours
            le compte eBay lié dans <strong>Paramètres</strong>, quel que soit
            le compte connecté sur le site eBay. Plus de détails dans{' '}
            <Link
              href="/docs/getting-started/connect-your-first-marketplace"
              className="underline underline-offset-4"
            >
              Connecter votre première marketplace
            </Link>
            .
          </p>
        ),
        keywords: ['autre compte', 'mauvais compte', 'compte différent', 'relier', 'délier'],
      },
      {
        id: 'account-already-linked',
        q: 'SaleLinx indique que mon compte Depop, Vinted ou eBay est déjà lié ou a déjà utilisé un essai gratuit',
        a: (
          <p>
            Chaque compte Depop, Vinted ou eBay ne peut être lié qu'à un seul
            compte SaleLinx à la fois. S'il est lié à un autre de vos comptes
            SaleLinx, connectez-vous à celui-ci, cliquez sur{' '}
            <strong>Délier</strong> dans <strong>Paramètres</strong>, puis
            reconnectez-vous à ce compte-ci et liez-le. Chaque boutique n'a
            aussi droit qu'à un essai gratuit : si elle en a déjà eu un sur un
            autre compte SaleLinx, vous pourrez la lier ici après avoir
            souscrit un forfait payant depuis la{' '}
            <Link href="/pricing" className="underline underline-offset-4">
              page des tarifs
            </Link>
            . Si vous n'avez plus accès à l'autre compte,{' '}
            <Link href="/help/support" className="underline underline-offset-4">
              contactez l'assistance
            </Link>
            .
          </p>
        ),
        keywords: ['déjà lié', 'lier', 'essai', 'autre compte', 'impossible de lier'],
      },
      {
        id: 'listings-not-syncing',
        q: "Mes annonces n'apparaissent pas ou ne sont pas à jour",
        a: (
          <p>
            SaleLinx lit vos annonces sur Depop et Vinted tant qu'un onglet de
            cette marketplace est ouvert et connecté à votre compte lié. Dans{' '}
            <strong>Mes annonces</strong>, le statut à côté de chaque
            marketplace, en haut, indique sa dernière synchronisation : cliquez
            sur <strong>Tout mettre à jour</strong>, ou sur le bouton de
            rafraîchissement d'une marketplace, pour synchroniser tout de
            suite. S'il vous demande d'ouvrir ou de recharger un onglet, ou
            indique que votre session a expiré, faites-le sur le site de la
            marketplace puis rafraîchissez à nouveau. Les annonces eBay
            viennent directement d'eBay, sans onglet : elles se mettent à jour
            au plus une fois toutes les 15 minutes, et vous voyez vos annonces
            eBay actives ainsi que celles vendues au cours des 60 derniers
            jours. Si le statut eBay indique{' '}
            <strong>reconnecter dans les paramètres</strong>, ouvrez{' '}
            <strong>Paramètres</strong> et cliquez sur <strong>Lier</strong>{' '}
            sur la ligne eBay. Plus de détails dans le{' '}
            <Link
              href="/docs/inventory/listings"
              className="underline underline-offset-4"
            >
              guide Mes annonces
            </Link>
            .
          </p>
        ),
        keywords: ['synchro', 'manquant', 'mes annonces', 'rafraîchir', 'pas à jour', 'ebay'],
      },
      {
        id: 'crosslisting-stuck',
        q: 'Le crosslisting est bloqué ou ne démarre pas',
        a: (
          <div className="space-y-2">
            <p>Vérifiez ces points dans l'ordre :</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Les deux marketplaces entre lesquelles vous copiez sont liées.
                Pour Depop et Vinted, un onglet de chacune est aussi ouvert et
                connecté au compte lié. Pour copier vers eBay, il en faut
                aussi un sur votre site eBay. Le panneau vous indique ce qui manque.
              </li>
              <li>
                Regardez la <Link href="/docs/getting-started/queue" className="underline underline-offset-4">file d'attente</Link> en bas de la barre latérale du
                panneau. SaleLinx exécute une tâche à la fois, donc un
                crosslisting reste <strong>En attente</strong> jusqu'à la fin
                de la tâche qui le précède. S'il est <strong>En pause</strong>,
                cliquez sur <strong>Reprendre</strong>.
              </li>
              <li>
                <strong>Limité</strong> signifie que Depop ou Vinted limite les
                requêtes. SaleLinx attend et reprend tout seul à la fin du
                compte à rebours.
              </li>
              <li>
                <strong>eBay is busy right now</strong> signifie
                qu'eBay refuse temporairement les requêtes. Réessayez plus
                tard ; rien n'a été publié ni facturé.
              </li>
              <li>
                Si vous avez épuisé votre quota mensuel de crosslistings,
                SaleLinx indique que la limite est atteinte. Il se réinitialise
                au début de chaque mois (UTC) ; voir{' '}
                <Link href="/pricing" className="underline underline-offset-4">
                  les tarifs
                </Link>{' '}
                pour des forfaits plus larges.
              </li>
            </ol>
            <p>
              Si une marketplace échoue sans arrêt, consultez la{' '}
              <Link
                href="/docs/status"
                className="underline underline-offset-4"
              >
                page de statut des plateformes
              </Link>
              .
            </p>
          </div>
        ),
        keywords: ['bloqué', 'figé', 'lent', 'en attente', 'crosslist', 'ebay', 'occupé'],
      },
      {
        id: 'listing-failed-to-post',
        q: "Le crosslisting d'une annonce a échoué",
        a: (
          <p>
            La file d'attente en bas de la barre latérale du panneau indique
            combien d'annonces ont échoué. La plupart des échecs viennent d'une
            déconnexion de la marketplace vers laquelle vous copiez, ou
            d'informations que cette marketplace n'a pas acceptées.
            Connectez-vous-y avec votre compte lié, puis sélectionnez l'annonce
            dans <strong>Mes annonces</strong> et cliquez à nouveau sur{' '}
            <strong>Publier ailleurs</strong>. Quand eBay refuse un article,
            l'étape de vérification indique ce qu'eBay demande, généralement
            une caractéristique comme la taille ou le département : cliquez sur{' '}
            <strong>Compléter</strong>, ajoutez-la, et l'article pourra être
            publié. À partir de la version 1.1.12,
            les annonces en échec ne comptent pas dans votre quota mensuel de
            crosslistings. Si toute une marketplace a des problèmes, consultez
            la{' '}
            <Link
              href="/docs/status"
              className="underline underline-offset-4"
            >
              page de statut des plateformes
            </Link>
            .
          </p>
        ),
        keywords: ['échec', 'erreur', 'publier', 'crosslist', 'téléverser'],
      },
      {
        id: 'presets-not-syncing',
        q: 'Mes préréglages enregistrés ne sont pas sur mon autre ordinateur',
        a: (
          <p>
            Les préréglages enregistrés se synchronisent via votre compte SaleLinx avec tout forfait ou essai actif. Vérifiez d'abord que les deux appareils sont connectés au même compte et que votre forfait est actif. Le préréglage sélectionné est propre à chaque appareil : choisissez-le à nouveau sur la seconde machine. Se déconnecter efface les préréglages de ce navigateur ; ils reviennent à la prochaine connexion. Détails dans{' '}
            <Link
              href="/docs/getting-started/account-and-subscription"
              className="underline underline-offset-4"
            >
              Compte et abonnement
            </Link>
            .
          </p>
        ),
        keywords: ['préréglage', 'préréglages', 'réglages', 'synchro', 'appareil'],
      },
      {
        id: 'contact-support',
        q: "Comment contacter l'assistance ?",
        a: (
          <p>
            Ouvrez l'onglet <strong>Support</strong> du panneau SaleLinx,
            choisissez un <strong>Type</strong>, décrivez le problème et
            cliquez sur <strong>Envoyer</strong>. Les tickets envoyés depuis le
            panneau incluent la version de votre extension et votre forfait, ce
            qui nous aide à trouver la cause. Vous pouvez aussi nous écrire
            depuis la{' '}
            <Link href="/help/support" className="underline underline-offset-4">
              page de contact
            </Link>{' '}
            ou par e-mail à{' '}
            <a
              href="mailto:support@salelinx.com"
              className="underline underline-offset-4"
            >
              support@salelinx.com
            </a>
            . Nous vous prévenons par e-mail quand nous répondons, et vous
            pouvez suivre la conversation et y répondre dans{' '}
            <strong>Mes tickets</strong> de l'onglet Support ou dans{' '}
            <strong>Vos tickets</strong> sur votre{' '}
            <Link href="/account" className="underline underline-offset-4">
              page compte
            </Link>
            .
          </p>
        ),
        keywords: ['assistance', 'support', 'contact', 'aide', 'ticket', 'bug'],
      },
    ],
  },
  {
    slug: 'ebay',
    title: 'eBay',
    blurb: 'Connecter eBay, gérer et crosslister les annonces eBay, et ce que ça coûte.',
    items: [
      {
        id: 'ebay-connect',
        q: 'Comment connecter mon compte eBay ?',
        a: <p>Ouvrez le panneau SaleLinx, allez dans <em>Paramètres</em> et cliquez sur <em>Lier</em> sur la ligne eBay. Connectez-vous sur la page d'eBay et autorisez SaleLinx à gérer vos annonces. SaleLinx ne voit jamais votre mot de passe eBay, et vous pouvez délier le compte à tout moment.</p>,
        keywords: ['ebay', 'connecter', 'lier', 'compte'],
      },
      {
        id: 'ebay-fees',
        q: 'Le crosslisting vers eBay est-il payant ?',
        a: <p>eBay applique ses frais d'insertion habituels, comme pour une annonce créée à la main. Les copies sont enregistrées en brouillon sur eBay, sauf si vous activez <strong>Publier tout de suite</strong>, et SaleLinx affiche les frais eBay avant toute mise en ligne, pour que vous puissiez revenir en arrière ou retirer des articles.</p>,
        keywords: ['ebay', 'frais', 'prix', 'crosslist'],
      },
      {
        id: 'ebay-tab',
        q: 'Faut-il garder un onglet eBay ouvert ?',
        a: (
          <p>
            Seulement pour crosslister vers eBay. Les brouillons sont
            enregistrés via votre site eBay : gardez-y un onglet ouvert,
            connecté. Pour lire vos annonces eBay, SaleLinx passe par la
            connexion d'eBay, sans onglet. Vous ouvrez le panneau lui-même depuis une page
            Depop, Vinted ou eBay.
          </p>
        ),
        keywords: ['ebay', 'onglet', 'ouvrir'],
      },
      {
        id: 'ebay-manage-listings',
        q: 'Puis-je modifier, retirer ou remettre en vente des annonces eBay depuis SaleLinx ?',
        a: (
          <p>
            Oui. Vos annonces eBay apparaissent dans <strong>Mes annonces</strong>.
            Ouvrez-en une pour modifier son titre, sa description, son prix, sa
            quantité, ses photos, son état, sa catégorie et ses
            caractéristiques, et enregistrez directement sur eBay.{' '}
            <strong>Retirer</strong> met fin à l'annonce ; eBay ne permet pas
            de supprimer, donc supprimer une ligne eBay met aussi fin à
            l'annonce. Une annonce terminée s'ouvre avec une option{' '}
            <strong>Remettre en vente</strong>. Plus de détails dans le{' '}
            <Link
              href="/docs/inventory/listings"
              className="underline underline-offset-4"
            >
              guide Mes annonces
            </Link>
            .
          </p>
        ),
        keywords: ['ebay', 'modifier', 'retirer', 'terminer', 'remettre en vente', 'supprimer', 'mes annonces'],
      },
      {
        id: 'ebay-postage',
        q: "D'où vient la livraison quand je crossliste vers eBay ?",
        a: (
          <p>
            De votre compte eBay. SaleLinx utilise vos règles de vente eBay, ou
            reprend la livraison et les retours d'une de vos annonces eBay
            existantes. S'il n'y a rien à reprendre, l'onglet Crosslist vous
            demande votre livraison une seule fois, et vous pouvez la modifier
            plus tard dans{' '}
            <strong>Paramètres &rarr; eBay &rarr; Livraison</strong>.
          </p>
        ),
        keywords: ['ebay', 'livraison', 'expédition', 'frais de port', 'retours', 'règles'],
      },
      {
        id: 'ebay-busy',
        q: 'Que signifie « eBay is busy right now » ?',
        a: (
          <p>
            eBay refuse temporairement les requêtes. Réessayez plus tard ; rien
            n'a été publié ni facturé.
          </p>
        ),
        keywords: ['ebay', 'occupé', 'erreur', 'réessayer', 'busy'],
      },
      {
        id: 'ebay-reconnect',
        q: 'SaleLinx me demande de reconnecter eBay',
        a: (
          <p>
            L'autorisation qu'eBay accorde à SaleLinx expire au bout d'un
            certain temps, et elle prend aussi fin si vous retirez l'accès de
            SaleLinx dans votre compte eBay. Ouvrez <strong>Paramètres</strong>{' '}
            dans le panneau et cliquez sur <strong>Lier</strong> sur la ligne
            eBay pour l'autoriser à nouveau. Vos annonces eBay ne sont pas
            touchées.
          </p>
        ),
        keywords: ['ebay', 'reconnecter', 'lier', 'expiré', 'accès'],
      },
      {
        id: 'ebay-disconnect',
        q: 'Comment déconnecter eBay ?',
        a: (
          <p>
            Ouvrez <strong>Paramètres</strong> dans le panneau et cliquez sur{' '}
            <strong>Délier</strong> sur la ligne eBay. SaleLinx supprime
            immédiatement son accès eBay, et vos annonces sur eBay restent
            telles quelles.
          </p>
        ),
        keywords: ['ebay', 'déconnecter', 'délier', 'retirer'],
      },
    ],
  },
  {
    slug: 'analytics',
    title: 'Statistiques',
    blurb: "Vos ventes, vos bénéfices et vos chiffres pour les impôts dans l'onglet Statistiques, et où est passé Stock mort.",
    items: [
      {
        id: 'analytics-sales-and-profit',
        q: 'SaleLinx affiche-t-il mes ventes et mes bénéfices ?',
        a: (
          <p>
            Oui. L'onglet <strong>Statistiques</strong> du panneau réunit vos
            ventes Depop, Vinted et eBay. <strong>Aperçu</strong> montre le
            chiffre d'affaires, le bénéfice net et ce qui se vend,{' '}
            <strong>Comparer</strong> met vos marketplaces côte à côte, et{' '}
            <strong>Comptes</strong> prépare votre année pour les impôts.
            Ajoutez ce que vous avez payé chaque article, et vos dépenses, pour
            voir votre vrai bénéfice. Statistiques est inclus dans tous les
            forfaits, y compris le forfait Basique gratuit, et les forfaits Pro
            et Business permettent aussi de créer vos propres pages
            Statistiques. L'historique de vos ventes reste dans votre
            navigateur ; les coûts et dépenses que vous saisissez sont
            sauvegardés sur votre compte SaleLinx. Plus de détails dans le{' '}
            <Link
              href="/docs/inventory/analytics"
              className="underline underline-offset-4"
            >
              guide Statistiques
            </Link>
            .
          </p>
        ),
        keywords: ['statistiques', 'analytics', 'ventes', 'bénéfice', "chiffre d'affaires", 'coûts', 'dépenses', 'tableau de bord'],
      },
      {
        id: 'analytics-missing-sales',
        q: 'Pourquoi certaines de mes ventes manquent-elles dans Statistiques ?',
        a: (
          <div className="space-y-2">
            <p>
              SaleLinx lit vos ventes sur chaque marketplace pendant que le
              panneau est ouvert, et garde chaque vente dès la première fois
              qu'il la voit. Les ventes annulées ne sont pas comptées.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Depop et Vinted :</strong> votre historique est lu
                quelques pages à la fois, donc une grande boutique se remplit
                en quelques visites. Gardez la marketplace ouverte dans un
                onglet, connectée au compte que vous avez lié. La ligne sous
                l'en-tête de Statistiques indique ce qui manque, et{' '}
                <strong>Actualiser</strong> relance la lecture.
              </li>
              <li>
                <strong>eBay :</strong> eBay ne laisse SaleLinx voir que les
                commandes des 30 derniers jours qui attendent encore d'être
                expédiées, ou qui sont en route avec un suivi. Une vente eBay
                expédiée avant que vous ouvriez SaleLinx, ou faite avant que
                vous ne l'utilisiez, ne peut pas être lue. Il suffit d'ouvrir
                le panneau quand vous avez des commandes eBay à envoyer, par
                exemple pour imprimer les étiquettes.
              </li>
            </ul>
          </div>
        ),
        keywords: ['statistiques', 'manquantes', 'ventes', 'ebay', 'depop', 'vinted', 'historique', 'actualiser'],
      },
      {
        id: 'analytics-tax',
        q: "SaleLinx peut-il m'aider pour mes impôts ?",
        a: (
          <div className="space-y-2">
            <p>
              Il peut préparer vos chiffres. <strong>Comptes</strong>, dans
              Statistiques, montre votre année mois par mois, vos dépenses
              (trajets en voiture compris) et à quel point chaque marketplace
              est proche de déclarer vos ventes à l'administration fiscale :
              dans l'UE et au Royaume-Uni, à partir de 30 ventes ou 2 000 €
              sur une année civile.
            </p>
            <p>
              <strong>Exporter en CSV</strong> donne à votre comptable chaque
              vente et chaque dépense de l'année. Les aides fiscales suivent
              votre devise, ou se choisissent dans les{' '}
              <strong>Paramètres</strong>. Le récapitulatif pour la
              déclaration de revenus existe pour le Royaume-Uni et les
              États-Unis.
            </p>
            <p>C'est un guide, pas un conseil fiscal.</p>
          </div>
        ),
        keywords: ['impôts', 'fiscal', 'déclaration', 'dac7', 'comptes', 'dépenses', 'csv', 'comptable'],
      },
      {
        id: 'where-is-dead-stock',
        q: 'Où est passé Stock mort ?',
        a: (
          <p>
            Stock mort est maintenant une vue dans Statistiques, il n'a donc
            plus sa propre place dans la barre latérale. Ouvrez{' '}
            <strong>Statistiques</strong> et choisissez{' '}
            <strong>Stock mort</strong> dans la rangée de vues, à côté
            d'Aperçu, Comparer et Comptes. Il fonctionne comme avant : chaque
            annonce en ligne est notée selon son âge, ses vues et ses likes,
            avec une baisse de prix, une remise en vente ou une suppression
            pour celles qui ne se vendent pas. Stock mort est inclus à partir
            du forfait Starter. Plus de détails dans le{' '}
            <Link
              href="/docs/automate/dead-stock"
              className="underline underline-offset-4"
            >
              guide Stock mort
            </Link>
            .
          </p>
        ),
        keywords: ['stock mort', 'invendus', 'statistiques', 'barre latérale', 'disparu'],
      },
    ],
  },
  {
    slug: 'privacy',
    title: 'Confidentialité et données',
    blurb: 'Ce que nous stockons, où cela vit et comment le supprimer.',
    items: [
      {
        id: 'store-marketplace-password',
        q: 'SaleLinx stocke-t-il mon mot de passe de marketplace ?',
        a: (
          <p>
            Non. SaleLinx passe par les sessions Depop et Vinted déjà
            connectées dans votre propre navigateur, vous ne nous donnez donc
            jamais de mot de passe de marketplace. Pour lier une boutique à
            votre compte SaleLinx, nous enregistrons seulement son nom
            d'utilisateur et son identifiant de compte. eBay se connecte via la page de connexion d'eBay, et SaleLinx ne voit jamais votre mot de passe eBay. Pour eBay, nous conservons aussi le jeton d'accès fourni par eBay, pour que SaleLinx puisse agir sur vos annonces.
          </p>
        ),
        keywords: ['mot de passe', 'identifiants', 'sécurité'],
      },
      {
        id: 'where-is-my-data',
        q: 'Où sont stockées mes données ?',
        a: (
          <p>
            Votre compte SaleLinx, votre forfait, vos réglages et les noms
            d'utilisateur de vos boutiques liées sont stockés chez notre
            fournisseur de base de données, Supabase, et les paiements sont
            gérés par Stripe. Le contenu et les photos des annonces ne sont
            stockés chez nous que pour les annonces que vous enregistrez dans
            le cloud ; le reste de ce que SaleLinx lit sur Depop et Vinted
            n'est pas stocké sur nos serveurs. Les requêtes eBay passent par
            nos serveurs, qui conservent l'accès accordé par eBay pour votre
            compte et les informations de livraison que vous définissez pour
            les crosslistings eBay, y compris le code postal depuis lequel vous
            expédiez. Les données transitent en HTTPS,
            Supabase les chiffre au repos, et des règles d'accès rattachent
            chaque annonce et chaque photo à votre compte. Les lieux où nos
            prestataires traitent les données sont indiqués dans notre{' '}
            <Link href="/legal/privacy" className="underline underline-offset-4">
              politique de confidentialité
            </Link>
            .
          </p>
        ),
        keywords: ['données', 'stockage', 'supabase', 'cloud', 'région', 'chiffrement'],
      },
      {
        id: 'delete-my-data',
        q: 'Comment supprimer mes données ?',
        a: (
          <p>
            Ouvrez votre{' '}
            <Link href="/account" className="underline underline-offset-4">
              page compte
            </Link>
            , descendez tout en bas et cliquez sur{' '}
            <strong>Supprimer le compte</strong>. Saisissez votre mot de passe
            (inutile si vous vous connectez avec Google) et nous vous envoyons
            un lien de confirmation par e-mail : ouvrez-le dans les 60 minutes
            en étant connecté et confirmez une dernière fois. Votre compte, vos
            annonces, images, comptes de marketplace liés (y compris votre
            connexion eBay), historique
            d'utilisation et tickets d'assistance sont alors supprimés
            immédiatement, et tout abonnement est annulé sans remboursement du
            temps restant. Si vous vous êtes abonné dans l'application iPhone, vous seul pouvez annuler cet abonnement : faites-le dans les Réglages de votre iPhone, sous votre nom {'>'} Abonnements, sinon Apple continuera de vous facturer. Vous pouvez aussi écrire à{' '}
            <a
              href="mailto:support@salelinx.com"
              className="underline underline-offset-4"
            >
              support@salelinx.com
            </a>{' '}
            depuis l'adresse liée à votre compte : nous effectuerons la
            suppression sous 30 jours.
          </p>
        ),
        keywords: ['supprimer', 'rgpd', 'effacer', 'compte'],
      },
    ],
  },
];
