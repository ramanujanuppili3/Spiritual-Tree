import React from 'react';

export type SyncState = 'synced' | 'syncing' | 'error';

interface TopBarProps {
  syncState: SyncState;
  isAuthenticated: boolean;
  userEmail: string;
  onOpenAuthModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  syncState,
  isAuthenticated,
  userEmail,
  onOpenAuthModal,
}) => {
  const dotClass =
    syncState === 'synced'
      ? 'bg-success'
      : syncState === 'syncing'
        ? 'bg-accent'
        : 'bg-light-error';

  const syncLabel =
    syncState === 'synced'
      ? 'Node.js · REST Synced'
      : syncState === 'syncing'
        ? 'Node.js · Syncing...'
        : 'Node.js · Sync Error';

  return (
    <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-md">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              account_tree
            </span>
          </div>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface leading-tight whitespace-nowrap">
              The Spiritual Tree
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Interactive B-Tree Studio
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <div
            id="sync-status"
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant"
          >
            <span
              role="status"
              aria-label={syncLabel}
              className={`inline-block w-2 h-2 rounded-full ${dotClass}`}
            />
            <span className="font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
              {syncLabel}
            </span>
          </div>

          <button
            id="auth-trigger"
            type="button"
            onClick={onOpenAuthModal}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span
              role="status"
              className={`inline-flex items-center px-gutter-xs py-0.5 rounded-full ${
                isAuthenticated
                  ? 'bg-success text-on-success'
                  : 'bg-light-error-container text-light-on-error-container'
              }`}
            >
              <span className="font-label text-label-sm">
                {isAuthenticated ? 'JWT Active' : 'Signed Out'}
              </span>
            </span>
            <span className="font-label text-label-lg text-light-on-surface">
              {isAuthenticated ? userEmail : 'Sign In Required'}
            </span>
            <span
              className="material-symbols-outlined text-[16px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              {isAuthenticated ? 'verified_user' : 'lock'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
