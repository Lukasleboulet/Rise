# RISE Self-Esteem : l'application iPhone et Android

Application de RISE (Rapid Improvement Self-Esteem, Dr Samir Nassif), faite avec **Capacitor**. Elle n'a pas de serveur à elle : **tout passe par le site riseselfesteem.com** (hébergé chez OVH, dépôt `riseself-ovh`).

## Un seul compte RISE
Un compte créé sur le site marche dans l'appli, et inversement : mêmes **résultats de test**, même **Premium**, mêmes **messages avec Dr Nassif**.

| Dans l'appli | Où c'est sur le site |
|---|---|
| Inscription, connexion, mot de passe oublié, suppression du compte | `/api/account/…` |
| Le test (40 questions, score sur 200, interprétation, centile) | `/test/api/init` et `/submit`, le même que sur le site, puis ajouté au compte |
| Rapport détaillé et messages avec Dr Nassif (Premium) | `/api/premium/…` |
| Humeur, journal, programme de 30 jours, audios, livre, blog | `/api/app/…` |
| Achats Google Play (abonnement annuel) | l'appli envoie l'achat au site (`/api/app/play-verify`), qui le vérifie auprès de Google et ouvre le Premium du compte ; Google prévient le site des renouvellements (`/api/app/play-notify`) |

Dr Nassif gère tout depuis le **tableau de bord du site** (`riseselfesteem.com/stats/results/`) : messages, Premium offert, prix du site, **Contents** (articles, séances audio, chapitres du livre) et réglages des achats dans l'appli.

## Ce que contient l'appli
- **Accueil** (sans compte) : faire le test, créer un compte, se connecter, blog, questions, contact.
- **Aujourd'hui** : affirmation du jour, action RISE du jour (programme de 30 jours, 3 jours gratuits), humeur, journal « trois bonnes choses », dernier résultat.
- **Progrès** : historique des tests, rapport détaillé (Premium), humeur des 7 derniers jours (90 avec Premium), journal.
- **Bibliothèque** : séances audio (lecture écran éteint), le livre RISE, le blog.
- **Coach** : messages avec Dr Nassif (Premium).
- **Compte** : profil, langue, abonnement, restaurer les achats, rappel quotidien (notification), mot de passe, suppression du compte.
- **5 langues** comme le site : anglais, français, allemand, espagnol, italien. Mode clair et sombre selon le téléphone.

## Essayer l'appli sur l'ordinateur
Installez [Node.js](https://nodejs.org) (version LTS), puis double-cliquez **`LANCER.bat`** (ou `node dev.js` sur Mac et Linux) et ouvrez http://localhost:5173.

L'appli utilise alors les vrais comptes de riseselfesteem.com. Pour l'essayer avec la copie locale du site (dépôt `riseself-ovh`, `LANCER-TEST.bat`), ouvrez une fois http://localhost:5173/?api=http://localhost:8080 ; pour revenir au vrai site : `?api=default`.

Dans le navigateur, l'abonnement renvoie vers la page Premium du site. Les achats intégrés, les notifications et la lecture écran éteint ne marchent que sur un téléphone.

## Fichiers
| Fichier | Rôle |
|---|---|
| `public/app.js` | Toute l'appli : écrans, appels au site, achats, rappels |
| `public/i18n.js` | Les textes de l'appli dans les 5 langues (les questions du test viennent du site) |
| `public/style.css`, `public/fonts/`, `public/img/` | Le design, repris du nouveau site |
| `public/config.js` | Adresse du site (`https://riseselfesteem.com`) et liens des stores |
| `mobile/native-entry.js` | Plugins natifs (achats Google Play, notifications, navigateur), empaquetés dans `public/native.js` par `npm run build:native` |
| `android/`, `ios/`, `capacitor.config.json` | Projets des applications (identifiant `com.riseselfesteem`) |
| `dev.js`, `LANCER.bat` | Aperçu dans le navigateur |
| `docs/brouillons-legaux/` | Brouillons de politique de confidentialité et de conditions d'utilisation (RGPD), à compléter et à mettre sur le site |

Pour publier sur les stores : **[PUBLIER-STORES.md](PUBLIER-STORES.md)**.

## À valider par Dr Nassif
- Les textes de l'appli dans les 5 langues (`public/i18n.js`), le programme de 30 jours, les affirmations et la FAQ (`www/api/app-content.json` dans le dépôt du site).
- Les contenus : séances audio, chapitres du livre et articles, à ajouter dans l'onglet **Contents** du tableau de bord.
- La politique de confidentialité du site doit parler des comptes, du journal et de l'humeur (données de bien-être), des messages et des achats : les brouillons de `docs/brouillons-legaux/` peuvent servir de base.
