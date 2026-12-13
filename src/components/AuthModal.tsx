import React, { useEffect, useRef, useState } from 'react';
import type { JwtClaims } from '../types/tree.ts';

interface AuthModalProps {
  isOpen: boolean;
  isAuthenticated: boolean;
  userEmail: string;
  claims: JwtClaims | null;
  authError: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSignOut: () => void;
  onSignIn: (email: string) => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  isAuthenticated,
  userEmail,
  claims,
  authError,
  isSubmitting,
  onClose,
  onSignOut,
  onSignIn,
}) => {
  const [emailInput, setEmailInput] = useState(userEmail || 'maya@spiritualtree.io');
  const emailRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (!isAuthenticated) {
      requestAnimationFrame(() => emailRef.current?.focus());
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, isAuthenticated, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onSignIn(emailInput);
  };

  return (
    <div
      id="auth-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md"
    >
      <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-lg">
        <div className="flex items-center justify-between mb-gutter-md">
          <h3
            id="auth-modal-title"
            className="font-headline text-headline-md text-light-on-surface"
          >
            JWT Auth Microservice
          </h3>
          <button
            id="close-auth-modal"
            type="button"
            aria-label="Close authentication dialog"
            onClick={onClose}
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {isAuthenticated ? (
          <div id="auth-signed-in-view">
            <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-md">
              Your session is authenticated via the Auth Microservice. All REST API requests to the
              Node.js backend carry a signed Bearer JWT.
            </p>
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-sm mb-gutter-md">
              <div className="font-label text-label-sm text-light-on-surface-variant mb-gutter-xs">
                Active Bearer Token (Claims)
              </div>
              <code className="block font-mono text-mono-sm text-light-on-surface break-all">
                sub: {claims?.sub ?? userEmail} · role: {claims?.role ?? 'tree_editor'} · exp: 2h
              </code>
            </div>
            <div className="flex justify-end gap-gutter-sm">
              <button
                id="sign-out-btn"
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center justify-center px-gutter-md py-gutter-xs rounded border border-light-error-container bg-light-error-container text-light-on-error-container hover:bg-light-error hover:text-light-on-error transition-colors duration-state-change cursor-pointer"
              >
                <span className="font-label text-label-lg">Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <form
            id="auth-signed-out-view"
            onSubmit={handleSubmit}
            className="flex flex-col gap-gutter-md"
          >
            <p className="font-body text-body-md text-light-on-surface-variant">
              Sign in to obtain a JWT token and unlock tree editing and REST persistence.
            </p>
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-lg text-light-on-surface">Email</span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
                >
                  mail
                </span>
                <input
                  ref={emailRef}
                  id="login-email-input"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                  className="w-full pl-9 pr-gutter-sm py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </div>
            </label>

            {authError && (
              <p role="alert" className="font-body text-body-md text-light-error">
                {authError}
              </p>
            )}

            <div className="flex justify-end gap-gutter-sm">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-50 transition-colors duration-state-change cursor-pointer"
              >
                <span className="font-label text-label-lg">
                  {isSubmitting ? 'Issuing JWT...' : 'Authenticate & Issue JWT'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
