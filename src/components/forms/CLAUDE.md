# Forms Directory Rules

## Component Architecture
- **FormField**: Reusable input field with built-in error handling and labels
- **FormError/FormSuccess**: Status message components for form feedback
- **Form**: Wrapper component that provides FormProvider context and handles submission
- **FormSection**: Groups related form fields with optional title and description
- **FormActions**: Container for form buttons with consistent spacing

## Usage Patterns

### Basic Form Setup
```tsx
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Form, FormField, FormError, FormActions } from "@/components/forms"
import { loginSchema, type LoginFormData } from "@/lib/validations"

const form = useForm<LoginFormData>({
  resolver: zodResolver(loginSchema),
  defaultValues: { email: "", password: "" }
})

<Form form={form} onSubmit={handleSubmit}>
  <FormField
    label="Email"
    type="email"
    registration={form.register("email")}
    error={form.formState.errors.email}
    required
  />
  <FormError message={errorMessage} />
  <FormActions>
    <Button type="submit" loading={isLoading}>
      Sign In
    </Button>
  </FormActions>
</Form>
```

## Accessibility Standards
- All form fields include proper labels and ARIA attributes
- Error messages are announced to screen readers via `role="alert"`
- Required fields are marked with visual indicators and ARIA attributes
- Form validation provides clear, actionable error messages

## Styling Conventions
- Use consistent spacing with `space-y-*` classes
- Error states use red color variants (`red-500`, `red-600`)
- Success states use green color variants (`green-500`, `green-600`)
- Follow the design system established in `src/components/ui/`

## Error Handling
- Field-level errors display beneath each input
- Form-level errors display at the top using `FormError`
- Success messages use `FormSuccess` component
- All error messages should be user-friendly and actionable