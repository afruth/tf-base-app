import { Button as EmailButton } from '@react-email/components'
import { ReactNode } from 'react'

interface ButtonProps {
  href: string
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/**
 * Email button component with consistent styling
 */
export function Button({
  href,
  children,
  variant = 'primary',
  size = 'md',
  className = ''
}: ButtonProps) {
  const baseStyles = 'inline-block text-center font-semibold rounded-lg no-underline transition-colors'

  const variantStyles = {
    primary: 'bg-blue-600 text-white',
    secondary: 'bg-gray-600 text-white',
    ghost: 'bg-transparent text-blue-600 border border-blue-600'
  }

  const sizeStyles = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg'
  }

  return (
    <EmailButton
      href={href}
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`.trim()}
    >
      {children}
    </EmailButton>
  )
}

/**
 * Call-to-action button wrapper with centered alignment
 */
export function ButtonCta({ children }: { children: ReactNode }) {
  return (
    <div className="text-center my-8">
      {children}
    </div>
  )
}