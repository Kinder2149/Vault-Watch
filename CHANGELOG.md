# CHANGELOG — Vault Watch

> Ce qui a changé, version par version. Le détail des décisions vit dans `PLAN_V2.md`,
> `PLAN_ANDROID.md` et `PROJET_CONTEXTE.md`. Écrit le 2026-09-19 à partir de ces fichiers et de
> l'historique de versions.

## 2027-01-01 — Missions « Réparations » et « Ce soir » closes
- Validation écrite de Kinder (« ok je valide on continue »). Fusionnées dans main, 543 tests verts, 2.7 (code 11) préparée, non publiée.
- Non essayé sur téléphone : la reconnexion Google (D1), impossible avec l'APK de test ; à voir avec la 2.7 de la Play Console. Détail : `_archives/missions_2027-01-01.md`.

## 2027-01-01 — APK de test 2.7 à côté de l'application
- [CHORE] `apk-test/vault-watch-test-2.7.apk` : « Vault Watch Test » (identifiant en .test, signature de test), fabriqué sans modification enregistrée ; connexion Google et Drive inopérants dans cet APK. Non installé.

## 2027-01-01 — « Ce soir », retouche après vérification
- [FIX] « Découverte » ne se bloque plus quand un titre suivi a disparu de TMDB ; liste personnelle ouverte resserrée (affiches dans la moitié haute) ; séries en cours alignées sur les autres affiches (« Série · année »). 543 tests verts ; 2.7 (code 11) refabriquée, non envoyée.

## 2027-01-01 — « Ce soir », VB3 : boutons contrôlés et version de test 2.7
- [CHORE] Relevé des boutons des quatre onglets (aucun défaut évident) ; 541 tests et 20 tests de règles verts ; numéro monté en 2.7 (versionCode 11), paquet signé `apk-test/vault-watch-2.7.aab` (remplace la 2.6), non envoyé.

## 2027-01-01 — « Ce soir », VB2 : Découverte et Suggestion personnalisées
- [FEAT] « Découverte » : fil sans fin de titres absents des listes, choisis d'après le suivi et les notes (les rubriques Tendances / Nouveautés / À venir quittent cet écran) ; « Suggestion » mêle les titres « à voir » et des nouveautés. 541 tests verts. À essayer sur téléphone.

## 2027-01-01 — « Ce soir », VB1 : les affiches d'abord
- [FEAT] En-têtes resserrés et filtres secondaires derrière « Filtres » (Recherche, Mes listes) ; « En attente » devient une galerie pleine page (Tout / Films / Séries, En cours / À voir), « Idée du soir » derrière un bouton. 534 tests verts. À essayer sur téléphone.

## 2027-01-01 — « Réparations » fusionnée, en attente du test de Kinder
- Reconnexion Google, titres lisibles, Découverte / Suggestion remises à leur place, épisodes précédents, synopsis sous les épisodes. D2 à D5 vérifiés ; D1 à voir sur téléphone. 529 tests verts ; 2.6 (code 10) préparée, non envoyée.

## 2027-01-01 — Réparations, retouche après vérification
- [FIX] La question « cocher les épisodes précédents ? » disparaît dès qu'une autre action change les épisodes cochés ; paquet 2.6 (code 10) refabriqué, non envoyé.

## 2027-01-01 — Réparations, VA5 : version de test 2.6
- [CHORE] Contrôles de clôture (523 tests et 20 tests de règles verts) ; numéro monté en 2.6 (versionCode 10) et paquet signé pour le test interne Play (`apk-test/vault-watch-2.6.aab`), non envoyé.

## 2027-01-01 — Réparations, VA4 : épisodes précédents et synopsis
- [FEAT] Cocher un épisode propose de cocher tous les précédents diffusés, saisons précédentes comprises ; le synopsis d'une série suivie passe sous les épisodes. À essayer sur téléphone.

## 2027-01-01 — Réparations, VA3 : contenus de Découverte et Suggestion échangés
- [FIX] Dans « Ce soir », « Découverte » montre les tendances et nouveautés (TMDB) et « Suggestion » les recommandations calculées d'après ton suivi. À essayer sur téléphone.

## 2027-01-01 — Réparations, VA2 : titres lisibles
- [FIX] Catalogue en français : titre français, sinon anglais ; en chinois, japonais ou coréen seulement, le titre n'est plus proposé (la recherche par titre et les listes le gardent). À essayer sur téléphone.

## 2027-01-01 — Réparations, VA1 : reconnexion Google
- [FIX] « Reconnecter » (bandeau et Réglages > Sauvegarde) ouvre l'écran Google puis envoie la sauvegarde ; tout échec est affiché. « Se connecter » envoie aussi la sauvegarde. À essayer sur téléphone.

## 2027-01-01 — Mission « Essai sur téléphone » close
- [DOC] Sauvegarde cloud et fusion des conflits validées par Kinder ; « Dernière tentative » et notifications de sortie reportées au test final de « Réparations ».

## 2026-12-31 — 2.5 en ligne, essai sur téléphone attendu
- [DOC] La mission passe « En attente de ton test » (S0, S5, B6, notifications) ; version-2.5 fusionnée dans main.

