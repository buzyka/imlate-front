import React from 'react';

// Items align to the top: a tag or hint under one control must not move the others down.
export function FilterBar({ children, style }) {
  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start', ...style }}>{children}</div>
  );
}

export function FilterItem({ width = 'var(--il-filter-item-width)', children, style }) {
  return <div style={{ width, ...style }}>{children}</div>;
}
