# Exam Security System - Frontend

A comprehensive web-based examination security management system designed to ensure academic integrity through identity verification, seating compliance, and violation tracking.

## Overview

The Exam Security System is a React-based frontend application that provides a complete solution for managing exam security operations. The system enables administrators to set up exams, manage seating arrangements, and monitor exam sessions, while proctors can perform real-time student check-ins with identity verification and violation logging.

### What It Does

The system addresses four critical aspects of exam security:

1. **Identity Verification**: Uses facial recognition technology (ML) to verify student identity during check-in, comparing live photos against reference photos.

2. **Seating Compliance**: Enforces strict seating assignments, ensuring each student sits in their assigned seat and preventing unauthorized seating arrangements.

3. **Violation Tracking**: Records and documents exam violations with evidence photos, timestamps, and detailed notes for academic integrity investigations.

4. **Audit & Reports**: Provides comprehensive reporting and audit trails for all check-ins, violations, and exam activities, enabling post-exam analysis and compliance verification.

## Roles

### Admin

Administrators have full system management capabilities:

- **Exam Management**: Create, edit, and delete exams with course codes
- **Room Management**: Manage examination rooms with building and capacity information
- **Session Management**: Create exam sessions, link exams to rooms, and control session lifecycle (PLANNED → ACTIVE → CLOSED)
- **Student Roster**: Add students manually or import via CSV, manage student reference photos
- **Seating Plan**: Generate or manually create seat layouts, assign students to specific seats
- **Reports & Analytics**: View comprehensive reports on check-ins and violations, export data to CSV
- **Demo Mode**: Toggle demo mode for presentations and testing

### Proctor

Proctors handle exam-day operations:

- **Session View**: View active exam sessions available for check-in
- **Student Check-In**: 
  - Search for students by name or student number
  - Capture or upload live photos
  - Enter seat codes
  - Run verification (ML decision + seat validation)
  - View verification results (CLEARED / REVIEW_REQUIRED / BLOCKED)
- **Violation Logging**: Log violations with reasons, notes, and evidence photos
- **Reports**: View read-only reports of their proctoring activities

## Tech Stack

- **React 19.2.3**: Modern UI library for building interactive interfaces
- **TypeScript 5.9.3**: Type-safe JavaScript for better code quality
- **Vite 7.2.4**: Fast build tool and development server
- **React Router DOM 7.12.0**: Client-side routing and navigation
- **Axios 1.7.2**: HTTP client for API communication
- **Context API**: State management for authentication, toasts, and demo mode

## Setup

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn package manager
- Backend API server running (see Backend Configuration)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/hasan4adnan/Exam-Security-System-Frontend
cd Exam-Security-System-Frontend
```

2. Install dependencies:
```bash
npm install
```

3. Configure backend API (if needed):
   - The frontend expects the backend API at `/api` (relative URL)
   - For development, configure your backend to run on the same origin or set up a proxy
   - Update `src/services/api.ts` if your backend uses a different base URL

4. Start the development server:
```bash
npm run dev
```

5. Open your browser to `http://localhost:5173` (or the port shown in terminal)

### Build for Production

```bash
npm run build
```

The production build will be in the `dist/` directory.

## Backend Configuration

The frontend communicates with a REST API backend. Ensure your backend implements these endpoints:

### Admin Endpoints
- `GET/POST/PUT/DELETE /api/exams`
- `GET/POST/PUT/DELETE /api/rooms`
- `GET/POST/PUT /api/sessions`
- `POST /api/sessions/{id}/activate`
- `POST /api/sessions/{id}/close`
- `GET/POST/DELETE /api/students`
- `POST /api/students/import`
- `GET/POST/DELETE /api/sessions/{id}/seats`
- `POST /api/sessions/{id}/seats/generate`
- `GET/POST/DELETE /api/sessions/{id}/seat-assignments`
- `GET /api/sessions/{id}/enrollments`

### Proctor Endpoints
- `GET /api/proctor/sessions`
- `POST /api/checkins`
- `POST /api/violations`

### Reports Endpoints
- `GET /api/reports/checkins`
- `GET /api/reports/violations`
- `GET /api/reports/evidence/{filename}`
- `GET /api/reports/checkins/export`
- `GET /api/reports/violations/export`

## Demo Mode

The system includes a Demo Mode toggle accessible from the Admin Dashboard. When enabled:

- System becomes more resilient to backend errors
- ML_UNAVAILABLE responses are handled gracefully
- Useful for presentations and testing without a full backend

**To enable Demo Mode:**
1. Log in as Admin
2. Navigate to Dashboard
3. Toggle "Demo Mode" switch

## Login Credentials

The system uses mock authentication for demonstration purposes. You can log in with:

- **Admin**: Any username, select role "ADMIN"
- **Proctor**: Any username, select role "PROCTOR"

**Note**: In production, this would integrate with a real authentication system.

## Quick Start Demo

Follow these steps to run a complete demonstration:

### 1. Login as Admin

1. Navigate to `/login`
2. Enter username: `admin`
3. Select role: `ADMIN`
4. Click "Login"

### 2. Create an Exam

1. Navigate to "Exams" in sidebar
2. Click "Create Exam"
3. Enter:
   - Name: `Midterm Exam - Data Structures`
   - Course Code: `CS301`
4. Click "Save"

### 3. Create a Room

1. Navigate to "Rooms" in sidebar
2. Click "Create Room"
3. Enter:
   - Name: `Hall A`
   - Building: `Engineering Building`
   - Capacity: `50`
4. Click "Save"

### 4. Create a Session

1. Navigate to "Sessions" in sidebar
2. Click "Create Session"
3. Select:
   - Exam: `Midterm Exam - Data Structures`
   - Room: `Hall A`
   - Start Time: (future date/time)
   - End Time: (after start time)
