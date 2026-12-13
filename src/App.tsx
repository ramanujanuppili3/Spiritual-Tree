import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addChildNode,
  ApiError,
  deleteTreeNode,
  fetchAllTrees,
  fetchTree,
  issueJwtToken,
  resetSampleTree,
  updateTreeNode,
} from './api/client.ts';
import { AuthModal } from './components/AuthModal.tsx';
import { TopBar } from './components/TopBar.tsx';
import type { SyncState } from './components/TopBar.tsx';
import { TreeStage } from './components/TreeStage.tsx';
import { TreeTabs } from './components/TreeTabs.tsx';
import type { JwtClaims, TreeCollection, TreeId, TreeNode } from './types/tree.ts';
import { collectSubtreeIds } from './utils/treeHelpers.ts';

interface ApiToastState {
  text: string;
  isError?: boolean;
}

export default function App() {
  const [trees, setTrees] = useState<TreeCollection | null>(null);
  const [activeTreeId, setActiveTreeId] = useState<TreeId>('virtues');
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [enteringNodeId, setEnteringNodeId] = useState<string | null>(null);
  const [exitingIds, setExitingIds] = useState<Set<string>>(new Set());

  const [jwtToken, setJwtToken] = useState<string | null>(null);
  const [jwtClaims, setJwtClaims] = useState<JwtClaims | null>(null);
  const [userEmail, setUserEmail] = useState<string>('maya@spiritualtree.io');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthSubmitting, setIsAuthSubmitting] = useState<boolean>(false);

  const [syncState, setSyncState] = useState<SyncState>('syncing');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [apiToast, setApiToast] = useState<ApiToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const enterTimerRef = useRef<number | null>(null);

  const isAuthenticated = Boolean(jwtToken);

  const showToast = useCallback((text: string, isError = false) => {
    setApiToast({ text, isError });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setApiToast(null);
    }, 2600);
  }, []);

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setSyncState('syncing');
    try {
      const [treesRes, authRes] = await Promise.all([
        fetchAllTrees(),
        issueJwtToken('maya@spiritualtree.io'),
      ]);
      setTrees(treesRes.trees);
      setJwtToken(authRes.token);
      setJwtClaims(authRes.claims);
      setUserEmail(authRes.claims.sub);
      setSyncState('synced');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach server.';
      setLoadError(message);
      setSyncState('error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (enterTimerRef.current !== null) window.clearTimeout(enterTimerRef.current);
    };
  }, [loadWorkspace]);

  const handleUnauthorized = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        setJwtToken(null);
        setJwtClaims(null);
        setEditingNodeId(null);
        setAuthError('Your session has expired. Please authenticate to continue.');
        setIsAuthModalOpen(true);
        return true;
      }
      return false;
    },
    []
  );

  const handleSelectTree = async (nextTreeId: TreeId) => {
    if (nextTreeId === activeTreeId) return;
    setActiveTreeId(nextTreeId);
    setEditingNodeId(null);
    setEnteringNodeId(null);
    setSyncState('syncing');
    try {
      const { tree } = await fetchTree(nextTreeId);
      setTrees((prev) => (prev ? { ...prev, [nextTreeId]: tree } : prev));
      setSyncState('synced');
      showToast(`GET /api/trees/${nextTreeId} · 200 OK`);
    } catch (err) {
      setSyncState('error');
      const msg = err instanceof Error ? err.message : 'Failed to fetch tree';
      showToast(msg, true);
    }
  };

  const handleResetTree = async () => {
    if (!jwtToken || isBusy) return;
    setIsBusy(true);
    setSyncState('syncing');
    try {
      const { tree } = await resetSampleTree(activeTreeId, jwtToken);
      setTrees((prev) => (prev ? { ...prev, [activeTreeId]: tree } : prev));
      setEditingNodeId(null);
      setEnteringNodeId(null);
      setSyncState('synced');
      showToast(`GET /api/trees/${activeTreeId}?reset=true · 200 OK`);
    } catch (err) {
      setSyncState('error');
      if (!handleUnauthorized(err)) {
        const msg = err instanceof Error ? err.message : 'Reset failed';
        showToast(msg, true);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleEdit = (nodeId: string) => {
    setEditingNodeId((prev) => (prev === nodeId ? null : nodeId));
  };

  const handleSaveEdit = async (nodeId: string, title: string, content: string) => {
    if (!jwtToken || isBusy) return;
    setIsBusy(true);
    setSyncState('syncing');
    try {
      const { tree } = await updateTreeNode(nodeId, activeTreeId, title, content, jwtToken);
      setTrees((prev) => (prev ? { ...prev, [activeTreeId]: tree } : prev));
      setEditingNodeId(null);
      setSyncState('synced');
      showToast(`PATCH /api/nodes/${nodeId} · 200 OK`);
    } catch (err) {
      setSyncState('error');
      if (!handleUnauthorized(err)) {
        const msg = err instanceof Error ? err.message : 'Update failed';
        showToast(msg, true);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddChild = async (parentNode: TreeNode, side: 'left' | 'right') => {
    if (!jwtToken || isBusy) return;
    setIsBusy(true);
    setSyncState('syncing');
    try {
      const { tree, node, endpoint } = await addChildNode(
        activeTreeId,
        parentNode.id,
        side,
        jwtToken
      );
      setTrees((prev) => (prev ? { ...prev, [activeTreeId]: tree } : prev));
      setEnteringNodeId(node.id);
      if (enterTimerRef.current !== null) window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = window.setTimeout(() => {
        setEnteringNodeId(null);
      }, 260);
      setSyncState('synced');
      showToast(`POST ${endpoint} · 200 OK`);
    } catch (err) {
      setSyncState('error');
      if (!handleUnauthorized(err)) {
        const msg = err instanceof Error ? err.message : 'Insert failed';
        showToast(msg, true);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleRemoveChild = (parentNode: TreeNode, side: 'left' | 'right') => {
    const child = parentNode[side];
    if (!child || !jwtToken || isBusy) return;

    const idsToExit = collectSubtreeIds(child);
    setExitingIds(idsToExit);
    setIsBusy(true);
    setSyncState('syncing');

    window.setTimeout(async () => {
      try {
        const { tree } = await deleteTreeNode(child.id, activeTreeId, jwtToken);
        setTrees((prev) => (prev ? { ...prev, [activeTreeId]: tree } : prev));
        if (editingNodeId && idsToExit.has(editingNodeId)) {
          setEditingNodeId(null);
        }
        setSyncState('synced');
        showToast(`DELETE /api/nodes/${child.id} · 200 OK`);
      } catch (err) {
        setSyncState('error');
        if (!handleUnauthorized(err)) {
          const msg = err instanceof Error ? err.message : 'Delete failed';
          showToast(msg, true);
        }
      } finally {
        setExitingIds(new Set());
        setIsBusy(false);
      }
    }, 180);
  };

  const handleSignOut = () => {
    setJwtToken(null);
    setJwtClaims(null);
    setEditingNodeId(null);
    setAuthError(null);
    setIsAuthModalOpen(false);
  };

  const handleSignIn = async (email: string) => {
    setIsAuthSubmitting(true);
    setAuthError(null);
    setSyncState('syncing');
    try {
      const { token, claims } = await issueJwtToken(email);
      setJwtToken(token);
      setJwtClaims(claims);
      setUserEmail(claims.sub);
      setIsAuthModalOpen(false);
      setSyncState('synced');
      showToast('POST /auth/jwt/token · 200 OK');
    } catch (err) {
      setSyncState('error');
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const activeTree = trees ? trees[activeTreeId] : null;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <TopBar
        syncState={syncState}
        isAuthenticated={isAuthenticated}
        userEmail={userEmail}
        onOpenAuthModal={() => {
          setAuthError(null);
          setIsAuthModalOpen(true);
        }}
      />

      {trees && (
        <TreeTabs
          trees={trees}
          activeTreeId={activeTreeId}
          isAuthenticated={isAuthenticated}
          isBusy={isBusy}
          onSelectTree={handleSelectTree}
          onResetTree={handleResetTree}
        />
      )}

      <main className="flex-1 px-gutter-lg py-gutter-lg">
        <div className="max-w-7xl mx-auto">
          {isLoading ? (
            <div className="space-y-gutter-lg">
              <div className="h-12 w-72 rounded bg-light-surface-container animate-pulse" />
              <div className="min-h-[560px] rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col items-center justify-center gap-gutter-md">
                <div className="w-56 h-28 rounded border border-light-outline-variant bg-light-surface-container-low animate-pulse" />
                <div className="flex gap-gutter-md">
                  <div className="w-56 h-28 rounded border border-light-outline-variant bg-light-surface-container-low animate-pulse" />
                  <div className="w-56 h-28 rounded border border-light-outline-variant bg-light-surface-container-low animate-pulse" />
                </div>
              </div>
            </div>
          ) : loadError || !activeTree ? (
            <div className="min-h-[420px] rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center">
              <span
                className="material-symbols-outlined text-[32px] text-light-error"
                aria-hidden="true"
              >
                cloud_off
              </span>
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface mb-gutter-xs">
                  Unable to load B-Tree workspace
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {loadError || 'No tree data returned by the API.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadWorkspace()}
                className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer"
              >
                <span className="font-label text-label-lg">Retry Connection</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
                <div>
                  <h2
                    id="active-tree-title"
                    className="font-title text-title-lg text-light-on-surface"
                  >
                    {activeTree.name}
                  </h2>
                  <p
                    id="active-tree-subtitle"
                    className="font-body text-body-md text-light-on-surface-variant"
                  >
                    {activeTree.subtitle}
                  </p>
                </div>

                {apiToast && (
                  <div
                    id="api-toast"
                    role="status"
                    className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded ${
                      apiToast.isError
                        ? 'bg-light-error text-light-on-error'
                        : 'bg-light-primary text-light-on-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {apiToast.isError ? 'error' : 'cloud_done'}
                    </span>
                    <span className="font-mono text-mono-sm">{apiToast.text}</span>
                  </div>
                )}
              </div>

              <TreeStage
                tree={activeTree}
                editingNodeId={editingNodeId}
                enteringNodeId={enteringNodeId}
                exitingIds={exitingIds}
                isAuthenticated={isAuthenticated}
                isBusy={isBusy}
                onToggleEdit={handleToggleEdit}
                onSaveEdit={handleSaveEdit}
                onAddChild={(parentNode, side) => void handleAddChild(parentNode, side)}
                onRemoveChild={handleRemoveChild}
              />
            </>
          )}
        </div>
      </main>

      <AuthModal
        isOpen={isAuthModalOpen}
        isAuthenticated={isAuthenticated}
        userEmail={userEmail}
        claims={jwtClaims}
        authError={authError}
        isSubmitting={isAuthSubmitting}
        onClose={() => setIsAuthModalOpen(false)}
        onSignOut={handleSignOut}
        onSignIn={handleSignIn}
      />
    </div>
  );
}
