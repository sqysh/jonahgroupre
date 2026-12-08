'use server'

import prisma from '@/prisma/client'
import { requireRole } from '../../auth/requireRole'

const STATUSES = ['new', 'contacted', 'closed']

export async function updateSubmissionStatus(id: string, status: string) {
  if (!(await requireRole())) return { success: false, error: 'Unauthorized' }
  if (!STATUSES.includes(status)) return { success: false, error: 'Invalid status' }

  await prisma.contactSubmission.update({
    where: { id },
    data: { status }
  })

  return { success: true }
}
