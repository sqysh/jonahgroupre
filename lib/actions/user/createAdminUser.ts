'use server'

import prisma from '@/prisma/client'
import { requireRole } from '../../auth/requireRole'
import { createLog } from '../log/createLog'
import { adminUserSchema, AdminUserValues } from '../../schemas/user.schema'

export async function createAdminUser(input: AdminUserValues) {
  const creator = await requireRole(['SUPER_USER'])
  if (!creator) return { success: false, error: 'Unauthorized' }

  const parsed = adminUserSchema.safeParse(input)
  if (!parsed.success) return { success: false, error: 'Invalid user details.' }
  const { email, firstName, lastName } = parsed.data

  try {
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return { success: false, error: 'A user with that email already exists.' }

    const user = await prisma.user.create({
      data: { email, firstName, lastName, role: 'ADMIN' }
    })

    await createLog({
      action: 'USER_CREATED',
      message: `${creator.firstName} ${creator.lastName} created admin account for ${firstName} ${lastName}`,
      entity: 'User',
      entityId: user.id,
      metadata: { email, role: 'ADMIN', createdBy: creator.id }
    })

    return { success: true }
  } catch {
    return { success: false, error: 'Failed to create user.' }
  }
}
