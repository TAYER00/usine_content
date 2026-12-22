# Rapport de test complet — Usine à contenu COD

**Date :** 22 décembre 2026, de 10:50 à 11:05 (heure du Maroc)
**Environnement :** n8n local (http://localhost:5678), sur le PC de l'utilisateur
**Client de test (fictif) :** « Test Serum Eclat Maroc »
**Captures :** `documentation/screenshots/` (20 fichiers, numérotés dans l'ordre chronologique)

> Aucune commande réelle n'a été passée, et aucun contenu n'a été validé ni publié.
> Les identifiants Instagram du client test sont volontairement factices : aucune publication n'est possible pour lui.

---

## 1. Données du test

| Champ | Valeur saisie |
|---|---|
| Nom du client | Test Serum Eclat Maroc |
| Niche | Cosmétique et soins de la peau |
| Produit | Sérum visage hydratant et éclat |
| Douleur | Peau terne et sécheresse (avec la cible : femmes de 20 à 40 ans, et la vente en COD) |
| Marché et langue | Maroc, femmes 20-40 ans, français et darija marocaine |
| Prix min / max | 149 / 149 MAD |
| ID Instagram / jeton | `TEST-AUCUN-COMPTE` / valeur factice non valide |

Le formulaire n'a pas de champ dédié à la cible ni au mode de vente. Je les ai donc ajoutés dans les champs « Douleur » et « Marché ».

## 2. Ordre d'exécution des workflows

1. **Onboarding client - Usine a contenu** (`1vxIak6Q4QMB3uBR`) : formulaire, puis table `clients`.
2. **Usine a contenu - Multi-client** (`2dnTPfNzYOLYOZ0s`) : formulaire de batch → profil client → Gemini (texte) → une image Gemini par contenu → disque → Cloudinary → table `content_calendar` (statut `a_valider`).
3. **Validation** dans le dashboard « File de validation » (artifact Claude), puis **Appliquer decision validation** (`bq4VBFVghdXk3Wuz`, inactif).
4. **Publication Instagram - Auto** (`7YG5GDHHGbTDdT71`, **actif**) : publie les contenus validés.

Workflows annexes : Gestion erreurs (actif), Pack Lancement COD, Tunnel de vente WhatsApp, Publier sur Instagram - Contenu valide, Publication Instagram - Test.

## 3. Résultats par workflow

| Workflow | Testé | Résultat |
|---|---|---|
| Onboarding client | Oui (exécution n° 48) | ✅ Réussi en 43 ms ; ligne id 3 créée dans `clients` |
| Usine à contenu, 1er essai | Oui | ❌ Textes hors sujet et échec Cloudinary (voir § 4) |
| Usine à contenu, 2e essai après correction | Oui (exécution n° 51) | ✅ 3 contenus, 3 images, 3 URL Cloudinary, lignes 56 à 58 en `a_valider` |
| Validation (dashboard) | Partiellement | ⚠️ Contenus ajoutés au dashboard manuellement ; aucune décision prise |
| Appliquer décision / Publication Instagram | Non | Volontairement non testé : cela aurait demandé de valider un contenu et de publier |
| Tunnel de vente, Pack Lancement, Gestion erreurs | Non | Hors du parcours demandé |

### Contenus générés au 2e essai (extraits)

| Pilier | Hook (angle) | Accroche A | Accroche B |
|---|---|---|---|
| probleme | Identification à une frustration quotidienne | « T'as beau mettre la meilleure crème du monde, ton teint reste gris et ta peau tire dès midi. » | « C'est frustrant de voir son maquillage marquer toutes les zones de sécheresse alors qu'on vient de s'hydrater. » |
| solution | Contraste entre la simplicité du produit et les routines complexes | « Oublie les routines à 10 étapes, ce petit flacon à 149 DH fait tout le travail pour ton éclat. » | « Pas besoin de dépenser une fortune pour retrouver une peau rebondie et lumineuse dès le réveil. » |
| objection | Objection directe sur le risque d'achat en ligne | « Tu as peur de commander un énième produit qui va finir au fond du placard sans résultats ? » | « Marre d'acheter des produits miracles sur internet qui ne tiennent jamais leurs promesses ? » |

Résultats :
- **Les 4 piliers** sont respectés dans la limite de 3 contenus : problème, solution et objection sont présents, le pilier « preuve » manque. Il faut 4 contenus ou plus pour les couvrir tous.
- **Les hooks A/B** sont présents pour chaque contenu, avec le même angle et une formulation différente.
- **Le prix de 149 MAD et le COD** sont repris correctement.
- **La darija**, pourtant demandée, est absente : les textes sont entièrement en français.

## 4. Erreurs trouvées et corrections appliquées

Toutes les corrections portent sur le workflow `Usine a contenu - Multi-client`, enregistré à 10:58. La version précédente reste disponible dans l'historique des versions de n8n.

| # | Erreur | Cause | Correction |
|---|---|---|---|
| 1 | Textes générés sur un « coussin pour le dos » au lieu du sérum | Le System Message du nœud « Generateur de contenu client » contenait 7 fois le texte figé `[Execute previous nodes for preview]` au lieu des variables. C'est probablement un copier-coller de l'aperçu n8n lors de la modification du matin. | Remplacement par `{{ $('Chercher client').item.json.produit }}`, `niche`, `marche_langue`, `prix_min`, `prix_max`, `douleur_principale` et le nombre de contenus |
| 2 | « Angle psychologique du hook : undefined » dans le prompt image | Le schéma du Structured Output Parser n'avait pas de champ `hook`, et son exemple utilisait le pilier `education` | Ajout de `hook` au schéma, exemple passé au pilier `probleme` |
| 3 | Échec « Uploader sur Cloudinary » : *Resource not found* | Opération « Upload URL » avec l'adresse de la console Cloudinary au lieu de l'image | Opération « Upload File » sur le binaire `data`, dossier `usine-a-contenu` |

Incidents pendant le test, dont je suis responsable :
- **Session n8n fermée.** Ma lecture d'un workflow par l'API interne a été refusée (« browserId check failed »), ce qui a fermé la session n8n. L'utilisateur s'est reconnecté. Je suis ensuite passé uniquement par l'interface.
- **Exécution relancée par erreur.** En testant le seul nœud Cloudinary, n8n a relancé les nœuds précédents. J'ai arrêté l'exécution avant l'étape image, donc sans nouvelle image facturée.
- **Coût.** Deux batchs de 3 images Gemini ont été générés au total, soit un coût estimé à moins de 0,30 $, avec l'accord de l'utilisateur pour chaque lancement.

## 5. Limites et points de vigilance

1. **Le dashboard de validation n'est pas synchronisé avec n8n.** Les nouvelles lignes de `content_calendar` n'y arrivent pas d'elles-mêmes : la dernière mise à jour datait du 21/12. Pour le test, j'ai ajouté à la main les 3 contenus et leurs images (`c56` à `c58`, statut « À valider »).
2. **Sécurité :**
   - le jeton Instagram de chaque client est stocké en clair dans la table `clients` ;
   - le fichier `04_usine_a_contenu/.env.example` contient un jeton Meta réel en clair. Il faut **régénérer ce jeton** et le retirer du fichier.
3. **Format des images :**
   - Gemini produit du 768×1376 (9:16) en JPEG, mais les fichiers sont nommés `.png` ;
   - à ma connaissance, Instagram n'accepte pas le 9:16 pour un post du fil (4:5 au maximum). Je ne l'ai pas vérifié en publiant.
4. **Qualité des visuels :**
   - texte tronqué dans l'image (« ta peau dès midi », « fait travail ») ;
   - nom de marque inventé et différent à chaque image (NURA, Sérum Éclat, LUMINA) ;
   - visage partiel visible alors que le prompt l'interdit.
5. **Promesses non vérifiées dans les textes :** « Rejoins les femmes qui ont enfin trouvé la solution » ou « peaux marocaines […] face au calcaire ». Elles sont à relire avant de valider.
6. **Données de test laissées en place :**
   - le client `Test Serum Eclat Maroc` (table `clients`, id 3) ;
   - les lignes 56 à 58 de `content_calendar` ;
   - les 3 images dans `images/` et sur Cloudinary ;
   - les éléments `c56` à `c58` du dashboard.

   Rien n'a été supprimé. Ces données peuvent rester comme exemple, ou être supprimées sur demande.
7. **Capture du dashboard absente du guide :** le navigateur intégré n'est pas connecté à claude.ai.

## 6. Recommandations, par priorité

1. Régénérer le jeton Meta exposé, puis stocker les jetons clients dans les credentials n8n plutôt que dans une table.
2. Demander à Gemini du 4:5, et enregistrer les images en `.jpg`.
3. Ajouter un champ « Nom de marque » à l'onboarding et l'injecter dans les prompts, pour garder la même marque sur tous les visuels.
4. Ajouter dans n8n une synchronisation `content_calendar` → dashboard, puis tester validation et publication sur le compte Instagram de l'agence, avec un seul post.
5. Renforcer la consigne de langue (darija) dans le prompt système.
