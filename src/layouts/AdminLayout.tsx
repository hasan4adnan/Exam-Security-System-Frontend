import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './AdminLayout.css'

const AdminLayout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <h2>Exam Security</h2>
          <span className="role-badge admin">ADMIN</span>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/admin/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>📊</span> Dashboard
          </NavLink>
          <NavLink to="/admin/exams" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>📝</span> Exams
          </NavLink>
          <NavLink to="/admin/rooms" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>🏢</span> Rooms
          </NavLink>
          <NavLink to="/admin/sessions" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>📅</span> Sessions
          </NavLink>
          <NavLink to="/admin/students" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>👥</span> Students
          </NavLink>
          <NavLink to="/admin/seating" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>🪑</span> Seating Plan
          </NavLink>
          <NavLink to="/admin/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>📈</span> Reports
          </NavLink>
        </nav>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-content">
            <h1>Admin Panel</h1>
            <div className="topbar-right">
              <span className="user-info">Welcome, {user?.username}</span>
              <button onClick={handleLogout} className="logout-btn">
                Logout
              </button>
            </div>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout

