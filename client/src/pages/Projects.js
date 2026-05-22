import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { ProjectModal } from '../components/Modals';
import { Spinner, EmptyState, projectProgress } from '../components/UI';
import { getProjects, createProject } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const load = () => getProjects().then(r => setProjects(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const handleCreate = async (data) => {
    const res = await createProject(data);
    setProjects(p => [res.data, ...p]);
  };

  return (
    <Layout title="Projects"
      actions={<button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>}>
      {loading
        ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner /></div>
        : projects.length === 0
          ? <EmptyState icon="◫" title="No projects yet" sub="Create your first project to get started" />
          : <div className="projects-grid">
              {projects.map(p => {
                const pct = projectProgress(p.task_stats);
                const members = p.members || [];
                const s = p.task_stats || {};
                return (
                  <div key={p.id} className="project-card" onClick={() => navigate(`/projects/${p.id}`)}>
                    <div className="project-bar" style={{ background: p.color }} />
                    <div className="flex items-center justify-between" style={{ marginTop: 4 }}>
                      <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 15, fontWeight: 700 }}>{p.name}</div>
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4, marginBottom: 14 }}>{p.description || 'No description'}</div>
                    <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                      <span style={{ fontSize: 12, color: 'var(--muted)' }}>{s.total || 0} task{s.total !== 1 ? 's' : ''}</span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: p.color }}>{pct}%</span>
                    </div>
                    <div className="progress-bar-track">
                      <div className="progress-bar-fill" style={{ width: `${pct}%`, background: p.color }} />
                    </div>
                    <div className="flex items-center justify-between" style={{ marginTop: 12 }}>
                      <div className="flex" style={{ gap: 0 }}>
                        {members.slice(0, 4).map(m => (
                          <div key={m.id} className="avatar avatar-sm"
                            style={{ background: m.color + '22', color: m.color, marginLeft: -4, border: '2px solid var(--card)' }}>
                            {m.avatar}
                          </div>
                        ))}
                        {members.length > 4 && (
                          <div className="avatar avatar-sm" style={{ background: 'var(--border)', color: 'var(--muted)', marginLeft: -4, border: '2px solid var(--card)', fontSize: 9 }}>
                            +{members.length - 4}
                          </div>
                        )}
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--muted)' }}>{s.done || 0}/{s.total || 0} done</span>
                    </div>
                  </div>
                );
              })}
            </div>}

      {showModal && <ProjectModal onClose={() => setShowModal(false)} onSave={handleCreate} />}
    </Layout>
  );
}
