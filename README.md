# godot-mcp-cloud

Piloter l'éditeur Godot 4.8 (tablette Android) depuis Claude ou ChatGPT, via Vercel.
Adaptation cloud de [godot-mcp-bridge](https://github.com/rezaahmadn/godot-mcp-bridge) de Reza Ahmad (licence MIT, voir LICENSE).

    Claude / ChatGPT --OAuth + MCP--> Vercel /mcp <--Redis--> /bridge <--HTTPS sortant-- plugin Godot

## 1. GitHub
Créez un dépôt et envoyez-y le contenu de ce dossier (sans node_modules).

## 2. Vercel
1. Add New > Project, importez le dépôt (préréglage « Other », aucune commande de build).
2. Storage / Marketplace : ajoutez **Upstash Redis** et reliez-le au projet
   (crée `KV_REST_API_URL` / `KV_REST_API_TOKEN` ou `UPSTASH_REDIS_REST_*`).
3. Settings > Environment Variables :

| Variable | Valeur |
|---|---|
| `PUBLIC_URL` | `https://votre-projet.vercel.app` (domaine de production, sans / final) |
| `ADMIN_PASSWORD` | mot de passe long (12 caractères minimum), unique |
| `BRIDGE_TOKEN` | secret aléatoire, 32 caractères minimum |
| `SIGNING_SECRET` | autre secret aléatoire, 32 caractères minimum |
| `GODOT_TOOL_CATEGORIES` | facultatif, ex. `project,scene,node,script,editor` |
| `TOKEN_VERSION` | facultatif ; changez-le pour révoquer tous les accès OAuth |

4. Redéployez. `https://votre-projet.vercel.app/` doit afficher l'adresse MCP.
5. Si « Deployment Protection » bloque le domaine, désactivez-la pour la production.

## 3. Tablette
1. Installez l'éditeur Godot 4.8. Sauvegardez votre projet (ou versionnez-le).
2. Décompressez `godot-mcp-cloud-plugin.zip` à la racine du projet (on obtient `addons/godot_mcp_bridge/`).
3. Projet > Paramètres du projet > Extensions : activez « Godot MCP Cloud ».
4. Panneau du bas « MCP Cloud » : URL Vercel, `BRIDGE_TOKEN`, niveau, puis Connecter.

## 4. Clients (ajout depuis un navigateur web)
URL MCP : `https://votre-projet.vercel.app/mcp` — authentification OAuth.
- **Claude** : claude.ai > Customize > Connectors > Add custom connector. Il apparaît ensuite dans l'application Android.
- **ChatGPT** : chatgpt.com/plugins > ajouter un serveur MCP personnalisé. La disponibilité dépend de l'offre ;
  les pages d'OpenAI se contredisent sur les offres individuelles et sur l'usage mobile.

## Niveaux (réglés sur la tablette)
- **Lecture seule** (défaut) : outils get_/list_/find_/search_/analyze_…
- **Édition** : scènes, nœuds, scripts, lancement du jeu.
- **Complet** : ajoute execute_*_script, autoloads, paramètres du projet, rechargements, scripts @tool.

**Important :** le niveau Édition permet d'écrire un script puis de lancer le jeu, donc d'exécuter du code.
Les filtres de chemins limitent les erreurs, ce n'est pas un bac à sable. N'autorisez que des clients de confiance.

## Limites
- Godot doit rester actif : Android peut le suspendre en arrière-plan (essayez l'écran partagé ; non testé).
- Non portables : `list_android_devices`, `deploy_to_android`, `export_project` (refusés avec un message).
- Résultat d'une commande : 3 Mo maximum. Durée maximale : 280 s.
- Après inactivité, la première commande peut attendre jusqu'à 8 s.
- L'interrogation périodique consomme le quota Redis et Vercel : déconnectez quand vous ne travaillez pas.
- Une commande expirée en cours d'exécution peut quand même s'achever : vérifiez avant de relancer.

## Tests
    npm ci
    GODOT=/chemin/Godot_v4.8-stable_linux.x86_64 xvfb-run -a npm test
Vérifié : OAuth, MCP (protocoles 2025 et 2026-07-28), liste des 174 outils, et un échantillon d'outils
avec un éditeur Godot 4.8 **Linux**. Non vérifié : Android, déploiement Vercel réel, Upstash, Claude, ChatGPT,
et la majorité des 174 outils un par un.
