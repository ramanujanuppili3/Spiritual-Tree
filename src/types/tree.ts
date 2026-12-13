export type TreeId = 'virtues' | 'knowledge';

export interface TreeNode {
  id: string;
  title: string;
  content: string;
  isLeafLocked: boolean;
  left: TreeNode | null;
  right: TreeNode | null;
}

export interface TreeRecord {
  id: TreeId;
  name: string;
  icon: string;
  subtitle: string;
  root: TreeNode;
}

export type TreeCollection = Record<TreeId, TreeRecord>;

export interface JwtClaims {
  sub: string;
  role: string;
  iat: number;
  exp: number;
}
