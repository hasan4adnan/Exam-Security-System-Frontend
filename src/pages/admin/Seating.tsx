import { useState, useEffect } from 'react'
import { sessionsApi, seatingApi, Session, Seat, SeatAssignment, Enrollment } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import '../admin/Exams.css'
import './Seating.css'

const Seating = () => {
  const [sessions, setSessions] = useState<Session[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null)
  const [seats, setSeats] = useState<Seat[]>([])
  const [assignments, setAssignments] = useState<SeatAssignment[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null)
  const [selectedSeatId, setSelectedSeatId] = useState<number | null>(null)
  
  // Seat generation
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [rows, setRows] = useState('')
  const [columns, setColumns] = useState('')
  const [generating, setGenerating] = useState(false)
  
  // Manual seat creation
  const [showManualModal, setShowManualModal] = useState(false)
  const [seatCode, setSeatCode] = useState('')
  const [creatingSeat, setCreatingSeat] = useState(false)
  
  const { showToast } = useToast()

  useEffect(() => {
    fetchSessions()
  }, [])

  useEffect(() => {
    if (selectedSessionId) {
      fetchSessionData()
    }
  }, [selectedSessionId])

  const fetchSessions = async () => {
    try {
      const response = await sessionsApi.getAll()
      setSessions(response.data || [])
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch sessions'
      setSessions([])
      try {
        showToast(`Error: ${message}`, 'error')
      } catch (toastError) {
        console.error('Toast error:', toastError)
      }
    }
  }

  const fetchSessionData = async () => {
    if (!selectedSessionId) return
    
    try {
      setLoading(true)
      const [seatsRes, assignmentsRes, enrollmentsRes] = await Promise.all([
        seatingApi.getSeats(selectedSessionId),
        seatingApi.getAssignments(selectedSessionId),
        seatingApi.getEnrollments(selectedSessionId),
      ])
      setSeats(seatsRes.data || [])
      setAssignments(assignmentsRes.data || [])
      setEnrollments(enrollmentsRes.data || [])
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch session data'
      setSeats([])
      setAssignments([])
      setEnrollments([])
      try {
        showToast(`Error: ${message}`, 'error')
      } catch (toastError) {
        console.error('Toast error:', toastError)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateSeats = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSessionId) {
      showToast('Please select a session first', 'error')
      return
    }

    const rowsNum = parseInt(rows)
    const colsNum = parseInt(columns)

    if (isNaN(rowsNum) || isNaN(colsNum) || rowsNum <= 0 || colsNum <= 0) {
      showToast('Rows and columns must be positive numbers', 'error')
      return
    }

    try {
      setGenerating(true)
      const response = await seatingApi.generateSeats(selectedSessionId, rowsNum, colsNum)
      showToast(`Generated ${response.data.length} seats successfully`, 'success')
      setShowGenerateModal(false)
      setRows('')
      setColumns('')
      fetchSessionData()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to generate seats'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setGenerating(false)
    }
  }

  const handleCreateSeat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSessionId) {
      showToast('Please select a session first', 'error')
      return
    }

    if (!seatCode.trim()) {
      showToast('Please enter a seat code', 'error')
      return
    }

    try {
      setCreatingSeat(true)
      await seatingApi.createSeat(selectedSessionId, seatCode.trim())
      showToast('Seat created successfully', 'success')
      setShowManualModal(false)
      setSeatCode('')
      fetchSessionData()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to create seat'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setCreatingSeat(false)
    }
  }

  const handleStudentClick = (studentId: number) => {
    // Check if student is already assigned
    const existingAssignment = (Array.isArray(assignments) ? assignments : []).find(a => a.student_id === studentId)
    if (existingAssignment) {
      showToast('This student is already assigned to a seat', 'error')
      return
    }
    setSelectedStudentId(studentId)
    setSelectedSeatId(null)
  }

  const handleSeatClick = async (seatId: number) => {
    if (!selectedSessionId) return

    const assignment = (Array.isArray(assignments) ? assignments : []).find(a => a.seat_id === seatId)
    
    // If seat is assigned, show remove option
    if (assignment) {
      if (window.confirm(`Remove assignment for ${assignment.student_name}?`)) {
        try {
          await seatingApi.deleteAssignment(selectedSessionId, assignment.id)
          showToast('Assignment removed successfully', 'success')
          // Auto-refresh without full page reload
          fetchSessionData()
        } catch (err: any) {
          const message = err.response?.data?.message || err.message || 'Failed to remove assignment'
          showToast(`Error: ${message}`, 'error')
        }
      }
      return
    }

    // If no student selected, select the seat
    if (!selectedStudentId) {
      setSelectedSeatId(seatId)
      setSelectedStudentId(null)
      return
    }

    // Check if student is already assigned
    const existingAssignment = (Array.isArray(assignments) ? assignments : []).find(a => a.student_id === selectedStudentId)
    if (existingAssignment) {
      showToast('This student is already assigned to a seat', 'error')
      setSelectedStudentId(null)
      return
    }

    // Assign student to seat
    try {
      await seatingApi.createAssignment(selectedSessionId, selectedStudentId, seatId)
      showToast('Student assigned to seat successfully', 'success')
      setSelectedStudentId(null)
      setSelectedSeatId(null)
      fetchSessionData()
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to assign seat'
      showToast(`Error: ${message}`, 'error')
    }
  }

  const getSeatAssignment = (seatId: number): SeatAssignment | undefined => {
    return (Array.isArray(assignments) ? assignments : []).find(a => a.seat_id === seatId)
  }

  const getStudentAssignment = (studentId: number): SeatAssignment | undefined => {
    return (Array.isArray(assignments) ? assignments : []).find(a => a.student_id === studentId)
  }

  const unassignedStudents = (Array.isArray(enrollments) ? enrollments : []).filter(
    (enrollment) => !(Array.isArray(assignments) ? assignments : []).find((a) => a.student_id === enrollment.student_id)
  )

  // Organize seats into a grid
  const getSeatGrid = () => {
    if (!Array.isArray(seats) || seats.length === 0) return []
    
    const maxRow = Math.max(...seats.map(s => s.row_no))
    const maxCol = Math.max(...seats.map(s => s.col_no))
    
    const grid: (Seat | null)[][] = []
    for (let row = 1; row <= maxRow; row++) {
      grid[row] = []
      for (let col = 1; col <= maxCol; col++) {
        grid[row][col] = null
      }
    }
    
    seats.forEach(seat => {
      grid[seat.row_no][seat.col_no] = seat
    })
    
    return grid
  }

  const seatGrid = getSeatGrid()

  return (
    <div className="page">
      <div className="page-header">
        <h2>Admin – Seating Plan</h2>
      </div>
      <p className="description">
        Here the admin will assign students to seats and manage seating arrangements.
      </p>

      {/* Session Selection */}
      <div className="seating-controls">
        <div className="form-group">
          <label htmlFor="session-select">Select Exam Session *</label>
          <select
            id="session-select"
            value={selectedSessionId || ''}
            onChange={(e) => setSelectedSessionId(e.target.value ? parseInt(e.target.value) : null)}
            className="session-select"
          >
            <option value="">-- Select a session --</option>
            {(Array.isArray(sessions) ? sessions : []).map((session) => (
              <option key={session.id} value={session.id}>
                {session.exam?.name || `Exam #${session.exam_id}`} - {session.room?.name || `Room #${session.room_id}`} ({new Date(session.start_time).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>
      </div>

      {!selectedSessionId ? (
        <div className="empty-state" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🪑</div>
          <h3 style={{ color: '#374151', marginBottom: '8px' }}>Select a Session</h3>
          <p style={{ color: '#6b7280' }}>Select a session from the dropdown above to manage seating arrangements.</p>
        </div>
      ) : (
        <>
          {/* Seat Management */}
          <div className="seating-section">
            <div className="section-header">
              <h3>Seat Map</h3>
              <div className="section-actions">
                <button onClick={() => setShowGenerateModal(true)} className="btn-secondary" disabled={loading}>
                  Generate Seats
                </button>
                <button onClick={() => setShowManualModal(true)} className="btn-secondary" disabled={loading}>
                  Add Seat Manually
                </button>
              </div>
            </div>

            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading seats...</p>
              </div>
            ) : !Array.isArray(seats) || seats.length === 0 ? (
              <div className="empty-state">
                <p>No seats defined. Generate seats or add them manually.</p>
              </div>
            ) : (
              <div className="seat-map-container">
                <div className="seat-grid">
                  {seatGrid.map((row, rowIdx) => (
                    row && (
                      <div key={rowIdx} className="seat-row">
                        {row.map((seat, colIdx) => {
                          if (!seat) return <div key={colIdx} className="seat-empty"></div>
                          const assignment = getSeatAssignment(seat.id)
                          const isSelected = selectedSeatId === seat.id
                          return (
                            <div
                              key={seat.id}
                              className={`seat ${assignment ? 'seat-assigned' : 'seat-free'} ${isSelected ? 'seat-selected' : ''}`}
                              onClick={() => handleSeatClick(seat.id)}
                              title={assignment ? `Assigned to: ${assignment.student_name}` : seat.seat_code}
                            >
                              <div className="seat-code">{seat.seat_code}</div>
                              {assignment && (
                                <div className="seat-student">{assignment.student_name}</div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Assignment Panel */}
          <div className="seating-section">
            <div className="section-header">
              <h3>Assignment Panel</h3>
              <div className="legend">
                <span className="legend-item">
                  <span className="legend-color free"></span> Free Seat
                </span>
                <span className="legend-item">
                  <span className="legend-color assigned"></span> Assigned Seat
                </span>
                <span className="legend-item">
                  <span className="legend-color selected"></span> Selected
                </span>
              </div>
            </div>

            <div className="assignment-panel">
              <div className="students-panel">
                <h4>Students ({unassignedStudents.length} unassigned)</h4>
                <div className="students-list">
                  {(Array.isArray(enrollments) ? enrollments : []).map((enrollment) => {
                    const assignment = getStudentAssignment(enrollment.student_id)
                    const isSelected = selectedStudentId === enrollment.student_id
                    const isAssigned = !!assignment
                    return (
                      <div
                        key={enrollment.id}
                        className={`student-item ${isSelected ? 'student-selected' : ''} ${isAssigned ? 'student-assigned' : ''}`}
                        onClick={() => !isAssigned && handleStudentClick(enrollment.student_id)}
                        title={assignment ? `Assigned to: ${assignment.seat_code}` : 'Click to select, then click a seat'}
                      >
                        <div className="student-info">
                          <div className="student-name">{enrollment.full_name}</div>
                          <div className="student-details">
                            {enrollment.student_no} • {enrollment.department}
                          </div>
                        </div>
                        {assignment && (
                          <div className="student-assignment">
                            Seat: {assignment.seat_code}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="instructions-panel">
                <h4>Instructions</h4>
                <div className="instructions-content">
                  <p><strong>To assign a student:</strong></p>
                  <ol>
                    <li>Click on an unassigned student (left panel)</li>
                    <li>Click on a free seat (seat map above)</li>
                    <li>The assignment will be created automatically</li>
                  </ol>
                  <p><strong>To remove an assignment:</strong></p>
                  <ol>
                    <li>Click on an assigned seat</li>
                    <li>Confirm removal in the dialog</li>
                  </ol>
                  {selectedStudentId && (
                    <div className="selection-hint">
                      ✓ Student selected. Now click a free seat to assign.
                    </div>
                  )}
                  {selectedSeatId && !getSeatAssignment(selectedSeatId) && (
                    <div className="selection-hint">
                      ✓ Seat selected. Click a student to assign.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Generate Seats Modal */}
      {showGenerateModal && (
        <div className="modal-backdrop" onClick={() => !generating && setShowGenerateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Generate Seats</h2>
              <button onClick={() => setShowGenerateModal(false)} className="modal-close" disabled={generating}>
                ×
              </button>
            </div>
            <form onSubmit={handleGenerateSeats}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="rows">Number of Rows *</label>
                  <input
                    id="rows"
                    type="number"
                    value={rows}
                    onChange={(e) => setRows(e.target.value)}
                    placeholder="e.g., 10"
                    min="1"
                    required
                    disabled={generating}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="columns">Number of Columns *</label>
                  <input
                    id="columns"
                    type="number"
                    value={columns}
                    onChange={(e) => setColumns(e.target.value)}
                    placeholder="e.g., 5"
                    min="1"
                    required
                    disabled={generating}
                  />
                </div>
                <p className="form-hint">
                  Seats will be generated with codes like "A1", "A2", "B1", etc.
                </p>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowGenerateModal(false)} className="btn-cancel" disabled={generating}>
                  Cancel
                </button>
                <button type="submit" className="btn-submit" disabled={generating}>
                  {generating ? 'Generating...' : 'Generate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Seat Creation Modal */}
      {showManualModal && (
        <div className="modal-backdrop" onClick={() => !creatingSeat && setShowManualModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Seat Manually</h2>
              <button onClick={() => setShowManualModal(false)} className="modal-close" disabled={creatingSeat}>
                ×
              </button>
            </div>
            <form onSubmit={handleCreateSeat}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="seat_code">Seat Code *</label>
                  <input
                    id="seat_code"
                    type="text"
                    value={seatCode}
                    onChange={(e) => setSeatCode(e.target.value)}
                    placeholder="e.g., A1, B5, C12"
                    required
                    disabled={creatingSeat}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowManualModal(false)} className="btn-cancel" disabled={creatingSeat}>
                  Cancel
                </button>
                <button type="submit" className="btn-submit" disabled={creatingSeat}>
                  {creatingSeat ? 'Creating...' : 'Create Seat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Seating
