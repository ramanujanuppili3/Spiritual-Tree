# The Spiritual Tree

The Spiritual Tree is an interactive B-tree workspace for organizing contemplative ideas and knowledge. It provides two editable sample trees, a visual hierarchy with left/right branches, and REST-backed persistence for creating, editing, removing, resetting, and switching nodes.

## UI and supported operations

![The Spiritual Tree interface showing the Tree of Virtues](docs/ui-screenshot.png)

- **Choose a tree:** Switch between **Tree of Virtues** and **Tree of Knowledge** using the tabs. Each tab shows the current number of nodes.
- **View the hierarchy:** The stage displays the root, internal nodes, and leaf nodes in connected levels.
- **Authenticate:** Open the user control in the top-right corner to issue a signed two-hour JWT through the Auth Microservice.
- **Edit a node:** Sign in, then use a node's edit icon to change its title and description. Save applies the update; Escape or the close icon cancels editing.
- **Add a branch:** On an internal node, use **Add Left** or **Add Right** to create a new child. Adding a node updates and persists the active tree.
- **Remove a branch:** On an internal node, use **Remove Left** or **Remove Right** to delete that child and its subtree.
- **Reset the active tree:** When authenticated, use **Reset Sample** to restore the active tree to its original sample data.
- **Monitor synchronization:** The header reports whether the Node.js REST backend is syncing, synced, or has encountered an error.
- **Receive API feedback:** API operations show short success or error toasts, including the endpoint and HTTP status.
- **Understand node types:** Root and internal nodes support branch operations; leaf nodes are content-editable and cannot have children.

## Backend APIs

All mutation endpoints require `Authorization: Bearer <JWT>`. JWT tokens are issued by the authentication endpoint.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Report API availability and the service name. |
| `POST` | `/auth/jwt/token` | Validate an email and issue a signed JWT containing `sub`, `role`, `iat`, and `exp` claims. |
| `GET` | `/api/trees` | Return both complete tree collections. |
| `GET` | `/api/trees/:treeId` | Return one tree; `virtues` and `knowledge` are valid IDs. Adding `?reset=true` resets the tree when a valid bearer token is supplied. |
| `POST` | `/api/trees/:treeId/reset` | Restore the requested tree to its original sample data. Requires authentication. |
| `POST` | `/api/trees/:treeId/nodes` | Add a left or right child to a parent node. Requires `parentId` and `side` in the JSON body. |
| `PATCH` | `/api/nodes/:nodeId` | Update a node's title and content. A `treeId` can be supplied to narrow the search. |
| `DELETE` | `/api/nodes/:nodeId` | Delete a non-root node and remove its subtree. Pass `treeId` as a query parameter to narrow the search. |

Tree data is stored in `data/trees.json` and is persisted by the Express server after mutations.

## Getting started

```bash
npm install --legacy-peer-deps
npm run dev
```

Open `http://localhost:3000`.

To configure a persistent JWT signing secret, copy `.env.example` to `.env` and set `JWT_SECRET` to at least 16 characters.

```bash
npm run build
npm start
```
