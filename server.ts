import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import type { JwtClaims, TreeCollection, TreeId, TreeNode, TreeRecord } from './src/types/tree.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
  ? process.env.JWT_SECRET.trim()
  : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'trees.json');

const INITIAL_TREES: TreeCollection = {
  virtues: {
    id: 'virtues',
    name: 'Tree of Virtues',
    icon: 'account_tree',
    subtitle:
      'Balanced binary hierarchy exploring contemplative virtues. Internal nodes support left/right edits; leaf nodes are content-editable only.',
    root: {
      id: 'N-01',
      title: 'Mindful Awareness',
      content: 'Root principle of present attention.',
      isLeafLocked: false,
      left: {
        id: 'N-02',
        title: 'Compassion',
        content: 'Active empathy toward all beings.',
        isLeafLocked: false,
        left: {
          id: 'N-04',
          title: 'Kind Speech',
          content: 'Words rooted in clarity and care.',
          isLeafLocked: true,
          left: null,
          right: null,
        },
        right: {
          id: 'N-05',
          title: 'Generosity',
          content: 'Giving freely without attachment.',
          isLeafLocked: true,
          left: null,
          right: null,
        },
      },
      right: {
        id: 'N-03',
        title: 'Equanimity',
        content: 'Steady balance through change.',
        isLeafLocked: false,
        left: {
          id: 'N-06',
          title: 'Patience',
          content: 'Calm endurance in difficulty.',
          isLeafLocked: true,
          left: null,
          right: null,
        },
        right: {
          id: 'N-07',
          title: 'Inner Clarity',
          content: 'Seeing reality free of distortion.',
          isLeafLocked: true,
          left: null,
          right: null,
        },
      },
    },
  },
  knowledge: {
    id: 'knowledge',
    name: 'Tree of Knowledge',
    icon: 'park',
    subtitle: 'Structured inquiry B-Tree mapping foundational principles to lived contemplation.',
    root: {
      id: 'K-01',
      title: 'First Principles',
      content: 'Core axioms of reasoned inquiry.',
      isLeafLocked: false,
      left: {
        id: 'K-02',
        title: 'Empirical Study',
        content: 'Testing ideas against observation.',
        isLeafLocked: false,
        left: {
          id: 'K-04',
          title: 'Observation',
          content: 'Direct, unprejudiced measurement.',
          isLeafLocked: true,
          left: null,
          right: null,
        },
        right: {
          id: 'K-05',
          title: 'Hypothesis',
          content: 'Falsifiable mental models.',
          isLeafLocked: true,
          left: null,
          right: null,
        },
      },
      right: {
        id: 'K-03',
        title: 'Contemplation',
        content: 'Reflective synthesis of meaning.',
        isLeafLocked: true,
        left: null,
        right: null,
      },
    },
  },
};

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function loadTreesFromDisk(): TreeCollection {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<TreeCollection>;
      if (parsed.virtues?.root && parsed.knowledge?.root) {
        return {
          virtues: parsed.virtues,
          knowledge: parsed.knowledge,
        };
      }
    }
  } catch {
    // Fall back to default sample trees if data file is unavailable or corrupt.
  }
  return cloneValue(INITIAL_TREES);
}

let treesStore: TreeCollection = loadTreesFromDisk();

function persistTreesToDisk(trees: TreeCollection): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(trees, null, 2), 'utf8');
  } catch {
    // Ignore filesystem errors in read-only environments; in-memory state stays intact.
  }
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLength), 'base64').toString('utf8');
}

function signJwt(claims: JwtClaims): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify(claims));
  const data = `${header}.${payload}`;
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(data).digest()
  );
  return `${data}.${signature}`;
}

