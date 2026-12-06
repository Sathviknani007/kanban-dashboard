
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfile } from '../store/authSlice';
import { getInitials } from '../utils/taskHelpers';

export default function ProfilePage({ onBack }) {
  const dispatch = useDispatch();

  const { user, profileLoading, profileError } = useSelector(
    (state) => state.auth
  );

  const { list: workspaces = [] } = useSelector(
    (state) => state.workspaces
  );

  const [name, setName] = useState(user?.name || '');
  const [successMessage, setSuccessMessage] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
  }, [user?.name]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSuccessMessage('');
    setValidationError('');

    const trimmedName = name.trim();

    if (!trimmedName) {
      setValidationError('Display name cannot be empty.');
      return;
    }

    if (trimmedName.length > 100) {
      setValidationError('Display name cannot exceed 100 characters.');
      return;
    }

    if (trimmedName === user?.name) {
      setSuccessMessage('No changes to save.');
      return;
    }

    try {
      await dispatch(updateProfile({ name: trimmedName })).unwrap();
      setSuccessMessage('Your profile has been updated successfully.');
    } catch {
      // The Redux slice provides the error through profileError.
    }
  };

  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : 'Not available';

  const accountDetails = [
    {
      label: 'Account Email',
      value: user?.email || 'Not available',
      description: 'Your registered email address.',
      breakAll: true,
    },
    {
      label: 'Member Since',
      value: joinedDate,
      description: 'When your account was created.',
    },
    {
      label: 'Account Role',
      value: user?.role || 'Member',
      description: 'Your account-level role.',
    },
    {
      label: 'Workspaces',
      value: workspaces.length,
      description: 'Workspaces you currently belong to.',
      large: true,
    },
  ];

  return (
    <main className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Page heading */}
      <div className="mb-8">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 text-sm font-medium text-[var(--text-secondary)] transition hover:text-[var(--accent-primary)]"
        >
          ← Back to Home
        </button>

        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-primary)]">
          ACCOUNT SETTINGS
        </p>

        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
          Your Profile
        </h1>

        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Manage your personal information and account details.
        </p>
      </div>

      {/* Profile card */}
      <section className="nebula-glass-panel rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col gap-5 border-b border-[var(--border-color)] pb-7 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl nebula-gradient-avatar text-2xl font-bold shadow-lg">
            {getInitials(user?.name || user?.email)}
          </div>

          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {user?.name || 'User'}
            </h2>

            <p className="mt-1 break-all text-sm text-[var(--text-secondary)]">
              {user?.email}
            </p>

            <span className="mt-3 inline-flex rounded-full border border-teal-400/20 bg-teal-400/10 px-3 py-1 text-xs font-medium text-teal-500">
              {user?.role || 'Member'}
            </span>
          </div>
        </div>

        {/* Edit profile */}
        <form onSubmit={handleSubmit} className="mt-7 max-w-xl">
          <h3 className="mb-5 font-display text-lg font-semibold text-[var(--text-primary)]">
            Personal Information
          </h3>

          <label
            htmlFor="profile-name"
            className="mb-2 block text-sm font-medium text-[var(--text-secondary)]"
          >
            Display Name
          </label>

          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setSuccessMessage('');
              setValidationError('');
            }}
            maxLength={100}
            required
            autoComplete="name"
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-400/10"
            placeholder="Enter your name"
          />

          <p className="mt-2 text-xs text-[var(--text-muted)]">
            This name will be visible to members of your workspaces.
          </p>

          {validationError && (
            <p role="alert" className="mt-4 text-sm text-rose-500">
              {validationError}
            </p>
          )}

          {profileError && (
            <p role="alert" className="mt-4 text-sm text-rose-500">
              {profileError}
            </p>
          )}

          {successMessage && (
            <p role="status" className="mt-4 text-sm text-teal-500">
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={profileLoading || !name.trim()}
            className="nebula-gradient-btn mt-6 rounded-xl px-5 py-3 text-sm font-semibold text-white transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {profileLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </section>

      {/* Account details */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {accountDetails.map((detail) => (
          <div
            key={detail.label}
            className="nebula-glass-panel rounded-2xl p-6 transition hover:border-[var(--accent-primary)]"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {detail.label}
            </p>

            <p
              className={`mt-3 font-semibold text-[var(--text-primary)] ${
                detail.large ? 'font-display text-2xl' : 'text-sm'
              } ${detail.breakAll ? 'break-all' : ''}`}
            >
              {detail.value}
            </p>

            <p className="mt-2 text-xs text-[var(--text-muted)]">
              {detail.description}
            </p>
          </div>
        ))}
      </section>
    </main>
  );
}