## Version 2.5 (versionCode 9) — préparée le 2026-12-29, à publier
- Numéro de version monté sur décision de Kinder. Aucun autre changement de code depuis la 2.4.
- 2026-12-30 : paquet signé construit sur le PC fixe (même certificat que la 2.4), non envoyé ; 3 tests corrigés (dates d'exemple périmées, 500 verts) ; mentions périmées « rien de codé » corrigées.

## 2026-12-16 — Remise à plat de la fiche (mission « Remise à plat des fiches »)

- Fiche remise au gabarit v9 (Famille Perso, sections 1 à 10, branche relevée). Ancien bloc STATUT retiré de la fiche, conservé ici mot pour mot :

```
STATUT DU PROJET : En production
MISSION : Essai sur téléphone : sauvegarde cloud (S0 à S5), fusion des conflits (B6), notifications de sortie — En implémentation
  Détail : regroupe trois missions codées (accord de Kinder du 2026-11-30) ; la vérification par une autre IA reste à faire pour chacune ; détail dans PLAN_V2.md
  Étape : S0 Lire « Dernière tentative » sur le téléphone de Kinder — Planifiée — critère : ?
  Étape : S1 à S4 — Close — critère : codées et essayées sur émulateur (370 tests verts)
  Étape : S5 Vérification par une autre IA puis capture de Kinder — Planifiée — critère : ?
  Étape : B6 Fusion des conflits, vérification par une autre IA puis essai de Kinder sur téléphone — Planifiée — critère : ?
  Étape : Notifications de sortie (codées le 2026-09-27), essai de Kinder sur téléphone — Planifiée — critère : ?
MISSION : Disponibilité des titres (A3) — Close — validée sur émulateur le 2026-11-10 (réserve : essai téléphone de Kinder à sa convenance) ; vérifié à l'écran sur émulateur (APK 2.3.6) : seuls les titres regardables restent dans « À voir ce soir », les autres vont dans « Pas encore disponible » avec leur pastille — réussi
MISSION : Sagas regroupées (B3) — Close — validée sur émulateur le 2026-11-10 (réserve : essai téléphone de Kinder à sa convenance) ; vérifié à l'écran sur émulateur (APK 2.3.6) : deux films d'une saga sous « Saga … — 2 titres » dans l'ordre de sortie, « Sagas » remet à plat — réussi
MISSION : Filtres unifiés (B1) — Close — validée sur émulateur le 2026-11-10 (réserve : essai téléphone de Kinder à sa convenance) ; vérifié à l'écran sur émulateur (APK 2.3.6) : « Sur mes plateformes » ne garde que les titres des 2 plateformes cochées — réussi
MISSION : Recherche par mot-clé (B2) — Close — validée sur émulateur le 2026-11-10 (réserve : essai téléphone de Kinder à sa convenance) ; vérifié à l'écran sur émulateur (APK 2.3.6) : le mot-clé « marvel » donne films et séries, le filtre plateformes réduit la liste — réussi
IDÉES PARQUÉES :
  - Mise en ligne et partage social (non décidé)
  - Relais Cloudflare pour la clé TMDB (décidé le 2026-09-26, pas construit ; ancienne mission « Figée »)
```

## 2026-11-30 — Fiche remise d'aplomb (accord de Kinder : « Oui, corrige les fiches »)

- « En production » (Play Store depuis le 15/09/2026). Sauvegarde cloud, fusion des conflits (B6, était « En attente (1) ») et notifications de sortie (était « En attente (2) »), toutes codées, regroupées en une mission « Essai sur téléphone » ; relais Cloudflare passé en idée. Rien n'est déclaré validé.

## 2026-11-29 — Ménage des idées parquées (accord de Kinder : « Oui, retire les 10 »)
- Retirée : « Ordre de lecture des mangas (B7, abandonné, à rouvrir via Wikidata si Kinder le redemande) » (abandonné ; la réouverture sur demande reste écrite dans la fiche)

## 2026-11-28 — Statuts à jour (chantier final, étape 1)
- Ligne « Publié » ajoutée en section d'identité (constat de la Play Console du 2026-11-28).

## 2026-11-24 — Mise à plat (v7.7, lot 2) : statut unique Actif

## 2026-11-10 — Statut « Notifications de sortie » corrigé
- [DOC] Mission « Notifications de sortie » : statut « ? » (hors liste) remplacé par « En attente (2) » (étapes codées le 2026-09-27, restent à valider sur téléphone) ; à confirmer par Kinder.

## 2026-11-10 — Une seule mission active (R29)
- [DOC] Décision de Kinder : « Sauvegarde cloud (S0 à S5) » reste la mission active ; « Fusion des conflits de sauvegarde (B6) » passe de « En implémentation » à « En attente (1) » (reprise après la sauvegarde cloud). Rien d'autre touché.

## 2026-11-10 — Missions A3, B3, B1, B2 closes
- [DOC] Les 4 missions passent au statut Close dans le bloc STATUT : validées sur émulateur le 2026-11-10 (APK 2.3.6), réserve : essai téléphone de Kinder à sa convenance. Verdict : A3, B3, B1, B2 réussis à l'écran sur émulateur (APK 2.3.6, données TMDB réelles). Les autres missions sont inchangées ; aucune branche touchée ni fusionnée.

## 2026-11-10 — Tri des projets (lot 4)
- [DOC] PLAN_ANDROID.md déplacé dans _archives\ (rien supprimé ; cité seulement dans des commentaires du code) : 5 .md à la racine. Missions du bloc STATUT non touchées (en attente des essais téléphone de Kinder). Branche `claude/app-fixes-improvements-aj4g6t` toujours non fusionnée (1 commit non envoyé), `correctif-ce-soir` en ligne.

## 2026-11-05 — B6 renvoyée au temps 3 de la Consolidation
- Fusion des conflits de sauvegarde (B6) : « En vérification » → « En implémentation ». Non vérifiable par une autre IA : aucun émulateur avec le compte de test Google ne démarre (VaultWatch_Test bloqué hors ligne à deux essais). Il faut un émulateur qui démarre avec le compte de test déjà ajouté.
- A3, B3, B1, B2 vérifiées réussies par une autre IA le 2026-11-05 (APK du 29/10, code identique à main) ; restent le test et la validation de Kinder.

## Version 2.4 (versionCode 8) — 2026-10-29, paquet construit par Kinder, envoi en production à faire dans la Play Console
- Regroupe tout ce qui est ci-dessous (filtres unifiés, mot-clé, sagas, disponibilité, fusion Drive, retours du 28 octobre).

## Retours du 2026-10-28 sur les listes et Découvrir — codés, vérifiés en navigateur largeur téléphone, non validés par Kinder sur téléphone
- **Mes listes** : « Films » et « Séries » sont des sections qui se replient d'un appui (le pli est retenu) ; le **tri** est une puce visible
  sous la barre Tout / Films / Séries (plus caché dans « Filtres »), à côté de « Sur mes plateformes » et « Sagas ».
- **Sagas** : un groupe de saga est un bloc encadré sur toute la largeur ; le film seul qui le suit (cas « DC Showcase - Constantine » sous
  « Saga Hannibal Lecter ») commence une nouvelle rangée au lieu de se glisser dans celle de la saga.
- **Filtre par plateforme** : la puce « Sur mes plateformes » est visible dans la barre d'outils de Découvrir, des suggestions de Ce soir
  (Découverte et Suggestion) et des Tendances de la recherche. Tendances / Nouveautés / À venir passent par TMDB (avec le filtre, Tendances
  = les plus populaires de mes plateformes) ; les suggestions et les rayons « Chez tes amis » / « Comme … » relèvent les offres de chaque
  titre au lieu d'être masqués.

## Retours d'essai de la 2.3 (2026-10-25) — notés, pas encore traités
- 18 points relevés par Kinder (sauvegarde automatique, recherche, navigation, listes, découvertes, suivi des
  épisodes, fusion Drive…). Aucun code modifié. Liste complète dans `PLAN_V2.md`, « Retours d'essai du 2026-10-25 ».

## Fusion des conflits de sauvegarde (B6) — 2026-10-27, codée et essayée sur émulateur avec le vrai Drive, non validée par Kinder sur téléphone
- **Écran de conflit** (Réglages > Sauvegarde) : un nouveau choix **« Fusionner »**, proposé en premier, qui réunit la version du téléphone et celle du Drive au lieu d'en écraser une.
  Le résumé est affiché avant d'appuyer : « Ce téléphone reçoit : … / Le Drive reçoit : … » (titres, épisodes vus, visionnages, listes, statuts mis à niveau, notes en désaccord).
- **Règles** : union des titres, épisodes vus, visionnages et listes ; statut le plus avancé (Vu > En cours > À voir) ; « Abandonné », note et avis en désaccord : la valeur de ce téléphone ;
  date la plus ancienne ; listes de même nom fusionnées (privée si l'une l'est). Limite annoncée : un titre supprimé d'un côté peut revenir.
- Un appui fusionne tous les profils en conflit, puis envoie le résultat au Drive ; « Reprendre la version du Drive » et « Garder ce téléphone » restent. Si l'envoi échoue, la fusion reste sur le téléphone et repart au retour du réseau.
- Détail et captures : `PLAN_V2.md` (missions B6-1 à B6-3), `essais/2026-10-27_B6-3`.

## Recherche par mot-clé (B2) — 2026-10-27, codée et essayée (navigateur et émulateur), non validée par Kinder sur téléphone
- **Recherche** : le mode « Explorer » est remplacé par **« Mot-clé »**. On tape un thème (en anglais : « marvel », « zombie », « time travel »),
  des mots-clés du catalogue TMDB sont proposés en puces, on en touche un et on voit les films et séries qui le portent, avec « Voir plus ».
- **Même panneau de filtres** que partout (Tout / Films / Séries, année, genre, tri) et **« Sur mes plateformes »** (envoyé au catalogue).
  Les genres d'Explorer deviennent le filtre Genre ; le parcours « un genre seul, sans mot-clé » disparaît (Découvrir garde ses rayons).
- Messages : « Aucun mot-clé pour … » et « Aucun titre pour ce mot-clé » avec une ligne sur l'anglais ; « Pas de connexion » hors ligne.
- Détail et captures : `PLAN_V2.md` (missions B2-1 et B2-2), `essais/2026-10-27_B2-1` et `B2-2`.

## Filtres unifiés (B1) — 2026-10-27, codés et essayés (navigateur et émulateur), non validés par Kinder sur téléphone
- **Réglages > Mes plateformes** : on coche ses abonnements une fois ; le choix sert partout (ancien choix de Découvrir repris).
- **Un seul panneau de filtres** (Tout / Films / Séries, année, genre, tri, et « Sur mes plateformes » quand c'est possible) dans Mes listes,
  Découvrir et son « Tout voir », Ce soir (Découverte et Suggestion, réglage partagé) et Recherche (Titre, Acteur, accueil). « Explorer » garde
  son ancien panneau jusqu'à la mission mot-clé (B2).
- **Mes listes** : « Sur mes plateformes » = abonnement seulement, d'après les offres rangées (marche hors connexion) ; les titres aux offres
  inconnues sont masqués avec le filtre actif.
- **Découvrir** : « Sur mes plateformes » (éteint au départ) relance les rangées thèmes avec TMDB ; les rangées « Comme … » et « Chez tes amis »
  sont masquées avec une ligne qui le dit. **Ce soir et Recherche** : pas de filtre plateforme (une ligne explique pourquoi) ; un réglage qui
  vide la liste montre « Aucun titre ne correspond » et un bouton « Réinitialiser ».
- **Genre** désormais filtrable dans la Recherche par titre et par acteur.
- Détail et captures : `PLAN_V2.md` (missions « Filtres unifiés », B1-1 à B1-5), `essais/2026-10-27_B1-2` à `B1-5`.

## Sagas regroupées (B3) — 2026-10-27, codées et essayées sur émulateur, non validées par Kinder sur téléphone
- **Mes listes** : les films d'une même saga (au moins deux dans la vue) sont regroupés sous « Saga Star Wars — 6 titres », dans l'ordre de
  sortie, à la place de leur premier membre. Dans tous les statuts et dans les listes créées ; pas dans Ce soir, Découvrir ni pendant une
  recherche dans la bibliothèque.
- **Réglage « Sagas »** dans la rangée d'outils : actif par défaut, retenu d'un lancement à l'autre.
- La saga de chaque film suivi (tout statut) est relevée au lancement, une seule fois (80 films au plus par lancement) ; elle se lit
  dans la base locale, donc le regroupement tient hors connexion. Rien dans la sauvegarde.
- Détail et captures : `PLAN_V2.md` (mission « Sagas regroupées »), `essais/2026-10-27_B3-1` et `B3-2`.

## Disponibilité des titres (A3) — 2026-10-27, codée et essayée sur émulateur, non validée par Kinder sur téléphone
- **Cinq états sur chaque titre**, en pastille (icône + texte) : Pas encore sorti (avec la date) · Au cinéma · Sorti, pas en streaming ·
  En location / achat · Disponible (logos des plateformes). Sur la fiche, pour tout titre ; sur les affiches de Mes listes, Ce soir et
  Découvrir. « Au cinéma » vient de la liste TMDB « en salle » de la région, relue une fois par jour.
- **Ce soir** : « À voir ce soir » ne garde que le regardable ; « Pas encore sorti » devient « Pas encore disponible » (pas sorti, au
  cinéma, sans offre) ; l'idée du soir ne tire que parmi le regardable. **Mes listes** montre tous les titres à voir.
- La fiche d'un film utilise la **date de sortie de la région** (un film sorti en juillet dans le monde mais en salle chez nous demain
  n'est plus « sorti »).
- Les offres sont rangées dans le suivi (relevé au lancement, 60 titres au plus, renouvelé après 7 jours) : les pastilles tiennent
  hors connexion. Rien dans la sauvegarde ni l'export.
- Correctif au passage : « Tout voir » et la fiche d'un ami ne se décalent plus (transition d'écran en fondu seul).
- Détail et captures : `PLAN_V2.md` (mission « Disponibilité des titres »), `essais/2026-10-27_A3-1` à `A3-4`.

## Sauvegarde cloud — logique reprise en entier (2026-10-26 / 27, codée et essayée sur émulateur, non validée sur téléphone)
- **Envoi automatique pendant l'usage** : une modification part 30 s plus tard (regroupée, plafonnée à 2 min, au moins 60 s
  entre deux envois), en plus de « en quittant » et « au retour ». Avant, rien ne partait tant qu'on utilisait l'application.
