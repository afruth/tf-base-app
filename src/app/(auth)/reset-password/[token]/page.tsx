import { ResetPasswordConfirmForm } from '@/components/forms'

interface ResetPasswordConfirmPageProps {
  params: {
    token: string
  }
}

export default function ResetPasswordConfirmPage({ params }: ResetPasswordConfirmPageProps) {
  return <ResetPasswordConfirmForm token={params.token} />
}