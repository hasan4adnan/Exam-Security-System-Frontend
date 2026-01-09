import { useState, useEffect, useRef } from 'react'
import { studentsApi, Student } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import DataTable, { Column } from '../../components/DataTable'
import ModalForm from '../../components/ModalForm'
import '../admin/Exams.css'

const Students = () => {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [formData, setFormData] = useState({
    student_no: '',
    full_name: '',
    department: '',
  })
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ success: number; errors: number; errors_list?: string[] } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const csvInputRef = useRef<HTMLInputElement>(null)
  const { showToast } = useToast()

  useEffect(() => {
    fetchStudents()
  }, [])

  const fetchStudents = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await studentsApi.getAll()
      setStudents(response.data || [])
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch students'
      setError(message)
      setStudents([])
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
    setFormData({ student_no: '', full_name: '', department: '' })
    setPhotoFile(null)
    setPhotoPreview(null)
    setIsModalOpen(true)
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast('Photo size must be less than 5MB', 'error')
        return
      }
      setPhotoFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this student?')) return

    try {
      await studentsApi.delete(id)
      showToast('Student deleted successfully', 'success')
      fetchStudents()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to delete student'
      showToast(`Error: ${message}`, 'error')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.student_no.trim() || !formData.full_name.trim() || !formData.department.trim()) {
      showToast('Please fill in all fields', 'error')
      return
    }

    try {
      setSubmitting(true)
      const formDataToSend = new FormData()
      formDataToSend.append('student_no', formData.student_no)
      formDataToSend.append('full_name', formData.full_name)
      formDataToSend.append('department', formData.department)
      if (photoFile) {
        formDataToSend.append('reference_photo', photoFile)
      }

      await studentsApi.create(formDataToSend)
      showToast('Student created successfully', 'success')
      setIsModalOpen(false)
      setFormData({ student_no: '', full_name: '', department: '' })
      setPhotoFile(null)
      setPhotoPreview(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      fetchStudents()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to create student'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!csvFile) {
      showToast('Please select a CSV file', 'error')
      return
    }

    try {
      setImporting(true)
      setImportResult(null)
      const response = await studentsApi.importCsv(csvFile)
      setImportResult(response.data)
      showToast(
        `Import completed: ${response.data.success} successful, ${response.data.errors} errors`,
        response.data.errors > 0 ? 'error' : 'success'
      )
      if (response.data.success > 0) {
        fetchStudents()
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to import CSV'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setImporting(false)
    }
  }

  const handleSort = (key: string, direction: 'asc' | 'desc') => {
    if (!students || students.length === 0) return
    const sorted = [...(students || [])].sort((a, b) => {
      const aVal = a[key as keyof Student]
      const bVal = b[key as keyof Student]
      if (aVal < bVal) return direction === 'asc' ? -1 : 1
      if (aVal > bVal) return direction === 'asc' ? 1 : -1
      return 0
    })
    setStudents(sorted)
  }

  const columns: Column<Student>[] = [
    {
      key: 'student_no',
      header: 'Student No',
      sortable: true,
    },
    {
      key: 'full_name',
      header: 'Full Name',
      sortable: true,
    },
    {
      key: 'department',
      header: 'Department',
      sortable: true,
    },
    {
      key: 'reference_photo',
      header: 'Reference Photo',
      render: (student) =>
        student.reference_photo ? (
          <img
            src={student.reference_photo}
            alt={student.full_name}
            style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }}
          />
        ) : (
          <span style={{ color: '#9ca3af' }}>No photo</span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (student) => (
        <div className="action-buttons">
          <button onClick={() => handleDelete(student.id)} className="btn-delete" disabled={submitting}>
            Delete
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <h2>Admin – Students Management</h2>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={() => setIsImportModalOpen(true)} className="btn-secondary" disabled={loading || submitting}>
            Import CSV
          </button>
          <button onClick={handleCreate} className="btn-primary" disabled={loading || submitting}>
            Add Student
          </button>
        </div>
      </div>
      <p className="description">
        Here the admin will manage student records and registrations.
      </p>
      {error && <div className="error-message">Error: {error}</div>}
      <DataTable
        data={students}
        columns={columns}
        loading={loading}
        emptyMessage="No students found. Add your first student or import from CSV."
        onSort={handleSort}
      />
      <ModalForm
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Student"
        onSubmit={handleSubmit}
        loading={submitting}
      >
        <div className="form-group">
          <label htmlFor="student_no">Student No *</label>
          <input
            id="student_no"
            type="text"
            value={formData.student_no}
            onChange={(e) => setFormData({ ...formData, student_no: e.target.value })}
            placeholder="Enter student number"
            required
            disabled={submitting}
          />
        </div>
        <div className="form-group">
          <label htmlFor="full_name">Full Name *</label>
          <input
            id="full_name"
            type="text"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            placeholder="Enter full name"
            required
            disabled={submitting}
          />
        </div>
        <div className="form-group">
          <label htmlFor="department">Department *</label>
          <input
            id="department"
            type="text"
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            placeholder="Enter department"
            required
            disabled={submitting}
          />
        </div>
        <div className="form-group">
          <label htmlFor="reference_photo">Reference Photo</label>
          <input
            ref={fileInputRef}
            id="reference_photo"
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            disabled={submitting}
          />
          {photoPreview && (
            <div style={{ marginTop: '12px' }}>
              <img
                src={photoPreview}
                alt="Preview"
                style={{ width: '150px', height: '150px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #d1d5db' }}
              />
            </div>
          )}
        </div>
      </ModalForm>
      <ModalForm
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false)
          setCsvFile(null)
          setImportResult(null)
          if (csvInputRef.current) {
            csvInputRef.current.value = ''
          }
        }}
        title="Import Students from CSV"
        onSubmit={handleCsvImport}
        submitLabel="Import"
        loading={importing}
      >
        <div className="form-group">
          <label htmlFor="csv_file">CSV File *</label>
          <input
            ref={csvInputRef}
            id="csv_file"
            type="file"
            accept=".csv"
            onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
            disabled={importing}
            required
          />
          <p style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
            CSV format: student_no,full_name,department
          </p>
        </div>
        {importResult && (
          <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#f3f4f6', borderRadius: '6px' }}>
            <p style={{ margin: '0 0 8px 0', fontWeight: 600 }}>Import Results:</p>
            <p style={{ margin: '4px 0', color: '#10b981' }}>✓ Successfully imported: {importResult.success}</p>
            <p style={{ margin: '4px 0', color: '#ef4444' }}>✗ Errors: {importResult.errors}</p>
            {importResult.errors_list && Array.isArray(importResult.errors_list) && importResult.errors_list.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <p style={{ margin: '0 0 4px 0', fontSize: '12px', fontWeight: 600 }}>Error details:</p>
                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: '#6b7280' }}>
                  {importResult.errors_list.map((error, idx) => (
                    <li key={idx}>{error}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </ModalForm>
    </div>
  )
}

export default Students
