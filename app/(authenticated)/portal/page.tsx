import { redirect } from 'next/navigation'
import PortalClient from './PortalClient'
import { requireRole } from '@/lib/auth/requireRole'
import prisma from '@/prisma/client'
import { getUsers } from '@/lib/actions/user/getUsers'

export default async function PortalPage() {
  const user = await requireRole()
  if (!user) redirect('/login?error=AccessDenied')

  const [submissions, users] = await Promise.all([
    prisma.contactSubmission.findMany({
      orderBy: { createdAt: 'desc' }
    }),
    getUsers()
  ])

  return <PortalClient user={user} submissions={submissions} users={users.data} />
}
