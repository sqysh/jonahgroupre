import { User as NextAuthUser, Account, Profile } from 'next-auth'
import prisma from '@/prisma/client'
import { createLog } from '../actions/log/createLog'

const userSelect = { id: true, firstName: true, lastName: true, role: true } as const

export async function handleGoogleCallback(
  user: NextAuthUser,
  account: Account,
  profile?: Profile
): Promise<boolean> {
  if (!user.email || profile?.email_verified !== true) {
    await createLog({
      action: 'USER_LOGIN_DENIED',
      message: `Sign-in attempted via Google with an unverified email (${user.email})`,
      metadata: { email: user.email, reason: 'Email not verified' }
    })
    return false
  }

  // Returning admins are matched by their Google account ID, not their email,
  // so an email address later reassigned to someone else can't take over.
  const linkedAccount = await prisma.account.findUnique({
    where: {
      provider_providerAccountId: {
        provider: 'google',
        providerAccountId: account.providerAccountId
      }
    },
    select: { user: { select: userSelect } }
  })

  let existingUser = linkedAccount?.user ?? null

  // First sign-in: match the invited email, but only if no Google account is linked to it yet
  if (!existingUser) {
    const invitedUser = await prisma.user.findUnique({
      where: { email: user.email },
      select: { ...userSelect, accounts: { where: { provider: 'google' }, select: { id: true } } }
    })

    if (invitedUser && invitedUser.accounts.length > 0) {
      await createLog({
        action: 'USER_LOGIN_DENIED',
        message: `Sign-in denied for ${user.email} — a different Google account is already linked`,
        entity: 'User',
        entityId: invitedUser.id,
        metadata: { email: user.email, reason: 'Different Google account linked' }
      })
      return false
    }

    if (invitedUser) {
      const { accounts: _accounts, ...rest } = invitedUser
      existingUser = rest
    }
  }

  if (!existingUser) {
    await createLog({
      action: 'USER_LOGIN_DENIED',
      message: `Sign-in attempted via Google — no account found for ${user.email}`,
      metadata: { email: user.email, reason: 'No account found' }
    })
    return false
  }

  if (!['SUPER_USER', 'ADMIN'].includes(existingUser.role)) {
    await createLog({
      action: 'USER_LOGIN_DENIED',
      message: `${existingUser.firstName} ${existingUser.lastName} was denied access — insufficient role`,
      entity: 'User',
      entityId: existingUser.id,
      metadata: { email: user.email, role: existingUser.role, reason: 'Insufficient role' }
    })
    return false
  }

  if (!linkedAccount) {
    await prisma.account.create({
      data: {
        userId: existingUser.id,
        type: account.type,
        provider: account.provider,
        providerAccountId: account.providerAccountId,
        access_token: account.access_token,
        expires_at: account.expires_at,
        id_token: account.id_token,
        refresh_token: account.refresh_token,
        scope: account.scope,
        token_type: account.token_type
      }
    })
  }

  await prisma.user.update({
    where: { id: existingUser.id },
    data: { lastLoginAt: new Date(), emailVerified: new Date() }
  })

  user.id = existingUser.id

  await createLog({
    action: 'USER_LOGIN',
    message: `${existingUser.firstName} ${existingUser.lastName} signed in via Google`,
    entity: 'User',
    entityId: existingUser.id,
    metadata: { email: user.email, role: existingUser.role }
  })

  return true
}
