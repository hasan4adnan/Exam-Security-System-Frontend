import { useState, useEffect } from 'react'
import { reportsApi, sessionsApi, CheckInRecord, ViolationRecord, Session, ReportFilters } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import DataTable, { Column } from '../../components/DataTable'
import ModalForm from '../../components/ModalForm'
import '../admin/Exams.css'
import './Reports.css'

const AdminReports = () => {
  const [activeTab, setActiveTab] = useState<'checkins' | 'violations'>('checkins')
  const [sessions, setSessions] = useState<Session[]>([])
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([])
  const [violations, setViolations] = useState<ViolationRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<CheckInRecord | ViolationRecord | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showEvidenceModal, setShowEvidenceModal] = useState(false)
  const [evidenceImageUrl, setEvidenceImageUrl] = useState<string | null>(null)
  const [loadingEvidence, setLoadingEvidence] = useState(false)
  const { showToast } = useToast()

  // Filters
  const [filters, setFilters] = useState<ReportFilters>({})
  const [sessionId, setSessionId] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [mlDecision, setMlDecision] = useState<string>('')
  const [seatResult, setSeatResult] = useState<string>('')
  const [fromDate, setFromDate] = useState<string>('')
  const [toDate, setToDate] = useState<string>('')

  useEffect(() => {
    fetchSessions()
  }, [])

  useEffect(() => {
    fetchData()
  }, [activeTab, filters])

  const fetchSessions = async () => {
    try {
      const response = await sessionsApi.getAll()
      setSessions(Array.isArray(response.data) ? response.data : [])
    } catch (err: any) {
      console.error('Failed to fetch sessions:', err)
    }
  }

  const applyFilters = () => {
    const newFilters: ReportFilters = {}
    if (sessionId) newFilters.sessionId = parseInt(sessionId)
    if (status) newFilters.status = status
    if (mlDecision) newFilters.ml_decision = mlDecision
    if (seatResult) newFilters.seat_result = seatResult
    if (fromDate) newFilters.fromDate = fromDate
    if (toDate) newFilters.toDate = toDate
    setFilters(newFilters)
  }

  const resetFilters = () => {
    setSessionId('')
    setStatus('')
    setMlDecision('')
    setSeatResult('')
    setFromDate('')
    setToDate('')
    setFilters({})
  }

  const fetchData = async () => {
    try {
      setLoading(true)
      if (activeTab === 'checkins') {
        const response = await reportsApi.getCheckIns(filters)
        setCheckIns(Array.isArray(response.data) ? response.data : [])
      } else {
        const response = await reportsApi.getViolations(filters)
        setViolations(Array.isArray(response.data) ? response.data : [])
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch reports'
      showToast(`Error: ${message}`, 'error')
      if (activeTab === 'checkins') {
        setCheckIns([])
      } else {
        setViolations([])
      }
    } finally {
      setLoading(false)
    }
  }

  const handleViewRecord = (record: CheckInRecord | ViolationRecord) => {
    setSelectedRecord(record)
    setShowDetailModal(true)
  }

  const handleViewEvidence = async (imagePath: string) => {
    try {
      setLoadingEvidence(true)
      const response = await reportsApi.getEvidenceImage(imagePath)
      const blob = new Blob([response.data])
      const url = URL.createObjectURL(blob)
      setEvidenceImageUrl(url)
      setShowEvidenceModal(true)
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to load evidence image'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setLoadingEvidence(false)
    }
  }

  const handleExportCSV = async () => {
    try {
      const response = activeTab === 'checkins'
        ? await reportsApi.exportCheckIns(filters)
        : await reportsApi.exportViolations(filters)
      
      const blob = new Blob([response.data])
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${activeTab}_${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      showToast('Export successful', 'success')
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to export'
      showToast(`Error: ${message}`, 'error')
    }
  }

  const getSummaryStats = () => {
    if (activeTab === 'checkins') {
      const total = checkIns.length
      const cleared = checkIns.filter(c => c.status === 'CLEARED').length
      const reviewRequired = checkIns.filter(c => c.status === 'REVIEW_REQUIRED').length
      const blocked = checkIns.filter(c => c.status === 'BLOCKED').length
      return { total, cleared, reviewRequired, blocked }
    } else {
      const total = violations.length
      return { total, cleared: 0, reviewRequired: 0, blocked: 0 }
    }
  }

  const stats = getSummaryStats()

  const checkInColumns: Column<CheckInRecord>[] = [
    {
      key: 'student_name',
      header: 'Student',
      render: (record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{record.student_name}</div>
          <div style={{ fontSize: '12px', color: '#6b7280' }}>{record.student_no}</div>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'seat',
      header: 'Seat',
      render: (record) => (
        <div>
          <div>Provided: <strong>{record.seat_provided}</strong></div>
          {record.seat_expected && (
            <div style={{ fontSize: '12px', color: record.seat_provided === record.seat_expected ? '#059669' : '#dc2626' }}>
              Expected: {record.seat_expected}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'ml_decision',
      header: 'ML Result',
      render: (record) => (
        <span className={`ml-badge ml-${record.ml_decision.toLowerCase().replace('_', '-')}`}>
          {record.ml_decision}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'status',
      header: 'Status',
      render: (record) => (
        <span className={`status-badge status-${record.status.toLowerCase().replace('_', '-')}`}>
          {record.status === 'CLEARED' && '✔'}
          {record.status === 'REVIEW_REQUIRED' && '⚠'}
          {record.status === 'BLOCKED' && '⛔'}
          {' '}
          {record.status}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'proctor_name',
      header: 'Proctor',
      sortable: true,
    },
    {
      key: 'time',
      header: 'Time',
      render: (record) => new Date(record.time).toLocaleString(),
      sortable: true,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (record) => (
        <button onClick={() => handleViewRecord(record)} className="btn-view">
          View
        </button>
      ),
    },
  ]

  const violationColumns: Column<ViolationRecord>[] = [
    {
      key: 'student_name',
      header: 'Student',
      render: (record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{record.student_name}</div>
          <div style={{ fontSize: '12px', color: '#6b7280' }}>{record.student_no}</div>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'reason',
      header: 'Reason',
      sortable: true,
    },
    {
      key: 'evidence',
      header: 'Evidence',
      render: (record) =>
        record.evidence_photo_path ? (
          <div
            className="evidence-thumbnail"
            onClick={() => handleViewEvidence(record.evidence_photo_path!)}
            title="Click to view evidence"
          >
            <div className="evidence-placeholder">📷</div>
            <span className="evidence-label">View</span>
          </div>
        ) : (
          <span style={{ color: '#9ca3af' }}>No evidence</span>
        ),
    },
    {
      key: 'proctor_name',
      header: 'Proctor',
      sortable: true,
    },
    {
      key: 'time',
      header: 'Time',
      render: (record) => new Date(record.time).toLocaleString(),
      sortable: true,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (record) => (
        <button onClick={() => handleViewRecord(record)} className="btn-view">
          View
        </button>
      ),
    },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <h2>Admin – Reports</h2>
        <button onClick={handleExportCSV} className="btn-primary" disabled={loading}>
          Export CSV
        </button>
      </div>
      <p className="description">
        Here the admin will view comprehensive reports and analytics.
      </p>

      {/* Summary Statistics */}
      <div className="report-summary">
        <div className="summary-card">
          <div className="summary-label">Total {activeTab === 'checkins' ? 'Check-ins' : 'Violations'}</div>
          <div className="summary-value">{stats.total}</div>
        </div>
        {activeTab === 'checkins' && (
          <>
            <div className="summary-card cleared">
              <div className="summary-label">Cleared</div>
              <div className="summary-value">{stats.cleared}</div>
            </div>
            <div className="summary-card review">
              <div className="summary-label">Review Required</div>
              <div className="summary-value">{stats.reviewRequired}</div>
            </div>
            <div className="summary-card blocked">
              <div className="summary-label">Blocked</div>
              <div className="summary-value">{stats.blocked}</div>
            </div>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className="report-tabs">
        <button
          className={`tab-button ${activeTab === 'checkins' ? 'active' : ''}`}
          onClick={() => setActiveTab('checkins')}
        >
          Check-ins
        </button>
        <button
          className={`tab-button ${activeTab === 'violations' ? 'active' : ''}`}
          onClick={() => setActiveTab('violations')}
        >
          Violations
        </button>
      </div>

      {/* Filters */}
      <div className="report-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label>Session</label>
            <select value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
              <option value="">All Sessions</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.exam?.name || `Exam #${s.exam_id}`} - {s.room?.name || `Room #${s.room_id}`}
                </option>
              ))}
            </select>
          </div>
          {activeTab === 'checkins' && (
            <>
              <div className="filter-group">
                <label>Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All Statuses</option>
                  <option value="CLEARED">Cleared</option>
                  <option value="REVIEW_REQUIRED">Review Required</option>
                  <option value="BLOCKED">Blocked</option>
                </select>
              </div>
              <div className="filter-group">
                <label>ML Decision</label>
                <select value={mlDecision} onChange={(e) => setMlDecision(e.target.value)}>
                  <option value="">All Decisions</option>
                  <option value="MATCH">Match</option>
                  <option value="NO_MATCH">No Match</option>
                  <option value="MULTI_FACE">Multi Face</option>
                  <option value="NO_FACE">No Face</option>
                  <option value="ML_UNAVAILABLE">ML Unavailable</option>
                </select>
              </div>
              <div className="filter-group">
                <label>Seat Result</label>
                <select value={seatResult} onChange={(e) => setSeatResult(e.target.value)}>
                  <option value="">All Results</option>
                  <option value="OK">OK</option>
                  <option value="MISMATCH">Mismatch</option>
                  <option value="UNKNOWN">Unknown</option>
                </select>
              </div>
            </>
          )}
          <div className="filter-group">
            <label>From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        </div>
        <div className="filter-actions">
          <button onClick={applyFilters} className="btn-primary">
            Apply Filters
          </button>
          <button onClick={resetFilters} className="btn-secondary">
            Reset
          </button>
        </div>
      </div>

      {/* Table */}
      <DataTable
        data={activeTab === 'checkins' ? checkIns : violations}
        columns={activeTab === 'checkins' ? checkInColumns : violationColumns}
        loading={loading}
        emptyMessage={`No ${activeTab} found matching the filters.`}
      />

      {/* Detail Modal */}
      {showDetailModal && selectedRecord && (
        <ModalForm
          isOpen={showDetailModal}
          onClose={() => setShowDetailModal(false)}
          title={`${activeTab === 'checkins' ? 'Check-in' : 'Violation'} Details`}
          submitLabel="Close"
          onSubmit={(e) => {
            e.preventDefault()
            setShowDetailModal(false)
          }}
        >
          {activeTab === 'checkins' ? (
            <div className="detail-content">
              <div className="detail-section">
                <h4>Student Information</h4>
                <div className="detail-row">
                  <span className="detail-label">Name:</span>
                  <span className="detail-value">{(selectedRecord as CheckInRecord).student_name}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Student No:</span>
                  <span className="detail-value">{(selectedRecord as CheckInRecord).student_no}</span>
                </div>
              </div>
              <div className="detail-section">
                <h4>Seat Information</h4>
                <div className="detail-row">
                  <span className="detail-label">Expected:</span>
                  <span className="detail-value">{(selectedRecord as CheckInRecord).seat_expected || 'Not assigned'}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Provided:</span>
                  <span className="detail-value">{(selectedRecord as CheckInRecord).seat_provided}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Seat Result:</span>
                  <span className="detail-value">{(selectedRecord as CheckInRecord).seat_result}</span>
                </div>
              </div>
              <div className="detail-section">
                <h4>Verification Results</h4>
                <div className="detail-row">
                  <span className="detail-label">ML Decision:</span>
                  <span className="detail-value">{(selectedRecord as CheckInRecord).ml_decision}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Status:</span>
                  <span className="detail-value">{(selectedRecord as CheckInRecord).status}</span>
                </div>
              </div>
              <div className="detail-section">
                <h4>Check-in Information</h4>
                <div className="detail-row">
                  <span className="detail-label">Proctor:</span>
                  <span className="detail-value">{(selectedRecord as CheckInRecord).proctor_name}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Time:</span>
                  <span className="detail-value">{new Date((selectedRecord as CheckInRecord).time).toLocaleString()}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="detail-content">
              <div className="detail-section">
                <h4>Student Information</h4>
                <div className="detail-row">
                  <span className="detail-label">Name:</span>
                  <span className="detail-value">{(selectedRecord as ViolationRecord).student_name}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Student No:</span>
                  <span className="detail-value">{(selectedRecord as ViolationRecord).student_no}</span>
                </div>
              </div>
              <div className="detail-section">
                <h4>Violation Details</h4>
                <div className="detail-row">
                  <span className="detail-label">Reason:</span>
                  <span className="detail-value">{(selectedRecord as ViolationRecord).reason}</span>
                </div>
                {(selectedRecord as ViolationRecord).notes && (
                  <div className="detail-row">
                    <span className="detail-label">Notes:</span>
                    <span className="detail-value">{(selectedRecord as ViolationRecord).notes}</span>
                  </div>
                )}
                {(selectedRecord as ViolationRecord).evidence_photo_path && (
                  <div className="detail-row">
                    <span className="detail-label">Evidence:</span>
                    <button
                      onClick={() => handleViewEvidence((selectedRecord as ViolationRecord).evidence_photo_path!)}
                      className="btn-view-evidence"
                    >
                      View Evidence Image
                    </button>
                  </div>
                )}
              </div>
              <div className="detail-section">
                <h4>Log Information</h4>
                <div className="detail-row">
                  <span className="detail-label">Proctor:</span>
                  <span className="detail-value">{(selectedRecord as ViolationRecord).proctor_name}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Time:</span>
                  <span className="detail-value">{new Date((selectedRecord as ViolationRecord).time).toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}
        </ModalForm>
      )}

      {/* Evidence Image Modal */}
      {showEvidenceModal && (
        <div className="modal-backdrop" onClick={() => {
          setShowEvidenceModal(false)
          if (evidenceImageUrl) {
            URL.revokeObjectURL(evidenceImageUrl)
            setEvidenceImageUrl(null)
          }
        }}>
          <div className="evidence-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="evidence-modal-header">
              <h2>Evidence Image</h2>
              <button
                onClick={() => {
                  setShowEvidenceModal(false)
                  if (evidenceImageUrl) {
                    URL.revokeObjectURL(evidenceImageUrl)
                    setEvidenceImageUrl(null)
                  }
                }}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <div className="evidence-modal-body">
              {loadingEvidence ? (
                <div className="loading-state">
                  <div className="spinner"></div>
                  <p>Loading image...</p>
                </div>
              ) : evidenceImageUrl ? (
                <img src={evidenceImageUrl} alt="Evidence" className="evidence-full-image" />
              ) : (
                <p>No image available</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminReports
