import React from 'react';
import type { TreeCollection, TreeId } from '../types/tree.ts';
import { countNodes } from '../utils/treeHelpers.ts';

interface TreeTabsProps {
  trees: TreeCollection;
  activeTreeId: TreeId;
  isAuthenticated: boolean;
  isBusy: boolean;
  onSelectTree: (treeId: TreeId) => void;
  onResetTree: () => void;
}

const TREE_ORDER: TreeId[] = ['virtues', 'knowledge'];

export const TreeTabs: React.FC<TreeTabsProps> = ({
  trees,
  activeTreeId,
  isAuthenticated,
  isBusy,
  onSelectTree,
  onResetTree,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex = -1;
    if (e.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % TREE_ORDER.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + TREE_ORDER.length) % TREE_ORDER.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = TREE_ORDER.length - 1;
    }

    if (nextIndex !== -1) {
      e.preventDefault();
      const nextId = TREE_ORDER[nextIndex];
      onSelectTree(nextId);
      const nextEl = document.getElementById(`tab-${nextId}`);
      nextEl?.focus();
    }
  };

  return (
    <nav
      className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg"
      aria-label="B-Tree type selector"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          id="tree-tablist"
          role="tablist"
          aria-label="Sample B-Trees"
          className="flex items-center gap-gutter-sm pt-gutter-sm"
        >
          {TREE_ORDER.map((treeKey, idx) => {
            const tree = trees[treeKey];
            const isSelected = treeKey === activeTreeId;
            const nodeCount = countNodes(tree.root);

            return (
              <button
                key={treeKey}
                id={`tab-${treeKey}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls="tree-stage"
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onSelectTree(treeKey)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm border-b-2 rounded-t transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'border-light-primary text-light-primary bg-light-surface-container-lowest'
                    : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {tree.icon}
                </span>
                <span className="font-label text-label-lg">{tree.name}</span>
                <span className="inline-flex items-center justify-center px-gutter-sm py-0.5 rounded-full bg-light-surface-variant text-light-on-surface-variant tabular-nums">
                  <span className="font-label text-label-sm">{nodeCount}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm py-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Internal nodes: add/remove L &amp; R · Leaf nodes: edit only
          </span>
          <button
            id="reset-tree-btn"
            type="button"
            disabled={!isAuthenticated || isBusy}
            title={isAuthenticated ? 'Reset active tree to sample state' : 'Sign in to reset sample tree'}
            onClick={onResetTree}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              restart_alt
            </span>
            <span className="font-label text-label-lg">Reset Sample</span>
          </button>
        </div>
      </div>
    </nav>
  );
};
