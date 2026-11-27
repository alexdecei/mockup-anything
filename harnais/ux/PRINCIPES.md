# Principes UX du harnais

> La « vision UX » du harnais. Elle s'applique à toute application ; `projet/contexte.md` la calibre (persona, aisance technologique, liberté de design).
> Objectif : des écrans qui font gagner du temps à quelqu'un qui travaille, pas des écrans qui impressionnent.

## 1. Protocole (obligatoire, dans cet ordre)

1. **Lire** `projet/contexte.md` (persona, environnement, ton, liberté de design), `projet/structure.md` (où se place la conception : REGLES § 4.1) et le document de conception.
2. **Brief** (5 lignes, dans le README de la conception) :
   - *Qui* : rôle et persona (renvoi à `contexte.md`) ;
   - *Où* : poste de bureau ou terrain ; appareil ; réseau ; contraintes (une main, extérieur, interruptions) ;
   - *Tâche* : ce que la personne veut avoir fait en quittant l'écran ;
   - *Fréquence* : plusieurs fois par heure, par jour, par mois ;
   - *Erreur la plus grave* : ce qui ne doit jamais arriver (perte de saisie, mauvaise validation, action irréversible).
3. **États** à couvrir (§ 3) : les lister, puis décider lesquels se montrent dans la maquette.
4. **Directions** : choisir le nombre (règle du dépôt) et les **axes de divergence** (§ 5). Écrire pour chacune : nom, axe, hypothèse (« plus rapide si… »), risque.
5. **Composer** avec le kit uniquement (§ 6). Écrire les vrais libellés (§ 7).
6. **Vérifier** : `npm run check`, puis **relire chaque capture** avec la grille (§ 4). Corriger. Recommencer jusqu'à zéro défaut.
7. **Rendre** (REGLES § 9).

## 2. Calibrer selon le persona

| Si le persona… | Alors |
|---|---|
| utilise l'outil toute la journée (expert) | densité forte, tableaux, raccourcis clavier, actions groupées, peu de texte d'aide |
| l'utilise rarement ou n'est pas à l'aise avec le numérique | un écran = une tâche, étapes visibles, libellés explicites, aide contextuelle courte, valeurs par défaut sûres |
| est sur le terrain (mobile) | une main, gros contrôles en bas, peu de saisie (choix, scan, photo, valeurs pré-remplies), lisible au soleil, tolérant aux interruptions et au hors-ligne |
| valide ou contrôle le travail d'autres | file de travail, statut visible, comparaison source / données, navigation suivant / précédent, fin de lot explicite |
| pilote ou encadre | synthèse d'abord, détail à la demande, filtres de période et de périmètre |

`projet/contexte.md` → *aisance technologique* et *environnement d'usage* priment sur ces valeurs par défaut.

## 3. États à couvrir

- **Nominal** avec un volume réaliste (ni 3 lignes, ni écran vide).
- **Vide** : premier usage, aucun résultat de recherche, filtre trop restrictif — avec l'action utile (créer, effacer les filtres).
- **Chargement** et traitement long (progression, possibilité de continuer à travailler).
- **Erreur** : de saisie (au niveau du champ), de traitement (message clair + action), de connexion.
- **Hors ligne** (mobile) : ce qui reste consultable, ce qui est mis en attente, comment on le sait.
- **Droits insuffisants** : l'action est masquée ou désactivée avec la raison, selon la règle de l'application.
- **Gros volume** : pagination ou défilement, tri, recherche, sélection multiple.
- **Long contenu** : libellés longs, noms composés, valeurs qui débordent.

## 4. Grille de revue (à appliquer sur chaque capture)

**Hiérarchie et lecture**
- [ ] On comprend en 3 secondes *où on est* et *quoi faire* : titre explicite, action primaire évidente.
- [ ] **Une seule action primaire** par écran ou par zone ; les secondaires sont visuellement inférieures ; les destructrices sont distinctes, éloignées et confirmées.
- [ ] La **navigation** (suivant, précédent, retour, onglets) est séparée des **actions** (valider, enregistrer, supprimer).
- [ ] Ce que la personne cherche en premier est vu en premier (sens de lecture, position, taille).
- [ ] Les groupes d'information sont séparés par l'espacement et l'alignement avant de l'être par des bordures ou des cartes.

**Densité et efficacité**
- [ ] Densité adaptée au persona (§ 2). Pas d'espace perdu sur un outil de bureau, pas d'entassement sur mobile.
- [ ] Listes et tableaux : colonnes alignées (nombres et dates à droite ou alignés), en-têtes clairs, tri et filtres visibles, statut lisible d'un coup d'œil.
- [ ] Nombre de clics de la tâche principale minimal ; pas d'étape de confirmation inutile.
- [ ] Les valeurs par défaut sont les plus probables.

