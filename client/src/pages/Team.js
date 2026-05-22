import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { Modal, Alert, Spinner, EmptyState } from '../components/UI';
import { getUsers, updateUserRole, deleteUser } from '../api';
import { register } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Team() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Member' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => getUsers().then(r => setUsers(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  if (user.role !== 'Admin') return (
    <Layout title="Team">
      <EmptyState icon="🔒" title="Admin access required" sub="Only admins can view this page" />
    </Layout>
  );

  const handleRoleToggle = async (u) => {
    const newRole = u.role === 'Admin' ? 'Member' : 'Admin';
    await updateUserRole(u.id, newRole);
    setUsers(us => us.map(x => x.id === u.id ? { ...x, role: newRole } : x));
  };

  const handleDelete = async (uid) => {
    if (!window.confirm('Remove this user from the team?')) return;
    await deleteUser(uid);
    setUsers(us => us.filter(x => x.id !== uid));
  };

  const handleInvite = async () => {
    setError(''); setSuccess('');
    if (!form.name.trim()) return setError('Name is required');
    if (!form.email || !form.email.includes('@')) return setError('Valid email required');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    setSaving(true);
    try {
      await register(form);
      setSuccess(`${form.name} has been added to the team!`);
      setForm({ name: '', email: '', password: '', role: 'Member' });
      load();
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to invite user');
    } finally { setSaving(false); }
  };

  return (
    <Layout title="Team"
      actions={<button className="btn btn-primary" onClick={() => { setShowInvite(true); setError(''); setSuccess(''); }}>+ Invite Member</button>}>
      {loading
        ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner /></div>
        : <div className="card">
            <div className="section-header">
              <div className="section-title">Team Members ({users.length})</div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Member</th><th>Email</th><th>Role</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td>
                        <div className="flex items-center gap-12">
                          <div className="avatar" style={{ background: u.color + '22', color: u.color }}>{u.avatar}</div>
                          <span style={{ fontWeight: 500 }}>{u.name}{u.id === user.id ? ' (you)' : ''}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: 13, color: 'var(--muted)' }}>{u.email}</td>
                      <td><span className={`badge ${u.role === 'Admin' ? 'badge-admin' : 'badge-member'}`}>{u.role}</span></td>
                      <td>
                        {u.id !== user.id && (
                          <div className="flex gap-8">
                            <button className="btn btn-ghost btn-xs" onClick={() => handleRoleToggle(u)}>
                              {u.role === 'Admin' ? 'Make Member' : 'Make Admin'}
                            </button>
                            <button className="btn btn-danger btn-xs" onClick={() => handleDelete(u.id)}>Remove</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>}

      {showInvite && (
        <Modal title="Invite Team Member" onClose={() => setShowInvite(false)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setShowInvite(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleInvite} disabled={saving}>
              {saving ? 'Adding...' : 'Add Member'}
            </button>
          </>}>
          <div className="form-grid">
            <Alert msg={error} type="error" />
            <Alert msg={success} type="success" />
            <div className="field"><label>Full Name *</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Jane Doe" /></div>
            <div className="field"><label>Email *</label><input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="jane@company.com" /></div>
            <div className="field"><label>Password *</label><input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Min 6 characters" /></div>
            <div className="field"><label>Role</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                <option value="Member">Member</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
