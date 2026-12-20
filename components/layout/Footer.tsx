'use client'

import { headerLinksData } from '@/lib/utils/navigation.utils'
import Link from 'next/link'
import LinkBody from '@/components/common/LinkBody'
import { eileenFb, eileenInsta } from '@/lib/constants/social-media.constants'
import { FacebookIcon } from '@/public/svg/social-media'
import { EILEEN } from '@/lib/schema/eileen'
import { usePathname } from 'next/navigation'
import { ChevronUp, Mail, MapPin, Phone } from 'lucide-react'
import { logoLines } from '../common/styles'
import Logo from '../common/Logo'
import { NORTH_SHORE_TOWNS_DATA } from '@/lib/schema/north-shore-towns'
import Icicles from '@/components/snow/Icicles'
import Image from 'next/image'

const InstagramIcon = () => {
  return (
    <svg
      className="w-5 h-5"
      fill="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  )
}

const Footer = () => {
  const pathname = usePathname()
  const { office } = EILEEN
  const socialClass =
    'w-10 h-10 rounded-full bg-surface2-dark hover:bg-surface-light dark:hover:bg-border-dark duration-200 flex items-center justify-center text-primary-dark hover:text-primary-light'

  // RootLayoutWrapper already hides the footer on /login and /portal
  return (
    // Clipped sideways: the snow cap and drift reach a few px past the full-width edges, which
    // would let the page scroll sideways; overflow-y stays visible so the drift above still shows
    <footer className="flex flex-col overflow-x-clip">
      {/* Winter: a snowy North Shore street at night above the footer (scripts/generate-skyline.mjs) */}
      <div aria-hidden="true" className="relative h-24 sm:h-32 lg:h-40 overflow-hidden bg-[#05182a]">
        <Image src="/images/winter/north-shore.svg" alt="" fill sizes="100vw" className="object-cover object-bottom" />
      </div>
      {/* Main Footer */}
      <div className="bg-footer-light dark:bg-footer-dark relative">
        {/* The footer's top edge is the street's snowy ground, where drifts pile up */}
        <Icicles seed="footer" ground />
        <div className="max-w-300 mx-auto grid grid-cols-12 gap-y-8 sm:gap-8 pt-16 pb-9 px-6">
          {/* Logo Col */}
          <div
            className={`footer-after col-span-12 md:col-span-4 relative z-10 bg-repeat
              before:absolute before:content-['']
              before:w-[1000%] before:-top-16 before:-bottom-9
              before:z-0 before:bg-surface-dark
              before:990:right-0
              before:hidden before:990:block
            `}
          >
            <div className="relative z-10">
              <div className={`mb-9 ${logoLines}`}>
                <Logo width="w-60" src="/images/logo-removebg.png" sizes="240px" priority={false} />
              </div>
              <p className="text-footer-text-light dark:text-footer-text-dark font-semibold text-sm mb-5">
                {EILEEN.name}, Realtor® with {office.name} — serving the North Shore of Boston for{' '}
                {EILEEN.yearsExperience} years. 2015 Massachusetts REALTOR® of the Year.
              </p>
              <div className="flex gap-3">
                <a
                  href={eileenInsta}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Eileen Jonah on Instagram"
                  className={socialClass}
                >
                  <InstagramIcon />
                </a>
                <a
                  href={eileenFb}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Eileen Jonah on Facebook"
                  className={socialClass}
                >
                  <FacebookIcon className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>

          {/* Contact Col */}
          <div className="col-span-12 sm:col-span-6 md:col-span-2">
            <h2 className="text-text-dark text-lg font-bold mb-5">Get in touch</h2>
            <div className="flex items-center gap-2 mb-1.5">
              <MapPin className="text-primary-light dark:text-primary-dark w-3 h-3 shrink-0" />
              <p className="text-footer-text-light dark:text-footer-text-dark text-sm">
                {office.streetAddress}, {office.addressLocality}, {office.addressRegion}{' '}
                {office.postalCode}
              </p>
            </div>
            <div className="flex items-center gap-2 mb-1.5">
              <Phone className="text-primary-light dark:text-primary-dark w-3 h-3 shrink-0" />
              <a
                href={`tel:${EILEEN.phone}`}
                className="text-footer-text-light dark:text-footer-text-dark hover:text-primary-light dark:hover:text-primary-dark text-sm"
              >
                {EILEEN.phoneDisplay}
              </a>
            </div>
            <div className="flex items-center gap-2 mb-1.5">
              <Mail className="text-primary-light dark:text-primary-dark w-3 h-3 shrink-0" />
              <a
                href={`mailto:${EILEEN.email}`}
                className="text-footer-text-light dark:text-footer-text-dark hover:text-primary-light dark:hover:text-primary-dark text-sm break-words min-w-0"
              >
                {EILEEN.email}
              </a>
            </div>
          </div>

          {/* Areas We Serve Col */}
          <div className="col-span-12 sm:col-span-6 md:col-span-3">
            <h2 className="text-text-dark text-lg font-bold mb-5">Areas We Serve</h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {NORTH_SHORE_TOWNS_DATA.map((town) => (
                <Link
                  key={town.slug}
                  href={`/${town.slug}-realtor`}
                  className="text-footer-text-light dark:text-footer-text-dark hover:text-primary-light dark:hover:text-primary-dark text-sm transition-colors duration-200"
                >
                  <LinkBody>{town.name}</LinkBody>
                </Link>
              ))}
            </div>
          </div>

          {/* Nav Links Col */}
          <div className="col-span-12 md:col-span-3">
            <h2 className="text-text-dark text-lg font-bold mb-5">Quick Links</h2>
            <div className="flex flex-col gap-2">
              {headerLinksData(pathname).map((link, i) => (
                <Link
                  key={i}
                  href={link.linkKey}
                  className="flex text-footer-text-light dark:text-footer-text-dark hover:text-primary-light dark:hover:text-primary-dark text-sm transition-colors duration-200"
                >
                  <LinkBody>{link.textKey}</LinkBody>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="bg-surface-light dark:bg-surface-dark border-t border-border-light dark:border-border-dark">
        {/* Room underneath for Sqysh, who floats in the bottom-left corner (his height plus his
            offset), so at the bottom of the page he isn't covering Top or the links above it */}
        <div className="max-w-300 w-full mx-auto flex items-center justify-between gap-2 px-6 pt-3 pb-[calc(max(12px,env(safe-area-inset-bottom))+4.5rem)]">
          {/* Scroll to Top */}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2 text-xs uppercase font-semibold text-muted-light dark:text-muted-dark hover:text-primary-light dark:hover:text-primary-dark transition-colors duration-200 group"
          >
            <ChevronUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform duration-200" />
            <span>Top</span>
          </button>

          {/* Sqysh credit */}
          <p className="uppercase text-muted-light dark:text-muted-dark text-xs">
            &copy; {new Date().getFullYear()} -{' '}
            <a
              href="https://www.sqysh.com/?utm_source=jonahgroupre&utm_medium=referral&utm_campaign=client_footer"
              target="_blank"
              rel="noopener"
              className="text-primary-light dark:text-primary-dark cursor-pointer hover:text-button-light dark:hover:text-button-dark transition-colors duration-200"
            >
              Website by Sqysh
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
export default Footer
