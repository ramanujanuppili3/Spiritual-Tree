import type { TreeNode } from '../types/tree.ts';

export interface LevelItem {
  node: TreeNode;
  depth: number;
  slotIndex: number;
}

export function countNodes(node: TreeNode | null): number {
  if (!node) return 0;
  return 1 + countNodes(node.left) + countNodes(node.right);
}

export function isLeafNode(node: TreeNode, depth: number): boolean {
  return Boolean(node.isLeafLocked) || (!node.left && !node.right && depth >= 2);
}

export function buildLevels(root: TreeNode): LevelItem[][] {
  const levels: LevelItem[][] = [];

  function traverse(node: TreeNode | null, depth: number, slotIndex: number): void {
    if (!node) return;
    if (!levels[depth]) {
      levels[depth] = [];
    }
    levels[depth].push({ node, depth, slotIndex });
    traverse(node.left, depth + 1, slotIndex * 2);
    traverse(node.right, depth + 1, slotIndex * 2 + 1);
  }

  traverse(root, 0, 0);
  return levels;
}

export function collectSubtreeIds(node: TreeNode | null, out = new Set<string>()): Set<string> {
  if (!node) return out;
  out.add(node.id);
  collectSubtreeIds(node.left, out);
  collectSubtreeIds(node.right, out);
  return out;
}
