'use client'

import { Fragment, useState, useEffect } from 'react'
import HeaderLink from './HeaderLink'
import Link from 'next/link'
import LinkBody from '@/components/common/LinkBody'
import { Award, LogIn, Mail, Phone, Search } from 'lucide-react'
import { headerLinksData } from '@/lib/utils/navigation.utils'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import { logoLines } from '../../common/styles'
import Logo from '../../common/Logo'
import { useAppStore } from '@/stores/appStore'
import useHideOnScroll from '@/lib/hooks/useHideOnScroll'
import { EILEEN } from '@/lib/schema/eileen'
import { eileenFb, eileenInsta } from '@/lib/constants/social-media.constants'
import { FacebookIcon, InstagramIcon } from '@/public/svg/social-media'
import Icicles from '@/components/snow/Icicles'

// Only fetched once someone opens search
const PropertySearchModal = dynamic(() => import('./PropertySearchModal'), { ssr: false })

const topBarLink =
  'flex items-center gap-1.5 text-white/70 hover:text-primary-dark transition-colors duration-200'

const Header = () => {
  const path = usePathname()
  const { navigationDrawer, openNavigationDrawer } = useAppStore()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchMounted, setSearchMounted] = useState(false)
  if (searchOpen && !searchMounted) setSearchMounted(true)
  const { hidden, scrolled, reveal } = useHideOnScroll()

  // cmd+k / ctrl+k
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  // Keep the header on screen while the menu or search is open
  const tucked = hidden && !navigationDrawer && !searchOpen

  return (
    <Fragment>
      {searchMounted && (
        <PropertySearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      )}

      {/* Top Bar (desktop) */}
      <div className="hidden 990:block bg-topbar-light dark:bg-topbar-dark px-6 h-10 animate-fade-down motion-reduce:animate-none">
        <div className="max-w-300 mx-auto w-full flex items-center justify-between h-full text-11 tracking-wide">
          {/* Contact + credential */}
          <div className="flex items-center gap-x-5">
            <a href={`tel:${EILEEN.phone}`} className={topBarLink}>
              <Phone className="w-3 h-3 text-primary-dark" aria-hidden="true" />
              {EILEEN.phoneDisplay}
            </a>
            <a href={`mailto:${EILEEN.email}`} className={topBarLink}>
              <Mail className="w-3 h-3 text-primary-dark" aria-hidden="true" />
              {EILEEN.email}
            </a>
            <span className="hidden xl:flex items-center gap-1.5 text-white/60">
              <Award className="w-3 h-3 text-primary-dark" aria-hidden="true" />
              2015 Massachusetts REALTOR® of the Year
            </span>
          </div>

          {/* Search, login, social */}
          <div className="flex items-center gap-x-4">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-x-2 text-white/60 hover:text-white/85 transition-colors duration-200"
            >
              <kbd className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono border border-white/15 text-white/60">
                ⌘K
              </kbd>
              <span>Search properties</span>
            </button>

            <Link href="/login" className={`${topBarLink} font-medium`}>
              <LinkBody leftIcon={<LogIn className="w-3 h-3" />}>
                <span>Login</span>
              </LinkBody>
            </Link>

            <div className="w-px h-4 bg-white/10" aria-hidden="true" />

            <a
              href={eileenInsta}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Eileen Jonah on Instagram"
              className={topBarLink}
            >
              <InstagramIcon className="w-3.5 h-3.5" />
            </a>
            <a
              href={eileenFb}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Eileen Jonah on Facebook"
              className={topBarLink}
            >
              <FacebookIcon className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Header — slides away on scroll down, back on scroll up */}
      <header
        onFocusCapture={reveal}
        className={`sticky top-0 z-50 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          tucked ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div
          className={`relative h-16 990:h-20 w-full overflow-x-clip transition-[background-color,box-shadow] duration-300 ${
            scrolled
              ? 'bg-navbar-light/85 dark:bg-navbar-dark/85 backdrop-blur-md shadow-[0_10px_30px_-18px_rgba(0,0,0,0.45)]'
              : 'bg-navbar-light dark:bg-navbar-dark'
          }`}
        >
          <div className="max-w-300 mx-auto w-full flex items-center justify-between h-full pl-3">
            {/* Logo */}
            <div
              className={`relative transition-transform duration-200 hover:scale-[1.02] ${logoLines}`}
            >
              {/* Frosted for winter; the CENTURY 21 Seal itself keeps its brand colors */}
              <Icicles seed="logo" small />
              <Link href="/">
                <LinkBody>
                  {/* The transparent logo on the seasonal box color, so the gold Seal is untouched */}
                  <Logo
                    width="w-36 xxs:w-40 990:w-60 bg-logo-box"
                    src="/images/logo-removebg.png"
                    sizes="(min-width: 990px) 240px, 160px"
                  />
                </LinkBody>
              </Link>
            </div>

            {/* Mobile — call, search, menu */}
            <div className="flex items-center gap-1 pr-1 990:hidden">
              <a
                href={`tel:${EILEEN.phone}`}
                aria-label={`Call Eileen at ${EILEEN.phoneDisplay}`}
                className="w-10 h-10 flex items-center justify-center text-primary-light dark:text-primary-dark transition-transform active:scale-90"
              >
                <Phone className="w-[18px] h-[18px]" />
              </a>
              <button
                onClick={() => setSearchOpen(true)}
                aria-label="Search properties"
                className="w-10 h-10 flex items-center justify-center text-text-light dark:text-text-dark transition-transform active:scale-90"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                onClick={openNavigationDrawer}
                aria-label="Open menu"
                aria-expanded={navigationDrawer}
                aria-controls="mobile-navigation"
                className="group w-10 h-10 flex flex-col items-end justify-center gap-[5px] pr-2 transition-transform active:scale-90"
              >
                <span className="block h-0.5 w-5 bg-text-light dark:bg-text-dark" />
                <span className="block h-0.5 w-3.5 bg-primary-light dark:bg-primary-dark transition-[width] duration-200 group-hover:w-5" />
                <span className="block h-0.5 w-5 bg-text-light dark:bg-text-dark" />
              </button>
            </div>

            {/* Desktop Navigation */}
            <nav aria-label="Main" className="hidden 990:flex items-center h-full w-full">
              <div className="flex justify-end items-center w-full gap-7 pr-12">
                {headerLinksData(path).map(({ linkKey, active, textKey }, i) => (
                  <HeaderLink key={i} linkKey={linkKey} active={active} textKey={textKey} />
                ))}
              </div>

              {/* Search Button */}
              <button
                type="button"
                aria-label="Search properties"
                className="flex flex-col z-10 h-20 px-10 items-center justify-center bg-primary-light dark:bg-primary-dark relative cursor-pointer
                  group transition-colors duration-200
                  before:absolute before:content-[''] before:right-full before:z-10 before:bottom-0 before:top-0
                  before:border-b-primary-light dark:before:border-b-primary-dark before:border-b-80
                  before:border-t-transparent before:border-t-0
                  before:border-l-transparent before:border-l-22
                  before:transition-colors before:duration-200
                  after:absolute after:content-[''] after:bg-primary-light dark:after:bg-primary-dark after:w-screen
                  after:left-0 after:h-full after:top-0 after:z-[-1]
                  after:transition-colors after:duration-200
                  hover:bg-button-light dark:hover:bg-button-dark
                  group-hover:before:border-b-button-light dark:group-hover:before:border-b-button-dark
                  group-hover:after:bg-button-light dark:group-hover:after:bg-button-dark"
                onClick={() => setSearchOpen(true)}
              >
                <Search className="text-white dark:text-bg-dark w-7 h-7 transition-transform duration-200 group-hover:scale-110" />
              </button>
            </nav>
          </div>

          {/* Hairline, with an accent reading-progress line drawn over it as the page scrolls */}
          <div
            className="absolute inset-x-0 bottom-0 h-px bg-border-light dark:bg-border-dark"
            aria-hidden="true"
          />
          <div
            className="header-progress absolute inset-x-0 bottom-0 h-0.5 origin-left bg-linear-to-r from-primary-light via-primary-light to-secondary-dark dark:from-primary-dark dark:via-primary-dark"
            aria-hidden="true"
          />
        </div>
      </header>
    </Fragment>
  )
}

export default Header
