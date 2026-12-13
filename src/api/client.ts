import type { JwtClaims, TreeCollection, TreeId, TreeNode, TreeRecord } from '../types/tree.ts';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export async function issueJwtToken(email: string): Promise<{ token: string; claims: JwtClaims }> {
  const res = await fetch('/auth/jwt/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return parseJsonResponse<{ token: string; claims: JwtClaims }>(res);
}

export async function fetchAllTrees(): Promise<{ trees: TreeCollection }> {
  const res = await fetch('/api/trees');
  return parseJsonResponse<{ trees: TreeCollection }>(res);
}

export async function fetchTree(treeId: TreeId): Promise<{ tree: TreeRecord }> {
  const res = await fetch(`/api/trees/${encodeURIComponent(treeId)}`);
  return parseJsonResponse<{ tree: TreeRecord }>(res);
}

export async function resetSampleTree(treeId: TreeId, token: string): Promise<{ tree: TreeRecord }> {
  const res = await fetch(`/api/trees/${encodeURIComponent(treeId)}?reset=true`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return parseJsonResponse<{ tree: TreeRecord }>(res);
}

export async function addChildNode(
  treeId: TreeId,
  parentId: string,
  side: 'left' | 'right',
  token: string
): Promise<{ tree: TreeRecord; node: TreeNode; endpoint: string }> {
  const res = await fetch(`/api/trees/${encodeURIComponent(treeId)}/nodes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ parentId, side }),
  });
  return parseJsonResponse<{ tree: TreeRecord; node: TreeNode; endpoint: string }>(res);
}

export async function updateTreeNode(
  nodeId: string,
  treeId: TreeId,
  title: string,
  content: string,
  token: string
): Promise<{ treeId: TreeId; tree: TreeRecord; node: TreeNode }> {
  const res = await fetch(`/api/nodes/${encodeURIComponent(nodeId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ treeId, title, content }),
  });
  return parseJsonResponse<{ treeId: TreeId; tree: TreeRecord; node: TreeNode }>(res);
}

export async function deleteTreeNode(
  nodeId: string,
  treeId: TreeId,
  token: string
): Promise<{ treeId: TreeId; tree: TreeRecord; deletedId: string }> {
  const res = await fetch(`/api/nodes/${encodeURIComponent(nodeId)}?treeId=${encodeURIComponent(treeId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return parseJsonResponse<{ treeId: TreeId; tree: TreeRecord; deletedId: string }>(res);
}
