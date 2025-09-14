import { NextRequest, NextResponse } from 'next/server'
import { render } from '@react-email/render'
import { TestEmail } from '@/emails/templates/test-email'

/**
 * Email preview endpoint for development
 * Only available in development mode for security
 */
export async function GET(request: NextRequest) {
  // Only allow in development
  if (process.env.NODE_ENV !== 'development') {
    return new NextResponse('Not Found', { status: 404 })
  }

  const { searchParams } = new URL(request.url)
  const template = searchParams.get('template') || 'test'
  const format = searchParams.get('format') || 'html'

  try {
    let emailComponent

    // Select template based on query parameter
    switch (template) {
      case 'test':
        emailComponent = TestEmail({
          name: searchParams.get('name') || 'John Doe',
          actionUrl: searchParams.get('actionUrl') || 'https://example.com'
        })
        break
      // Add more templates here as they're created
      default:
        return NextResponse.json(
          { error: `Unknown template: ${template}` },
          { status: 400 }
        )
    }

    // Render the email
    if (format === 'html') {
      const html = await render(emailComponent)

      return new NextResponse(html, {
        headers: {
          'Content-Type': 'text/html',
        },
      })
    } else if (format === 'text') {
      const text = await render(emailComponent, { plainText: true })

      return new NextResponse(text, {
        headers: {
          'Content-Type': 'text/plain',
        },
      })
    } else {
      return NextResponse.json(
        { error: `Unknown format: ${format}. Use 'html' or 'text'` },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Email preview error:', error)
    return NextResponse.json(
      { error: 'Failed to render email template' },
      { status: 500 }
    )
  }
}

// Add helpful information for developers
export async function OPTIONS() {
  if (process.env.NODE_ENV !== 'development') {
    return new NextResponse('Not Found', { status: 404 })
  }

  const info = {
    message: 'Email Preview API',
    usage: {
      endpoint: '/api/emails/preview',
      parameters: {
        template: 'Template name (default: test)',
        format: 'Output format: html|text (default: html)',
        name: 'Recipient name (for test template)',
        actionUrl: 'Action URL (for test template)',
      },
      examples: [
        '/api/emails/preview?template=test',
        '/api/emails/preview?template=test&format=text',
        '/api/emails/preview?template=test&name=Jane&actionUrl=https://app.com/action'
      ]
    },
    availableTemplates: ['test']
  }

  return NextResponse.json(info)
}