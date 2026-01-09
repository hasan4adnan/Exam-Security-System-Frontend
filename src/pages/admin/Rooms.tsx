import { useState, useEffect } from 'react'
import { roomsApi, Room } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import DataTable, { Column } from '../../components/DataTable'
import ModalForm from '../../components/ModalForm'
import '../admin/Exams.css'

const Rooms = () => {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [formData, setFormData] = useState({ name: '', building: '', capacity: '' })
  const [submitting, setSubmitting] = useState(false)
  const { showToast } = useToast()

  useEffect(() => {
    fetchRooms()
  }, [])

  const fetchRooms = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await roomsApi.getAll()
      setRooms(response.data || [])
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch rooms'
      setError(message)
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
    setEditingRoom(null)
    setFormData({ name: '', building: '', capacity: '' })
    setIsModalOpen(true)
  }

  const handleEdit = (room: Room) => {
    setEditingRoom(room)
    setFormData({ name: room.name, building: room.building, capacity: room.capacity.toString() })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this room?')) return

    try {
      await roomsApi.delete(id)
      showToast('Room deleted successfully', 'success')
      fetchRooms()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to delete room'
      showToast(`Error: ${message}`, 'error')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.building.trim() || !formData.capacity.trim()) {
      showToast('Please fill in all fields', 'error')
      return
    }

    const capacity = parseInt(formData.capacity)
    if (isNaN(capacity) || capacity <= 0) {
      showToast('Capacity must be a positive number', 'error')
      return
    }

    try {
      setSubmitting(true)
      const data = {
        name: formData.name,
        building: formData.building,
        capacity,
      }
      if (editingRoom) {
        await roomsApi.update(editingRoom.id, data)
        showToast('Room updated successfully', 'success')
      } else {
        await roomsApi.create(data)
        showToast('Room created successfully', 'success')
      }
      setIsModalOpen(false)
      fetchRooms()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to save room'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSort = (key: string, direction: 'asc' | 'desc') => {
    if (!rooms || rooms.length === 0) return
    const sorted = [...(rooms || [])].sort((a, b) => {
      const aVal = a[key as keyof Room]
      const bVal = b[key as keyof Room]
      if (aVal < bVal) return direction === 'asc' ? -1 : 1
      if (aVal > bVal) return direction === 'asc' ? 1 : -1
      return 0
    })
    setRooms(sorted)
  }

  const columns: Column<Room>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
    },
    {
      key: 'building',
      header: 'Building',
      sortable: true,
    },
    {
      key: 'capacity',
      header: 'Capacity',
      sortable: true,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (room) => (
        <div className="action-buttons">
          <button onClick={() => handleEdit(room)} className="btn-edit" disabled={submitting}>
            Edit
          </button>
          <button onClick={() => handleDelete(room.id)} className="btn-delete" disabled={submitting}>
            Delete
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <h2>Admin – Rooms Management</h2>
        <button onClick={handleCreate} className="btn-primary" disabled={loading || submitting}>
          Create Room
        </button>
      </div>
      <p className="description">
        Here the admin will manage exam rooms and their configurations.
      </p>
      {error && <div className="error-message">Error: {error}</div>}
      <DataTable
        data={rooms}
        columns={columns}
        loading={loading}
        emptyMessage="No rooms found. Create your first room."
        onSort={handleSort}
      />
      <ModalForm
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRoom ? 'Edit Room' : 'Create Room'}
        onSubmit={handleSubmit}
        loading={submitting}
      >
        <div className="form-group">
          <label htmlFor="name">Name *</label>
          <input
            id="name"
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Enter room name"
            required
            disabled={submitting}
          />
        </div>
        <div className="form-group">
          <label htmlFor="building">Building *</label>
          <input
            id="building"
            type="text"
            value={formData.building}
            onChange={(e) => setFormData({ ...formData, building: e.target.value })}
            placeholder="Enter building name"
            required
            disabled={submitting}
          />
        </div>
        <div className="form-group">
          <label htmlFor="capacity">Capacity *</label>
          <input
            id="capacity"
            type="number"
            value={formData.capacity}
            onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
            placeholder="Enter capacity"
            min="1"
            required
            disabled={submitting}
          />
        </div>
      </ModalForm>
    </div>
  )
}

export default Rooms
