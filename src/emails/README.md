# Email Templates

This directory contains all email templates and components for the CRM system.

## Directory Structure

```
emails/
├── components/          # Reusable email components
│   ├── layout.tsx      # Base email layout
│   ├── button.tsx      # Email button component
│   ├── header.tsx      # Email header component
│   ├── footer.tsx      # Email footer component
│   └── typography.tsx  # Text components
├── templates/          # Specific email templates
│   ├── invitation.tsx  # User invitation email
│   ├── welcome.tsx     # Welcome email
│   └── password-reset.tsx # Password reset email
└── README.md           # This file
```

## Development

- All components use React Email components for cross-client compatibility
- Templates are rendered to HTML using `@react-email/render`
- Preview templates using the `/api/emails/preview` endpoint in development
- Follow responsive design principles for mobile and desktop clients

## Testing

- Use the email preview system for visual testing
- Test across different email clients using Email on Acid or similar tools
- Always include plain text fallbacks

## Styling

- Use inline styles or React Email's CSS-in-JS approach
- Avoid external stylesheets as they're not well supported
- Keep layouts simple and table-based for maximum compatibility