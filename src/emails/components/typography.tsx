import { Heading, Text } from '@react-email/components'
import { ReactNode } from 'react'

interface HeadingProps {
  children: ReactNode
  level?: 1 | 2 | 3 | 4
  className?: string
}

interface TextProps {
  children: ReactNode
  variant?: 'body' | 'small' | 'large' | 'muted'
  className?: string
}

/**
 * Email heading component with consistent typography
 */
export function EmailHeading({ children, level = 1, className = '' }: HeadingProps) {
  const levelStyles = {
    1: 'text-3xl font-bold text-gray-900 mb-6',
    2: 'text-2xl font-semibold text-gray-900 mb-4',
    3: 'text-xl font-semibold text-gray-900 mb-3',
    4: 'text-lg font-medium text-gray-900 mb-2'
  }

  return (
    <Heading
      as={`h${level}` as 'h1' | 'h2' | 'h3' | 'h4'}
      className={`${levelStyles[level]} ${className}`.trim()}
    >
      {children}
    </Heading>
  )
}

/**
 * Email text component with consistent styling
 */
export function EmailText({ children, variant = 'body', className = '' }: TextProps) {
  const variantStyles = {
    body: 'text-base text-gray-700 leading-relaxed mb-4',
    large: 'text-lg text-gray-700 leading-relaxed mb-4',
    small: 'text-sm text-gray-600 leading-relaxed mb-3',
    muted: 'text-sm text-gray-500 leading-relaxed mb-3'
  }

  return (
    <Text className={`${variantStyles[variant]} ${className}`.trim()}>
      {children}
    </Text>
  )
}

/**
 * Email greeting component
 */
export function EmailGreeting({ name }: { name: string }) {
  return (
    <EmailText className="mb-6">
      Hi {name},
    </EmailText>
  )
}

/**
 * Email signature component
 */
export function EmailSignature() {
  return (
    <div className="mt-8 pt-6 border-t border-gray-200">
      <EmailText variant="body" className="mb-2">
        Best regards,
      </EmailText>
      <EmailText variant="body" className="mb-0">
        The TransfactorAI Team
      </EmailText>
    </div>
  )
}