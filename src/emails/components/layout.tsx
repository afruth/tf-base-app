import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Tailwind,
} from '@react-email/components'
import { ReactNode } from 'react'

interface EmailLayoutProps {
  children: ReactNode
  preview?: string
}

/**
 * Base email layout component with responsive design and dark mode support
 */
export function EmailLayout({ children, preview }: EmailLayoutProps) {
  return (
    <Html>
      <Head />
      {preview && (
        <div
          style={{
            display: 'none',
            overflow: 'hidden',
            lineHeight: '1px',
            opacity: 0,
            maxHeight: 0,
            maxWidth: 0,
          }}
        >
          {preview}
        </div>
      )}
      <Tailwind
        config={{
          theme: {
            extend: {
              colors: {
                primary: {
                  50: '#f0f9ff',
                  500: '#3b82f6',
                  600: '#2563eb',
                  900: '#1e3a8a',
                },
                gray: {
                  50: '#f9fafb',
                  100: '#f3f4f6',
                  200: '#e5e7eb',
                  300: '#d1d5db',
                  400: '#9ca3af',
                  500: '#6b7280',
                  600: '#4b5563',
                  700: '#374151',
                  800: '#1f2937',
                  900: '#111827',
                },
              },
            },
          },
        }}
      >
        <Body className="bg-gray-50 font-sans">
          <Container className="mx-auto py-8 px-4 max-w-2xl">
            <Section className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              {children}
            </Section>

            {/* Footer with company info */}
            <Section className="text-center mt-8">
              <div className="text-gray-400 text-sm">
                <p>TransfactorAI CRM</p>
                <p>
                  You received this email because you have an account with us.
                </p>
                <p className="mt-2">
                  <span className="text-gray-500">
                    © {new Date().getFullYear()} TransfactorAI. All rights reserved.
                  </span>
                </p>
              </div>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  )
}

/**
 * Email header component with consistent branding
 */
export function EmailHeader({ children }: { children?: ReactNode }) {
  return (
    <Section className="bg-primary-600 px-8 py-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-white m-0">
          TransfactorAI CRM
        </h1>
        {children && (
          <div className="text-primary-100 mt-2">
            {children}
          </div>
        )}
      </div>
    </Section>
  )
}

/**
 * Email content wrapper with consistent padding
 */
export function EmailContent({ children }: { children: ReactNode }) {
  return (
    <Section className="px-8 py-8">
      {children}
    </Section>
  )
}