- **Bandeau seulement si bloqué** : plus d'alerte en cas normal. Conflit et autorisation : tout de suite ; hors connexion,
  erreur, interrupteur coupé, attente anormale : après 10 min. La croix masque jusqu'à ce que la cause change.
- **Réglages > Sauvegarde** dit l'état en clair et en direct : « Sauvegardé à HH:MM » ou « En attente : conflit / Google doit
  te reconnaître / pas de connexion / erreur », avec le bouton qui y mène.
- **Reprise au retour du réseau** : un envoi raté faute de connexion repart seul ~3 s après son retour.
- **Android** : permission `ACCESS_NETWORK_STATE` ajoutée (validée par Kinder) — sans elle le WebView ne voit jamais la connexion
  changer, ce qui rendait aussi les écrans « hors connexion » inopérants sur téléphone.
- Plan, critères et captures : `PLAN_V2.md` (mission « Sauvegarde cloud »), `essais/2026-10-26_S1` à `2026-10-27_S4`.

## Retours d'essai du 2026-10-25 — groupe « faciles » codé (2026-10-26, non validé sur téléphone)
- Recherche : bouton ✕ pour effacer ; « Voir plus » sur la recherche par titre (avant, 20 résultats maximum).
- « Ce soir » : plus de balayage entre sous-onglets. Série passée à « Vu » : ses épisodes diffusés sont cochés.
- Fiche série : après un épisode coché, proposition de cocher les précédents de la saison.
- Découvrir : rangées « Comme … » stables pendant l'usage. Idée du soir : affiche visible.

