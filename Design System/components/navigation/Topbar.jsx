import React from 'react';
import { Button } from '../core/Button.jsx';

export function Topbar({ userName, onProfile, onLogout, alarm = false, actions, children, style }) {
  return (
    <header style={{
      display: 'flex', alignItems: 'center', gap: 12,
      height: 'var(--il-header-height)', padding: '0 12px', boxSizing: 'border-box',
      borderBottom: '1px solid ' + (alarm ? 'var(--el-color-danger-dark-2)' : 'var(--il-border-hairline)'),
      background: alarm ? 'var(--el-color-danger)' : 'var(--el-bg-color)', position: 'sticky', top: 0, zIndex: 10,
      fontFamily: 'var(--il-font-sans)', ...style
    }}>
      {children}
      <div style={{ flex: 1 }} />
      {actions}
      {userName && <Button size="small" text onClick={onProfile} style={alarm ? { color: 'var(--el-color-white)' } : undefined}>{userName}</Button>}
      <Button size="small" onClick={onLogout}>Logout</Button>
    </header>
  );
}
