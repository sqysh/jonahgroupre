'use client'

import { ReactNode } from 'react'
import { useLinkStatus } from 'next/link'
import { Loader2 } from 'lucide-react'

// Instant click feedback for <Link>. Must be rendered inside a <Link>: useLinkStatus
// reports that link's pending navigation. Nothing shows when navigation is instant
// (prefetched routes), only when the user would otherwise be left waiting.

// Keeps the icon in the layout (invisible) and draws the spinner in its exact box,
// so swapping never shifts surrounding content, whatever size the icon is.
function IconSlot({ icon, pending }: { icon: ReactNode; pending: boolean }) {
  return (
    <span className="relative inline-flex shrink-0">
      <span className={`inline-flex ${pending ? 'opacity-0' : ''}`}>{icon}</span>
      {pending && (
        <Loader2 aria-hidden="true" className="absolute inset-0 m-auto w-full h-full animate-spin" />
      )}
    </span>
  )
}

interface LinkBodyProps {
  children: ReactNode
  /** Icon before the text; replaced by the spinner while pending */
  leftIcon?: ReactNode
  /** Icon after the text; replaced by the spinner while pending */
  rightIcon?: ReactNode
  /** Where the spinner goes when the link has no icons */
  loaderSide?: 'left' | 'right'
}

export default function LinkBody({
  children,
  leftIcon,
  rightIcon,
  loaderSide = 'right'
}: LinkBodyProps) {
  const { pending } = useLinkStatus()

  if (leftIcon || rightIcon) {
    // Fragment so the icons and text stay direct flex children of the Link (its gap applies)
    return (
      <>
        {leftIcon && <IconSlot icon={leftIcon} pending={pending} />}
        {children}
        {rightIcon && <IconSlot icon={rightIcon} pending={pending} />}
      </>
    )
  }

  // No icons: spinner sits just outside the text, absolutely positioned so nothing moves
  return (
    <span className="relative inline-flex items-center">
      {children}
      {pending && (
        <Loader2
          aria-hidden="true"
          className={`absolute top-1/2 -translate-y-1/2 w-[1em] h-[1em] animate-spin ${
            loaderSide === 'right' ? 'left-full ml-1.5' : 'right-full mr-1.5'
          }`}
        />
      )}
    </span>
  )
}

// For card links with no icon: a spinner over the card image. Place inside a
// positioned (relative) element within the Link.
export function LinkPendingOverlay() {
  const { pending } = useLinkStatus()
  if (!pending) return null

  return (
    <span className="absolute inset-0 z-20 flex items-center justify-center bg-black/40">
      <Loader2 aria-hidden="true" className="w-8 h-8 text-white animate-spin" />
    </span>
  )
}
