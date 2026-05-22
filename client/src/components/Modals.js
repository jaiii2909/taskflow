import React, { useState } from 'react';
import { Modal, Alert, ColorPicker } from './UI';

// ── PROJECT MODAL ──
export function ProjectModal({ onClose, onSave, project }) {
  const [name, setName] = useState(project?.name || '');
  const [desc, setDesc] = useState(project?.description || '');
  const [color, setColor] = useState(project?.color || '#7c6af7');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) return setError('Project name is required');
    setSaving(true);
    try {
      await onSave({ name: name.trim(), description: desc, color });
      onClose();
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to save project');
    } finally { setSaving(false); }
  };

  return (
    <Modal title={project ? 'Edit Project' : 'New Project'} onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : project ? 'Save Changes' : 'Create Project'}
        </button>
      </>}>
      <div className="form-grid">
        <Alert msg={error} />
        <div className="field">
          <label>Project Name *</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Website Redesign" maxLength={60} autoFocus />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="What is this project about?" />
        </div>
        <div className="field">
          <label>Color</label>
          <ColorPicker value={color} onChange={setColor} />
        </div>
      </div>
    </Modal>
  );
}

// ── TASK MODAL ──
export function TaskModal({ onClose, onSave, task, projects, users, defaultProjectId }) {
  const [title, setTitle] = useState(task?.title || '');
  const [desc, setDesc] = useState(task?.description || '');
  const [projectId, setProjectId] = useState(task?.project_id || defaultProjectId || projects[0]?.id || '');
  const [assigneeId, setAssigneeId] = useState(task?.assignee_id || '');
  const [status, setStatus] = useState(task?.status || 'todo');
  const [priority, setPriority] = useState(task?.priority || 'med');
  const [dueDate, setDueDate] = useState(task?.due_date || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) return setError('Task title is required');
    if (!projectId) return setError('Project is required');
    setSaving(true);
    try {
      await onSave({ title: title.trim(), description: desc, projectId, assigneeId: assigneeId || null, status, priority, dueDate: dueDate || null });
      onClose();
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to save task');
    } finally { setSaving(false); }
  };

  return (
    <Modal title={task ? 'Edit Task' : 'New Task'} onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : task ? 'Save Changes' : 'Create Task'}
        </button>
      </>}>
      <div className="form-grid">
        <Alert msg={error} />
        <div className="field">
          <label>Task Title *</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs to be done?" autoFocus />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="More details..." />
        </div>
        <div className="form-row">
          <div className="field">
            <label>Project *</label>
            <select value={projectId} onChange={e => setProjectId(e.target.value)}>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Assignee</label>
            <select value={assigneeId} onChange={e => setAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="field">
            <label>Status</label>
            <select value={status} onChange={e => setStatus(e.target.value)}>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div className="field">
            <label>Priority</label>
            <select value={priority} onChange={e => setPriority(e.target.value)}>
              <option value="low">Low</option>
              <option value="med">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label>Due Date</label>
          <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
        </div>
      </div>
    </Modal>
  );
}

// ── MEMBERS MODAL ──
export function MembersModal({ onClose, onSave, project, users }) {
  const [selected, setSelected] = useState(new Set(project.members.map(m => m.id)));
  const [saving, setSaving] = useState(false);

  const toggle = (uid) => {
    if (uid === project.owner_id) return; // owner always in
    const next = new Set(selected);
    next.has(uid) ? next.delete(uid) : next.add(uid);
    setSelected(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave([...selected]);
      onClose();
    } catch (e) { console.error(e); } finally { setSaving(false); }
  };

  return (
    <Modal title="Manage Members" onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Members'}
        </button>
      </>}>
      <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>
        Toggle members for <strong style={{ color: 'var(--text)' }}>{project.name}</strong>
      </div>
      {users.map(u => (
        <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid rgba(42,42,56,.6)' }}>
          <div className="avatar" style={{ background: u.color + '22', color: u.color }}>
            {u.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 500 }}>{u.name}{u.id === project.owner_id ? ' (owner)' : ''}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>{u.role}</div>
          </div>
          <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggle(u.id)}
            disabled={u.id === project.owner_id} style={{ width: 16, height: 16, cursor: 'pointer' }} />
        </div>
      ))}
    </Modal>
  );
}
