import { NextRequest, NextResponse } from 'next/server'
import { sendEmail } from '@/lib/email'
import { TestEmail } from '@/emails/templates/test-email'
import { isEmailConfigured, getEmailConfigStatus } from '@/lib/env'
import { z } from 'zod'

// Request validation schema
const testEmailSchema = z.object({
  to: z.string().email('Invalid email address'),
  template: z.string().default('test'),
  params: z.object({
    name: z.string().default('Test User'),
    actionUrl: z.string().url().default('https://example.com')
  }).default({})
})

/**
 * Test email sending endpoint
 * Only available in development mode
 */
export async function POST(request: NextRequest) {
  // Only allow in development
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { error: 'Test email endpoint only available in development' },
      { status: 404 }
    )
  }

  try {
    // Check email configuration
    if (!isEmailConfigured()) {
      const status = getEmailConfigStatus()
      return NextResponse.json({
        error: 'Email service not configured',
        details: 'Please set RESEND_API_KEY and EMAIL_FROM in your environment variables',
        status
      }, { status: 400 })
    }

    // Parse and validate request body
    const body = await request.json()
    const { to, template, params } = testEmailSchema.parse(body)

    // Create email template
    let emailComponent
    switch (template) {
      case 'test':
        emailComponent = TestEmail({
          name: params.name,
          actionUrl: params.actionUrl
        })
        break
      default:
        return NextResponse.json(
          { error: `Unknown template: ${template}` },
          { status: 400 }
        )
    }

    // Send email
    const result = await sendEmail({
      to,
      subject: `Test Email - ${template}`,
      template: emailComponent
    })

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Test email sent successfully',
        data: result.data
      })
    } else {
      return NextResponse.json({
        success: false,
        error: result.error
      }, { status: 500 })
    }

  } catch (error) {
    console.error('Test email error:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Validation error',
        details: error.errors
      }, { status: 400 })
    }

    return NextResponse.json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

/**
 * Get email configuration status
 */
export async function GET() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { error: 'Endpoint only available in development' },
      { status: 404 }
    )
  }

  const status = getEmailConfigStatus()

  return NextResponse.json({
    message: 'Email service status',
    configured: status.isConfigured,
    status,
    instructions: {
      setup: [
        '1. Get a Resend API key from https://resend.com/api-keys',
        '2. Add RESEND_API_KEY=re_your-key-here to your .env file',
        '3. Add EMAIL_FROM=noreply@yourdomain.com to your .env file',
        '4. Restart your development server'
      ],
      test: [
        'POST /api/emails/send-test with body: {"to": "test@example.com"}',
        'Or use the email development page at /dev/emails'
      ]
    }
  })
}