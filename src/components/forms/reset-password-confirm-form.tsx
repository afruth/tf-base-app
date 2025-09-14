'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormField, FormError, FormSuccess } from '@/components/forms'
import { resetPasswordSchema, type ResetPasswordFormData } from '@/lib/validations'

interface ResetPasswordConfirmFormProps {
  token: string
}

export function ResetPasswordConfirmForm({ token }: ResetPasswordConfirmFormProps) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [tokenValid, setTokenValid] = useState<boolean | null>(null)

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: ''
    }
  })

  // Validate token on component mount
  useEffect(() => {
    if (!token || token.length !== 64) {
      setTokenValid(false)
      setError('Invalid reset link. Please request a new password reset.')
      return
    }

    // Token format looks valid
    setTokenValid(true)
  }, [token])

  const handleSubmit = async (data: ResetPasswordFormData) => {
    if (!tokenValid) return

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await fetch('/api/auth/reset-password/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token,
          password: data.password,
          confirmPassword: data.confirmPassword
        })
      })

      const result = await response.json()

      if (response.ok) {
        setSuccess('Password has been successfully reset! Redirecting to login...')
        form.reset()

        // Redirect to login after 3 seconds
        setTimeout(() => {
          router.push('/login?message=Password reset successful. Please log in with your new password.')
        }, 3000)
      } else {
        setError(result.error || 'Failed to reset password. Please try again.')
      }
    } catch {
      setError('Something went wrong. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  // Show loading state while validating token
  if (tokenValid === null) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2 text-muted-foreground">Validating reset link...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Show error if token is invalid
  if (!tokenValid) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl text-destructive">Invalid Reset Link</CardTitle>
            <CardDescription>
              This password reset link is invalid or has expired.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FormError message={error} />
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Link href="/reset-password" className="w-full">
              <Button variant="outline" className="w-full">
                Request New Reset Link
              </Button>
            </Link>
            <Link href="/login" className="text-primary hover:underline text-sm">
              ← Back to Login
            </Link>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Set New Password</CardTitle>
          <CardDescription>
            Enter your new password below
          </CardDescription>
        </CardHeader>

        <Form form={form} onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <FormError message={error} />
            <FormSuccess message={success} />

            <FormField
              label="New Password"
              type="password"
              placeholder="Enter your new password"
              registration={form.register("password")}
              error={form.formState.errors.password}
              required
            />

            <FormField
              label="Confirm New Password"
              type="password"
              placeholder="Confirm your new password"
              registration={form.register("confirmPassword")}
              error={form.formState.errors.confirmPassword}
              required
            />

            <div className="text-xs text-muted-foreground space-y-1">
              <p className="font-medium">Password requirements:</p>
              <ul className="list-disc list-inside space-y-0.5 ml-2">
                <li>At least 8 characters long</li>
                <li>Contains uppercase and lowercase letters</li>
                <li>Contains at least one number</li>
              </ul>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              className="w-full"
              disabled={loading || form.formState.isSubmitting || !!success}
            >
              {loading ? 'Resetting Password...' : 'Reset Password'}
            </Button>

            <div className="text-sm text-center text-muted-foreground">
              <Link href="/login" className="text-primary hover:underline">
                ← Back to Login
              </Link>
            </div>

            {success && (
              <div className="text-xs text-muted-foreground text-center">
                <p>You will be redirected to the login page in a few seconds...</p>
              </div>
            )}
          </CardFooter>
        </Form>
      </Card>
    </div>
  )
}