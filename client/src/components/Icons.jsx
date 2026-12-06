import React from 'react';

const baseProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export function BoardMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <rect x="1.75" y="2.25" width="3.25" height="11.5" rx="0.75" />
      <rect x="6.375" y="2.25" width="3.25" height="7.5" rx="0.75" />
      <rect x="11" y="2.25" width="3.25" height="9.5" rx="0.75" />
    </svg>
  );
}

export function ChartMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <path d="M2 13.5H14" />
      <path d="M3 10.5L6.5 7L9.5 9L13.5 4" />
    </svg>
  );
}

export function PlusMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <path d="M8 3V13M3 8H13" />
    </svg>
  );
}

export function CloseMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" />
    </svg>
  );
}

export function SearchMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </svg>
  );
}

export function TrashMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <path d="M2.5 4H13.5" />
      <path d="M5.5 4V2.5H10.5V4" />
      <path d="M4 4L4.7 13.5H11.3L12 4" />
    </svg>
  );
}

export function UsersMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <circle cx="6" cy="5.2" r="2.2" />
      <path d="M2 13C2 10.6 3.8 9 6 9C8.2 9 10 10.6 10 13" />
      <circle cx="11.5" cy="5.7" r="1.7" />
      <path d="M11.5 9C13 9 14.2 10.2 14.5 12.2" />
    </svg>
  );
}

export function FolderPlusMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <path d="M1.75 3.5H6.2L7.5 5H14.25V12.5H1.75V3.5Z" />
      <path d="M8 7.5V10.5M6.5 9H9.5" />
    </svg>
  );
}

export function SignOutMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <path d="M6.5 2.5H3C2.72 2.5 2.5 2.72 2.5 3V13C2.5 13.28 2.72 13.5 3 13.5H6.5" />
      <path d="M6.5 8H13.5M10.5 5L13.5 8L10.5 11" />
    </svg>
  );
}

export function CalendarMark({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <rect x="2" y="3.5" width="12" height="10.5" rx="1.5" />
      <path d="M2 6.5H14M5 2V4M11 2V4" />
    </svg>
  );
}

export function CommentMark({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <path d="M2.5 3H13.5C13.78 3 14 3.22 14 3.5V10.5C14 10.78 13.78 11 13.5 11H6.5L3 13.5V11H2.5C2.22 11 2 10.78 2 10.5V3.5C2 3.22 2.22 3 2.5 3Z" />
    </svg>
  );
}

export function SubtaskBoxMark({ checked = false, className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <rect x="2.25" y="2.25" width="11.5" height="11.5" rx="3" />
      {checked && <path d="M5.2 8.2L7.2 10.2L11 6" />}
    </svg>
  );
}

export function RefreshMark({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 16 16" className={className} {...baseProps}>
      <path d="M13 4.5C11.8 3.1 10 2.3 8 2.3C4.8 2.3 2.3 4.8 2.3 8C2.3 11.2 4.8 13.7 8 13.7C10.7 13.7 12.9 11.9 13.5 9.4" />
      <path d="M10.5 4.8H13.5V1.8" />
    </svg>
  );
}