function verifyJwt(token: string): JwtClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return null;

  const data = `${header}.${payload}`;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(data).digest()
  );

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(base64UrlDecode(payload)) as Partial<JwtClaims>;
    const now = Math.floor(Date.now() / 1000);
    if (
      typeof decoded.sub !== 'string' ||
      typeof decoded.role !== 'string' ||
      typeof decoded.iat !== 'number' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= now
    ) {
      return null;
    }
    return {
      sub: decoded.sub,
      role: decoded.role,
      iat: decoded.iat,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

interface AuthenticatedRequest extends Request {
  authClaims?: JwtClaims;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Bearer JWT required for tree mutations.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const claims = verifyJwt(token);
  if (!claims) {
    res.status(401).json({ error: 'Invalid or expired JWT token.' });
    return;
  }
  req.authClaims = claims;
  next();
}

function isValidTreeId(value: string): value is TreeId {
  return value === 'virtues' || value === 'knowledge';
}

function findNodeWithContext(
  node: TreeNode | null,
  targetId: string,
  depth = 0,
  parent: TreeNode | null = null,
  side: 'left' | 'right' | null = null
): { node: TreeNode; depth: number; parent: TreeNode | null; side: 'left' | 'right' | null } | null {
  if (!node) return null;
  if (node.id === targetId) {
    return { node, depth, parent, side };
  }
  return (
    findNodeWithContext(node.left, targetId, depth + 1, node, 'left') ||
    findNodeWithContext(node.right, targetId, depth + 1, node, 'right')
  );
}

function collectNodeIds(node: TreeNode | null, out = new Set<string>()): Set<string> {
  if (!node) return out;
  out.add(node.id);
  collectNodeIds(node.left, out);
  collectNodeIds(node.right, out);
  return out;
}

function generateNextNodeId(tree: TreeRecord, treeId: TreeId): string {
  const prefix = treeId === 'virtues' ? 'N-' : 'K-';
  const existing = collectNodeIds(tree.root);
  let maxNum = 0;
  existing.forEach((id) => {
    if (id.startsWith(prefix)) {
      const parsed = Number.parseInt(id.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  });
  let candidateNum = maxNum + 1;
  let candidateId = `${prefix}${String(candidateNum).padStart(2, '0')}`;
  while (existing.has(candidateId)) {
    candidateNum += 1;
    candidateId = `${prefix}${String(candidateNum).padStart(2, '0')}`;
  }
  return candidateId;
}

function isLeafNode(node: TreeNode, depth: number): boolean {
  return Boolean(node.isLeafLocked) || (!node.left && !node.right && depth >= 2);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'spiritual-tree-api' });
  });

  app.post('/auth/jwt/token', (req, res) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!rawEmail || rawEmail.length > 120 || !emailPattern.test(rawEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const now = Math.floor(Date.now() / 1000);
    const claims: JwtClaims = {
      sub: rawEmail.toLowerCase(),
      role: 'tree_editor',
      iat: now,
      exp: now + 7200,
    };
    const token = signJwt(claims);
    res.status(200).json({ token, claims });
  });

  app.get('/api/trees', (_req, res) => {
    res.status(200).json({ trees: treesStore });
  });

  app.get('/api/trees/:treeId', (req: AuthenticatedRequest, res: Response) => {
    const { treeId } = req.params;
    if (!isValidTreeId(treeId)) {
      res.status(404).json({ error: 'Tree not found.' });
      return;
    }

    if (req.query.reset === 'true') {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const claims = token ? verifyJwt(token) : null;
      if (!claims) {
        res.status(401).json({ error: 'Bearer JWT required to reset sample tree.' });
        return;
      }
      treesStore[treeId] = cloneValue(INITIAL_TREES[treeId]);
      persistTreesToDisk(treesStore);
    }

    res.status(200).json({ tree: treesStore[treeId] });
  });

  app.post('/api/trees/:treeId/reset', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { treeId } = req.params;
    if (!isValidTreeId(treeId)) {
      res.status(404).json({ error: 'Tree not found.' });
      return;
    }
    treesStore[treeId] = cloneValue(INITIAL_TREES[treeId]);
    persistTreesToDisk(treesStore);
    res.status(200).json({ tree: treesStore[treeId] });
  });

  app.post('/api/trees/:treeId/nodes', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { treeId } = req.params;
    if (!isValidTreeId(treeId)) {
      res.status(404).json({ error: 'Tree not found.' });
      return;
    }

    const parentId = typeof req.body?.parentId === 'string' ? req.body.parentId.trim() : '';
    const rawSide = req.body?.side;
    if (!parentId || (rawSide !== 'left' && rawSide !== 'right')) {
      res.status(400).json({ error: 'Valid parentId and side ("left" or "right") are required.' });
      return;
    }
    const side: 'left' | 'right' = rawSide;

    const tree = treesStore[treeId];
    const parentCtx = findNodeWithContext(tree.root, parentId);
    if (!parentCtx) {
      res.status(404).json({ error: 'Parent node not found.' });
      return;
    }

    if (isLeafNode(parentCtx.node, parentCtx.depth)) {
      res.status(400).json({ error: 'Leaf nodes cannot have child nodes.' });
      return;
    }

    if (parentCtx.node[side] !== null) {
      res.status(409).json({ error: `Parent node already has a ${side} child.` });
      return;
    }

    const newDepth = parentCtx.depth + 1;
    const newId = generateNextNodeId(tree, treeId);
    const titleInput = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const contentInput = typeof req.body?.content === 'string' ? req.body.content.trim() : '';

    const newNode: TreeNode = {
      id: newId,
      title: titleInput.slice(0, 80) || (side === 'left' ? 'New Left Insight' : 'New Right Insight'),
      content: contentInput.slice(0, 240) || 'Click edit to customize this node.',
      isLeafLocked: newDepth >= 2,
      left: null,
      right: null,
    };

    parentCtx.node[side] = newNode;
    persistTreesToDisk(treesStore);

    res.status(200).json({
      tree,
      node: newNode,
      endpoint: `/api/trees/${treeId}/nodes/${newId}`,
    });
  });

  app.patch('/api/nodes/:nodeId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { nodeId } = req.params;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    const requestedTreeId = typeof req.body?.treeId === 'string' ? req.body.treeId : '';

    if (!title || title.length > 80 || !content || content.length > 240) {
      res.status(400).json({ error: 'Title (1-80 chars) and content (1-240 chars) are required.' });
      return;
    }

    const searchOrder: TreeId[] = isValidTreeId(requestedTreeId)
      ? [requestedTreeId]
      : ['virtues', 'knowledge'];

    for (const tid of searchOrder) {
      const ctx = findNodeWithContext(treesStore[tid].root, nodeId);
      if (ctx) {
        ctx.node.title = title;
        ctx.node.content = content;
        persistTreesToDisk(treesStore);
        res.status(200).json({
          treeId: tid,
          tree: treesStore[tid],
          node: ctx.node,
        });
        return;
      }
    }

    res.status(404).json({ error: 'Node not found.' });
  });

  app.delete('/api/nodes/:nodeId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { nodeId } = req.params;
    const requestedTreeId = typeof req.query.treeId === 'string' ? req.query.treeId : '';
    const searchOrder: TreeId[] = isValidTreeId(requestedTreeId)
      ? [requestedTreeId]
      : ['virtues', 'knowledge'];

    for (const tid of searchOrder) {
      const ctx = findNodeWithContext(treesStore[tid].root, nodeId);
      if (ctx) {
        if (!ctx.parent || !ctx.side) {
          res.status(400).json({ error: 'Root node cannot be deleted.' });
          return;
        }
        ctx.parent[ctx.side] = null;
        persistTreesToDisk(treesStore);
        res.status(200).json({
          treeId: tid,
          tree: treesStore[tid],
          deletedId: nodeId,
        });
        return;
      }
    }

    res.status(404).json({ error: 'Node not found.' });
  });

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Spiritual Tree server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
