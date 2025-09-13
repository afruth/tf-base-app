'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormField, FormError } from '@/components/forms'
import { registerWithConfirmSchema, type RegisterWithConfirmFormData, ValidationMessages } from '@/lib/validations'

export function RegisterForm() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const form = useForm<RegisterWithConfirmFormData>({
    resolver: zodResolver(registerWithConfirmSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: ''
    }
  })

  const handleSubmit = async (data: RegisterWithConfirmFormData) => {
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
        }),
      })

      const responseData = await response.json()

      if (!response.ok) {
        if (response.status === 409) {
          setError(ValidationMessages.EMAIL_TAKEN)
        } else {
          setError(responseData.error || 'Registration failed')
        }
      } else {
        router.push('/login?registered=true')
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
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              className="w-full"
              disabled={loading || form.formState.isSubmitting}
            >
              {loading ? 'Creating account...' : 'Create Account'}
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