'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

/**
 * Development page for testing email templates
 * Only available in development mode
 */
export default function EmailDevPage() {
  const [template, setTemplate] = useState('test')
  const [format, setFormat] = useState('html')
  const [name, setName] = useState('John Doe')
  const [actionUrl, setActionUrl] = useState('https://example.com')
  const [previewUrl, setPreviewUrl] = useState('')

  // Generate preview URL
  const generatePreviewUrl = () => {
    const params = new URLSearchParams({
      template,
      format: 'html', // Always generate HTML URL, format switching handled in iframe src
      name,
      actionUrl,
    })

    const url = `/api/emails/preview?${params.toString()}`
    setPreviewUrl(url)
    return url
  }

  // Send test email
  const sendTestEmail = async () => {
    const email = prompt('Enter email address to send test to:', 'test@example.com')
    if (!email) return

    try {
      const response = await fetch('/api/emails/send-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          template,
          params: { name, actionUrl },
          to: email
        })
      })

      const result = await response.json()

      if (response.ok) {
        alert(`Test email sent successfully to ${email}!`)
      } else {
        alert(`Failed to send test email: ${result.error || 'Unknown error'}`)
      }
    } catch (error) {
      alert('Error sending test email: Network error')
    }
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Email Template Development</h1>
        <p className="text-muted-foreground mt-2">
          Preview and test email templates during development
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Controls */}
        <Card>
          <CardHeader>
            <CardTitle>Template Settings</CardTitle>
            <CardDescription>
              Configure template parameters and preview options
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="template">Template</Label>
              <Select value={template} onValueChange={setTemplate}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="test">Test Email</SelectItem>
                  {/* Add more templates here */}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="format">Format</Label>
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="html">HTML</SelectItem>
                  <SelectItem value="text">Plain Text</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="name">Recipient Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter recipient name"
              />
            </div>

            <div>
              <Label htmlFor="actionUrl">Action URL</Label>
              <Input
                id="actionUrl"
                value={actionUrl}
                onChange={(e) => setActionUrl(e.target.value)}
                placeholder="Enter action URL"
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={generatePreviewUrl} className="flex-1">
                Generate Preview
              </Button>
              <Button onClick={sendTestEmail} variant="outline">
                Send Test Email
              </Button>
            </div>

            {previewUrl && (
              <div className="p-3 bg-muted rounded text-sm">
                <strong>Preview URL:</strong>
                <br />
                <code className="text-xs break-all">{previewUrl}</code>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Email Preview</CardTitle>
            <CardDescription>
              Live preview of the email template
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={format} onValueChange={setFormat}>
              <TabsList className="mb-4">
                <TabsTrigger value="html">HTML Preview</TabsTrigger>
                <TabsTrigger value="text">Plain Text</TabsTrigger>
              </TabsList>

              <TabsContent value="html">
                <div className="border rounded-lg overflow-hidden">
                  {previewUrl ? (
                    <iframe
                      src={previewUrl}
                      className="w-full h-[600px]"
                      title="Email HTML Preview"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-[600px] text-muted-foreground">
                      Click "Generate Preview" to see the email template
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="text">
                <div className="border rounded-lg p-4 bg-muted">
                  {previewUrl ? (
                    <iframe
                      src={previewUrl + '&format=text'}
                      className="w-full h-[400px] bg-white"
                      title="Email Text Preview"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                      Click "Generate Preview" to see the email template
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Documentation */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Available Templates</CardTitle>
          <CardDescription>
            Documentation for available email templates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold">Test Email</h4>
              <p className="text-sm text-muted-foreground">
                A comprehensive test template that demonstrates all available components
                and styling options.
              </p>
              <div className="text-sm mt-2">
                <strong>Parameters:</strong> name, actionUrl
              </div>
            </div>
            {/* Add documentation for other templates as they're created */}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}