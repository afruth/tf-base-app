'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormField, FormError } from '@/components/forms'
import { registerWithOrganizationSchema, type RegisterWithOrganizationFormData, ValidationMessages } from '@/lib/validations'
import { OrganizationIndustry, OrganizationSize } from '@/types/organization'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export function RegisterForm() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const form = useForm<RegisterWithOrganizationFormData>({
    resolver: zodResolver(registerWithOrganizationSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      organization: {
        name: '',
        domain: '',
        industry: OrganizationIndustry.TECHNOLOGY,
        size: OrganizationSize.STARTUP
      }
    }
  })

  const handleSubmit = async (data: RegisterWithOrganizationFormData) => {
    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          organization: data.organization,
        }),
      })

      const responseData = await response.json()

      if (!response.ok) {
        if (response.status === 409) {
          setError(responseData.error || ValidationMessages.EMAIL_TAKEN)
        } else if (response.status === 400 && responseData.details) {
          // Show detailed validation errors
          const errorMessages = responseData.details.map((detail: any) =>
            `${detail.field}: ${detail.message}`
          ).join(', ')
          setError(`Validation failed: ${errorMessages}`)
        } else {
          setError(responseData.error || 'Registration failed')
        }
      } else {
        // Show success message with organization info
        const successMessage = responseData.organization
          ? `Welcome! Your organization "${responseData.organization.name}" has been created.`
          : 'Account created successfully!'
        router.push(`/login?registered=true&message=${encodeURIComponent(successMessage)}`)
      }
    } catch {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Register</CardTitle>
          <CardDescription>
            Create a new account to get started
          </CardDescription>
        </CardHeader>

        <Form form={form} onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <FormError message={error} />

            <FormField
              label="Name"
              type="text"
              placeholder="John Doe"
              registration={form.register("name")}
              error={form.formState.errors.name}
              required
            />

            <FormField
              label="Email"
              type="email"
              placeholder="name@example.com"
              registration={form.register("email")}
              error={form.formState.errors.email}
              required
            />

            <FormField
              label="Password"
              type="password"
              registration={form.register("password")}
              error={form.formState.errors.password}
              required
              description="Must be at least 8 characters with uppercase, lowercase, and number"
            />

            <FormField
              label="Confirm Password"
              type="password"
              registration={form.register("confirmPassword")}
              error={form.formState.errors.confirmPassword}
              required
            />

            <div className="space-y-4 pt-4 border-t">
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Organization Information</h3>
                <p className="text-sm text-muted-foreground">
                  Create your organization. You&apos;ll become the administrator.
                </p>
              </div>

              <FormField
                label="Organization Name"
                type="text"
                placeholder="Acme Corp"
                registration={form.register("organization.name")}
                error={form.formState.errors.organization?.name}
                required
              />

              <FormField
                label="Domain"
                type="text"
                placeholder="acme.com"
                registration={form.register("organization.domain")}
                error={form.formState.errors.organization?.domain}
                required
                description="Your company's domain (without https://)"
              />

              <div className="space-y-2">
                <label className="text-sm font-medium">Industry *</label>
                <Select
                  value={form.watch('organization.industry')}
                  onValueChange={(value) => form.setValue('organization.industry', value as OrganizationIndustry)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(OrganizationIndustry).map((industry) => (
                      <SelectItem key={industry} value={industry}>
                        {industry}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.organization?.industry && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.organization.industry.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Organization Size *</label>
                <Select
                  value={form.watch('organization.size')}
                  onValueChange={(value) => form.setValue('organization.size', value as OrganizationSize)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select size" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(OrganizationSize).map((size) => (
                      <SelectItem key={size} value={size}>
                        {size} employees
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.organization?.size && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.organization.size.message}
                  </p>
                )}
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              className="w-full"
              disabled={loading || form.formState.isSubmitting}
            >
{loading ? 'Creating account and organization...' : 'Create Account & Organization'}
            </Button>

            <div className="text-sm text-center text-muted-foreground">
              Already have an account?{' '}
              <Link href="/login" className="text-primary hover:underline">
                Login
              </Link>
            </div>
          </CardFooter>
        </Form>
      </Card>
    </div>
  )
}