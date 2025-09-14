import {
  EmailLayout,
  EmailHeader,
  EmailContent,
  EmailHeading,
  EmailText,
  EmailGreeting,
  Button,
  ButtonCta,
  EmailSignature,
  EmailSpacer
} from '../components'

interface TestEmailProps {
  name: string
  actionUrl: string
}

/**
 * Test email template for development and preview
 */
export function TestEmail({ name = 'John Doe', actionUrl = '#' }: TestEmailProps) {
  return (
    <EmailLayout preview="This is a test email for development purposes">
      <EmailHeader>
        Welcome to the Email System
      </EmailHeader>

      <EmailContent>
        <EmailGreeting name={name} />

        <EmailHeading level={2}>
          Email System Test
        </EmailHeading>

        <EmailText>
          This is a test email to verify that our email system is working correctly.
          It includes various components and styling to ensure everything renders
          properly across different email clients.
        </EmailText>

        <EmailText variant="large">
          Here&apos;s some important information in a larger text format.
        </EmailText>

        <EmailSpacer size="lg" />

        <ButtonCta>
          <Button href={actionUrl} variant="primary" size="lg">
            Take Action
          </Button>
        </ButtonCta>

        <EmailSpacer />

        <EmailText variant="small">
          This is some smaller text that might be used for additional details
          or fine print in your emails.
        </EmailText>

        <EmailText variant="muted">
          And this is muted text for less important information.
        </EmailText>

        <EmailSignature />
      </EmailContent>
    </EmailLayout>
  )
}