import { Hr } from '@react-email/components'

interface SpacerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

/**
 * Spacer component for consistent vertical spacing in emails
 */
export function EmailSpacer({ size = 'md' }: SpacerProps) {
  const sizeMap = {
    sm: '16px',
    md: '24px',
    lg: '32px',
    xl: '48px'
  }

  return (
    <div style={{ height: sizeMap[size] }} />
  )
}

/**
 * Divider component with subtle styling
 */
export function EmailDivider({ className = '' }: { className?: string }) {
  return (
    <Hr className={`border-t border-gray-200 my-8 ${className}`.trim()} />
  )
}