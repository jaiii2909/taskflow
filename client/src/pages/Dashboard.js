import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { Spinner, StatusBadge, PriorityLabel, fmtDate, isOverdue } from '../components/UI';
import { getDashboardStats, getProjects, getTasks } from '../api';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([getDashboardStats(), getProjects(), getTasks()])
      .then(([s, p, t]) => {
        setStats(s.data);
        setProjects(p.data.slice(0, 4));
        setTasks(t.data.slice(0, 8));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <Layout title="Dashboard">
      <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner /></div>
    </Layout>
  );

  const s = stats?.tasks || {};

  return (
    <Layout title="Dashboard">
      {/* Stats */}
      <div className="stats-grid">
        {[
          { label: 'Projects', value: stats?.projects || 0, color: 'var(--accent)', sub: 'Active workspaces' },
          { label: 'In Progress', value: s.in_progress || 0, color: 'var(--accent)', sub: 'Active tasks' },
          { label: 'Completed', value: s.done || 0, color: 'var(--success)', sub: 'Tasks done' },
          { label: 'Overdue', value: s.overdue || 0, color: s.overdue > 0 ? 'var(--danger)' : 'var(--success)', sub: s.overdue > 0 ? 'Needs attention' : 'All on track' },
        ].map(({ label, value, color, sub }) => (
          <div key={label} className="stat-card">
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{ color }}>{value}</div>
            <div className="stat-sub">{sub}</div>
          </div>
        ))}
      </div>

      {/* Two columns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Projects */}
        <div className="card">
          <div className="section-header">
            <div className="section-title">Projects</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')}>View all</button>
          </div>
          {projects.length === 0
            ? <div style={{ color: 'var(--muted)', fontSize: 13 }}>No projects yet</div>
            : projects.map(p => {
                const total = p.task_stats?.total || 0;
                const done = p.task_stats?.done || 0;
                const pct = total ? Math.round(done / total * 100) : 0;
                return (
                  <div key={p.id} style={{ marginBottom: 14, cursor: 'pointer' }} onClick={() => navigate(`/projects/${p.id}`)}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-8">
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: p.color }} />
                        <span style={{ fontSize: 14, fontWeight: 500 }}>{p.name}</span>
                      </div>
                      <span className="text-muted text-sm">{pct}%</span>
                    </div>
                    <div className="progress-bar-track" style={{ marginTop: 6 }}>
                      <div className="progress-bar-fill" style={{ width: `${pct}%`, background: p.color }} />
                    </div>
                  </div>
                );
              })}
        </div>

        {/* Task status */}
        <div className="card">
          <div className="section-header"><div className="section-title">Task Breakdown</div></div>
          {[
            ['To Do', s.todo || 0, 'var(--muted)'],
            ['In Progress', s.in_progress || 0, 'var(--accent)'],
            ['Done', s.done || 0, 'var(--success)'],
            ['Overdue', s.overdue || 0, 'var(--danger)'],
          ].map(([label, count, color]) => (
            <div key={label}>
              <div className="flex items-center justify-between" style={{ marginBottom: 4 }}>
                <div className="flex items-center gap-8">
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                  <span style={{ fontSize: 13, color: 'var(--muted)' }}>{label}</span>
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, color }}>{count}</span>
              </div>
              <div style={{ height: 4, background: 'rgba(42,42,56,.8)', borderRadius: 2, marginBottom: 12, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${s.total ? Math.round(count / s.total * 100) : 0}%`, background: color, borderRadius: 2 }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent tasks */}
      <div className="card mt-16">
        <div className="section-header">
          <div className="section-title">Recent Tasks</div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/tasks')}>View all</button>
        </div>
        {tasks.length === 0
          ? <div style={{ color: 'var(--muted)', fontSize: 13 }}>No tasks yet</div>
          : <div className="table-wrap">
              <table>
                <thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Due</th></tr></thead>
                <tbody>
                  {tasks.map(t => {
                    const od = isOverdue(t.due_date, t.status);
                    return (
                      <tr key={t.id} className={od ? 'row-overdue' : ''}>
                        <td style={{ fontWeight: 500, maxWidth: 220 }} className="truncate">{t.title}</td>
                        <td><span style={{ color: t.project_color, fontSize: 12, fontWeight: 600 }}>{t.project_name}</span></td>
                        <td><StatusBadge status={t.status} /></td>
                        <td><PriorityLabel priority={t.priority} /></td>
                        <td style={{ fontSize: 12, color: od ? 'var(--danger)' : 'var(--muted)' }}>
                          {od ? '⚠ ' : ''}{fmtDate(t.due_date)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>}
      </div>
    </Layout>
  );
}
