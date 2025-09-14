'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormField, FormError, FormSuccess } from '@/components/forms'
import { updateOrganizationSchema, type UpdateOrganizationFormData } from '@/lib/validations'
import { OrganizationIndustry, OrganizationSize } from '@/types/organization'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import type { Organization } from '@prisma/client'

interface OrganizationFormProps {
  organization: Organization
  onSuccess?: (updatedOrganization: Organization) => void
  onCancel?: () => void
}

export function OrganizationForm({ organization, onSuccess, onCancel }: OrganizationFormProps) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const form = useForm<UpdateOrganizationFormData>({
    resolver: zodResolver(updateOrganizationSchema),
    defaultValues: {
      name: organization.name || '',
      domain: organization.domain || '',
      industry: organization.industry as OrganizationIndustry || OrganizationIndustry.TECHNOLOGY,
      size: organization.size as OrganizationSize || OrganizationSize.STARTUP
    }
  })

  const handleSubmit = async (data: UpdateOrganizationFormData) => {
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await fetch(`/api/organizations/${organization.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      const responseData = await response.json()

      if (!response.ok) {
        if (response.status === 403) {
          setError(responseData.error || 'You do not have permission to update organization settings')
        } else if (response.status === 409) {
          setError(responseData.error || 'An organization with this domain already exists')
        } else if (response.status === 400 && responseData.details) {
          // Show detailed validation errors
          const errorMessages = responseData.details.map((detail: { path?: string[]; message: string }) =>
            `${detail.path?.[0] || 'Field'}: ${detail.message}`
          ).join(', ')
          setError(`Validation failed: ${errorMessages}`)
        } else {
          setError(responseData.error || 'Failed to update organization')
        }
      } else {
        setSuccess('Organization updated successfully!')
        toast.success('Organization settings updated')

        // Call success callback if provided
        if (onSuccess) {
          onSuccess(responseData.data)
        }

        // Refresh the page to update displayed data
        router.refresh()
      }
    } catch {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    form.reset()
    setError('')
    setSuccess('')
    if (onCancel) {
      onCancel()
    } else {
      // Default action: navigate back to dashboard
      router.push('/dashboard')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization Settings</CardTitle>
        <CardDescription>
          Update your organization information. These settings affect all users in your organization.
        </CardDescription>
      </CardHeader>

      <Form form={form} onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <FormError message={error} />
          <FormSuccess message={success} />

          <FormField
            label="Organization Name"
            type="text"
            placeholder="Acme Corp"
            registration={form.register("name")}
            error={form.formState.errors.name}
            required
            description="The display name for your organization"
          />

          <FormField
            label="Domain"
            type="text"
            placeholder="acme.com"
            registration={form.register("domain")}
            error={form.formState.errors.domain}
            required
            description="Your company's primary domain (without https://)"
          />

          <Separator />

          <div className="space-y-2">
            <label className="text-sm font-medium">Industry *</label>
            <Select
              value={form.watch('industry')}
              onValueChange={(value) => {
                form.setValue('industry', value as OrganizationIndustry, { shouldDirty: true })
              }}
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
            {form.formState.errors.industry && (
              <p className="text-sm text-destructive">
                {form.formState.errors.industry.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Select the industry that best describes your organization
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Organization Size *</label>
            <Select
              value={form.watch('size')}
              onValueChange={(value) => {
                form.setValue('size', value as OrganizationSize, { shouldDirty: true })
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select organization size" />
              </SelectTrigger>
              <SelectContent>
                {Object.values(OrganizationSize).map((size) => (
                  <SelectItem key={size} value={size}>
                    {size} employees
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.size && (
              <p className="text-sm text-destructive">
                {form.formState.errors.size.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Select the size range that best matches your organization
            </p>
          </div>

          <Separator />

          <div className="rounded-md border p-3 bg-muted/50">
            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong>Note:</strong> Changing these settings will affect all users in your organization.</p>
              <p>The domain is used for user email validation and organization identification.</p>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex justify-between">
          <div className="flex space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </Button>
          </div>
          <Button
            type="submit"
            disabled={loading || !form.formState.isDirty}
          >
            {loading ? 'Updating...' : 'Update Organization'}
          </Button>
        </CardFooter>
      </Form>
    </Card>
  )
}