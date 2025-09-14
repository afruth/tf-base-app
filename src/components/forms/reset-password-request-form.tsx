'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormField, FormError, FormSuccess } from '@/components/forms'
import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/lib/validations'

export function ResetPasswordRequestForm() {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: ''
    }
  })

  const handleSubmit = async (data: ForgotPasswordFormData) => {
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await fetch('/api/auth/reset-password/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (response.ok) {
        setSuccess(result.data.message || 'Password reset instructions have been sent to your email.')
        form.reset()
      } else {
        setError(result.error || 'Failed to send reset instructions. Please try again.')
      }
    } catch {
      setError('Something went wrong. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Reset Password</CardTitle>
          <CardDescription>
            Enter your email address and we'll send you instructions to reset your password
          </CardDescription>
        </CardHeader>

        <Form form={form} onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <FormError message={error} />
            <FormSuccess message={success} />

            <FormField
              label="Email"
              type="email"
              placeholder="name@example.com"
              registration={form.register("email")}
              error={form.formState.errors.email}
              required
            />
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              className="w-full"
              disabled={loading || form.formState.isSubmitting || !!success}
            >
              {loading ? 'Sending...' : 'Send Reset Instructions'}
            </Button>

            <div className="flex items-center justify-between text-sm text-muted-foreground w-full">
              <Link href="/login" className="text-primary hover:underline">
                ← Back to Login
              </Link>

              <Link href="/register" className="text-primary hover:underline">
                Create Account
              </Link>
            </div>

            {success && (
              <div className="text-xs text-muted-foreground text-center space-y-1">
                <p>Didn't receive an email? Check your spam folder.</p>
                <p>
                  Still having trouble?{' '}
                  <Link href="/login" className="text-primary hover:underline">
                    Try logging in again
                  </Link>
                </p>
              </div>
            )}
          </CardFooter>
        </Form>
      </Card>
    </div>
  )
}