## Correctif « Ce soir » — futur 2.3.1 (2026-10-06, codé, non vérifié sur téléphone)
- **Balayage entre onglets** : il était branché sur toute la page « Ce soir » et se déclenchait aussi en faisant défiler
  une rangée d'affiches, des puces, le sélecteur Tout/Films/Séries, ou dans un écran ouvert. Il est maintenant ignoré
  dans ces zones, et demande un geste plus net (80 px, nettement horizontal ; avant 60 px).
- **« Tout voir » décalé** (marges sur les côtés, vide en haut, barre du bas visible) : l'animation d'entrée ajoutée en M7
  gardait son état final (`both`), ce qui enfermait les écrans plein écran dans la page. Elle ne le garde plus
  (`backwards`) ; visuellement rien ne change. Cause probable, non mesurée (navigateur de test masqué).
- **Bouton retour d'Android sur « Tout voir »** (trouvé à l'essai sur émulateur, 2026-10-06) : il ne fermait pas l'écran, il
  changeait d'onglet (retour vers Recherche). Les grilles « Tout voir » de « Ce soir » et de « Découvrir » se déclarent
  maintenant comme surcouches (mécanisme déjà utilisé par Amis et Mes listes) ; une fiche ouverte par-dessus se ferme avant.
- Fichiers : `Tonight.jsx`, `Decouvrir.jsx`, `App.jsx`, `styles.css`. 322 tests verts, construction OK. **À publier après la validation de la 2.3
  par Google** (la 2.3 est en examen et ne se modifie pas). Branche `correctif-ce-soir`, rien fusionné.

