import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './ProctorLayout.css'

const ProctorLayout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="proctor-layout">
      <aside className="proctor-sidebar">
        <div className="sidebar-header">
          <h2>Exam Security</h2>
          <span className="role-badge proctor">PROCTOR</span>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/proctor/sessions" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>📅</span> Sessions
          </NavLink>
          <NavLink to="/proctor/checkin" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>✅</span> Check-In
          </NavLink>
          <NavLink to="/proctor/violations" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>⚠️</span> Violations
          </NavLink>
          <NavLink to="/proctor/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>📈</span> Reports
          </NavLink>
        </nav>
      </aside>
      <div className="proctor-main">
        <header className="proctor-topbar">
          <div className="topbar-content">
            <h1>Proctor Panel</h1>
            <div className="topbar-right">
              <span className="user-info">Welcome, {user?.username}</span>
              <button onClick={handleLogout} className="logout-btn">
                Logout
              </button>
            </div>
          </div>
        </header>
        <main className="proctor-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default ProctorLayout

