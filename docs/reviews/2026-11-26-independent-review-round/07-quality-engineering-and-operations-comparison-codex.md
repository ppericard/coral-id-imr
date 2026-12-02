# Codex comparison 07: quality engineering, delivery and operations

Linear: REE-327. Copied unedited (in French, as written) from the Linear document "Comparaison indépendante Codex · REE-327 · Quality engineering, delivery and operations".

**Lecture indépendante de Codex.** [A9N](<https://docs.google.com/document/d/1YHls3lLM0yXxjMgXmK6AM2SXboUuE3DHM5M1Brhbiks/edit>) et [J5C](<https://docs.google.com/document/d/1_zpsRKiVxnvE3-8k1jwXAVgvQEsaeRuFEL7Sdpx6plw/edit>) portent sur le [commit 7cbd546](<https://github.com/ppericard/coral-id-imr/tree/7cbd5460db89b42e5d711f56ca8b098a4241440c>). Les mentions d’essais, d’effectifs et d’observations ci-dessous renvoient aux conditions décrites par leurs auteurs.

### Deux constats complémentaires

J5C décrit une chaîne solide pour tester et livrer le même arbre Git, avec un historique de revues et de tests particulièrement fourni. A9N montre la limite de ce signal : dans sa vérification, 32 182 noms de médias enregistrés utilisent la même image de substitution dans la fixture, candidats compris. Le test établit qu’un quiz s’exécute, sans établir que le bon spécimen est apparu. De même, deux tests de santé ont accepté un site synthétique dont les scripts n’étaient pas disponibles. Garder les doubles rapides et ajouter une petite vérification de médias réellement publiés, choisis et validés par un curateur, ainsi qu’un parcours synthétique qui doit atteindre une question utilisable.

### Ce qui mérite une décision maintenant

Les deux auteurs demandent une restauration dans une installation isolée. J5C documente la périodicité hebdomadaire et l’absence d’exercice retrouvé ; A9N démontre qu’à cellules identiques, l’absence de marqueurs de migration peut modifier les groupes et l’affichage au redémarrage. Un exercice commun doit vérifier les identifiants, groupes, révocations et suppressions postérieures à la sauvegarde, puis le rejeu d’une réponse en attente exactement une fois. Chronométrer la reprise et faire choisir la perte acceptable avant d’investir dans une cadence ou une autre base.

J5C recommande de réduire le coût des contrôles de PR et envisage une promotion quotidienne ; A9N montre une interaction entre deux versions, où une ancienne URL a pu renvoyer les nouveaux octets sur un serveur statique local. **Décision :** tester la transition entre deux versions avec une session interrompue, puis choisir entre maintien de deux versions d’assets, reprise explicite ou autre mécanisme. La mesure locale ne démontre pas un incident de production ; elle ne suffit pas à imposer une mise en production par jour. Ajouter un parcours WebKit ciblé puis un véritable appareil pour les changements de stockage/worker. Les contrôles spécifiques à l’Apps Script et l’alerte à une personne qui peut agir justifient une validation distincte de la couverture Chromium.

**Suivi.** [REE-121](<https://linear.app/reef-id/issue/REE-121>) pour les contrôles proportionnés ; rapprocher le déploiement Apps Script de [REE-234](<https://linear.app/reef-id/issue/REE-234>). Les contrôles en production restent passifs, sans exposer les données des apprenants.
