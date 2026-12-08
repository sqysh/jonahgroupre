import { Role } from '@prisma/client'
import prisma from '@/prisma/client'
import { auth } from './auth'

// The session JWT only records the role at sign-in, so a deleted or demoted
// user would keep their old access until it expires. Re-check the DB instead.
export async function requireRole(roles: Role[] = ['SUPER_USER', 'ADMIN']) {
  const session = await auth()
  if (!session?.user?.id) return null

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, firstName: true, lastName: true, email: true, role: true }
  })

  if (!user || !roles.includes(user.role)) return null
  return user
}
