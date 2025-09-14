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

interface InvitationEmailProps {
  inviteeName: string
  organizationName: string
  inviterName: string
  role: string
  acceptUrl: string
  expiresAt: Date
}

/**
 * Invitation email template for inviting new users to an organization
 */
export function InvitationEmail({
  inviteeName,
  organizationName,
  inviterName,
  role,
  acceptUrl,
  expiresAt
}: InvitationEmailProps) {
  const formatRole = (role: string) => {
    switch (role.toUpperCase()) {
      case 'ADMIN':
        return 'Administrator'
      case 'MANAGER':
        return 'Manager'
      case 'SALES_REP':
        return 'Sales Representative'
      default:
        return role
    }
  }

  const formatExpiryDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <EmailLayout preview={`${inviterName} has invited you to join ${organizationName} on TransfactorAI CRM`}>
      <EmailHeader>
        You're Invited!
      </EmailHeader>

      <EmailContent>
        <EmailGreeting name={inviteeName} />

        <EmailHeading level={2}>
          Join {organizationName} on TransfactorAI CRM
        </EmailHeading>

        <EmailText>
          <strong>{inviterName}</strong> has invited you to join <strong>{organizationName}</strong>
          as a <strong>{formatRole(role)}</strong> on TransfactorAI CRM.
        </EmailText>

        <EmailText>
          TransfactorAI CRM helps sales teams manage their pipeline, track deals,
          and collaborate effectively. You'll be able to:
        </EmailText>

        <EmailText>
          • Manage your sales pipeline with an intuitive Kanban board<br/>
          • Track deals and client interactions<br/>
          • Collaborate with your team members<br/>
          • Access powerful analytics and reporting
        </EmailText>

        <EmailSpacer size="lg" />

        <ButtonCta>
          <Button href={acceptUrl} variant="primary" size="lg">
            Accept Invitation & Set Password
          </Button>
        </ButtonCta>

        <EmailSpacer />

        <EmailText variant="small">
          <strong>Important:</strong> This invitation will expire on {formatExpiryDate(expiresAt)}.
          Please accept it before then to join the organization.
        </EmailText>

        <EmailText variant="muted">
          If you have any questions about this invitation, please contact {inviterName}
          or reach out to our support team.
        </EmailText>

        <EmailText variant="muted">
          If you didn't expect this invitation or believe it was sent to you by mistake,
          you can safely ignore this email.
        </EmailText>

        <EmailSignature />
      </EmailContent>
    </EmailLayout>
  )
}

// Export default for easier imports
export default InvitationEmail