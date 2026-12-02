# Codex comparison 09: user interface design, interaction and accessibility

Linear: REE-329. Copied unedited (in French, as written) from the Linear document "Comparaison indépendante Codex · REE-329 · User interface design, interaction and accessibility".

**Lecture indépendante de Codex.** [B3W](<https://docs.google.com/document/d/1tYG2vLHtZteCZ6qO2hI7eQFqH2dy7SN4J-OMViJ48_A/edit>) et [K2Z](<https://docs.google.com/document/d/1i2Jkh9jXxj-MqJiBfzZuquhqxr8ky9KBKtxEviMLJTI/edit>) portent sur le [commit 7cbd546](<https://github.com/ppericard/coral-id-imr/tree/7cbd5460db89b42e5d711f56ca8b098a4241440c>). Les mentions d’essais, d’effectifs et d’observations ci-dessous renvoient aux conditions décrites par leurs auteurs.

### Préserver le meilleur écran et réparer les interruptions

B3W trouve la comparaison visuelle après une erreur particulièrement réussie ; K2Z montre pourquoi la leçon sur le polype fonctionne : photo annotée, coupe schématique et question demandent trois observations complémentaires. Leur accord porte sur un usage précis : permettre de voir un caractère, de le comparer et de le retrouver. Cela fournit un meilleur critère de conception qu’un simple rajeunissement graphique.

**Défauts établis sur les parcours essayés.** B3W retrouve une étape de visite guidée dont les commandes sortent de l’écran en paysage et un double appui capable de passer immédiatement le retour pédagogique. K2Z retrouve un Échap destiné aux paramètres qui efface la sélection de la clé, et une commande d’agrandissement difficile à utiliser au clavier. Les deux constatent des fuites de focus. Le bon résultat axe sur les couleurs du parcours apprenant et les difficultés de contraste dans l’admin coexistent : ce sont des surfaces et des vérifications différentes.

**Recette d’une correction groupée.** Sur une fenêtre courte et large, sortir de la visite sans rotation ni connexion ; après une erreur, lire le retour même si l’interface reçoit deux appuis ; dans une clé avec deux indices, ouvrir puis fermer les paramètres sans perdre les indices ; dans la visionneuse, atteindre le zoom au clavier, maintenir le focus dans le dialogue et le restaurer à la fermeture. Dans la démonstration admin, rendre le nom de la page et son sélecteur lisibles à 320 px. Ces cas peuvent utiliser un contenu fictif et deviennent des régressions ciblées. Les résultats Chromium ou axe ne remplacent pas un passage avec lecteur d’écran ou un vrai téléphone.

**Décision à essayer avec des personnes.** Donner un premier accès direct à la photo ou à l’activité demandée, puis proposer l’orientation au moment utile. Tester temps jusqu’à la première identification et compréhension de l’explication avec un nouvel arrivant. Une refonte complète du premier lancement exige de vérifier qu’on conserve l’avantage du parcours guidé pour une cohorte. Voir aussi [REE-333](<https://linear.app/reef-id/issue/REE-333>).
