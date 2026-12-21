# Intégration Cloudinary — Usine à contenu

Les visuels générés par Gemini restent enregistrés localement dans `images/`.
Cloudinary sert à les héberger et à obtenir une URL publique (`secure_url`) que
l'on peut stocker dans la Data Table `content_calendar` puis utiliser pour la
publication. Le fichier local reste la source de vérité ; l'upload est un enrichissement.

## Configuration

1. Copier `.env.example` vers `.env` dans ce dossier. Le `.env` est ignoré par git.
2. Vérifier la configuration sans rien envoyer :

```powershell
node cloudinary-upload.js --self-test
node cloudinary-upload.js --dry-run
```

Le `cloud_name` configuré est `jfs3bglh`. La clé API et le secret ne sont jamais
écrits dans les fichiers du workflow ni affichés par le script. Le secret donne
un accès total au compte Cloudinary : s'il a été partagé dans un chat ou un
document, le régénérer dans le dashboard Cloudinary puis mettre à jour `.env`.

## Utilisation

Uploader toutes les images du dossier `images/` :

```powershell
node cloudinary-upload.js --manifest cloudinary_manifest.json
```

Uploader une seule image avec un dossier Cloudinary explicite :

```powershell
node cloudinary-upload.js images/2026-12-16_education-0.png --folder usine-a-contenu
```

Chaque ligne affichée est un JSON avec `url`, `public_id`, `width`, `height` et
`bytes`. Avec `--manifest`, les résultats sont aussi accumulés dans
`cloudinary_manifest.json` (ignoré par git) pour alimenter la Data Table.

Le `public_id` est dérivé du nom de fichier (ex.
`2026-12-16_education-0` → `2026-12-16-education-0`) et l'upload est signé en
SHA-1 de `folder=...&public_id=...&timestamp=...` suivi du secret, comme l'exige
l'API Cloudinary (ce n'est pas un HMAC).

## Branchement dans n8n

Le script fonctionne de façon autonome. Pour uploader directement dans le
workflow, la machine qui exécute n8n doit pouvoir résoudre `api.cloudinary.com`
(ce point est vérifié : un upload réel a réussi depuis cette machine).

1. Déclarer la même variable `CLOUDINARY_URL` dans l'environnement de n8n, puis
   redémarrer n8n.
2. Dans le workflow `Usine a contenu - Multi-client`, insérer un nœud **Code**
   entre `Generer image (Gemini)` et `Enregistrer dans content_calendar`.
   Remplacer `Enregistrer image sur disque` par ce nœud, ou le garder en parallèle
   comme sauvegarde locale.
3. Ajouter une colonne `image_url` (texte) à la Data Table `content_calendar` et
   la remplir avec `{{ $json.image_url }}`. Conserver `image_path` pour la traçabilité.

Code du nœud :

```js
const crypto = require('node:crypto');
const url = new URL($env.CLOUDINARY_URL);
const apiKey = decodeURIComponent(url.username);
const apiSecret = decodeURIComponent(url.password);
const cloudName = url.hostname;
const item = $input.first();
const publicId = String(item.json.visuel || item.json.image_path || Date.now())
  .split(/[\\/]/).pop().replace(/\.[^.]+$/, '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const folder = 'usine-a-contenu';
const timestamp = Math.floor(Date.now() / 1000);
const toSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}`;
const signature = crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');
const binary = await this.helpers.getBinaryDataBuffer(0, 'data');
const form = new FormData();
form.append('file', new Blob([binary], { type: 'image/png' }), `${publicId}.png`);
form.append('api_key', apiKey);
form.append('timestamp', String(timestamp));
form.append('folder', folder);
form.append('public_id', publicId);
form.append('signature', signature);
const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: form });
const data = await response.json();
if (!response.ok || data.error) throw new Error(data.error?.message || `Cloudinary ${response.status}`);
return [{ json: { ...item.json, image_url: data.secure_url, cloudinary_public_id: data.public_id } }];
```

Le nom du champ binaire (`data`) et le champ `visuel` peuvent différer selon la
configuration réelle du workflow : les vérifier dans l'exécution n8n avant de
publier le workflow.

## Vérification faite

- `--self-test` valide le calcul de la signature SHA-1.
- Un upload réel a réussi avec `Test_Beaute_Maroc_2026-12-16_probleme-0.png` :
  URL `https://res.cloudinary.com/jfs3bglh/image/upload/v1797854129/usine-a-contenu/test-beaute-maroc-2026-12-16-probleme-0.jpg`,
  `public_id` `usine-a-contenu/test-beaute-maroc-2026-12-16-probleme-0`.
- Le workflow n8n live n'a pas été modifié : l'API n8n répond 401 sans clé et la
  sauvegarde JSON locale est condensée. Le branchement du nœud Code reste manuel.

## Limites connues

- Le script n'écrase pas les lignes existantes de `content_calendar` : c'est le
  workflow n8n qui décide quoi faire des URLs retournées.
- Le secret Cloudinary a été partagé dans un chat : le régénérer dans le console
  Cloudinary avant une mise en production, puis mettre à jour le `.env`.