4. Click "Save"
5. Click "Activate" on the created session (changes status to ACTIVE)

### 5. Add Students

1. Navigate to "Students" in sidebar
2. Click "Add Student" or "Import CSV"
3. For manual entry:
   - Student No: `2024001`
   - Full Name: `John Doe`
   - Department: `Computer Science`
   - Upload reference photo
4. Click "Save"
5. Repeat for multiple students

### 6. Generate Seating Plan

1. Navigate to "Seating Plan" in sidebar
2. Select the active session from dropdown
3. Click "Generate Seats"
4. Enter:
   - Rows: `5`
   - Columns: `10`
5. Click "Generate"
6. Seats will be created automatically (A1, A2, ..., E10)

### 7. Assign Students to Seats

1. In the Seating Plan page:
2. Click on an unassigned student (left panel)
3. Click on a free seat (seat map)
4. Student is assigned automatically
5. Repeat for all students

### 8. Switch to Proctor Role

1. Click "Logout" in top-right
2. Navigate to `/login`
3. Enter username: `proctor`
4. Select role: `PROCTOR`
5. Click "Login"

### 9. Run Check-In

1. Navigate to "Sessions" in sidebar
2. Click "Start Check-In" on an ACTIVE session
3. Search for a student by name or number
4. Upload or capture a live photo
5. Enter the seat code (e.g., `A1`)
6. Click "Run Verification"
7. View results:
   - **CLEARED**: Green checkmark (student verified)
   - **REVIEW_REQUIRED**: Yellow warning (needs manual review)
   - **BLOCKED**: Red blocked icon (verification failed)

### 10. Trigger a Violation

1. If check-in results show BLOCKED or MISMATCH:
2. Click "Log Violation" button
3. Enter:
   - Reason: `Face mismatch detected`
   - Notes: `Student photo does not match reference`
   - (Optional) Upload evidence image
4. Click "Log Violation"

### 11. View Reports

1. Navigate to "Reports" in sidebar
2. View summary statistics:
   - Total check-ins
   - Cleared / Review Required / Blocked counts
   - Total violations
3. Use filters:
   - Select session
   - Filter by status
   - Filter by date range
4. Click on a record to view details
5. Click "Export CSV" (Admin only) to download data

## Screens Explained

### Admin Screens

- **Dashboard**: System overview and demo mode toggle
- **Exams**: Manage exam definitions (name, course code)
- **Rooms**: Manage examination rooms (name, building, capacity)
- **Sessions**: Create and manage exam sessions, activate/close sessions
- **Students**: Manage student roster, import CSV, upload reference photos
- **Seating Plan**: Generate seats, assign students to seats, visualize seating map
- **Reports**: View check-ins and violations, export data, view evidence images

### Proctor Screens

- **Sessions**: View active sessions available for check-in
- **Check-In**: Three-panel interface for student verification:
  - Left: Student search and selection
  - Center: Photo upload/capture
  - Right: Seat input and verification results
- **Violations**: (Placeholder - can be extended)
- **Reports**: Read-only view of check-ins and violations

## Features

### Security Features

- **Role-Based Access Control**: Strict separation between Admin and Proctor roles
- **Session Status Enforcement**: Only ACTIVE sessions allow check-in
- **Seat Validation**: Prevents duplicate assignments and mismatches
- **Auto-Logout**: Automatic logout on 401/403 errors
- **Error Boundaries**: Prevents UI crashes, provides recovery options

### UX Features

- **Real-Time Updates**: Auto-refresh after actions without page reload
- **Visual Feedback**: Color-coded status badges, loading states, toast notifications
- **Responsive Design**: Works on desktop and tablet devices
- **Confirmation Dialogs**: Prevents accidental deletions
- **Empty States**: Helpful messages when no data is available

### Demo Features

- **Demo Mode**: Toggle for presentation resilience
- **Mock Authentication**: Easy role switching for demos
- **Error Handling**: Graceful degradation when backend unavailable

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── DataTable.tsx
│   ├── ModalForm.tsx
│   ├── ErrorBoundary.tsx
│   ├── ConfirmDialog.tsx
│   └── StatusBadge.tsx
├── contexts/           # React Context providers
│   ├── AuthContext.tsx
│   ├── ToastContext.tsx
│   └── DemoModeContext.tsx
├── layouts/            # Page layouts
│   ├── AdminLayout.tsx
│   └── ProctorLayout.tsx
├── pages/              # Page components
│   ├── admin/          # Admin pages
│   └── proctor/        # Proctor pages
├── services/           # API services
│   └── api.ts
└── main.tsx           # Application entry point
```

## Troubleshooting

### Backend Connection Issues

- **404 Errors**: Ensure backend is running and endpoints match expected paths
- **CORS Errors**: Configure backend CORS to allow frontend origin
- **401/403 Errors**: Check authentication tokens (if implemented)

### UI Issues

- **White Screen**: Check browser console for errors, ensure ErrorBoundary is working
- **No Data Loading**: Verify API endpoints are correct and backend is responding
- **Styling Issues**: Clear browser cache, rebuild with `npm run build`

### Demo Mode

- **Demo Mode Not Working**: Ensure you're logged in as Admin and toggle is in Dashboard
- **Still Getting Errors**: Some errors may still occur if backend endpoints don't exist

## Development

### Running Tests

```bash
npm test
```

### Code Style

The project uses TypeScript strict mode. Ensure all code is properly typed.

### Contributing

1. Create a feature branch
2. Make your changes
3. Ensure code compiles: `npm run build`
4. Test thoroughly
5. Submit pull request

## License

[Specify your license here]

## Authors

[Specify authors here]

## Acknowledgments

Built for SE-342 Course - Software Engineering
