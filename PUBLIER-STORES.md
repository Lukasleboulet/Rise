# Publier RISE sur l'App Store et Google Play

L'appli est le dossier `public/`, emballé par **Capacitor** dans un projet Android (`android/`) et un projet iOS (`ios/`). Elle parle uniquement au site **riseselfesteem.com** : il faut donc que la dernière version du site soit en ligne chez OVH (voir le `LISEZ-MOI.md` du dépôt `riseself-ovh`, dont `www/api/app.php`).

## À lire d'abord : c'est une mise à jour
RISE existe déjà sur Google Play (`com.riseselfesteem`, **version 32 (32.0)** publiée le 23 janvier 2026) et sur l'App Store (id 6752311308). Cette version est une **nouvelle application** publiée comme mise à jour, pas le code de la version 32 :
- **Android** : `versionCode 36`, `versionName "36.0"` (la 33, avec RevenueCat, la 34 et la 35 ont servi en test interne) (dans `android/app/build.gradle`). La mise à jour doit être signée avec la **clé d'importation** actuelle (ou une clé réinitialisée dans Play Console, menu *Intégrité de l'application*).
- **iOS** : vérifiez dans App Store Connect l'identifiant de bundle et le numéro de version de l'app actuelle ; dans Xcode, mettez un identifiant identique et une version plus grande.
- **Anciens comptes** : la version 32 utilisait `api.riseselfesteem.com`, qui ne répond plus. Ses comptes ne sont pas repris : les utilisateurs créent un compte RISE (ou utilisent celui du site).
- **Anciens abonnés** : s'il y avait des abonnements dans la version 32, signalez-le : leur identifiant devra être ajouté au site pour que « Restaurer mes achats » leur rende le Premium.

## 0. Ce qu'il faut
| Besoin | Pourquoi | Coût |
|---|---|---|
| Le site à jour chez OVH | l'appli l'utilise pour tout | déjà payé |
| Compte **Google Play Console** (celui de RISE) | publier sur Android | déjà fait |
| Compte **Apple Developer** (celui de RISE) | publier sur iPhone | 99 $/an |
| Un **Mac avec Xcode** | Apple n'accepte que des apps compilées avec Xcode. Sans Mac : Codemagic (offre gratuite) ou un Mac loué | |
| **Android Studio** | compiler l'appli Android | gratuit |
| Un projet **Google Cloud** (gratuit) | le site y vérifie les achats Google Play | gratuit |

> **Pas de Stripe dans l'appli** : Apple (règle 3.1.1) et Google imposent leur paiement pour un abonnement numérique, et interdisent les liens vers un paiement ailleurs. L'appli n'a donc aucun lien vers la page Premium du site. Commission : 15 % la première année avec le programme *Small Business* d'Apple et chez Google, puis 15 % sur les abonnements de plus d'un an.

## 1. Créer l'abonnement dans les stores
RISE Premium n'a **qu'une formule : l'abonnement annuel** (79 € par an sur le site ; dans l'appli, le prix peut être différent). L'appli n'affiche que l'abonnement annuel.

**App Store Connect** : *Monétisation > Abonnements* : un groupe « RISE Premium » avec `rise_premium_annual` (1 an). Signez l'accord « Applications payantes » (*Accords, taxes et services bancaires*).

**Google Play Console** : *Monétiser > Abonnements* : `rise_premium_annual`, forfait de base `annual` (1 an). Créez un profil de paiement.

> Gardez le mot `annual` dans l'identifiant annuel : le site s'en sert pour reconnaître la formule annuelle.

## 2. Brancher les paiements Google Play
L'appli achète avec Google Play Billing, sans service intermédiaire. Le site vérifie chaque achat directement auprès de Google : il lui faut une clé d'accès (un « compte de service ») et les notifications de Google (renouvellements, résiliations, remboursements).

