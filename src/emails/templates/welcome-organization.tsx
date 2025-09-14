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

interface WelcomeOrganizationEmailProps {
  userName: string
  organizationName: string
  dashboardUrl: string
  unsubscribeUrl: string
}

/**
 * Welcome email template for users who created a new organization
 */
export function WelcomeOrganizationEmail({
  userName,
  organizationName,
  dashboardUrl,
  unsubscribeUrl
}: WelcomeOrganizationEmailProps) {
  return (
    <EmailLayout preview={`Welcome to TransfactorAI CRM! Your organization ${organizationName} is ready to go.`}>
      <EmailHeader>
        Welcome to TransfactorAI CRM! 🎉
      </EmailHeader>

      <EmailContent>
        <EmailGreeting name={userName} />

        <EmailHeading level={2}>
          Your Organization is Ready!
        </EmailHeading>

        <EmailText>
          Congratulations! You've successfully created <strong>{organizationName}</strong> on
          TransfactorAI CRM. You're now the administrator of your organization and ready to
          start building your sales pipeline.
        </EmailText>

        <EmailHeading level={3}>
          🚀 Quick Start Guide
        </EmailHeading>

        <EmailText>
          Here's how to get the most out of your new CRM:
        </EmailText>

        <EmailText>
          <strong>1. Invite Your Team</strong><br/>
          Add your sales team members and assign them appropriate roles. Team collaboration
          is key to sales success!
        </EmailText>

        <EmailText>
          <strong>2. Set Up Your Pipeline</strong><br/>
          Customize your sales stages to match your sales process. We've started you with
          common stages that work for most teams.
        </EmailText>

        <EmailText>
          <strong>3. Add Your First Client</strong><br/>
          Start by adding your prospect companies and creating your first deals.
        </EmailText>

        <EmailText>
          <strong>4. Explore the Kanban Board</strong><br/>
          Visualize your entire sales pipeline at a glance and drag deals through your stages.
        </EmailText>

        <EmailSpacer size="lg" />

        <ButtonCta>
          <Button href={dashboardUrl} variant="primary" size="lg">
            Access Your Dashboard
          </Button>
        </ButtonCta>

        <EmailSpacer />

        <EmailHeading level={3}>
          🛠️ Key Features At Your Fingertips
        </EmailHeading>

        <EmailText>
          • <strong>Pipeline Management</strong> - Visual Kanban board for deal tracking<br/>
          • <strong>Team Collaboration</strong> - Role-based access and permissions<br/>
          • <strong>Client Management</strong> - Organize prospects and customers<br/>
          • <strong>Activity Tracking</strong> - Log notes and track deal progress<br/>
          • <strong>Reporting & Analytics</strong> - Insights into your sales performance
        </EmailText>

        <EmailSpacer />

        <EmailHeading level={3}>
          💡 Need Help Getting Started?
        </EmailHeading>

        <EmailText>
          Our team is here to help! If you have questions or need assistance setting up
          your CRM, don't hesitate to reach out. We want to make sure you get the most
          out of TransfactorAI CRM.
        </EmailText>

        <EmailText>
          You can reply to this email or contact our support team anytime.
        </EmailText>

        <EmailSpacer />

        <EmailText variant="muted">
          Welcome aboard, and here's to your sales success! 🎯
        </EmailText>

        <EmailSignature />

        <EmailSpacer size="lg" />

        <EmailText variant="small">
          You're receiving this email because you created an account with TransfactorAI CRM.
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
export default WelcomeOrganizationEmail