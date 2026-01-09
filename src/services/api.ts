import axios, { AxiosError } from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Response interceptor to handle auth errors globally
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      // Clear auth and redirect to login
      localStorage.removeItem('user')
      // Show toast if possible (will be handled by component if toast context available)
      const event = new CustomEvent('auth-error', { detail: { status: error.response?.status } })
      window.dispatchEvent(event)
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export interface Exam {
  id: number
  name: string
  course_code: string
  created_at: string
}

export interface Room {
  id: number
  name: string
  building: string
  capacity: number
}

export interface Session {
  id: number
  exam_id: number
  exam?: Exam
  room_id: number
  room?: Room
  start_time: string
  end_time: string
  status: 'PLANNED' | 'ACTIVE' | 'CLOSED'
}

export interface Student {
  id: number
  student_no: string
  full_name: string
  department: string
  reference_photo?: string
}

export interface Seat {
  id: number
  seat_code: string
  row_no: number
  col_no: number
}

export interface SeatAssignment {
  id: number
  student_id: number
  seat_id: number
  student_name: string
  seat_code: string
}

export interface Enrollment {
  id: number
  student_id: number
  student_no: string
  full_name: string
  department: string
}

export interface CheckInRequest {
  enrollment_id: number
  seat_provided: string
  live_photo: File | string
}

export interface CheckInResponse {
  status: 'CLEARED' | 'REVIEW_REQUIRED' | 'BLOCKED'
  ml_decision: 'MATCH' | 'NO_MATCH' | 'MULTI_FACE' | 'NO_FACE' | 'ML_UNAVAILABLE'
  seat_result: 'OK' | 'MISMATCH' | 'UNKNOWN'
}

export interface ViolationRequest {
  enrollment_id: number
  session_id: number
  reason: string
  notes?: string
  evidence_image?: File
}

export interface CheckInRecord {
  id: number
  student_name: string
  student_no: string
  seat_expected: string | null
  seat_provided: string
  ml_decision: 'MATCH' | 'NO_MATCH' | 'MULTI_FACE' | 'NO_FACE' | 'ML_UNAVAILABLE'
  seat_result: 'OK' | 'MISMATCH' | 'UNKNOWN'
  status: 'CLEARED' | 'REVIEW_REQUIRED' | 'BLOCKED'
  proctor_name: string
  time: string
}

export interface ViolationRecord {
  id: number
  student_name: string
  student_no: string
  reason: string
  notes?: string
  evidence_photo_path?: string
  proctor_name: string
  time: string
}

export interface ReportFilters {
  sessionId?: number
  status?: string
  ml_decision?: string
  seat_result?: string
  fromDate?: string
  toDate?: string
}

// Exams API
export const examsApi = {
  getAll: () => api.get<Exam[]>('/exams'),
  create: (data: { name: string; course_code: string }) => api.post<Exam>('/exams', data),
  update: (id: number, data: { name: string; course_code: string }) => api.put<Exam>(`/exams/${id}`, data),
  delete: (id: number) => api.delete(`/exams/${id}`),
}

// Rooms API
export const roomsApi = {
  getAll: () => api.get<Room[]>('/rooms'),
  create: (data: { name: string; building: string; capacity: number }) => api.post<Room>('/rooms', data),
  update: (id: number, data: { name: string; building: string; capacity: number }) => api.put<Room>(`/rooms/${id}`, data),
  delete: (id: number) => api.delete(`/rooms/${id}`),
}

// Sessions API
export const sessionsApi = {
  getAll: () => api.get<Session[]>('/sessions'),
  create: (data: { exam_id: number; room_id: number; start_time: string; end_time: string }) => 
    api.post<Session>('/sessions', data),
  update: (id: number, data: { exam_id: number; room_id: number; start_time: string; end_time: string }) => 
    api.put<Session>(`/sessions/${id}`, data),
  activate: (id: number) => api.post(`/sessions/${id}/activate`),
  close: (id: number) => api.post(`/sessions/${id}/close`),
}

