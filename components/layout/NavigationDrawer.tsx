import { useEffect } from 'react'
import Link from 'next/link'
import LinkBody from '@/components/common/LinkBody'
import { headerLinksData } from '@/lib/utils/navigation.utils'
import { usePathname } from 'next/navigation'
import useRemoveScroll from '@/lib/hooks/useRemoveScroll'
import { useAppStore } from '@/stores/appStore'
import { ChevronRight, Mail, Phone, X } from 'lucide-react'
import Logo from '@/components/common/Logo'
import { EILEEN } from '@/lib/schema/eileen'
import { eileenFb, eileenInsta } from '@/lib/constants/social-media.constants'
import { FacebookIcon, InstagramIcon } from '@/public/svg/social-media'

const socialClass =
  'w-10 h-10 flex items-center justify-center border border-white/15 text-white/80 hover:border-primary-dark hover:text-primary-dark transition-colors duration-200'

export const NavigationDrawer = () => {
  const pathname = usePathname()
  const { navigationDrawer, closeNavigationDrawer } = useAppStore()
  useRemoveScroll(navigationDrawer)
  const onClose = () => closeNavigationDrawer()

  // Escape closes the menu
  useEffect(() => {
    if (!navigationDrawer) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeNavigationDrawer()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigationDrawer, closeNavigationDrawer])

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-90 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          navigationDrawer ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Panel */}
      <div
        id="mobile-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!navigationDrawer}
        className={`${
          navigationDrawer ? 'translate-x-0' : '-translate-x-full'
        } fixed top-0 left-0 bottom-0 z-100 w-[min(20rem,85vw)] flex flex-col bg-surface-dark text-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none`}
      >
        {/* Lime edge accent */}
        <div className="absolute inset-y-0 right-0 w-px bg-linear-to-b from-primary-dark/60 via-white/10 to-transparent" aria-hidden="true" />

        <div className="flex items-center justify-between h-16 pl-5 pr-2 border-b border-white/10 shrink-0">
          <Logo width="w-36" src="/images/logo-removebg.png" sizes="144px" priority={false} />
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-primary-dark transition-colors duration-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 overflow-y-auto py-3">
          {headerLinksData(pathname).map((link, i) => (
            <Link
              onClick={onClose}
              key={i}
              href={link.linkKey}
              aria-current={link.active ? 'page' : undefined}
              style={{ transitionDelay: navigationDrawer ? `${120 + i * 40}ms` : '0ms' }}
              className={`group flex items-center justify-between px-5 py-3.5 border-l-2 text-sm uppercase tracking-wider font-semibold transition-[opacity,translate,color,background-color] duration-300 motion-reduce:transition-none ${
                navigationDrawer ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-3'
              } ${
                link.active
                  ? 'border-primary-dark text-primary-dark bg-white/5'
                  : 'border-transparent text-white/85 hover:text-white hover:bg-white/5'
              }`}
            >
              <LinkBody>{link.textKey}</LinkBody>
              <ChevronRight
                className="w-4 h-4 opacity-40 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:opacity-80"
                aria-hidden="true"
              />
            </Link>
          ))}
        </nav>

        {/* Contact */}
        <div className="shrink-0 p-5 border-t border-white/10">
          <a
            href={`tel:${EILEEN.phone}`}
            className="flex items-center justify-center gap-2 w-full py-3.5 mb-4 bg-primary-dark text-bg-dark text-sm font-bold uppercase tracking-wide hover:bg-button-dark transition-colors duration-200"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            Call {EILEEN.phoneDisplay}
          </a>
          <a
            href={`mailto:${EILEEN.email}`}
            className="flex items-center gap-2 text-sm text-white/70 hover:text-primary-dark transition-colors duration-200 mb-4 break-all"
          >
            <Mail className="w-4 h-4 shrink-0 text-primary-dark" aria-hidden="true" />
            {EILEEN.email}
          </a>
          <div className="flex gap-2">
            <a
              href={eileenInsta}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Eileen Jonah on Instagram"
              className={socialClass}
            >
              <InstagramIcon className="w-4 h-4" />
            </a>
            <a
              href={eileenFb}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Eileen Jonah on Facebook"
              className={socialClass}
            >
              <FacebookIcon className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </>
  )
}
