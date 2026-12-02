# Codex comparison 08: AI systems and agent-assisted development

Linear: REE-328. Copied unedited (in French, as written) from the Linear document "Comparaison indépendante Codex · REE-328 · AI systems and agent-assisted development".

**Lecture indépendante de Codex.** [R5C](<https://docs.google.com/document/d/10PRziGcNOBPpW_lLKtDletWsFJTb3iO6NC0An4I8GL4/edit>) et [T6Y](<https://docs.google.com/document/d/1mZXUo4ezwy-M7S3kv1v9ed3gYJ_5sALmLN-AwXy_Vqk/edit>) portent sur le [commit 7cbd546](<https://github.com/ppericard/coral-id-imr/tree/7cbd5460db89b42e5d711f56ca8b098a4241440c>). Les mentions d’essais, d’effectifs et d’observations ci-dessous renvoient aux conditions décrites par leurs auteurs.

### Ce que la paire change pour l’intégrateur

Conserver un intégrateur Claude qui décide et livre, un seul écrivain pour la file de fusion et la vérification de l’arbre effectivement livré. Aucun des deux rapports ne justifie de confier à un deuxième modèle la surveillance quotidienne du premier. Leur difficulté commune est ailleurs : le contributeur, le formulaire de PR et l’intégrateur n’interprètent pas toujours la même autorisation de la même manière.

R5C teste le validateur sur trois descriptions synthétiques. Une décision provenant d’une spécification approuvée peut être rejetée alors qu’une citation bien formée passe. T6Y observe indépendamment que le garde vérifie surtout une forme et relève un volume élevé d’entrées dans le registre de décisions. Ces entrées ne mesurent ni le nombre d’interruptions réelles de Pierre ni la qualité des décisions. Un index automatique de citations, proposé par T6Y, peut retrouver une source ; seul un examen de sa portée dit si elle s’applique réellement. Je retiens le routage de R5C : décision réversible au bon intégrateur, décision réservée à Pierre, décision antérieure reliée à sa source et à son périmètre. Toute modification du contrat de fusion existant demande un arbitrage explicite.

### Essai prioritaire

Sur un changement documentaire puis sur la première vraie PR de fond, faire reprendre à un intégrateur neuf ou compacté une décision déjà prise, une PR en attente et un travail réellement bloqué. Observer le prochain geste, les questions déjà résolues reposées à Pierre, le temps d’attente en revue et les reprises inutiles. Si la file bloque faute d’attention disponible, traiter la PR à débloquer avant d’occuper un autre agent. Si l’attente est externe et le prochain travail indépendant, le parallélisme reste utile. Les essais sur agents de code cités par R5C donnent des résultats variables sur les fichiers de contexte ; ils ne justifient ni quota universel de texte ni cadence fixe de redémarrage.

T6Y apporte un second axe indépendant : les permissions effectives d’un lecteur, d’un auteur et du seul intégrateur méritent une vérification défensive sur données fictives. La visibilité d’une commande dans une session ne prouve pas son autorisation effective. Réduire les privilèges superflus et isoler les données entrantes sans imposer à Pierre une approbation routinière. Examiner séparément toute nouvelle approbation humaine proposée pour les déploiements sensibles et son coût réel.

**Suivi.** [REE-297](<https://linear.app/reef-id/issue/REE-297>), [REE-314](<https://linear.app/reef-id/issue/REE-314>) et [REE-315](<https://linear.app/reef-id/issue/REE-315>) portent la continuité et les décisions. [REE-121](<https://linear.app/reef-id/issue/REE-121>) porte l’essai de débit et d’attente. [REE-229](<https://linear.app/reef-id/issue/REE-229>) permet de tester la passation hors du chat.
