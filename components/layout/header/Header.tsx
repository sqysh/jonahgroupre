'use client'

import { Fragment, useState, useEffect } from 'react'
import HeaderLink from './HeaderLink'
import Link from 'next/link'
import LinkBody from '@/components/common/LinkBody'
import { LogIn, Search, Menu } from 'lucide-react'
import { m } from 'framer-motion'
import { headerVariants, topBarVariants } from '@/lib/constants/motion.constants'
import { headerLinksData } from '@/lib/utils/navigation.utils'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import { logoLines } from '../../common/styles'
import Logo from '../../common/Logo'
import { useAppStore } from '@/stores/appStore'

// Only fetched once someone opens search
const PropertySearchModal = dynamic(() => import('./PropertySearchModal'), { ssr: false })

const Header = () => {
  const path = usePathname()
  const { navigationDrawer, openNavigationDrawer } = useAppStore()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchMounted, setSearchMounted] = useState(false)
  if (searchOpen && !searchMounted) setSearchMounted(true)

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

  return (
    <Fragment>
      {searchMounted && (
        <PropertySearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      )}

      {/* Top Bar */}
      <m.div
        initial="hidden"
        animate="visible"
        variants={topBarVariants}
        className="hidden 990:block bg-topbar-light dark:bg-topbar-dark px-6 h-10"
      >
        <div className="max-w-300 mx-auto w-full flex gap-x-3 items-center justify-end h-full">
          {/* Search hint */}
          <button
            onClick={() => setSearchOpen(true)}
            className="hidden 990:flex items-center gap-x-2 text-white/40 hover:text-white/70 transition-colors duration-200 mr-2"
          >
            <kbd className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono border border-white/10 text-white/40">
              ⌘K
            </kbd>
            <span className="text-11 tracking-wide">Search properties</span>
          </button>

          {/* Login Button */}
          <Link
            href="/login"
            className="flex items-center gap-x-1.5 text-white/70 hover:text-primary-dark text-xs font-medium tracking-wide transition-colors duration-200 mr-3"
          >
            <LinkBody leftIcon={<LogIn className="w-3 h-3" />}><span>Login</span></LinkBody>
          </Link>

          {/* Divider */}
          <div className="w-px h-4 bg-white/10" />
        </div>
      </m.div>

      {/* Main Header */}
      <m.div
        animate={navigationDrawer ? 'open' : 'closed'}
        variants={headerVariants}
        transition={{ duration: 0.2 }}
        className={`${
          navigationDrawer
            ? 'sm:fixed sm:block sm:h-20 sm:w-screen sm:top-0 sm:left-0 sm:right-0 sm:z-60 sm:translate-x-70'
            : 'sticky top-0 z-50'
        }`}
      >
        <div className="bg-navbar-light dark:bg-navbar-dark h-20 border-b border-border-light dark:border-border-dark w-full overflow-x-clip">
          <div className="max-w-300 mx-auto w-full flex items-center justify-between h-full pl-3">
            {/* Logo */}
            <m.div whileHover={{ scale: 1.02 }} className={`relative ${logoLines}`}>
              <Link href="/">
                <LinkBody>
                  <Logo width="w-48 990:w-60" sizes="(min-width: 990px) 240px, 192px" />
                </LinkBody>
              </Link>
            </m.div>

            {/* Mobile — search + menu */}
            <div className="flex items-center gap-2 990:hidden">
              <m.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setSearchOpen(true)}
                aria-label="Search properties"
                className="w-10 flex items-center justify-center"
              >
                <Search className="w-5 h-5 text-text-light dark:text-text-dark" />
              </m.button>

              <m.button
                whileTap={{ scale: 0.95 }}
                aria-label="Open menu"
                className={`w-10 flex items-center justify-center ${
                  navigationDrawer ? 'hidden' : 'block'
                }`}
                onClick={openNavigationDrawer}
              >
                <Menu className="w-5 h-5 cursor-pointer text-text-light dark:text-text-dark" />
              </m.button>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden 990:flex items-center h-full w-full">
              <div className="flex justify-end items-center w-full gap-6 pr-12">
                {headerLinksData(path).map(({ linkKey, active, textKey }, i) => (
                  <m.div key={i} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <HeaderLink linkKey={linkKey} active={active} textKey={textKey} />
                  </m.div>
                ))}
              </div>

              {/* Search Button — replaces old phone/mail button */}
              <m.div
                className="hidden sm:flex flex-col z-10 h-20 px-10 items-center justify-center bg-primary-light dark:bg-primary-dark relative cursor-pointer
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
              </m.div>
            </div>
          </div>
        </div>
      </m.div>
    </Fragment>
  )
}

export default Header
