'use server'

import prisma from '@/prisma/client'
import { createLog } from '../log/createLog'
import { requireRole } from '../../auth/requireRole'

export async function deleteUser(userId: string) {
  // Matches the portal UI and createAdminUser: only super users manage accounts
  const actor = await requireRole(['SUPER_USER'])
  if (!actor) return { success: false, error: 'Unauthorized' }

  // Prevent self-deletion
  if (userId === actor.id) {
    return { success: false, error: 'You cannot delete your own account.' }
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true, email: true, role: true }
    })

    if (!user) return { success: false, error: 'User not found.' }

    await prisma.user.delete({ where: { id: userId } })

    await createLog({
      action: 'USER_DELETED',
      message: `${actor.id} deleted account for ${user.firstName} ${user.lastName}`,
      entity: 'User',
      entityId: userId,
      metadata: { email: user.email, role: user.role }
    })

    return { success: true }
  } catch {
    return { success: false, error: 'Failed to delete user.' }
  }
}
