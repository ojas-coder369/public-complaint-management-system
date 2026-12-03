export const COLORS = {
  primary: '#0284c7',
  primaryDark: '#0369a1',
  primaryLight: '#e0f2fe',
  secondary: '#0f172a',
  background: '#f8fafc',
  card: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
  success: '#10b981',
  successLight: '#d1fae5',
  warning: '#f59e0b',
  warningLight: '#fef3c7',
  danger: '#ef4444',
  dangerLight: '#fee2e2',
  purple: '#7c3aed',
  purpleLight: '#ede9fe',
}

export const STATUS_META = {
  submitted: { label: 'Submitted', bg: '#e0f2fe', text: '#0369a1', dot: '#0284c7' },
  under_review: { label: 'Under Review', bg: '#ede9fe', text: '#6d28d9', dot: '#7c3aed' },
  assigned: { label: 'Assigned', bg: '#dbeafe', text: '#1d4ed8', dot: '#2563eb' },
  in_progress: { label: 'In Progress', bg: '#fef3c7', text: '#b45309', dot: '#f59e0b' },
  resolved: { label: 'Resolved', bg: '#d1fae5', text: '#047857', dot: '#10b981' },
  closed: { label: 'Closed', bg: '#e2e8f0', text: '#334155', dot: '#475569' },
  reopened: { label: 'Reopened', bg: '#ffedd5', text: '#c2410c', dot: '#f97316' },
  rejected: { label: 'Rejected', bg: '#fee2e2', text: '#b91c1c', dot: '#ef4444' },
}

export const PRIORITY_META = {
  critical: { label: 'CRITICAL', bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5' },
  high: { label: 'HIGH', bg: '#ffedd5', text: '#c2410c', border: '#fdba74' },
  medium: { label: 'MEDIUM', bg: '#fef3c7', text: '#b45309', border: '#fcd34d' },
  low: { label: 'LOW', bg: '#d1fae5', text: '#047857', border: '#6ee7b7' },
}
