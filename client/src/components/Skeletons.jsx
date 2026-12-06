
import React from 'react';

const skeletonBase = {
  backgroundColor: 'var(--skeleton-base, var(--surface-secondary))',
  border: '1px solid var(--border-color)',
};

const skeletonLine = {
  backgroundColor: 'var(--skeleton-highlight, var(--border-color))',
};

export function SummarySkeleton() {
  return (
    <div
      aria-label="Loading summary"
      aria-busy="true"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-6"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="nebula-glass-panel rounded-2xl p-4 space-y-3 animate-pulse"
          style={skeletonBase}
        >
          <div className="h-3 w-20 rounded" style={skeletonLine} />
          <div className="h-7 w-14 rounded" style={skeletonLine} />
        </div>
      ))}
    </div>
  );
}

export function BoardSkeleton() {
  return (
    <div
      aria-label="Loading board"
      aria-busy="true"
      className="grid grid-cols-1 md:grid-cols-3 gap-5"
    >
      {Array.from({ length: 3 }).map((_, colIdx) => (
        <div
          key={colIdx}
          className="nebula-glass-panel rounded-2xl p-4 space-y-3 min-h-[420px] animate-pulse"
          style={skeletonBase}
        >
          <div
            className="h-9 rounded-xl"
            style={skeletonLine}
          />

          {Array.from({ length: 3 }).map((__, cardIdx) => (
            <div
              key={cardIdx}
              className="rounded-xl p-4 space-y-2.5"
              style={skeletonBase}
            >
              <div className="h-3.5 w-16 rounded" style={skeletonLine} />
              <div className="h-4 w-3/4 rounded" style={skeletonLine} />
              <div className="h-3 w-full rounded" style={skeletonLine} />
              <div className="h-3 w-1/2 rounded" style={skeletonLine} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function AnalyticsSkeleton() {
  return (
    <div
      aria-label="Loading analytics"
      aria-busy="true"
      className="space-y-6 animate-pulse"
    >
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className="nebula-glass-panel rounded-2xl p-5 space-y-2.5"
            style={skeletonBase}
          >
            <div className="h-3 w-20 rounded" style={skeletonLine} />
            <div className="h-8 w-14 rounded" style={skeletonLine} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div
          className="h-80 nebula-glass-panel rounded-2xl p-6"
          style={skeletonBase}
        />
        <div
          className="h-80 nebula-glass-panel rounded-2xl p-6"
          style={skeletonBase}
        />
      </div>
    </div>
  );
}
