import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { proctorApi, Session } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import DataTable, { Column } from '../../components/DataTable'
import StatusBadge from '../../components/StatusBadge'
import '../admin/Exams.css'

const ProctorSessions = () => {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const { showToast } = useToast()

  useEffect(() => {
    fetchSessions()
  }, [])

  const fetchSessions = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await proctorApi.getSessions()
      setSessions(Array.isArray(response.data) ? response.data : [])
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch sessions'
      setError(message)
      setSessions([])
      try {
        showToast(`Error: ${message}`, 'error')
      } catch (toastError) {
        console.error('Toast error:', toastError)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleStartCheckIn = (sessionId: number) => {
    navigate(`/proctor/checkin?sessionId=${sessionId}`)
  }


  const columns: Column<Session>[] = [
    {
      key: 'exam',
      header: 'Exam',
      render: (session) => session.exam?.name || `Exam #${session.exam_id}`,
      sortable: true,
    },
    {
      key: 'room',
      header: 'Room',
      render: (session) => session.room?.name || `Room #${session.room_id}`,
      sortable: true,
    },
    {
      key: 'start_time',
      header: 'Start',
      render: (session) => new Date(session.start_time).toLocaleString(),
      sortable: true,
    },
    {
      key: 'status',
      header: 'Status',
      render: (session) => <StatusBadge status={session.status} showBlink={session.status === 'ACTIVE'} />,
      sortable: true,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (session) => (
        <button
          onClick={() => handleStartCheckIn(session.id)}
          className="btn-primary"
          disabled={session.status !== 'ACTIVE'}
        >
          Start Check-In
        </button>
      ),
    },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <h2>Proctor – Sessions</h2>
      </div>
      <p className="description">
        Here the proctor will view and manage active exam sessions.
      </p>
      {error && <div className="error-message">Error: {error}</div>}
      <DataTable
        data={sessions}
        columns={columns}
        loading={loading}
        emptyMessage="No sessions available for check-in."
      />
    </div>
  )
}

export default ProctorSessions
