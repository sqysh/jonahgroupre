'use server'

import prisma from '@/prisma/client'
import { requireRole } from '../../auth/requireRole'
import { profileSchema, ProfileValues } from '../../schemas/user.schema'

export async function updateUserName(input: ProfileValues) {
  const user = await requireRole()
  if (!user) return { success: false, error: 'Unauthorized' }

  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) return { success: false, error: 'Invalid name' }

  await prisma.user.update({
    where: { id: user.id },
    data: parsed.data
  })

  return { success: true }
}
