# Bilan Usine à Contenu — du prototype à l'outil d'agence

Préparé le 16 décembre 2026
Périmètre : Usine à contenu (multi-client) + Tunnel de vente WhatsApp
Stack : n8n · Google Gemini

## Chiffres clés

| Indicateur                             | Valeur       |
| -------------------------------------- | ------------ |
| Clients testés en conditions réelles | 2            |
| Temps pour 10 contenus texte + image   | ~2 min       |
| Coût par image générée             | 0,01–0,04 $ |
| Data Tables (clients, contenu, leads)  | 3            |

## Ce que le projet apporte

| Avantage                                               | Ce que ça change concrètement                                                                                                               | Gain                                               |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Génération illimitée (texte + image)                | Un batch complet (accroche, corps, CTA, visuel) part d'un simple formulaire, sans rédaction manuelle.                                        | Des heures gagnées chaque semaine                 |
| Réutilisable multi-client                             | Un formulaire d'onboarding (niche, produit, douleur, prix) suffit pour servir un nouveau client sans dupliquer le système.                   | Un seul outil pour toute l'agence                  |
| Coût maîtrisé                                       | Texte sur le tier gratuit Gemini, image facturée au centime près.                                                                           | Marge protégée, même en volume                  |
| Contenu spécifique à la niche                        | Prompt dynamique bâti sur la douleur, le prix et le marché du client, structuré en 4 piliers problème → solution → preuve → objection. | Un message qui parle vraiment au client final      |
| Traçabilité complète                                | Chaque client, chaque contenu, chaque lead vit dans une Data Table consultable et exportable à tout moment.                                  | Rien ne se perd, tout s'audite                     |
| Qualification de leads 24/7 (tunnel de vente WhatsApp) | Chaque message entrant est classé chaud / tiède / froid et reçoit une première réponse automatique.                                      | Aucun prospect ignoré hors horaires               |
| Prouvé, pas seulement conçu                          | Exécutions réelles vérifiées de bout en bout (génération, image, écriture disque) sur deux profils de clients différents.             | Un système qui a déjà tourné, pas une maquette |

## Ce qu'il manque avant un usage client réel

| Intégration / chantier                                   | Statut               | Ce qu'il faut                                                               |
| --------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------- |
| Meta Ads (publication et pilotage des campagnes)          | Non commencé        | Compte Meta Business + accès à l'API Marketing                            |
| WhatsApp Business Cloud (réception et réponse réelles) | Credential manquante | App Meta vérifiée + numéro professionnel dédié                         |
| Notifications Gmail                                       | Credential manquante | Connexion OAuth2 Google depuis n8n                                          |
| Publication automatique (Instagram, TikTok)               | Non commencé        | API officielle de publication ou outil tiers (type Buffer)                  |
| Vidéo / reel généré par IA                            | Image fixe seulement | Budget dédié (génération vidéo payante, type Veo)                      |
| Paiement en ligne (hors COD)                              | Non commencé        | PayPal ou plateforme merchant of record (CMI fermé aux nouveaux marchands) |
| Suivi commercial avancé                                  | Tableau basique      | Un vrai CRM si le volume de leads augmente                                  |
| Positionnement, offre, brand book, aimant à prospects... | Décisions manuelles | Choix stratégiques humains, non automatisables                             |

---

Usine à Contenu — bilan interne · n8n · Google Gemini · Data Tables





- Le "ça dépend de l'algorithme" peut se traiter séparément : un nœud qui calcule le meilleur horaire par plateforme avant de publier (logique simple : jours/heures fixes au départ, affinés avec vos propres stats plus tard).


2. Aimant à prospects (mini-projet 5) — pas encore automatisé : un PDF/guide généré une fois (Claude peut l'écrire), distribué automatiquement par email/WhatsApp quand quelqu'un le demande.
3. Produit numérique (mini-projet 7) et Pack Lancement COD (mini-projet 8) — actuellement manuels ; une partie (fiches produit, scripts de confirmation WhatsApp) pourrait sortir du même moteur de génération de contenu, juste avec un prompt système différent.
4. 
5. Veille tendances (mini-projet 10) — rien pour l'instant ; un scraping périodique (concurrents, hashtags qui montent) alimenterait l'usine à contenu avec des idées fraîches au lieu de piliers fixes.
6. - Boucle de feedback : aujourd'hui le contenu est généré "à l'aveugle" ; brancher les vraies stats (vues/saves/shares une fois publié) pour que le prompt système s'ajuste vers ce qui marche réellement, plutôt que de refaire les mêmes 4 piliers indéfiniment.

- A/B sur les accroches : générer 2 variantes de hook par contenu au lieu d'une seule, laisser le réseau social trancher.
- Gestion d'erreur/retry : le nœud d'écriture d'image a déjà planté une fois (restriction de fichier) — un retry automatique + alerte en cas d'échec Gemini (timeout, quota) éviterait de découvrir le problème seulement en relisant les logs.
- Coûts/quotas : surveiller le volume d'appels Gemini (texte+image) si vous montez en nombre de clients — un garde-fou simple (plafond par batch) évite une mauvaise surprise de facturation.
- Tableau de bord client : vous lisez les Data Tables directement dans n8n aujourd'hui ; une petite page de validation (voir le batch, approuver/rejeter en un clic) serait plus rapide qu'ouvrir n8n à chaque fois — je peux vous construire ça en Artifact si utile.
