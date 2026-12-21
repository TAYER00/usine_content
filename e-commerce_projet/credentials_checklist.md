# Checklist credentials — a completer dans n8n avant d'activer les workflows

Les deux workflows sont construits et valides mais **restent inactifs** tant que ces
credentials ne sont pas ajoutees dans n8n (Settings > Credentials) puis assignees aux
noeuds correspondants.

## 1. Google Gemini API key (gratuit)
- Utilise par : les deux workflows (noeud "Google Gemini Chat Model").
- A obtenir sur https://aistudio.google.com/apikey (compte Google, tier gratuit avec
  limites de debit — pas de carte bancaire requise).
- A brancher sur : noeud "Google Gemini Chat Model" dans chaque workflow
  (type de credential n8n : Google Gemini(PaLM) Api).
- Remplace l'Anthropic API key initialement prevue (changement demande par
  l'utilisateur pour eviter les couts d'API).

## 2. Gmail OAuth2
- Utilise par :
  - `Usine a contenu - Batch hebdo` -> noeud "Notifier batch pret"
  - `Tunnel de vente - Qualification auto` -> noeud "Alerter lead chaud"
- A connecter depuis n8n (Settings > Credentials > Gmail, flux OAuth standard).
- Une fois connecte, remplir le champ "Ton adresse email de notification" (placeholder)
  dans ces deux noeuds avec l'adresse qui doit recevoir les alertes.

## 3. Cloudinary (hebergement des visuels)
- Utilise par : `cloudinary-upload.js` dans `04_usine_a_contenu/` et, apres
  branchement manuel, le noeud Code d'upload du workflow "Usine a contenu".
- Configuration : copier `04_usine_a_contenu/.env.example` vers `.env` puis
  renseigner `CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>`.
  Le fichier `.env` est ignore par git et ne doit jamais etre partage.
- Verification sans reseau : `node cloudinary-upload.js --self-test` puis
  `--dry-run` depuis `04_usine_a_contenu/`.
- Pour n8n : declarer la meme variable d'environnement cote serveur n8n et
  redemarrer ; le workflow ne lit aucune cle en dur. Voir `CLOUDINARY.md`.
- Verifie : `--self-test` OK et un upload reel a reussi depuis cette machine.
  Le noeud n8n reste a brancher manuellement dans le workflow (API n8n en 401).

## 4. WhatsApp Business Cloud (Meta)
- Le setup le plus long : necessite un compte Meta Business + une app WhatsApp Business
  Cloud verifiee, et un numero de telephone professionnel rattache.
- Deux credentials distinctes dans n8n :
  - `whatsAppTriggerApi` (Client ID / Client Secret) -> noeud "Message WhatsApp recu"
  - `whatsAppApi` (token d'acces) -> noeuds "Repondre sur WhatsApp (chaud)" et
    "Repondre sur WhatsApp (tiede/froid)"
- Une fois la credential `whatsAppApi` creee, remplir le champ "ID du numero WhatsApp
  Business (Meta)" (placeholder `phoneNumberId`) dans ces deux noeuds.
- Documentation n8n : https://docs.n8n.io/integrations/builtin/credentials/whatsapp/

## Apres avoir branche les credentials
1. Ouvrir chaque workflow dans n8n, remplacer les valeurs `<__PLACEHOLDER_VALUE__...>`
   restantes (email de notification, ID du numero WhatsApp).
2. Executer manuellement une fois chaque workflow pour verifier que les Data Tables
   `content_calendar` et `leads` se remplissent correctement.
3. Publier (activer) le workflow seulement apres ce test manuel reussi.

## Ce qui ne necessite AUCUNE credential (deja fonctionnel)
- Les Data Tables `content_calendar` et `leads` (stockage interne n8n, deja crees).
- Toute la logique de generation/qualification/routage (une fois la cle Gemini
  branchee, c'est la seule dependance bloquante pour tester le coeur du workflow).
