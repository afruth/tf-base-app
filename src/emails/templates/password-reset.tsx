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

interface PasswordResetEmailProps {
  userName: string
  resetUrl: string
  unsubscribeUrl: string
  expirationHours?: number
}

/**
 * Password reset email template
 * Sent when a user requests a password reset
 */
export function PasswordResetEmail({
  userName,
  resetUrl,
  unsubscribeUrl,
  expirationHours = 24
}: PasswordResetEmailProps) {
  return (
    <EmailLayout preview="Reset your TransfactorAI CRM password - link expires in 24 hours">
      <EmailHeader>
        Reset Your Password 🔐
      </EmailHeader>

      <EmailContent>
        <EmailGreeting name={userName} />

        <EmailHeading level={2}>
          Password Reset Request
        </EmailHeading>

        <EmailText>
          We received a request to reset the password for your TransfactorAI CRM account.
          If you made this request, click the button below to set a new password.
        </EmailText>

        <EmailSpacer size="lg" />

        <ButtonCta>
          <Button href={resetUrl} variant="primary" size="lg">
            Reset Your Password
          </Button>
        </ButtonCta>

        <EmailSpacer />

        <EmailText variant="small">
          Or copy and paste this link into your browser:
        </EmailText>
        <EmailText variant="small">
          <span style={{
            wordBreak: 'break-all',
            color: '#3b82f6',
            fontFamily: 'monospace'
          }}>
            {resetUrl}
          </span>
        </EmailText>

        <EmailSpacer />

        <EmailHeading level={3}>
          ⏰ Important Security Information
        </EmailHeading>

        <EmailText>
          • This reset link will expire in <strong>{expirationHours} hours</strong><br/>
          • The link can only be used once<br/>
          • After resetting your password, all existing sessions will be invalidated
        </EmailText>

        <EmailSpacer />

        <EmailHeading level={3}>
          🛡️ Didn't Request This?
        </EmailHeading>

        <EmailText>
          If you didn't request a password reset, please ignore this email. Your password
          will not be changed, and your account remains secure. No further action is required.
        </EmailText>

        <EmailText>
          However, if you're concerned about the security of your account, we recommend:
        </EmailText>

        <EmailText>
          • Logging into your account to verify everything looks normal<br/>
          • Changing your password as a precaution<br/>
          • Reviewing your recent account activity<br/>
          • Contacting our support team if you notice anything suspicious
        </EmailText>

        <EmailSpacer />

        <EmailHeading level={3}>
          💡 Security Tips
        </EmailHeading>

        <EmailText>
          To keep your account secure:
        </EmailText>

        <EmailText>
          • Use a strong, unique password for your CRM account<br/>
          • Don't share your login credentials with others<br/>
          • Always log out when using shared or public computers<br/>
          • Enable two-factor authentication if available
        </EmailText>

        <EmailSpacer />

        <EmailText variant="muted">
          Need help? Contact our support team - we're here to help keep your account secure! 🛡️
        </EmailText>

        <EmailSignature />

        <EmailSpacer size="lg" />

        <EmailText variant="small">
          This is an automated security email from TransfactorAI CRM. You received this because
          a password reset was requested for your account. If you'd prefer not to receive
          marketing emails, you can{' '}
          <a href={unsubscribeUrl} style={{ color: '#3b82f6' }}>
            unsubscribe here
          </a>
          , but please note that security-related emails like this will continue to be sent.
        </EmailText>
      </EmailContent>
    </EmailLayout>
  )
}

// Export default for easier imports
export default PasswordResetEmail