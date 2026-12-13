import React, { useEffect, useRef, useState } from 'react';
import type { TreeNode } from '../types/tree.ts';
import { isLeafNode } from '../utils/treeHelpers.ts';

interface TreeNodeCardProps {
  node: TreeNode;
  depth: number;
  isEditing: boolean;
  isEntering: boolean;
  isExiting: boolean;
  isAuthenticated: boolean;
  isBusy: boolean;
  onToggleEdit: (nodeId: string) => void;
  onSaveEdit: (nodeId: string, title: string, content: string) => Promise<void>;
  onAddChild: (parentNode: TreeNode, side: 'left' | 'right', newDepth: number) => void;
  onRemoveChild: (parentNode: TreeNode, side: 'left' | 'right') => void;
}

export const TreeNodeCard: React.FC<TreeNodeCardProps> = ({
  node,
  depth,
  isEditing,
  isEntering,
  isExiting,
  isAuthenticated,
  isBusy,
  onToggleEdit,
  onSaveEdit,
  onAddChild,
  onRemoveChild,
}) => {
  const leaf = isLeafNode(node, depth);
  const isRoot = depth === 0;
  const [titleDraft, setTitleDraft] = useState(node.title);
  const [contentDraft, setContentDraft] = useState(node.content);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isEditing) {
      setTitleDraft(node.title);
      setContentDraft(node.content);
      requestAnimationFrame(() => {
        titleInputRef.current?.focus();
      });
    }
  }, [isEditing, node.title, node.content]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedTitle = titleDraft.trim();
    const trimmedContent = contentDraft.trim();
    if (!trimmedTitle || !trimmedContent) return;
    await onSaveEdit(node.id, trimmedTitle, trimmedContent);
  };

  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onToggleEdit(node.id);
    }
  };

  const roleLabel = isRoot ? 'Root' : leaf ? 'Leaf' : 'Internal';

  return (
    <article
      data-node-id={node.id}
      className={`w-56 shrink-0 p-gutter-md rounded border bg-light-surface-container-lowest shadow-sm transition-colors duration-state-change ${
        isRoot ? 'border-light-primary' : 'border-light-outline-variant'
      } ${isEntering ? 'animate-node-enter' : ''} ${isExiting ? 'animate-node-exit' : ''}`}
    >
      <header className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
        <span
          className={`font-mono text-mono-sm ${
            isRoot ? 'text-light-primary' : 'text-light-on-surface-variant'
          }`}
        >
          {node.id}
        </span>

        <div className="flex items-center gap-gutter-xs">
          <span
            className={`inline-flex items-center px-gutter-sm py-0.5 rounded-full ${
              leaf
                ? 'bg-light-secondary-container text-light-on-secondary-container'
                : 'bg-light-surface-variant text-light-on-surface-variant'
            }`}
          >
            <span className="font-label text-label-sm">{roleLabel}</span>
          </span>

          <button
            type="button"
            aria-label={isEditing ? `Cancel editing ${node.title}` : `Edit ${node.title}`}
            disabled={!isAuthenticated || isBusy}
            onClick={() => onToggleEdit(node.id)}
            className="inline-flex items-center justify-center w-7 h-7 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {isEditing ? 'close' : 'edit'}
            </span>
          </button>
        </div>
      </header>

      {isEditing ? (
        <form
          onSubmit={handleSubmit}
          onKeyDown={handleFormKeyDown}
          className="flex flex-col gap-gutter-xs mt-gutter-xs"
        >
          <input
            ref={titleInputRef}
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            maxLength={80}
            required
            aria-label="Node title"
            className="w-full px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-title text-title-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />
          <input
            type="text"
            value={contentDraft}
            onChange={(e) => setContentDraft(e.target.value)}
            maxLength={240}
            required
            aria-label="Node description"
            className="w-full px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />
          <div className="flex items-center justify-end gap-gutter-xs mt-gutter-xs">
            <button
              type="submit"
              disabled={isBusy}
              className="px-gutter-sm py-1 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-40 transition-colors duration-state-change cursor-pointer"
            >
              <span className="font-label text-label-sm">Save</span>
            </button>
          </div>
        </form>
      ) : (
        <div className={leaf ? '' : 'mb-gutter-sm'}>
          <h3 className="font-title text-title-md text-light-on-surface text-balance">
            {node.title}
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            {node.content}
          </p>
        </div>
      )}

      {!leaf && !isEditing && (
        <footer className="flex items-center justify-between gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
          {node.left ? (
            <button
              type="button"
              disabled={!isAuthenticated || isBusy}
              onClick={() => onRemoveChild(node, 'left')}
              className="inline-flex items-center gap-1 px-gutter-xs py-1 rounded border border-light-error-container bg-light-error-container text-light-on-error-container hover:bg-light-error hover:text-light-on-error transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                remove
              </span>
              <span className="font-label text-label-sm">Left</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!isAuthenticated || isBusy}
              onClick={() => onAddChild(node, 'left', depth + 1)}
              className="inline-flex items-center gap-1 px-gutter-xs py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-variant transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                add
              </span>
              <span className="font-label text-label-sm">Left</span>
            </button>
          )}

          {node.right ? (
            <button
              type="button"
              disabled={!isAuthenticated || isBusy}
              onClick={() => onRemoveChild(node, 'right')}
              className="inline-flex items-center gap-1 px-gutter-xs py-1 rounded border border-light-error-container bg-light-error-container text-light-on-error-container hover:bg-light-error hover:text-light-on-error transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                remove
              </span>
              <span className="font-label text-label-sm">Right</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!isAuthenticated || isBusy}
              onClick={() => onAddChild(node, 'right', depth + 1)}
              className="inline-flex items-center gap-1 px-gutter-xs py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-variant transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                add
              </span>
              <span className="font-label text-label-sm">Right</span>
            </button>
          )}
        </footer>
      )}
    </article>
  );
};
