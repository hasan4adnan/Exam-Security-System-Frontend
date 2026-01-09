import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { sessionsApi, seatingApi, proctorApi, Enrollment, SeatAssignment, CheckInResponse } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import ModalForm from '../../components/ModalForm'
import '../admin/Exams.css'
import './CheckIn.css'

const ProctorCheckIn = () => {
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('sessionId') ? parseInt(searchParams.get('sessionId')!) : null
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [session, setSession] = useState<any>(null)
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [seatAssignments, setSeatAssignments] = useState<SeatAssignment[]>([])
  const [loading, setLoading] = useState(true)

  // Student selection
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEnrollment, setSelectedEnrollment] = useState<Enrollment | null>(null)
  const [expectedSeat, setExpectedSeat] = useState<string | null>(null)

  // Photo
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isCapturing, setIsCapturing] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)

  // Seat input
  const [seatProvided, setSeatProvided] = useState('')

  // Check-in result
  const [checkInResult, setCheckInResult] = useState<CheckInResponse | null>(null)
  const [verifying, setVerifying] = useState(false)

  // Violation modal
  const [showViolationModal, setShowViolationModal] = useState(false)
  const [violationReason, setViolationReason] = useState('')
  const [violationNotes, setViolationNotes] = useState('')
  const [violationEvidence, setViolationEvidence] = useState<File | null>(null)
  const [loggingViolation, setLoggingViolation] = useState(false)

  useEffect(() => {
    if (!sessionId) {
      showToast('No session selected', 'error')
      navigate('/proctor/sessions')
      return
    }
    fetchSessionData()
  }, [sessionId])

  useEffect(() => {
    // Guard: Check if session is ACTIVE
    if (session && session.status !== 'ACTIVE') {
      showToast('This session is not active. Only active sessions can be used for check-in.', 'error')
      navigate('/proctor/sessions')
    }
  }, [session])

  useEffect(() => {
    return () => {
      // Cleanup camera stream
      if (stream) {
        stream.getTracks().forEach(track => track.stop())
      }
    }
  }, [stream])

  const fetchSessionData = async () => {
    if (!sessionId) return

    try {
      setLoading(true)
      const [sessionRes, enrollmentsRes, assignmentsRes] = await Promise.all([
        sessionsApi.getAll(),
        seatingApi.getEnrollments(sessionId),
        seatingApi.getAssignments(sessionId),
      ])
      
      const foundSession = Array.isArray(sessionRes.data) 
        ? sessionRes.data.find(s => s.id === sessionId)
        : null
      setSession(foundSession)
      setEnrollments(Array.isArray(enrollmentsRes.data) ? enrollmentsRes.data : [])
      setSeatAssignments(Array.isArray(assignmentsRes.data) ? assignmentsRes.data : [])
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch session data'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (query: string) => {
    setSearchQuery(query)
    if (!query.trim()) {
      setSelectedEnrollment(null)
      setExpectedSeat(null)
      return
    }

    const found = enrollments.find(
      (e) =>
        e.student_no.toLowerCase().includes(query.toLowerCase()) ||
        e.full_name.toLowerCase().includes(query.toLowerCase())
    )

    if (found) {
      setSelectedEnrollment(found)
      const assignment = seatAssignments.find((a) => a.student_id === found.student_id)
      setExpectedSeat(assignment?.seat_code || null)
    } else {
      setSelectedEnrollment(null)
      setExpectedSeat(null)
    }
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true })
      setStream(mediaStream)
      setIsCapturing(true)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
    } catch (err) {
      showToast('Failed to access camera', 'error')
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
      setStream(null)
    }
    setIsCapturing(false)
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }

  const capturePhoto = () => {
    if (!videoRef.current) return

    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0)
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' })
          setPhotoFile(file)
          setPhotoPreview(URL.createObjectURL(blob))
          stopCamera()
        }
      }, 'image/jpeg')
    }
  }

  const handleRunVerification = async () => {
    if (!selectedEnrollment) {
      showToast('Please select a student', 'error')
      return
    }

    if (!photoFile) {
      showToast('Please upload or capture a photo', 'error')
      return
    }

    if (!seatProvided.trim()) {
      showToast('Please enter the seat code', 'error')
      return
    }

    try {
      setVerifying(true)
      setCheckInResult(null)

      const formData = new FormData()
      formData.append('enrollment_id', selectedEnrollment.id.toString())
      formData.append('seat_provided', seatProvided.trim().toUpperCase())
      formData.append('live_photo', photoFile)

      const response = await proctorApi.checkIn(formData)
      setCheckInResult(response.data)
      
      if (response.data.status === 'CLEARED') {
        showToast('Check-in successful!', 'success')
        // Auto-refresh enrollments to reflect check-in
        if (sessionId) {
          try {
            const enrollmentsRes = await seatingApi.getEnrollments(sessionId)
            setEnrollments(Array.isArray(enrollmentsRes.data) ? enrollmentsRes.data : [])
          } catch (err) {
            // Silent fail for refresh
          }
        }
        // Reset for next student after delay
        setTimeout(() => {
          resetUI()
        }, 3000)
      } else if (response.data.status === 'REVIEW_REQUIRED') {
        showToast('Check-in requires review', 'info')
      } else {
        showToast('Check-in blocked', 'error')
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to process check-in'
      showToast(`Error: ${message}`, 'error')
      if (err.response?.status === 409) {
        showToast('This student has already checked in', 'error')
      }
    } finally {
      setVerifying(false)
    }
  }

  const resetUI = () => {
    setSelectedEnrollment(null)
    setExpectedSeat(null)
    setSearchQuery('')
    setPhotoFile(null)
    setPhotoPreview(null)
    setSeatProvided('')
    setCheckInResult(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleLogViolation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!violationReason.trim()) {
      showToast('Please provide a reason for the violation', 'error')
      return
    }

    if (!selectedEnrollment || !sessionId) {
      showToast('Missing required information', 'error')
      return
    }

    try {
      setLoggingViolation(true)
      const formData = new FormData()
      formData.append('enrollment_id', selectedEnrollment.id.toString())
      formData.append('session_id', sessionId.toString())
      formData.append('reason', violationReason)
      if (violationNotes.trim()) {
        formData.append('notes', violationNotes)
      }
      if (violationEvidence) {
        formData.append('evidence_image', violationEvidence)
      }

      await proctorApi.logViolation(formData)
      showToast('Violation logged successfully', 'success')
      setShowViolationModal(false)
      setViolationReason('')
      setViolationNotes('')
      setViolationEvidence(null)
      resetUI()
      // Auto-refresh enrollments to reflect changes
      if (sessionId) {
        try {
          const enrollmentsRes = await seatingApi.getEnrollments(sessionId)
          setEnrollments(Array.isArray(enrollmentsRes.data) ? enrollmentsRes.data : [])
        } catch (err) {
          // Silent fail for refresh
        }
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Failed to log violation'
      showToast(`Error: ${message}`, 'error')
    } finally {
      setLoggingViolation(false)
    }
  }

  const shouldShowViolationButton = () => {
    if (!checkInResult) return false
    return (
      checkInResult.ml_decision === 'NO_MATCH' ||
      checkInResult.seat_result === 'MISMATCH' ||
      checkInResult.status === 'BLOCKED'
    )
  }

  const filteredEnrollments = searchQuery.trim()
    ? enrollments.filter(
        (e) =>
          e.student_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.full_name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : []

  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading session data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Proctor – Check-In</h2>
        <button onClick={() => navigate('/proctor/sessions')} className="btn-secondary">
          Back to Sessions
        </button>
      </div>
      {session && (
        <div className="session-info">
          <strong>Session:</strong> {session.exam?.name || `Exam #${session.exam_id}`} -{' '}
          {session.room?.name || `Room #${session.room_id}`}
        </div>
      )}

      <div className="checkin-container">
        {/* Left Panel - Student */}
        <div className="checkin-panel student-panel">
          <h3>Student</h3>
          <div className="search-box">
            <input
              type="text"
              placeholder="Search by name or student number..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                handleSearch(e.target.value)
              }}
              className="search-input"
            />
          </div>

          {selectedEnrollment ? (
            <div className="student-info-card">
              <div className="info-row">
                <span className="label">Name:</span>
                <span className="value">{selectedEnrollment.full_name}</span>
              </div>
              <div className="info-row">
                <span className="label">Student No:</span>
                <span className="value">{selectedEnrollment.student_no}</span>
              </div>
              <div className="info-row">
                <span className="label">Department:</span>
                <span className="value">{selectedEnrollment.department}</span>
              </div>
              <div className="info-row">
                <span className="label">Expected Seat:</span>
                <span className={`value ${expectedSeat ? 'seat-expected' : 'seat-missing'}`}>
                  {expectedSeat || 'Not assigned'}
                </span>
              </div>
            </div>
          ) : searchQuery.trim() ? (
            <div className="search-results">
              {filteredEnrollments.length > 0 ? (
                filteredEnrollments.map((enrollment) => {
                  const assignment = seatAssignments.find((a) => a.student_id === enrollment.student_id)
                  return (
                    <div
                      key={enrollment.id}
                      className="student-result-item"
                      onClick={() => {
                        setSelectedEnrollment(enrollment)
                        setExpectedSeat(assignment?.seat_code || null)
                        setSearchQuery(`${enrollment.full_name} (${enrollment.student_no})`)
                      }}
                    >
                      <div className="student-name">{enrollment.full_name}</div>
                      <div className="student-details">
                        {enrollment.student_no} • Seat: {assignment?.seat_code || 'N/A'}
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="no-results">No students found</div>
              )}
            </div>
          ) : (
            <div className="empty-state">Search for a student to begin check-in</div>
          )}
        </div>

        {/* Center Panel - Photo */}
        <div className="checkin-panel photo-panel">
          <h3>Photo</h3>
          {isCapturing ? (
            <div className="camera-container">
              <video ref={videoRef} autoPlay playsInline className="camera-preview" />
              <div className="camera-controls">
                <button onClick={capturePhoto} className="btn-primary">
                  Capture
                </button>
                <button onClick={stopCamera} className="btn-secondary">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              {photoPreview ? (
                <div className="photo-preview-container">
                  <img src={photoPreview} alt="Preview" className="photo-preview" />
                  <button
                    onClick={() => {
                      setPhotoFile(null)
                      setPhotoPreview(null)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                    className="btn-secondary"
                    style={{ marginTop: '12px' }}
                  >
                    Remove Photo
                  </button>
                </div>
              ) : (
                <div className="photo-upload-area">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    style={{ display: 'none' }}
                    id="photo-upload"
                  />
                  <label htmlFor="photo-upload" className="upload-label">
                    <div className="upload-icon">📷</div>
                    <div>Click to upload photo</div>
                  </label>
                  <div className="or-divider">OR</div>
                  <button onClick={startCamera} className="btn-primary">
                    Capture Live Photo
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Panel - Seat */}
        <div className="checkin-panel seat-panel">
          <h3>Seat</h3>
          <div className="seat-input-container">
            <input
              type="text"
              placeholder="Enter seat code (e.g., A1, B5)"
              value={seatProvided}
              onChange={(e) => setSeatProvided(e.target.value.toUpperCase())}
              className="seat-input"
              disabled={verifying}
            />
            {expectedSeat && (
              <div className="expected-seat-hint">
                Expected: <strong>{expectedSeat}</strong>
              </div>
            )}
          </div>

          <button
            onClick={handleRunVerification}
            className="btn-verify"
            disabled={!selectedEnrollment || !photoFile || !seatProvided.trim() || verifying}
          >
            {verifying ? 'Verifying...' : 'Run Verification'}
          </button>

          {checkInResult && (
            <div className={`verification-result result-${checkInResult.status.toLowerCase()}`}>
              <div className="result-icon">
                {checkInResult.status === 'CLEARED' && '✔'}
                {checkInResult.status === 'REVIEW_REQUIRED' && '⚠'}
                {checkInResult.status === 'BLOCKED' && '⛔'}
              </div>
              <div className="result-status">{checkInResult.status}</div>
              <div className="result-details">
                <div className="detail-row">
                  <span className="detail-label">ML Decision:</span>
                  <span className="detail-value">{checkInResult.ml_decision}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Seat Result:</span>
                  <span className="detail-value">{checkInResult.seat_result}</span>
                </div>
              </div>
              {shouldShowViolationButton() && (
                <button
                  onClick={() => setShowViolationModal(true)}
                  className="btn-violation"
                >
                  Log Violation
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Violation Modal */}
      <ModalForm
        isOpen={showViolationModal}
        onClose={() => {
          setShowViolationModal(false)
          setViolationReason('')
          setViolationNotes('')
          setViolationEvidence(null)
        }}
        title="Log Violation"
        onSubmit={handleLogViolation}
        submitLabel="Log Violation"
        loading={loggingViolation}
      >
        <div className="form-group">
          <label htmlFor="violation_reason">Reason *</label>
          <input
            id="violation_reason"
            type="text"
            value={violationReason}
            onChange={(e) => setViolationReason(e.target.value)}
            placeholder="Enter violation reason"
            required
            disabled={loggingViolation}
          />
        </div>
        <div className="form-group">
          <label htmlFor="violation_notes">Notes</label>
          <textarea
            id="violation_notes"
            value={violationNotes}
            onChange={(e) => setViolationNotes(e.target.value)}
            placeholder="Additional notes (optional)"
            rows={4}
            disabled={loggingViolation}
          />
        </div>
        <div className="form-group">
          <label htmlFor="violation_evidence">Evidence Image (Optional)</label>
          <input
            id="violation_evidence"
            type="file"
            accept="image/*"
            onChange={(e) => setViolationEvidence(e.target.files?.[0] || null)}
            disabled={loggingViolation}
          />
        </div>
      </ModalForm>
    </div>
  )
}

export default ProctorCheckIn