// Students API
export const studentsApi = {
  getAll: () => api.get<Student[]>('/students'),
  create: (data: FormData) => api.post<Student>('/students', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  importCsv: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<{ success: number; errors: number; errors_list?: string[] }>('/students/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  delete: (id: number) => api.delete(`/students/${id}`),
}

// Seating API
export const seatingApi = {
  getSeats: (sessionId: number) => api.get<Seat[]>(`/sessions/${sessionId}/seats`),
  generateSeats: (sessionId: number, rows: number, columns: number) =>
    api.post<Seat[]>(`/sessions/${sessionId}/seats/generate`, { rows, columns }),
  createSeat: (sessionId: number, seatCode: string) =>
    api.post<Seat>(`/sessions/${sessionId}/seats`, { seat_code: seatCode }),
  getAssignments: (sessionId: number) => api.get<SeatAssignment[]>(`/sessions/${sessionId}/seat-assignments`),
  createAssignment: (sessionId: number, studentId: number, seatId: number) =>
    api.post<SeatAssignment>(`/sessions/${sessionId}/seat-assignments`, { student_id: studentId, seat_id: seatId }),
  deleteAssignment: (sessionId: number, assignmentId: number) =>
    api.delete(`/sessions/${sessionId}/seat-assignments/${assignmentId}`),
  getEnrollments: (sessionId: number) => api.get<Enrollment[]>(`/sessions/${sessionId}/enrollments`),
}

// Proctor API
export const proctorApi = {
  getSessions: () => api.get<Session[]>('/proctor/sessions'),
  checkIn: (data: FormData) => api.post<CheckInResponse>('/checkins', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  logViolation: (data: FormData) => api.post('/violations', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
}

// Reports API
export const reportsApi = {
  getCheckIns: (filters?: ReportFilters) => {
    const params = new URLSearchParams()
    if (filters?.sessionId) params.append('sessionId', filters.sessionId.toString())
    if (filters?.status) params.append('status', filters.status)
    if (filters?.ml_decision) params.append('ml_decision', filters.ml_decision)
    if (filters?.seat_result) params.append('seat_result', filters.seat_result)
    if (filters?.fromDate) params.append('fromDate', filters.fromDate)
    if (filters?.toDate) params.append('toDate', filters.toDate)
    return api.get<CheckInRecord[]>(`/reports/checkins?${params.toString()}`)
  },
  getViolations: (filters?: ReportFilters) => {
    const params = new URLSearchParams()
    if (filters?.sessionId) params.append('sessionId', filters.sessionId.toString())
    if (filters?.fromDate) params.append('fromDate', filters.fromDate)
    if (filters?.toDate) params.append('toDate', filters.toDate)
    return api.get<ViolationRecord[]>(`/reports/violations?${params.toString()}`)
  },
  getEvidenceImage: (imagePath: string) => {
    // Extract just the filename/path from the full path
    const pathParts = imagePath.split('/')
    const filename = pathParts[pathParts.length - 1]
    return api.get(`/reports/evidence/${encodeURIComponent(filename)}`, {
      responseType: 'blob',
    })
  },
  exportCheckIns: (filters?: ReportFilters) => {
    const params = new URLSearchParams()
    if (filters?.sessionId) params.append('sessionId', filters.sessionId.toString())
    if (filters?.status) params.append('status', filters.status)
    if (filters?.ml_decision) params.append('ml_decision', filters.ml_decision)
    if (filters?.seat_result) params.append('seat_result', filters.seat_result)
    if (filters?.fromDate) params.append('fromDate', filters.fromDate)
    if (filters?.toDate) params.append('toDate', filters.toDate)
    return api.get(`/reports/checkins/export?${params.toString()}`, {
      responseType: 'blob',
    })
  },
  exportViolations: (filters?: ReportFilters) => {
    const params = new URLSearchParams()
    if (filters?.sessionId) params.append('sessionId', filters.sessionId.toString())
    if (filters?.fromDate) params.append('fromDate', filters.fromDate)
    if (filters?.toDate) params.append('toDate', filters.toDate)
    return api.get(`/reports/violations/export?${params.toString()}`, {
      responseType: 'blob',
    })
  },
}

export default api

