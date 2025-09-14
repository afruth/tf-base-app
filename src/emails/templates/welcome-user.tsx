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

interface WelcomeUserEmailProps {
  userName: string
  organizationName: string
  role: string
  inviterName: string
  dashboardUrl: string
  unsubscribeUrl: string
}

/**
 * Welcome email template for users who joined via invitation
 */
export function WelcomeUserEmail({
  userName,
  organizationName,
  role,
  inviterName,
  dashboardUrl,
  unsubscribeUrl
}: WelcomeUserEmailProps) {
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

  return (
    <EmailLayout preview={`Welcome to ${organizationName} on TransfactorAI CRM! You're all set to start collaborating.`}>
      <EmailHeader>
        Welcome to the Team! 🎉
      </EmailHeader>

      <EmailContent>
        <EmailGreeting name={userName} />

        <EmailHeading level={2}>
          You've Joined {organizationName}!
        </EmailHeading>

        <EmailText>
          Great news! You've successfully joined <strong>{organizationName}</strong> as a{' '}
          <strong>{formatRole(role)}</strong> on TransfactorAI CRM. {inviterName} has added
          you to the team, and you're ready to start collaborating on sales success.
        </EmailText>

        <EmailSpacer size="lg" />

        <ButtonCta>
          <Button href={dashboardUrl} variant="primary" size="lg">
            Access Your Dashboard
          </Button>
        </ButtonCta>

        <EmailSpacer />

        <EmailHeading level={3}>
          🚀 What You Can Do Now
        </EmailHeading>

        <EmailText>
          As a {formatRole(role)}, you have access to powerful features that will help
          you and your team succeed:
        </EmailText>

        <EmailText>
          <strong>📊 Pipeline Overview</strong><br/>
          See all deals in your organization's pipeline with our intuitive Kanban board.
          Drag deals through stages and track progress in real-time.
        </EmailText>

        <EmailText>
          <strong>🏢 Client Management</strong><br/>
          Access your prospect and customer database. View company details, contact
          information, and deal history all in one place.
        </EmailText>

        <EmailText>
          <strong>📝 Deal Tracking</strong><br/>
          Create and manage deals, add notes, track activities, and collaborate with
          your team members on opportunities.
        </EmailText>

        <EmailText>
          <strong>👥 Team Collaboration</strong><br/>
          See what your teammates are working on, share updates, and work together
          to close more deals.
        </EmailText>

        <EmailSpacer />

        <EmailHeading level={3}>
          💡 Quick Tips for Success
        </EmailHeading>

        <EmailText>
          • <strong>Explore the Dashboard</strong> - Get familiar with the main navigation and key metrics<br/>
          • <strong>Check Your Deals</strong> - See what opportunities are assigned to you<br/>
          • <strong>Review Client Information</strong> - Understand your prospects and customers<br/>
          • <strong>Connect with Your Team</strong> - Reach out to colleagues and share insights
        </EmailText>

        <EmailSpacer />

        <EmailHeading level={3}>
          🔧 Need Help?
        </EmailHeading>

        <EmailText>
          If you have questions or need help getting started, don't hesitate to:
        </EmailText>

        <EmailText>
          • Ask {inviterName} or your team members for guidance<br/>
          • Reply to this email for technical support<br/>
          • Check out our help resources in the dashboard
        </EmailText>

        <EmailSpacer />

        <EmailText variant="muted">
          Welcome to the team! We're excited to have you aboard and can't wait to see
          what you accomplish with TransfactorAI CRM. 🎯
        </EmailText>

        <EmailSignature />

        <EmailSpacer size="lg" />

        <EmailText variant="small">
          You're receiving this email because you joined {organizationName} on TransfactorAI CRM.
          If you'd prefer not to receive marketing emails, you can{' '}
          <a href={unsubscribeUrl} style={{ color: '#3b82f6' }}>
            unsubscribe here
          </a>.
        </EmailText>
      </EmailContent>
    </EmailLayout>
  )
}

// Export default for easier imports
export default WelcomeUserEmail