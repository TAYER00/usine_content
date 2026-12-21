# Usine a contenu - Multi-client

Le workflow "Usine a contenu" a ete generalise pour servir plusieurs clients
e-commerce COD (agence), pas seulement un seul business.

## Comment ca marche

1. **Onboarding (une fois par client)** — workflow "Onboarding client - Usine a
   contenu" (http://localhost:5678/workflow/1vxIak6Q4QMB3uBR). Formulaire a remplir :
   - Nom du client
   - Niche
   - Produit
   - Douleur principale du client
   - Marche et langue
   - Prix minimum / maximum (MAD)

   Cree une ligne dans la Data Table `clients`. Re-soumettre le formulaire avec le
   meme nom met a jour le profil au lieu de le dupliquer.

2. **Generation (a chaque batch)** — workflow "Usine a contenu - Multi-client"
   (http://localhost:5678/workflow/2dnTPfNzYOLYOZ0s). Formulaire a remplir :
   - Nom du client (doit correspondre exactement a un profil deja cree)
   - Nombre de contenus (defaut 10)

   Le workflow va chercher le profil du client, construit un prompt systeme
   dynamique (niche, produit, douleur, marche, prix) et genere le batch avec
   4 piliers de marketing direct-consommateur :
   - **probleme** : rendre la douleur du client vivante, sans parler du produit
   - **solution** : montrer comment le produit resout cette douleur precisement
   - **preuve** : resultats, avis, avant/apres
   - **objection** : lever un frein a l'achat (prix, doute, livraison) + CTA

   Chaque contenu est enregistre dans `content_calendar` avec une colonne
   `client`, et son image generee est nommee `<client>_<date>_<pilier>-<index>.png`
   dans `e-commerce_projet/04_usine_a_contenu/images/`. Le fichier local reste
   la source de verite ; voir `CLOUDINARY.md` pour obtenir une URL publique
   (`secure_url`) et l'enregistrer dans la colonne `image_url` de `content_calendar`.

## Donnees partagees entre clients

- Table `clients` : un profil par client (niche, produit, douleur, marche, prix).
- Table `content_calendar` : tous les contenus de tous les clients, distingues
  par la colonne `client`. Filtrer par client avant de publier.
- Cloudinary : un seul espace (`jfs3bglh`) pour tous les clients, organise par
  dossier `usine-a-contenu` et `public_id` derive du nom de fichier. Le secret
  Cloudinary est dans le `.env` local, jamais dans la Data Table.

## Ce qui reste specifique a UN client (pas encore generalise)

- Le tunnel de vente WhatsApp ("Tunnel de vente - Qualification auto") reste
  configure pour un seul business — a generaliser separement si besoin.
- La notification Gmail de fin de batch reste desactivee (credential manquante)
  et ne mentionne pas encore le nom du client dans son texte.

## Exemple teste

Client "Test Beaute Maroc" (niche: soin de la peau, produit: serum anti-acne,
199-349 MAD) — 3 contenus generes avec succes le 2026-12-16, texte + image,
en darija/francais, mentionnant le vrai prix et le vrai produit.
