import { useDemoMode } from '../../contexts/DemoModeContext'
import './Page.css'
import '../admin/Exams.css'

const AdminDashboard = () => {
  const { isDemoMode, toggleDemoMode } = useDemoMode()

  return (
    <div className="page">
      <div className="page-header">
        <h2>Admin – Dashboard</h2>
      </div>
      <p className="description">
        Here the admin will view system overview, statistics, and quick actions.
      </p>
      
      <div style={{
        marginTop: '32px',
        padding: '20px',
        backgroundColor: '#f9fafb',
        borderRadius: '8px',
        border: '1px solid #e5e7eb',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
        }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1f2937' }}>
              Demo Mode
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: '#6b7280' }}>
              {isDemoMode 
                ? 'Demo mode is enabled. ML_UNAVAILABLE errors will be allowed, and backend errors will be replaced with success responses.'
                : 'Enable demo mode to make the system more resilient for demonstrations.'}
            </p>
          </div>
          <label style={{
            position: 'relative',
            display: 'inline-block',
            width: '52px',
            height: '28px',
          }}>
            <input
              type="checkbox"
              checked={isDemoMode}
              onChange={toggleDemoMode}
              style={{
                opacity: 0,
                width: 0,
                height: 0,
              }}
            />
            <span style={{
              position: 'absolute',
              cursor: 'pointer',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: isDemoMode ? '#10b981' : '#9ca3af',
              borderRadius: '28px',
              transition: 'background-color 0.3s',
            }}>
              <span style={{
                position: 'absolute',
                content: '""',
                height: '22px',
                width: '22px',
                left: '3px',
                bottom: '3px',
                backgroundColor: 'white',
                borderRadius: '50%',
                transition: 'transform 0.3s',
                transform: isDemoMode ? 'translateX(24px)' : 'translateX(0)',
              }}></span>
            </span>
          </label>
        </div>
        {isDemoMode && (
          <div style={{
            padding: '12px',
            backgroundColor: '#dbeafe',
            borderRadius: '6px',
            border: '1px solid #93c5fd',
            fontSize: '13px',
            color: '#1e40af',
          }}>
            <strong>Demo Mode Active:</strong> The system will handle errors gracefully and allow ML_UNAVAILABLE responses.
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard

