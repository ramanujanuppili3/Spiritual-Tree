import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { TreeNode, TreeRecord } from '../types/tree.ts';
import { buildLevels } from '../utils/treeHelpers.ts';
import { TreeNodeCard } from './TreeNodeCard.tsx';

interface ConnectorPath {
  id: string;
  d: string;
}

interface TreeStageProps {
  tree: TreeRecord;
  editingNodeId: string | null;
  enteringNodeId: string | null;
  exitingIds: Set<string>;
  isAuthenticated: boolean;
  isBusy: boolean;
  onToggleEdit: (nodeId: string) => void;
  onSaveEdit: (nodeId: string, title: string, content: string) => Promise<void>;
  onAddChild: (parentNode: TreeNode, side: 'left' | 'right', newDepth: number) => void;
  onRemoveChild: (parentNode: TreeNode, side: 'left' | 'right') => void;
}

export const TreeStage: React.FC<TreeStageProps> = ({
  tree,
  editingNodeId,
  enteringNodeId,
  exitingIds,
  isAuthenticated,
  isBusy,
  onToggleEdit,
  onSaveEdit,
  onAddChild,
  onRemoveChild,
}) => {
  const stageRef = useRef<HTMLElement | null>(null);
  const levelsRef = useRef<HTMLDivElement | null>(null);
  const [connectors, setConnectors] = useState<ConnectorPath[]>([]);
  const [svgSize, setSvgSize] = useState<{ width: number; height: number }>({
    width: 920,
    height: 560,
  });

  const computeConnectors = useCallback(() => {
    const stageEl = stageRef.current;
    const levelsEl = levelsRef.current;
    if (!stageEl || !levelsEl) return;

    const stageRect = stageEl.getBoundingClientRect();
    const paths: ConnectorPath[] = [];

    function connect(parentNode: TreeNode | null): void {
      if (!parentNode || !levelsEl || !stageEl) return;
      const parentEl = levelsEl.querySelector<HTMLElement>(`[data-node-id="${parentNode.id}"]`);
      if (!parentEl) return;

      const pRect = parentEl.getBoundingClientRect();
      const x1 = pRect.left - stageRect.left + pRect.width / 2 + stageEl.scrollLeft;
      const y1 = pRect.bottom - stageRect.top + stageEl.scrollTop;

      (['left', 'right'] as const).forEach((side) => {
        const child = parentNode[side];
        if (!child) return;

        const childEl = levelsEl.querySelector<HTMLElement>(`[data-node-id="${child.id}"]`);
        if (childEl) {
          const cRect = childEl.getBoundingClientRect();
          const x2 = cRect.left - stageRect.left + cRect.width / 2 + stageEl.scrollLeft;
          const y2 = cRect.top - stageRect.top + stageEl.scrollTop;
          const midY = (y1 + y2) / 2;

          paths.push({
            id: `${parentNode.id}->${child.id}`,
            d: `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`,
          });
        }
        connect(child);
      });
    }

    connect(tree.root);
    setSvgSize({
      width: Math.max(stageEl.scrollWidth, stageEl.clientWidth),
      height: Math.max(stageEl.scrollHeight, stageEl.clientHeight),
    });
    setConnectors(paths);
  }, [tree]);

  useLayoutEffect(() => {
    const frameId = requestAnimationFrame(computeConnectors);
    return () => cancelAnimationFrame(frameId);
  }, [computeConnectors, editingNodeId, enteringNodeId, exitingIds]);

  useEffect(() => {
    const handleResize = () => {
      requestAnimationFrame(computeConnectors);
    };
    window.addEventListener('resize', handleResize);

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            requestAnimationFrame(computeConnectors);
          })
        : null;

    if (observer && stageRef.current) observer.observe(stageRef.current);
    if (observer && levelsRef.current) observer.observe(levelsRef.current);

    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [computeConnectors]);

  const levels = buildLevels(tree.root);

  return (
    <section
      id="tree-stage"
      ref={stageRef}
      aria-live="polite"
      className="relative bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl overflow-x-auto min-h-[560px]"
    >
      <svg
        id="tree-connectors"
        width={svgSize.width}
        height={svgSize.height}
        className="absolute top-0 left-0 pointer-events-none"
        aria-hidden="true"
      >
        {connectors.map((connector) => (
          <path
            key={connector.id}
            d={connector.d}
            fill="none"
            stroke="#BFC8CC"
            strokeWidth="1.5"
          />
        ))}
      </svg>

      <div
        id="tree-levels"
        ref={levelsRef}
        className="relative z-10 flex flex-col items-center gap-gutter-xl min-w-[920px]"
      >
        {levels.map((levelItems, levelIndex) => (
          <div
            key={`level-${levelIndex}`}
            className="flex items-start justify-center gap-gutter-md w-full"
          >
            {levelItems.map(({ node, depth }) => (
              <TreeNodeCard
                key={node.id}
                node={node}
                depth={depth}
                isEditing={editingNodeId === node.id}
                isEntering={enteringNodeId === node.id}
                isExiting={exitingIds.has(node.id)}
                isAuthenticated={isAuthenticated}
                isBusy={isBusy}
                onToggleEdit={onToggleEdit}
                onSaveEdit={onSaveEdit}
                onAddChild={onAddChild}
                onRemoveChild={onRemoveChild}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
};
