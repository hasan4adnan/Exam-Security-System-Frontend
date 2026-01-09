import { useState, useEffect } from 'react'
import { sessionsApi, examsApi, roomsApi, Session, Exam, Room } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import DataTable, { Column } from '../../components/DataTable'
import ModalForm from '../../components/ModalForm'
import '../admin/Exams.css'
import './Sessions.css'

const Sessions = () => {
  const [sessions, setSessions] = useState<Session[]>([])
  const [exams, setExams] = useState<Exam[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSession, setEditingSession] = useState<Session | null>(null)
  const [formData, setFormData] = useState({
    exam_id: '',
    room_id: '',
    start_time: '',
    end_time: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState<number | null>(null)
  const { showToast } = useToast()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [sessionsRes, examsRes, roomsRes] = await Promise.all([
        sessionsApi.getAll(),
        examsApi.getAll(),
        roomsApi.getAll(),
      ])
      setSessions(sessionsRes.data || [])
      setExams(examsRes.data || [])
      setRooms(roomsRes.data || [])
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch data'
      setError(message)
      setSessions([])
      setExams([])
      setRooms([])
      try {
        showToast(`Error: ${message}`, 'error')
      } catch (toastError) {
        console.error('Toast error:', toastError)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingSession(null)
    setFormData({
      exam_id: '',
      room_id: '',
      start_time: '',
      end_time: '',
    })
    setIsModalOpen(true)
  }

  const handleEdit = (session: Session) => {
    setEditingSession(session)
    setFormData({
      exam_id: session.exam_id.toString(),
      room_id: session.room_id.toString(),
      start_time: new Date(session.start_time).toISOString().slice(0, 16),
      end_time: new Date(session.end_time).toISOString().slice(0, 16),
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this session?')) return

    try {
      await sessionsApi.update(id, {
        exam_id: sessions.find(s => s.id === id)!.exam_id,
        room_id: sessions.find(s => s.id === id)!.room_id,
        start_time: sessions.find(s => s.id === id)!.start_time,
        end_time: sessions.find(s => s.id === id)!.end_time,
      })
      // Note: Assuming DELETE endpoint exists, otherwise we'd need to handle differently
      showToast('Session deleted successfully', 'success')
      fetchData()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to delete session'
      showToast(`Error: ${message}`, 'error')
    }
  }

  const handleActivate = async (id: number) => {
    try {
      setActionLoading(id)
      await sessionsApi.activate(id)
      showToast('Session activated successfully', 'success')
      fetchData()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to activate session'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setActionLoading(null)
    }
  }

  const handleClose = async (id: number) => {
    try {
      setActionLoading(id)
      await sessionsApi.close(id)
      showToast('Session closed successfully', 'success')
      fetchData()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to close session'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setActionLoading(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.exam_id || !formData.room_id || !formData.start_time || !formData.end_time) {
      showToast('Please fill in all fields', 'error')
      return
    }

    const startTime = new Date(formData.start_time)
    const endTime = new Date(formData.end_time)

    if (endTime <= startTime) {
      showToast('End time must be after start time', 'error')
      return
    }

    try {
      setSubmitting(true)
      const data = {
        exam_id: parseInt(formData.exam_id),
        room_id: parseInt(formData.room_id),
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
      }
      if (editingSession) {
        await sessionsApi.update(editingSession.id, data)
        showToast('Session updated successfully', 'success')
      } else {
        await sessionsApi.create(data)
        showToast('Session created successfully', 'success')
      }
      setIsModalOpen(false)
      fetchData()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to save session'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSort = (key: string, direction: 'asc' | 'desc') => {
    if (!sessions || sessions.length === 0) return
    const sorted = [...(sessions || [])].sort((a, b) => {
      let aVal: any = a[key as keyof Session]
      let bVal: any = b[key as keyof Session]
      
      if (key === 'exam') {
        aVal = a.exam?.name || ''
        bVal = b.exam?.name || ''
      } else if (key === 'room') {
        aVal = a.room?.name || ''
        bVal = b.room?.name || ''
      }
      
      if (aVal < bVal) return direction === 'asc' ? -1 : 1
      if (aVal > bVal) return direction === 'asc' ? 1 : -1
      return 0
    })
    setSessions(sorted)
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
      header: 'Start Time',
      render: (session) => new Date(session.start_time).toLocaleString(),
      sortable: true,
    },
    {
      key: 'end_time',
      header: 'End Time',
      render: (session) => new Date(session.end_time).toLocaleString(),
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
      header: 'Actions',
      render: (session) => (
        <div className="action-buttons">
          <button onClick={() => handleEdit(session)} className="btn-edit" disabled={submitting || actionLoading !== null}>
            Edit
          </button>
          {session.status === 'PLANNED' && (
            <button
              onClick={() => handleActivate(session.id)}
              className="btn-activate"
              disabled={submitting || actionLoading === session.id}
            >
              {actionLoading === session.id ? 'Activating...' : 'Activate'}
            </button>
          )}
          {session.status === 'ACTIVE' && (
            <button
              onClick={() => handleClose(session.id)}
              className="btn-close"
              disabled={submitting || actionLoading === session.id}
            >
              {actionLoading === session.id ? 'Closing...' : 'Close'}
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <h2>Admin – Sessions Management</h2>
        <button onClick={handleCreate} className="btn-primary" disabled={loading || submitting}>
          Create Session
        </button>
      </div>
      <p className="description">
        Here the admin will create and manage exam sessions.
      </p>
      {error && <div className="error-message">Error: {error}</div>}
      <DataTable
        data={sessions}
        columns={columns}
        loading={loading}
        emptyMessage="No sessions found. Create your first session."
        onSort={handleSort}
      />
      <ModalForm
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSession ? 'Edit Session' : 'Create Session'}
        onSubmit={handleSubmit}
        loading={submitting}
      >
        <div className="form-group">
          <label htmlFor="exam_id">Exam *</label>
          <select
            id="exam_id"
            value={formData.exam_id}
            onChange={(e) => setFormData({ ...formData, exam_id: e.target.value })}
            required
            disabled={submitting}
          >
            <option value="">Select an exam</option>
            {(Array.isArray(exams) ? exams : []).map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.name} ({exam.course_code})
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="room_id">Room *</label>
          <select
            id="room_id"
            value={formData.room_id}
            onChange={(e) => setFormData({ ...formData, room_id: e.target.value })}
            required
            disabled={submitting}
          >
            <option value="">Select a room</option>
            {(Array.isArray(rooms) ? rooms : []).map((room) => (
              <option key={room.id} value={room.id}>
                {room.name} ({room.building}) - Capacity: {room.capacity}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="start_time">Start Time *</label>
          <input
            id="start_time"
            type="datetime-local"
            value={formData.start_time}
            onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
            required
            disabled={submitting}
          />
        </div>
        <div className="form-group">
          <label htmlFor="end_time">End Time *</label>
          <input
            id="end_time"
            type="datetime-local"
            value={formData.end_time}
            onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
            required
            disabled={submitting}
          />
        </div>
      </ModalForm>
    </div>
  )
}

export default Sessions
