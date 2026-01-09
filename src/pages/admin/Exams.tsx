import { useState, useEffect } from 'react'
import { examsApi, Exam } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import DataTable, { Column } from '../../components/DataTable'
import ModalForm from '../../components/ModalForm'
import './Exams.css'

const Exams = () => {
  const [exams, setExams] = useState<Exam[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingExam, setEditingExam] = useState<Exam | null>(null)
  const [formData, setFormData] = useState({ name: '', course_code: '' })
  const [submitting, setSubmitting] = useState(false)
  const { showToast } = useToast()

  useEffect(() => {
    fetchExams()
  }, [])

  const fetchExams = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await examsApi.getAll()
      setExams(response.data || [])
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch exams'
      setError(message)
      // Set empty array on error so page still renders
      setExams([])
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
    setEditingExam(null)
    setFormData({ name: '', course_code: '' })
    setIsModalOpen(true)
  }

  const handleEdit = (exam: Exam) => {
    setEditingExam(exam)
    setFormData({ name: exam.name, course_code: exam.course_code })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this exam?')) return

    try {
      await examsApi.delete(id)
      showToast('Exam deleted successfully', 'success')
      fetchExams()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to delete exam'
      showToast(`Error: ${message}`, 'error')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.course_code.trim()) {
      showToast('Please fill in all fields', 'error')
      return
    }

    try {
      setSubmitting(true)
      if (editingExam) {
        await examsApi.update(editingExam.id, formData)
        showToast('Exam updated successfully', 'success')
      } else {
        await examsApi.create(formData)
        showToast('Exam created successfully', 'success')
      }
      setIsModalOpen(false)
      fetchExams()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to save exam'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSort = (key: string, direction: 'asc' | 'desc') => {
    if (!exams || exams.length === 0) return
    const sorted = [...(exams || [])].sort((a, b) => {
      const aVal = a[key as keyof Exam]
      const bVal = b[key as keyof Exam]
      if (aVal < bVal) return direction === 'asc' ? -1 : 1
      if (aVal > bVal) return direction === 'asc' ? 1 : -1
      return 0
    })
    setExams(sorted)
  }

  const columns: Column<Exam>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
    },
    {
      key: 'course_code',
      header: 'Course Code',
      sortable: true,
    },
    {
      key: 'created_at',
      header: 'Created At',
      render: (exam) => new Date(exam.created_at).toLocaleDateString(),
      sortable: true,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (exam) => (
        <div className="action-buttons">
          <button onClick={() => handleEdit(exam)} className="btn-edit" disabled={submitting}>
            Edit
          </button>
          <button onClick={() => handleDelete(exam.id)} className="btn-delete" disabled={submitting}>
            Delete
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <h2>Admin – Exams Management</h2>
        <button onClick={handleCreate} className="btn-primary" disabled={loading || submitting}>
          Create Exam
        </button>
      </div>
      <p className="description">
        Here the admin will create and manage exams.
      </p>
      {error && <div className="error-message">Error: {error}</div>}
      <DataTable
        data={exams}
        columns={columns}
        loading={loading}
        emptyMessage="No exams found. Create your first exam."
        onSort={handleSort}
      />
      <ModalForm
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExam ? 'Edit Exam' : 'Create Exam'}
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
            placeholder="Enter exam name"
            required
            disabled={submitting}
          />
        </div>
        <div className="form-group">
          <label htmlFor="course_code">Course Code *</label>
          <input
            id="course_code"
            type="text"
            value={formData.course_code}
            onChange={(e) => setFormData({ ...formData, course_code: e.target.value })}
            placeholder="Enter course code"
            required
            disabled={submitting}
          />
        </div>
      </ModalForm>
    </div>
  )
}

export default Exams
