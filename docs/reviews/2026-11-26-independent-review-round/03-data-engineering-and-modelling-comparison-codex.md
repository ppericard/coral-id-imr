# Codex comparison 03: data engineering and modelling

Linear: REE-323. Copied unedited (in French, as written) from the Linear document "Comparaison indépendante Codex · REE-323 · Data engineering and modelling".

**Lecture indépendante de Codex.** [J4N](<https://docs.google.com/document/d/1PVLR8xuBloBS5IHm3M3wFZetmdxBMzyjpBFWTo95knE/edit>) et [W9K](<https://docs.google.com/document/d/12k1Awt3wwXTaqZx63lmNgLcqnjf1-vskY9MNPzqPfok/edit>) portent sur le [commit 7cbd546](<https://github.com/ppericard/coral-id-imr/tree/7cbd5460db89b42e5d711f56ca8b098a4241440c>). Les mentions d’essais, d’effectifs et d’observations ci-dessous renvoient aux conditions décrites par leurs auteurs.

### L’identité qui doit survivre à un changement de cours

W9K montre comment les identifiants de photos, de taxons et de comptes incorporent des attributs changeants, tandis que le journal est conçu pour être rejoué. J4N montre pourquoi un identifiant stable ne résoudrait qu’une partie du problème : deux entrées pédagogiques peuvent renvoyer au même taxon accepté, et une prescription de cours n’établit pas une occurrence géographique. Parmi les 670 entrées poisson, 111 ont IMR comme seule justification enregistrée de présence locale. Cela renseigne sur le procédé de sélection ; l’absence de données d’observation ne prouve pas l’absence de l’espèce.

**Contrat à dessiner dans [REE-256](<https://linear.app/reef-id/issue/REE-256>).** Distinguer unité enseignée, concept taxonomique avec autorité, observation source et média/rendu montré. Conserver alias et anciens identifiants, et la provenance d’une assertion (« prescrit », « observé », « non interrogé »). Associer à la tentative le contenu et le moteur effectivement utilisés, avec un manifeste permettant de les retrouver. Faire passer au même test un ancien export IMR, un nom synonyme et un deuxième cours qui accepte une autre résolution. Ne pas convertir des synonymes en mauvaises réponses ni compter deux fois une espèce acceptée.

**Une édition publiée est une projection du catalogue.** J4N applique un filtre illustratif des licences enregistrées CC0/CC BY : il conserve 12 828/25 287 médias poisson et 664/5 088 médias limaces. Les 64 groupes de tête des poissons gardent une image, ce qui masque la perte de toute image admissible pour 31 entrées d’espèce auparavant illustrées. C’est une simulation de politique éditoriale, pas un avis juridique ni une vérification des ayants droit. Avant de promettre une édition publique, produire son inventaire par unité, observation indépendante, crédit et licence, y compris les ressources accessibles par repli.

W9K propose schémas lisibles par machine, export et essais de restauration avant une migration de base. Je retiens d’abord le schéma de l’événement et le manifeste d’édition ; une refonte du catalogue ou de la feuille devient alors vérifiable et réversible. Rapprocher de [REE-173](<https://linear.app/reef-id/issue/REE-173>) et [REE-319](<https://linear.app/reef-id/issue/REE-319>).
