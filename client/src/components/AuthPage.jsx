
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, registerUser, clearAuthError } from '../store/authSlice';
import { BoardMark } from './Icons';
import LegalModal from './LegalModal';

export default function AuthPage() {
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Admin');
  const [legalModal, setLegalModal] = useState(null);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    dispatch(clearAuthError());
  };

  const fillDemoAccount = (demoEmail) => {
    setMode('login');
    dispatch(clearAuthError());
    setEmail(demoEmail);
    setPassword('password123');
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (mode === 'login') {
      dispatch(loginUser({ email, password }));
    } else {
      dispatch(registerUser({ email, password, name, role }));
    }
  };

  const inputClass =
    'w-full px-3.5 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-[var(--surface-secondary)] border border-[var(--border-color)] rounded-xl focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20 transition-all duration-200';

  const labelClass =
    'block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2';

  return (
    <div className="relative min-h-screen flex flex-col justify-between px-4 py-8 sm:py-10 overflow-hidden bg-[var(--page-bg)] text-[var(--text-primary)]">

      {/* Nebula background */}
      <div className="nebula-aurora-bg">
        <div className="nebula-blob-teal" />
        <div className="nebula-blob-magenta" />
        <div className="nebula-grid-overlay" />
      </div>

      {/* Main content */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-8">

        <div className="w-full max-w-md nebula-glass-panel rounded-3xl overflow-hidden shadow-2xl animate-page-enter">

          {/* Brand header */}
          <div className="px-7 py-7 border-b border-[var(--border-color)] bg-[var(--surface-secondary)]">
            <div className="flex items-center gap-3.5">

              <div className="w-12 h-12 rounded-2xl nebula-gradient-avatar flex items-center justify-center shadow-lg shrink-0">
                <BoardMark className="w-6 h-6" />
              </div>

              <div>
                <h1 className="text-xl sm:text-2xl font-display font-bold nebula-gradient-heading tracking-tight">
                  FlowBoard
                </h1>

                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Your work. Your team. One mission control.
                </p>
              </div>

            </div>
          </div>

          <div className="p-6 sm:p-8">

            {/* Welcome heading */}
            <div className="mb-6">
              <h2 className="text-2xl font-display font-bold tracking-tight">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>

              <p className="text-sm text-[var(--text-secondary)] mt-2">
                {mode === 'login'
                  ? 'Sign in to continue managing your workspaces.'
                  : 'Get started and bring your team together.'}
              </p>
            </div>

            {/* Login / Register tabs */}
            <div className="grid grid-cols-2 p-1 bg-[var(--surface-secondary)] border border-[var(--border-color)] rounded-xl mb-6">

              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2.5 text-xs font-semibold rounded-lg transition-all duration-200 ${
                  mode === 'login'
                    ? 'nebula-gradient-btn shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Sign In
              </button>

              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2.5 text-xs font-semibold rounded-lg transition-all duration-200 ${
                  mode === 'register'
                    ? 'nebula-gradient-btn shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Create Account
              </button>

            </div>

            {/* Authentication error */}
            {error && (
              <div
                role="alert"
                className="mb-5 border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-300 rounded-xl"
              >
                {error}
              </div>
            )}

            {/* Authentication form */}
            <form onSubmit={handleSubmit} className="space-y-5">

              {mode === 'register' && (
                <div>
                  <label className={labelClass}>
                    Full Name
                  </label>

                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    autoComplete="name"
                    required
                    maxLength={100}
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className={labelClass}>
                  Email Address
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  autoComplete="email"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Password
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  minLength={6}
                  required
                  className={inputClass}
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className={labelClass}>
                    Account Role
                  </label>

                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Member">Member</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 nebula-gradient-btn disabled:opacity-60 disabled:cursor-not-allowed text-sm font-semibold rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
              >
                {loading
                  ? 'Authenticating...'
                  : mode === 'login'
                    ? 'Sign In to FlowBoard'
                    : 'Create Account'}
              </button>

            </form>

            {/* Demo accounts */}
            <div className="mt-7 pt-6 border-t border-[var(--border-color)]">

              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                Try a demo account
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <button
                  type="button"
                  onClick={() => fillDemoAccount('alice@kanban.dev')}
                  className="px-3.5 py-3 text-left text-xs bg-[var(--surface-secondary)] hover:border-teal-400/50 border border-[var(--border-color)] rounded-xl transition-all duration-200 hover:-translate-y-0.5"
                >
                  <span className="font-semibold block text-[var(--text-primary)]">
                    Alice · Admin
                  </span>

                  <span className="text-[11px] text-teal-500 mt-1 block">
                    alice@kanban.dev
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => fillDemoAccount('bob@kanban.dev')}
                  className="px-3.5 py-3 text-left text-xs bg-[var(--surface-secondary)] hover:border-fuchsia-400/50 border border-[var(--border-color)] rounded-xl transition-all duration-200 hover:-translate-y-0.5"
                >
                  <span className="font-semibold block text-[var(--text-primary)]">
                    Bob · Member
                  </span>

                  <span className="text-[11px] text-fuchsia-500 mt-1 block">
                    bob@kanban.dev
                  </span>
                </button>

              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 max-w-md w-full mx-auto mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)]">

        <span>© {new Date().getFullYear()} FlowBoard</span>

        <div className="flex items-center gap-5">

          <button
            type="button"
            onClick={() => setLegalModal('tos')}
            className="hover:text-teal-500 transition-colors duration-200"
          >
            Terms of Service
          </button>

          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="hover:text-fuchsia-500 transition-colors duration-200"
          >
            Privacy Policy
          </button>

        </div>
      </footer>

      {legalModal && (
        <LegalModal
          section={legalModal}
          onClose={() => setLegalModal(null)}
        />
      )}

    </div>
  );
}