**Feedback et sécurité**
- [ ] Chaque action a un retour visible (statut, message, changement d'état).
- [ ] Les actions irréversibles sont signalées, confirmées, et si possible annulables.
- [ ] Aucune perte de saisie possible en quittant ou en changeant de page sans avertissement.

**Formulaires**
- [ ] Libellé au-dessus du champ ; obligatoire marqué ; format attendu indiqué avant l'erreur.
- [ ] Erreur au niveau du champ, en clair, avec la correction attendue.
- [ ] Champs regroupés par sens ; ordre logique de tabulation ; largeur des champs à la mesure de la valeur.

**Mobile terrain**
- [ ] Cibles tactiles ≥ 44 px, espacées ; actions principales dans la zone du pouce (bas de l'écran).
- [ ] Lisible en extérieur : contraste fort, texte ≥ 16 px pour le contenu.
- [ ] Saisie minimale ; reprise possible après interruption.

**Accessibilité**
- [ ] Contraste AA ; focus visible ; ordre de tabulation logique.
- [ ] Aucune information portée par la seule couleur (icône ou texte en plus).
- [ ] Éléments interactifs réels (`button`, `a`, `input`) avec nom accessible.

**Cohérence**
- [ ] Uniquement des composants du kit ; mêmes motifs que l'existant pour les mêmes besoins.
- [ ] Mêmes termes que l'application (vocabulaire de `contexte.md`).
- [ ] Aucune fonctionnalité absente du document de conception sans annotation 🟠.

## 5. Axes de divergence (pour des directions qui apprennent quelque chose)

Choisir 1 ou 2 axes par conception ; chaque direction prend une position nette sur l'axe.

| Axe | Positions possibles |
|---|---|
| Structure | liste puis fiche · vue partagée liste + détail · tableau éditable · tableau de bord |
| Point d'entrée | recherche d'abord · liste filtrée d'abord · tâches à traiter d'abord · carte d'abord |
| Flux | tout sur un écran · étapes séquentielles · panneau latéral contextuel · modale |
| Densité | compacte expert · aérée guidée |
| Contenu prioritaire | document source d'abord · données d'abord · statut et actions d'abord |
| Traitement | un par un (file) · par lot (sélection multiple) · en ligne (édition directe) |
| Révélation | tout visible · progressive (avancé replié) |

Pour chaque direction : **hypothèse** (« plus rapide pour un expert qui traite 60 éléments ») et **risque** (« perd le contexte du document »). C'est ce qui permet de trancher.

## 6. Composer avec le kit

- Partir des écrans de `projet/app/` : même gabarit, même navigation, mêmes composants. Une conception prolonge l'application, elle ne la redessine pas (sauf liberté « exploratoire »).
- **Liberté de design** (`contexte.md`) :
  - *strict* : uniquement les composants et motifs existants, même datés. On améliore l'organisation et les libellés, pas le style.
  - *extensions* : le kit plus de nouveaux composants si nécessaire, dans le même langage visuel, créés dans `…/conceptions/<slug>/extensions.css` avec les variables du kit, annotés 🟠.
  - *exploratoire* : nouveaux motifs autorisés, toujours avec les tokens.
- Espacements, tailles et couleurs : uniquement les variables du kit. Un écart se règle dans le kit, pas dans l'écran.

## 7. Libellés et contenu

- Verbes d'action précis sur les boutons (« Valider l'arrêté », pas « OK »).
- Termes du métier, ceux de `contexte.md` ; jamais le jargon technique (ID, null, true).
- Messages d'erreur : ce qui s'est passé + quoi faire.
- Données fictives réalistes et cohérentes entre écrans (mêmes noms de lieux, mêmes références) ; aucune donnée personnelle réelle.

## 8. Anti-motifs (le « look IA » à éviter)

- Des cartes partout là où une liste ou un tableau suffit.
- Dégradés, ombres portées marquées, coins très arrondis, effets de verre, hors du kit.
- Grands titres de type page d'accueil marketing dans un outil métier ; mise en page centrée étroite sur un écran de bureau.
- Émojis comme icônes ; icônes décoratives sans fonction.
- Tableaux de bord de « chiffres clés » que personne n'a demandés.
- Boutons primaires multiples côte à côte ; actions cachées dans des menus « … » sans raison.
- Espaces vides énormes sur un outil de saisie intensive ; textes d'aide verbeux.
- Fonctionnalités « sympas » non demandées.
