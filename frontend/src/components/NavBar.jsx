import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Box, LogOut, PackagePlus, Layers, ShieldAlert, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout, theme, toggleTheme } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? '/my-parcels' : '/'} className="brand-link">
          <div className="brand-cube">
            <Box size={20} strokeWidth={2.4} />
          </div>
          <div className="brand-text">
            <span className="brand-name">SwiftParcel</span>
            <span className="brand-tag">3D LOGISTICS ENGINE</span>
          </div>
        </Link>

        <nav className="nav-links">
          {!token && (
            <Link to="/" className={isActive('/')}>
              Portal Login
            </Link>
          )}

          {token && (
            <>
              <Link to="/book" className={isActive('/book')}>
                <PackagePlus size={16} />
                <span>Book Parcel</span>
              </Link>
              <Link to="/my-parcels" className={isActive('/my-parcels')}>
                <Layers size={16} />
                <span>My Parcels</span>
              </Link>
              {role === 'agent' && (
                <Link to="/agent" className={isActive('/agent')}>
                  <ShieldAlert size={16} />
                  <span>Agent Panel</span>
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'obsidian' ? 'Solaris Day' : 'Obsidian Gold'} theme`}
          >
            {theme === 'obsidian' ? <Sun size={16} /> : <Moon size={16} />}
            <span className="hide-sm">{theme === 'obsidian' ? 'Solaris' : 'Obsidian'}</span>
          </button>

          {token && (
            <div className="user-pill">
              <span className={`role-chip role-${role}`}>{role}</span>
              <span className="user-name hide-sm">{customer?.name || 'User'}</span>
              <button type="button" onClick={handleLogout} className="logout-btn" title="Sign out">
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
