import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { TaskModal } from '../components/Modals';
import { Spinner, StatusBadge, PriorityLabel, EmptyState, fmtDate, isOverdue } from '../components/UI';
import { getTasks, createTask, updateTask, deleteTask, patchTaskStatus, getProjects, getUsers } from '../api';
import { useAuth } from '../context/AuthContext';

const FILTERS = [['all','All'],['todo','To Do'],['in-progress','In Progress'],['done','Done'],['overdue','Overdue']];

export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [editTask, setEditTask] = useState(null);

  const load = () => Promise.all([getTasks(), getProjects(), getUsers()])
    .then(([t, p, u]) => { setTasks(t.data); setProjects(p.data); setUsers(u.data); })
    .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const filtered = tasks.filter(t => {
    if (filter === 'todo' && t.status !== 'todo') return false;
    if (filter === 'in-progress' && t.status !== 'in-progress') return false;
    if (filter === 'done' && t.status !== 'done') return false;
    if (filter === 'overdue' && !isOverdue(t.due_date, t.status)) return false;
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleCreate = async (data) => { const res = await createTask(data); setTasks(t => [res.data, ...t]); };
  const handleUpdate = async (data) => { const res = await updateTask(editTask.id, data); setTasks(t => t.map(x => x.id === editTask.id ? res.data : x)); };
  const handleDelete = async (tid) => { if (!window.confirm('Delete this task?')) return; await deleteTask(tid); setTasks(t => t.filter(x => x.id !== tid)); };
  const handleToggle = async (task) => {
    const ns = task.status === 'done' ? 'todo' : 'done';
    const res = await patchTaskStatus(task.id, ns);
    setTasks(t => t.map(x => x.id === task.id ? res.data : x));
  };

  return (
    <Layout title="My Tasks"
      actions={<button className="btn btn-primary" onClick={() => setModal('new')}>+ New Task</button>}>
      {loading
        ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner /></div>
        : <>
            {/* Filters + search */}
            <div className="flex items-center justify-between flex-wrap gap-8" style={{ marginBottom: 16 }}>
              <div className="tabs">
                {FILTERS.map(([v, l]) => (
                  <button key={v} className={`tab-btn ${filter === v ? 'active' : ''}`} onClick={() => setFilter(v)}>{l}</button>
                ))}
              </div>
              <div className="search-wrap">
                <span className="search-icon">⌕</span>
                <input className="field input" placeholder="Search tasks..." value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 9, padding: '8px 12px 8px 32px', color: 'var(--text)', fontSize: 13 }} />
              </div>
            </div>

            <div className="card">
              {filtered.length === 0
                ? <EmptyState icon="✓" title="No tasks" sub="Change the filter or create a new task" />
                : <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th style={{ width: 30 }}></th>
                          <th>Task</th>
                          <th>Project</th>
                          <th>Assignee</th>
                          <th>Status</th>
                          <th>Priority</th>
                          <th>Due</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(t => {
                          const od = isOverdue(t.due_date, t.status);
                          const canEdit = user.role === 'Admin' || t.assignee_id === user.id || t.created_by === user.id;
                          return (
                            <tr key={t.id} className={od ? 'row-overdue' : ''}>
                              <td>
                                <div className={`task-check ${t.status === 'done' ? 'done' : ''}`}
                                  onClick={() => handleToggle(t)}
                                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  {t.status === 'done' && <span style={{ color: '#fff', fontSize: 10, fontWeight: 700 }}>✓</span>}
                                </div>
                              </td>
                              <td style={{ fontWeight: 500, maxWidth: 220 }} className="truncate" title={t.title}>{t.title}</td>
                              <td><span style={{ color: t.project_color, fontSize: 12, fontWeight: 600 }}>{t.project_name}</span></td>
                              <td>
                                {t.assignee_id
                                  ? <div className="flex items-center gap-8">
                                      <div className="avatar avatar-sm" style={{ background: t.assignee_color + '22', color: t.assignee_color }}>{t.assignee_avatar}</div>
                                      <span style={{ fontSize: 12 }}>{t.assignee_name}</span>
                                    </div>
                                  : <span style={{ color: 'var(--muted)', fontSize: 12 }}>Unassigned</span>}
                              </td>
                              <td><StatusBadge status={t.status} /></td>
                              <td><PriorityLabel priority={t.priority} /></td>
                              <td style={{ fontSize: 12, color: od ? 'var(--danger)' : 'var(--muted)' }}>{od ? '⚠ ' : ''}{fmtDate(t.due_date)}</td>
                              <td>
                                <div className="flex gap-8">
                                  {canEdit && <button className="btn btn-ghost btn-xs" onClick={() => { setEditTask(t); setModal('edit'); }}>Edit</button>}
                                  {user.role === 'Admin' && <button className="btn btn-danger btn-xs" onClick={() => handleDelete(t.id)}>Del</button>}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>}
            </div>
          </>}

      {modal === 'new' && <TaskModal onClose={() => setModal(null)} onSave={handleCreate} projects={projects} users={users} />}
      {modal === 'edit' && editTask && <TaskModal task={editTask} onClose={() => { setModal(null); setEditTask(null); }} onSave={handleUpdate} projects={projects} users={users} />}
    </Layout>
  );
}
