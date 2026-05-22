import React from 'react';

export const COLORS = ['#7c6af7','#4fd1a8','#f7836a','#f7c36a','#a8c4f7','#f7a8d4'];

export function Avatar({ name, color, size = 'md' }) {
  const initials = name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '??';
  const cls = size === 'sm' ? 'avatar avatar-sm' : size === 'lg' ? 'avatar avatar-lg' : 'avatar';
  return (
    <div className={cls} style={{ background: color + '22', color }}>
      {initials}
    </div>
  );
}

export function StatusBadge({ status }) {
  const map = { todo: ['badge-todo', 'To Do'], 'in-progress': ['badge-progress', 'In Progress'], done: ['badge-done', 'Done'] };
  const [cls, label] = map[status] || ['badge-todo', status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function PriorityLabel({ priority }) {
  const cls = priority === 'high' ? 'pri pri-high' : priority === 'med' ? 'pri pri-med' : 'pri pri-low';
  return <span className={cls}>{priority?.toUpperCase()}</span>;
}

export function ProgressBar({ value, color }) {
  return (
    <div className="progress-bar-track">
      <div className="progress-bar-fill" style={{ width: `${value}%`, background: color }} />
    </div>
  );
}

export function Spinner() {
  return <div className="spinner" />;
}

export function EmptyState({ icon, title, sub }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <div className="empty-title">{title}</div>
      {sub && <div className="empty-sub">{sub}</div>}
    </div>
  );
}

export function Alert({ msg, type = 'error' }) {
  if (!msg) return null;
  return <div className={`alert alert-${type}`}>{msg}</div>;
}

export function Modal({ title, onClose, footer, children }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">{title}</div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ColorPicker({ value, onChange }) {
  return (
    <div className="color-dots">
      {COLORS.map(c => (
        <div key={c} className={`color-dot ${value === c ? 'selected' : ''}`}
          style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}

export function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function isOverdue(due, status) {
  if (!due || status === 'done') return false;
  return due < new Date().toISOString().split('T')[0];
}

export function projectProgress(taskStats) {
  if (!taskStats || !taskStats.total) return 0;
  return Math.round((taskStats.done / taskStats.total) * 100);
}
