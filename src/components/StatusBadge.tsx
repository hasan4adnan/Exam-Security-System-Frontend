import React from 'react'
import './StatusBadge.css'

interface StatusBadgeProps {
  status: 'PLANNED' | 'ACTIVE' | 'CLOSED'
  showBlink?: boolean
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, showBlink = false }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'PLANNED':
        return {
          bg: '#fef3c7',
          color: '#92400e',
          text: 'PLANNED',
          dot: false,
        }
      case 'ACTIVE':
        return {
          bg: '#d1fae5',
          color: '#065f46',
          text: 'ACTIVE',
          dot: true,
        }
      case 'CLOSED':
        return {
          bg: '#fee2e2',
          color: '#991b1b',
          text: 'CLOSED',
          dot: false,
        }
      default:
        return {
          bg: '#e5e7eb',
          color: '#374151',
          text: status,
          dot: false,
        }
    }
  }

  const config = getStatusConfig()

  return (
    <span
      className={`status-badge status-${status.toLowerCase()}`}
      style={{
        backgroundColor: config.bg,
        color: config.color,
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
      }}
    >
      {config.dot && showBlink && (
        <span className="status-dot blinking-dot" style={{ backgroundColor: config.color }}></span>
      )}
      {config.text}
    </span>
  )
}

export default StatusBadge