## Version 2.3 (versionCode 7) — préparée le 2026-10-03, à publier
- Regroupe la refonte visuelle, les amis par code (partage allumé dans la version publiée), les notifications
  corrigées et la miniature d'avatar. Règles Firebase déployées, politique de confidentialité mise à jour.
  Marche à suivre : `PLAN_ANDROID.md`, « Publication de la 2.3 ».

## Retours d'essai de la refonte (2026-10-03)
- **Clic sur une notification** : toucher une notification de sortie ouvre maintenant la fiche du titre notifié
  (avant, l'application s'ouvrait sans y mener).
- **Notifications** : le test (et les vraies notifications de sortie) n'apparaissaient pas, car Android retardait
  l'alarme programmée. Elles s'affichent maintenant tout de suite.
- **Avatar des amis** : une photo d'avatar part dans la fiche en miniature de 48 px (au lieu de rien : les amis
  voyaient un rond doré avec l'initiale). Nécessite de déployer les règles Firebase ; voir `PLAN_V2.md`, point 4 bis.

## Refonte visuelle, M6 et M7 — Réglages, données, mouvement (2026-10-03, codées, à essayer sur téléphone)
- **Thème à trois états** : Automatique (suit le téléphone, y compris quand il change), Clair, Sombre. Un choix
  déjà fait avant reste respecté.
