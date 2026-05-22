import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { ProjectModal, TaskModal, MembersModal } from '../components/Modals';
import { Spinner, StatusBadge, PriorityLabel, EmptyState, fmtDate, isOverdue, projectProgress } from '../components/UI';
import { getProject, updateProject, deleteProject, getTasks, createTask, updateTask, deleteTask, patchTaskStatus, getUsers, updateProjectMembers } from '../api';
import { useAuth } from '../context/AuthContext';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // 'edit-project' | 'new-task' | 'edit-task' | 'members'
  const [editTask, setEditTask] = useState(null);

  const load = useCallback(() => {
    Promise.all([getProject(id), getTasks({ projectId: id }), getUsers()])
      .then(([p, t, u]) => { setProject(p.data); setTasks(t.data); setUsers(u.data); })
      .catch(() => navigate('/projects'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Layout title="Project"><div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner /></div></Layout>;
  if (!project) return null;

  const canManage = user.role === 'Admin' || project.owner_id === user.id;
  const pct = projectProgress(project.task_stats);
  const s = project.task_stats || {};

  const handleUpdateProject = async (data) => {
    const res = await updateProject(id, data);
    setProject(res.data);
  };
  const handleDeleteProject = async () => {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    await deleteProject(id);
    navigate('/projects');
  };
  const handleCreateTask = async (data) => {
    const res = await createTask(data);
    setTasks(t => [res.data, ...t]);
    load(); // refresh stats
  };
  const handleUpdateTask = async (data) => {
    const res = await updateTask(editTask.id, data);
    setTasks(t => t.map(x => x.id === editTask.id ? res.data : x));
    load();
  };
  const handleDeleteTask = async (tid) => {
    if (!window.confirm('Delete this task?')) return;
    await deleteTask(tid);
    setTasks(t => t.filter(x => x.id !== tid));
    load();
  };
  const handleToggle = async (task) => {
    const newStatus = task.status === 'done' ? 'todo' : 'done';
    const res = await patchTaskStatus(task.id, newStatus);
    setTasks(t => t.map(x => x.id === task.id ? res.data : x));
    load();
  };
  const handleMembers = async (memberIds) => {
    const res = await updateProjectMembers(id, memberIds);
    setProject(res.data);
  };

  return (
    <Layout title={project.name}
      actions={<>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')}>← Back</button>
        {canManage && <button className="btn btn-primary" onClick={() => setModal('new-task')}>+ New Task</button>}
      </>}>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20, alignItems: 'start' }}>
        {/* Left */}
        <div>
          {/* Project header */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="flex items-center gap-12" style={{ marginBottom: 16 }}>
              <div style={{ width: 14, height: 14, borderRadius: '50%', background: project.color, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 18, fontWeight: 700 }}>{project.name}</div>
                <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>{project.description || 'No description'}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 700, color: project.color }}>{pct}%</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>complete</div>
              </div>
            </div>
            <div className="progress-bar-track" style={{ height: 6 }}>
              <div className="progress-bar-fill" style={{ width: `${pct}%`, background: project.color }} />
            </div>
            <div className="flex gap-8 flex-wrap" style={{ marginTop: 14 }}>
              {[['Total', s.total || 0, 'var(--muted)'], ['To Do', s.todo || 0, 'var(--muted)'], ['In Progress', s.in_progress || 0, 'var(--accent)'], ['Done', s.done || 0, 'var(--success)']].map(([l, v, c]) => (
                <div key={l} style={{ textAlign: 'center', padding: '8px 16px', background: 'rgba(42,42,56,.5)', borderRadius: 8 }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: c }}>{v}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Tasks */}
          <div className="card">
            <div className="section-header">
              <div className="section-title">Tasks ({tasks.length})</div>
            </div>
            {tasks.length === 0
              ? <EmptyState icon="✓" title="No tasks yet" sub={canManage ? 'Add tasks to track progress' : 'No tasks assigned yet'} />
              : <div className="table-wrap">
                  <table>
                    <thead><tr><th style={{ width: 30 }}></th><th>Task</th><th>Assignee</th><th>Status</th><th>Priority</th><th>Due</th>{canManage && <th>Actions</th>}</tr></thead>
                    <tbody>
                      {tasks.map(t => {
                        const od = isOverdue(t.due_date, t.status);
                        return (
                          <tr key={t.id} className={od ? 'row-overdue' : ''}>
                            <td>
                              <div className={`task-check ${t.status === 'done' ? 'done' : ''}`} onClick={() => handleToggle(t)}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {t.status === 'done' && <span style={{ color: '#fff', fontSize: 10, fontWeight: 700 }}>✓</span>}
                              </div>
                            </td>
                            <td style={{ fontWeight: 500 }}>{t.title}</td>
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
                            {canManage && (
                              <td>
                                <div className="flex gap-8">
                                  <button className="btn btn-ghost btn-xs" onClick={() => { setEditTask(t); setModal('edit-task'); }}>Edit</button>
                                  <button className="btn btn-danger btn-xs" onClick={() => handleDeleteTask(t.id)}>Del</button>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>}
          </div>
        </div>

        {/* Right panel */}
        <div>
          <div className="card" style={{ marginBottom: 14 }}>
            <div className="section-title" style={{ marginBottom: 12 }}>Team</div>
            {(project.members || []).map(m => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderBottom: '1px solid rgba(42,42,56,.6)' }}>
                <div className="avatar" style={{ background: m.color + '22', color: m.color }}>{m.avatar}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{m.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{tasks.filter(t => t.assignee_id === m.id).length} tasks</div>
                </div>
                <span className={`badge ${m.role === 'Admin' ? 'badge-admin' : 'badge-member'}`}>{m.role}</span>
              </div>
            ))}
            {canManage && (
              <button className="btn btn-ghost btn-sm w-full" style={{ marginTop: 10, justifyContent: 'center' }} onClick={() => setModal('members')}>
                Manage Members
              </button>
            )}
          </div>

          {canManage && (
            <div className="card">
              <div className="section-title" style={{ marginBottom: 12 }}>Details</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 2 }}>Owner</div>
                  <div style={{ fontSize: 13 }}>{project.members?.find(m => m.id === project.owner_id)?.name || '—'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 2 }}>Created</div>
                  <div style={{ fontSize: 13 }}>{fmtDate(project.created_at)}</div>
                </div>
              </div>
              <hr className="divider" />
              <div className="flex gap-8">
                <button className="btn btn-ghost btn-sm" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setModal('edit-project')}>Edit</button>
                <button className="btn btn-danger btn-sm" style={{ flex: 1, justifyContent: 'center' }} onClick={handleDeleteProject}>Delete</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {modal === 'edit-project' && <ProjectModal project={project} onClose={() => setModal(null)} onSave={handleUpdateProject} />}
      {modal === 'new-task' && <TaskModal onClose={() => setModal(null)} onSave={handleCreateTask} projects={[project]} users={users} defaultProjectId={id} />}
      {modal === 'edit-task' && editTask && <TaskModal task={editTask} onClose={() => { setModal(null); setEditTask(null); }} onSave={handleUpdateTask} projects={[project]} users={users} defaultProjectId={id} />}
      {modal === 'members' && <MembersModal project={project} users={users} onClose={() => setModal(null)} onSave={handleMembers} />}
    </Layout>
  );
}
