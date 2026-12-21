# e-commerce_projet — vue d'ensemble

Source du plan complet : `../ecom.txt` (9-10 mini-projets pour lancer une activite
d'agence COD au Maroc). Ce dossier garde la trace de ce qui a ete transforme en
automatisation n8n, pilotee par des prompts, pendant que l'utilisateur garde le role
de verification/diagnostic (cf. `../prompt.txt`).

## Statut des mini-projets

| # | Mini-projet | Statut |
|---|---|---|
| 1 | Positionnement | A faire (manuel, base de tout le reste) |
| 2 | Offre | A faire (manuel) |
| 3 / 3 bis | Identite visuelle / brand book | Condense dans `04_usine_a_contenu/brand_book.md`, a completer (palette exacte, police) |
| 4 | **Usine a contenu** | **Automatise** — voir ci-dessous |
| 5 | Aimant a prospects | A faire |
| 6 | **Tunnel de vente (1ere reponse)** | **Automatise** — voir ci-dessous |
| 7 | Produit numerique | A faire |
| 8 | Service principal (Pack Lancement COD) | A faire |
| 9 | Preuve et automatisation | Demarre via la Data Table `leads` (suivi des prospects) |
| 10 | Veille tendances / e-brands | A faire |

## Automatisations construites

### 04_usine_a_contenu — "Usine a contenu - Batch hebdo"
- Workflow n8n : http://localhost:5678/workflow/2dnTPfNzYOLYOZ0s
- Chaque lundi 08:00 (fuseau Africa/Casablanca) : genere 10 contenus (4 piliers) via
  Claude, les enregistre dans la Data Table `content_calendar` avec statut
  `a_valider`, et envoie un email recapitulatif.
- Fichiers : `brand_book.md`, `system_prompt.md`, `workflow_export.json`.
- Hebergement des visuels : `cloudinary-upload.js` envoie les PNG generes vers
  Cloudinary et retourne une `secure_url` a stocker dans `content_calendar`.
  Voir `04_usine_a_contenu/CLOUDINARY.md` (configuration via `.env` local, jamais
  de secret dans le workflow).

### 06_tunnel_de_vente — "Tunnel de vente - Qualification auto"
- Workflow n8n : http://localhost:5678/workflow/HTliM3G3SaOXQFLi
- A chaque message WhatsApp recu : qualifie le lead via Claude (activite, budget,
  probleme, categorie chaud/tiede/froid), enregistre dans la Data Table `leads`,
  repond automatiquement avec un message court, et alerte par email si le lead est
  chaud. La conversation de vente reelle reste geree par l'utilisateur.
- Fichiers : `system_prompt.md`, `workflow_export.json`.

## Avant d'activer les workflows
Voir `credentials_checklist.md` — rien n'est actif tant que les cles Anthropic,
Gmail OAuth2 et WhatsApp Business Cloud ne sont pas branchees dans n8n. Cloudinary
est configure dans `04_usine_a_contenu/.env` (ignore par git) ; un upload reel
a ete verifie, mais le branchement du noeud dans le workflow n8n reste manuel.

## Pourquoi pas tout automatiser d'un coup
Les mini-projets 4 et 6 ont ete choisis en priorite (les plus repetitifs, la plus
forte valeur immediate). Les autres mini-projets restent manuels pour l'instant —
ce fichier sera mis a jour au fur et a mesure qu'ils seront automatises.
