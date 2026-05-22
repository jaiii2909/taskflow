import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children, title, actions }) {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/dashboard', icon: '⊞', label: 'Dashboard' },
    { to: '/projects', icon: '◫', label: 'Projects' },
    { to: '/tasks', icon: '✓', label: 'My Tasks' },
    ...(user?.role === 'Admin' ? [{ to: '/team', icon: '◎', label: 'Team' }] : []),
  ];

  const handleLogout = () => { logoutUser(); navigate('/login'); };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">Task<span>Flow</span></div>
        <nav className="nav-section">
          <div className="nav-label">Menu</div>
          {navItems.map(item => (
            <NavLink key={item.to} to={item.to}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar" style={{ background: user?.color + '22', color: user?.color }}>
              {user?.avatar}
            </div>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
          <button className="btn-logout" onClick={handleLogout}>Sign Out</button>
        </div>
      </aside>

      <div className="main-content">
        <div className="topbar">
          <div className="page-title">{title}</div>
          <div className="topbar-right">{actions}</div>
        </div>
        <div className="content fade-in">
          {children}
        </div>
      </div>
    </div>
  );
}