- **Mes profils** en cartes (nombre de titres, profil actif cerclé d'or). **Sauvegarde, Notifications, À propos** en
  blocs ; l'interrupteur de sauvegarde automatique est un vrai interrupteur ; messages de réussite / d'erreur
  homogènes. La mention TMDB de « À propos » est intacte. Aucune logique de sauvegarde, Drive ou profil touchée.
- **Bienvenue** : « J'ai déjà une sauvegarde — la restaurer » ouvre l'écran de sauvegarde.
- **Textes** : tutoiement partout (Sauvegarde, À propos, messages de fichier et de compte Google).
- **Mouvement** : fondu et glissement de 6 px au changement d'onglet (pas rejoué entre sous-onglets), retour
  tactile sur les lignes et tuiles, vibration de 10 ms en marquant « vu » ou en changeant de statut. Coupé si le
  téléphone demande moins d'animations.
- **Pas fait** : la bannière « À la une » de Découvrir (facultative).

## Refonte visuelle, M5 — Recherche et états partout (2026-10-03, codée)
- **Quatre états** : chargement en formes fantômes (plus aucun « Chargement… »), vide expliqué, hors connexion
  (« Pas de connexion » + Réessayer) sur la Recherche, Découvrir, Suggestion et Découverte.
- **Recherche** : en-tête « Résultats N », « Aucun résultat » / « Tu as déjà tout » en messages illustrés ;
  Explorer : les genres défilent sur une ligne.
- **Zones tactiles** : les petits boutons (Tout/Films/Séries, puces, « Tout voir ») ont une zone d'au moins 44 px.
- `reseau.js` (détection du réseau, testé), `Fantomes.jsx`, `HorsLigne.jsx`.

## Refonte visuelle, M4 — Mes listes et Statistiques (2026-10-03, codée, à essayer sur téléphone)
- **Mes listes** : un bandeau de trois chiffres (titres, vus, note moyenne) qui ouvre les Statistiques ; les
  quatre statuts en tuiles avec une jauge ; les listes personnalisées en cartes à mosaïque (4 affiches) avec
  une carte « Nouvelle liste » ; une liste ouverte montre son nom, son compte, « Ajouter », « Supprimer » et
  l'interrupteur « Visible par tes amis » (si le partage est actif) ; les genres du filtre défilent.
- **États vides** : bibliothèque, liste, statut, recherche sans résultat ; formes fantômes au chargement.
- **Statistiques** : mêmes chiffres en blocs, plus « Genres les plus regardés » (top 5 des titres vus ou en
  cours, signalé « Nouveau », masqué s'il n'y a aucun genre connu).
- **Données** : `listListes` renvoie `covers` ; `getStats` renvoie `parGenre` ; `resumeBiblio` (tests).

## Refonte visuelle, M3 — Ce soir (2026-10-03, codée, à essayer sur téléphone)
- **Idée du soir** : une grande carte (affiche floutée en fond) propose un titre « à voir » déjà sorti,
  tiré au sort une fois par jour : la même toute la journée, même après relance. « Autre idée » passe à
  la suivante sans jamais répéter tant qu'il en reste. Elle indique depuis quand le titre attend dans ta
  liste. « Voir la fiche » l'ouvre. Pas de carte s'il n'y a rien « à voir ».
- **Reprendre** : rangée d'affiches avec une barre de progression (vus / diffusés) et l'épisode suivant.
- **À voir ce soir** : rangée + « Tout voir » (grille complète).
- **Pas encore sorti** : une ligne repliée (nombre de titres, prochaine date) qui se déplie.
- **Découverte** : une seule grille films + séries, formes fantômes pendant la recherche ; **Suggestion** : puces défilantes.
- **Bibliothèque vide** : message et bouton « Chercher un titre ». Bandeau « pas encore sauvegardé » restylé.
- **Données** : `listSuivi` renvoie la date d'ajout ; règle de l'idée du soir dans `idee.js` (tests).
- Les barres repliables de couleur (`Bloc`) disparaissent. Plus aucun « Chargement… » dans Ce soir.

## Refonte visuelle, M2 — Fiches film et série (2026-10-03, codée, à essayer sur téléphone)
- **Fiche** : fond d'écran + affiche + titre et pastilles (année, durée ou saisons, genres) ; la
  flèche de retour reste visible quand on fait défiler. `Detail.jsx` garde l'état ; l'affichage
  est dans `FicheEntete`, `FicheStatut`, `FicheProgression`, `FicheSaisons`.
- **Film** : 4 statuts, étoiles + bande-annonce sur une carte, « Où le regarder » avec les vrais
  logos, synopsis replié (« Lire la suite »), têtes d'affiche, « Mes visionnages », avis, « Dans le
  même esprit » et saga en rangées, mes listes.
- **Série** : le statut est **calculé** d'après les épisodes (pastille) ; seul « Abandonner » est
  manuel, « Reprendre le suivi » en sort. Anneau vus / diffusés, carte « Prochain épisode » avec sa
  date de diffusion et un bouton « Marquer SxEy comme vu » (sans ouvrir la saison), « À jour » ou
  « Pas encore diffusée » sinon. Saisons dépliables, coche ronde par épisode.
- **États** : chargement en formes fantômes ; hors connexion, la fiche garde titre et affiche et
  propose « Réessayer » ; titre non suivi : « Ajouter à mon suivi ». « Retirer de mon suivi » est
  en bas de la fiche.
- **Données** : `getProgress().next` porte `airDate` ; `getDetails` renvoie la durée du film et le
  nombre de saisons (déjà dans la réponse TMDB, aucun appel de plus).
- Texte du bouton doré et lien rouge un peu plus foncés (contraste ≥ 4,5 en clair).

## Retours d'essai du 2026-10-03 — codés, vérifiés dans le navigateur en largeur téléphone
- **Dates de visionnage** : chaque visionnage (film ou épisode) a une date qu'on peut
  modifier ; un titre vu avant le journal propose « Saisir la date » (rien d'obligatoire).
  Le 1er visionnage est repéré. Un bouton calendrier sous chaque épisode vu montre ses dates.
- **« J'ai revu toute la saison »** : +1 visionnage sur chaque épisode déjà vu de la saison.
- **Recherche / Ce soir** : la recherche à vide ne garde qu'une vue Tendances. « Ce soir » a
  trois sous-onglets : En attente (inchangé), **Découverte** (l'ancien « Suggestions »),
  **Suggestion** (Tendances / Nouveautés / À venir).
- **Mes listes** : filtre par **genre** (nouvelle colonne `genres`, remplie à l'ajout et
  rattrapée au lancement pour les titres déjà suivis ; incluse dans la sauvegarde).
- **Découvrir** : trois étages — « Pour toi » (Comme [un titre aimé]), « Sélections » (Pépites
  cachées, Soirée courte, Grands classiques, Le meilleur de l'année), « Thèmes » (les 4 packs)
  — et un filtre « Sur mes plateformes » retenu d'un lancement à l'autre.
- **Refonte visuelle validée** (2026-10-03) : missions M2 à M7 cadrées techniquement dans
  `PLAN_V2.md` (protocole, pièges, tests, critères de fin) ; suivi par tableau.
- **Refonte visuelle : plan complet écrit** (`PLAN_V2.md`, « Refonte visuelle — PLAN COMPLET ») et
  maquette de 30 écrans vérifiée contre le code (7 phases, 6 points à valider).
- **Passe de design, phase 1** : Découvrir en rangées d'affiches façon catalogue (« Tout voir »
  pour la grille), en-têtes de page et de section communs, « Reprendre » en rangée, blocs et
  interrupteurs pour Profil partagé / Amis, chargements fantômes, apparitions douces, flèche de
  retour à gauche. Détail et reste à faire : `PLAN_V2.md`.
- **Amis par code — étapes 1 et 2 codées** (cadrage et détail : `PLAN_V2.md`, point 4 bis) :
  règles de sécurité Firebase publiées et testées ; Réglages > « Profil partagé » (code ami,
  code de récupération, statuts et listes privés). Facultatif, désactivé par défaut.
  Étape 3 : Réglages > « Mes amis » (ajouter par code, voir ses listes, ses étoiles, ajouter à
  son suivi).
  Pas de publication Play Store tant que le questionnaire et la politique de confidentialité ne
  sont pas mis à jour.

## Notifications de sortie — codées, restent à valider sur téléphone (figé le 2026-09-27)
Notifier l'utilisateur quand un film suivi sort au cinéma, quand une série suivie diffuse un
nouvel épisode, ou quand une nouvelle saison est annoncée (périmètre : listes, favoris, likes).
Détail des décisions dans `PROJET_CONTEXTE.md`, section « Décisions figées ». Découpée en étapes,
chacune testée avant la suivante :
- **Étape 1 — badge de sortie sur la fiche**, codée et vérifiée à l'écran le 2026-09-27 : une
  fiche suivie affiche « Sort le… », « Sortie annoncée — date inconnue », « Prochain épisode
  le… » ou « Nouvelle saison à venir — date inconnue », selon ce que TMDB sait au moment de
  l'ouverture.
- **Étape 2 — cycle de vérification au lancement**, codée et vérifiée en base le 2026-09-27 :
  deux colonnes ajoutées au suivi (`notif_date`, `notif_en_attente`) ; un cycle, au lancement,
  ne revérifie que les titres « en attente » d'une date, sort du cycle un titre déjà sorti,
  une série terminée, ou un titre marqué « Vu »/« Abandonné ».
- **Étape 3 — activation des notifications**, codée le 2026-09-27 : dépendance
  `@capacitor/local-notifications` ajoutée, nouvel écran Réglages → Notifications (autorisation
  + notification de test).
- **Étape 4 — la vraie notification**, codée et vérifiée en base le 2026-09-27 : à chaque
  lancement, après le cycle, les titres « en attente » dont la date est atteinte sont notifiés
  puis sortent définitivement du cycle. Sans autorisation accordée, rien n'est consommé — le
  titre reste en attente jusqu'à ce que les notifications soient activées.
- **Les 4 étapes du figeage sont codées.** Reste à vérifier sur ton téléphone : l'autorisation
  système, la notification de test (étape 3) et une vraie notification de sortie (étape 4) — ni
  l'une ni l'autre ne peuvent se tester dans le navigateur.

## 2.3 — en préparation (retours d'usage du 2026-09-21, missions M1 à M5 dans `PLAN_V2.md`)
**M1 — Fiche enrichie** (2026-09-21) :
- Fiche d'un film ou d'une série : toucher un acteur ouvre la liste de ses films et séries
  (par son identifiant, pas par son nom), avec « Retour à la fiche ». Casting de 8 à 12 noms.
- Fiche : bloc « Dans le même esprit » en bas, avec les mêmes cartes que la saga.
- Fiche : sans bande-annonce chez TMDB, le bouton devient « Chercher la bande-annonce » et
  ouvre la recherche YouTube. Liens vers les plateformes : abandonnés (décision de Kinder).

**M2 — Recherche et accueil** (2026-09-21) :
- Accueil de la recherche : trois boutons « Tendances / Nouveautés / À venir » à la place du
  titre fixe. Nouveautés = sorties des 60 derniers jours, À venir = celles des 90 jours qui viennent.
- Le mode « Genre » devient « Explorer » : le genre est facultatif, et un bouton « Filtres »
  ouvre plateforme (celles de ta région), année (par période) et tri (Popularité, Plus récent,
  Plus ancien, Mieux notés).
- Recherche par Titre et par Acteur : filtre d'année et tri sur les résultats affichés, sans
  relancer la recherche.

**M3 — Mes listes** (2026-09-21) :
- « Mes listes » : un bouton « Filtres » (même panneau que la recherche) pour trier — Ajouté
  récemment, Titre A → Z, Sortie récente, Sortie ancienne, Ma note — et filtrer par année et
  par note (4 étoiles et plus / pas encore noté). Films et séries restent groupés. Tri et filtres
  sont gardés tant que l'application tourne. Pas de genre ni de plateforme : reporté.

**M1 à M3 validées à l'écran le 2026-09-23** (fiche → acteur → filmographie → retour ; accueil ;
Explorer avec filtres ; Mes listes filtrées), 188 tests verts.

**M5 — Packs de mood, codée et vérifiée le 2026-09-23** (194 tests verts) :
- Super-héros, Braquage, Halloween, Romance (films). Chacun vérifié sur le vrai catalogue.
- Noël et Love-séries reportés (nettoyage supplémentaire nécessaire, comme pour le genre
  Histoire & Époques). Saga retirée du périmètre : déjà couverte par la fiche d'un film.
- **Retour de Kinder après essai sur téléphone : les moods déménagent de l'accueil de la
  recherche vers un nouvel onglet « Découvrir »**, en bas à la place de « Réglages » — Réglages
  reste joignable depuis l'avatar en haut, comme avant.

**M4 — Journal de visionnages, codée et vérifiée le 2026-09-23** (211 tests verts) :
- Fiche d'un film suivi : bouton « J'ai revu ce film », avec le nombre de fois et la date du
  dernier visionnage. Se pose automatiquement à la date du jour la première fois qu'un film
  passe à « Vu ».
- Fiche d'une série : pastille ↻ sur un épisode déjà coché pour le revoir, sans décocher ni
  rouvrir la saison ; affiche « ×N » au-delà d'une fois.
- Sauvegarde (Drive et fichier) : le journal est emporté et restauré (`BACKUP_VERSION` 3) ;
  une sauvegarde plus ancienne se restaure sans erreur, simplement sans journal.
- Export CSV Letterboxd : la date de visionnage vient désormais du dernier visionnage réel
  quand il y en a un.
- `Stats.jsx` inchangé par choix assumé : le temps passé compte les titres vus, pas le nombre
  de fois où ils ont été revus.
- **Retour de Kinder après essai sur téléphone : le compte n'était pas assez visible et rien ne
  permettait de corriger un clic de trop.** Le texte est remplacé par un **historique** (une
  ligne par visionnage, une corbeille pour la retirer) sur la fiche d'un film, et une corbeille
  ajoutée à côté de la pastille ↻ d'un épisode.

**Audit de la sauvegarde Drive, correctifs du 2026-09-24** (213 tests verts) :
- Une modification faite pendant un envoi n'est plus déclarée « sauvegardée » : le rappel reste
  levé et la sauvegarde suivante l'emporte.
- La restauration d'un profil est « tout ou rien » : si l'appli est coupée en route, le profil
  reste exactement comme avant au lieu de rester vide.

**M6 — Deux appareils sur le même Drive, codée le 2026-09-24** (221 tests verts) :
- La sauvegarde ne remplace plus un fichier Drive qu'un autre appareil a modifié depuis la
  dernière fois : elle s'arrête avant d'écrire quoi que ce soit (aucun profil n'est envoyé).
- Sauvegarde automatique : renonce en silence, garde le rappel, note « conflit » dans le dernier essai.
- Bouton manuel : un encadré montre ce que contient le Drive et propose « Reprendre la version du
  Drive », « Garder ce téléphone » ou « Décider plus tard ». Pas de fusion.
- Appareil déjà sauvegardé avant cette version : adopte celle du Drive sans fausse alerte.

## 2.2 — en préparation (pas encore publiée)
Passe de corrections issue des retours d'usage du 2026-09-10, faite le 2026-09-11 et validée à
l'écran dans un navigateur en largeur téléphone le 2026-09-19 (`PLAN_V2.md`, point 13).
- « Ce soir » : « Pas encore sorti » passe en dernier et replié ; bouton « Actualiser » aussi
  en bas des suggestions ; suggestions moitié films, moitié séries.
- Recherche par genre, par acteur et tendances : les titres déjà suivis sont masqués.
- Fiche d'un film : les autres films de sa saga, dans l'ordre de sortie.
- Correction de la grille qui se désalignait après un long défilement par genre.
- Un profil supprimé ne revient plus en restaurant depuis le Drive.
- « Mes listes » : recherche d'un titre dans toute la bibliothèque, sans accents ni majuscules.
- Tendances du moment : environ 60 titres, « Voir plus », filtre Films / Séries.
- Recherche par genre : une liste unique de 12 genres, valable pour les films comme pour les
  séries (fini les boutons grisés et les doublons « Action » / « Action & Adventure »), avec un
  nouveau genre « Histoire & Époques » (antiquité, vikings, moyen âge). Horreur, Romance,
  Histoire (TMDB) et Musique n'y sont plus : TMDB ne les connaît pas pour les séries.
- Sauvegarde automatique d'Android coupée (`allowBackup`) : les données de suivi ne partent
  plus que vers le Drive de l'utilisateur, comme la décision l'exige.
- **À confirmer sur téléphone avant publication** : appui long sur la saga, photo d'avatar,
  bouton retour, restauration Drive.
- Version portée à `versionCode 6` / `versionName 2.2` le 2026-09-19 ; paquet signé prêt, à déposer
  dans la Play Console après l'essai sur téléphone (`PLAN_ANDROID.md`).
- Fichiers d'aide du serveur (`start.bat`, Dockerfile, docker-compose.yml) marqués « inutilisé ».

## 2.1 — publiée le 2026-09-03
Application publiée sous le nom « Vault Watch » (la 2.0 portait l'ancien nom).

## 2.0 — publiée le 2026-08-27
Application Android autonome : plus aucun serveur, catalogue TMDB en direct, suivi dans une base
SQLite embarquée, sauvegarde dans le Drive de l'utilisateur.
- Sauvegarde automatique (renouvellement silencieux de l'autorisation Drive, sauvegarde au départ
  et au retour, interrupteur dans l'écran Sauvegarde).
- Notes (étoiles et avis) et statistiques.
- Profils locaux avec avatar (couleur et symbole, ou photo), création, renommage, suppression.
- Date de sortie selon le pays de la langue du catalogue.
- Ajout groupé à une liste, blocs repliables dans « Ce soir ».
- Abandonné : la connexion aux comptes Netflix, Canal+ et Disney+.

## Avant 2.0 — application web (usage PC)
V1 : chercher, suivre, cocher les épisodes, progression et prochain épisode. V2 : refonte
visuelle, fiche détail riche, 4 statuts et listes personnalisées, page « Ce soir ». La version PC
n'est plus maintenue (décision du 2026-08-17).