**A. Google Cloud** (https://console.cloud.google.com, avec le compte Google qui possède le compte développeur Play) :
1. Créez un projet, par exemple « RISE ».
2. *API et services > Bibliothèque* : activez **Google Play Android Developer API**.
3. *IAM et administration > Comptes de service > Créer un compte de service* : nom « rise-play ». Aucun rôle n'est nécessaire.
4. Ouvrez ce compte de service > *Clés > Ajouter une clé > Créer une clé > JSON*. Un fichier `.json` se télécharge : **il est secret**, ne le partagez pas.

**B. Google Play Console** :
5. *Utilisateurs et autorisations > Inviter des utilisateurs* : l'e-mail du compte de service (il finit par `.iam.gserviceaccount.com`). Pour l'appli RISE, cochez **Afficher les informations financières** et **Gérer les commandes et les abonnements**. Google peut mettre jusqu'à 24 heures à l'activer.

**C. Tableau de bord du site** (`riseselfesteem.com/stats/results/` > **Premium** > *In-app purchases (Google Play)*) :
6. Ouvrez le fichier `.json` avec le Bloc-notes, copiez tout, collez-le dans le champ, puis **Save**. L'adresse des notifications s'affiche.

**D. Notifications en temps réel** (sans elles, un renouvellement n'est vu qu'à la prochaine ouverture de l'appli) :
7. Google Cloud > *Pub/Sub > Sujets > Créer un sujet* : `play-rise`.
8. Dans ce sujet > *Autorisations > Ajouter un compte principal* : `google-play-developer-notifications@system.gserviceaccount.com`, rôle **Diffuseur Pub/Sub**.
9. Dans ce sujet > *Créer un abonnement* : type de distribution **Push**, point de terminaison = l'adresse affichée dans le tableau de bord (`https://riseselfesteem.com/api/app/play-notify?key=…`).
10. Play Console > *Monétiser avec Play > Configuration de la monétisation > Notifications en temps réel pour les développeurs* : nom du sujet `projects/<id du projet>/topics/play-rise`, puis **Envoyer une notification de test**.

**E. Le produit** : un abonnement `rise_premium_annual`, forfait de base `annual` (1 an). Le prix se règle dans Play Console.

**F. Essayer** : Play Console > *Paramètres > Test de licences* : ajoutez votre adresse Gmail. Depuis la version en test interne, vous pourrez acheter sans être débité.

## 3. Préparer les projets natifs
Dans le dossier `Rise` :
```
npm install
npm run cap:sync
```
Relancez `npm run cap:sync` **après chaque modification** de `public/`.

## 4. Android (Google Play)
1. `npm run android` ouvre le projet dans Android Studio.
2. *Build > Generate Signed App Bundle > Android App Bundle*, avec la **clé d'importation** de RISE (fichier `.jks` et mot de passe : à garder en lieu sûr, jamais dans ce dépôt public).
3. **Pages mémoire de 16 Ko** (exigées par Google avant le 1er février 2027) : le projet utilise Android Gradle Plugin 8.13 et l'appli n'a pas de bibliothèque native à elle, donc l'AAB est compatible. Pour le vérifier : dans Android Studio, *Build > Analyze APK…* sur l'AAB, ou dans Play Console, la page de l'AAB envoyé (*Explorateur d'app bundles*) qui signale tout problème de 16 Ko.
4. Envoyez le `.aab` en **Tests > Test interne**, essayez-le sur un téléphone (achat avec un compte testeur de licence), puis passez en **Production**.
5. Pour chaque nouvelle version, augmentez `versionCode` et `versionName`.

## 5. iOS (App Store), sur un Mac
> Les achats sur iPhone ne sont pas encore branchés : il faudra ajouter au site la vérification des achats Apple (App Store Server API) avant de publier la version iPhone.

1. `npm run ios` ouvre le projet dans Xcode.
2. *Signing & Capabilities* : l'équipe Apple de RISE, puis **+ Capability > In-App Purchase**.
3. Réglez *Version* et *Build*, puis *Product > Archive > Distribute App > App Store Connect*.
4. Testez avec **TestFlight** et un compte *Sandbox*.

## 6. Fiches des stores
- **Politique de confidentialité** : `https://riseselfesteem.com/privacy-policy/` (et `/fr/privacy-policy/`…). **Elle doit d'abord être complétée** (comptes, journal et humeur, messages, achats) : base possible dans `docs/brouillons-legaux/`.
- **Conditions d'utilisation (EULA)** : Apple les demande pour un abonnement. Mettez le lien des vraies conditions dans l'onglet Premium du tableau de bord (champ *Terms of sale*) : l'appli l'affiche à côté des abonnements.
- **Suppression du compte** : dans l'appli (Compte > Supprimer mon compte). Pour Google, l'adresse web de suppression est `https://riseselfesteem.com/account/` (la personne s'y connecte et supprime son compte).
- **Captures d'écran** : iPhone 6,9" (1320 × 2868) et 6,5" ; Android, téléphone au minimum.
- **Catégorie** : Santé et forme. **Âge** : 12+ / PEGI 12.
- **Apple, confidentialité** et **Google, sécurité des données** : e-mail, prénom, humeur et journal (santé et bien-être), réponses au test, messages, achats. Liés à l'utilisateur, pas de suivi publicitaire, chiffrés en transit, suppression possible dans l'appli.
- **Compte de démonstration pour les examinateurs** : créez un compte, offrez-lui le Premium (tableau de bord > Premium > Give), et donnez ses identifiants dans *Informations pour la vérification*. Sans cela, l'appli est refusée.

## Points vérifiés pour la validation
- Achat uniquement par Apple / Google dans l'appli, sans lien vers le paiement du site.
- Bouton **Restaurer mes achats** (pages Premium et Compte).
- Mentions sur l'abonnement : prix et durée (donnés par le store), renouvellement automatique, résiliation, liens conditions et confidentialité.
- Suppression du compte dans l'appli, avec un avertissement si un abonnement App Store / Google Play est encore actif.
- Fonctions propres à une appli (règle 4.2 d'Apple) : barre d'onglets, rappel quotidien par notification, lecture audio écran éteint.
- Messagerie : rappel que ce n'est pas un service d'urgence. Mention « ne remplace pas un professionnel de santé ».
- Pas de permission « alarme exacte » sur Android.
