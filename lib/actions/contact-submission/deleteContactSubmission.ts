'use server'

import prisma from '@/prisma/client'
import { requireRole } from '../../auth/requireRole'
import { createLog } from '../log/createLog'

export async function deleteContactSubmission(id: string) {
  const user = await requireRole()
  if (!user) return { success: false, error: 'Unauthorized' }

  try {
    const submission = await prisma.contactSubmission.findUnique({
      where: { id },
      select: { firstName: true, lastName: true }
    })

    if (!submission) return { success: false, error: 'Submission not found.' }

    await prisma.contactSubmission.delete({ where: { id } })

    await createLog({
      action: 'SUBMISSION_DELETED',
      message: `${user.id} deleted submission from ${submission.firstName} ${submission.lastName}`,
      entity: 'ContactSubmission',
      entityId: id
    })

    return { success: true }
  } catch {
    return { success: false, error: 'Failed to delete submission.' }
  }
}
