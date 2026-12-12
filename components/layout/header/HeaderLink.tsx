import { FC } from 'react'
import Link from 'next/link'
import LinkBody from '@/components/common/LinkBody'
import { largeChevron } from '../../common/styles'

interface HeaderLinkProps {
  linkKey: string
  active: boolean
  textKey: string
  ariaLabel?: string
}

const HeaderLink: FC<HeaderLinkProps> = ({ linkKey, active, textKey, ariaLabel }) => {
  return (
    <Link
      href={linkKey}
      aria-label={ariaLabel}
      aria-current={active ? 'page' : undefined}
      className={`group text-13 font-medium tracking-wide relative transition-colors duration-200 text-text-light dark:text-text-dark
        after:absolute after:content-[''] after:left-0 after:right-0 after:mx-auto after:top-7 after:w-3/4 after:max-w-full
        after:bg-primary-light dark:after:bg-primary-dark after:transition-transform after:duration-300 after:ease-out
        ${
          active
            ? 'after:h-1 after:scale-x-100'
            : 'after:h-0.5 after:scale-x-0 hover:after:scale-x-100 hover:text-primary-light dark:hover:text-primary-dark'
        }`}
    >
      <LinkBody>
        <span className={`relative uppercase ${active ? largeChevron : ''}`}>{textKey}</span>
      </LinkBody>
    </Link>
  )
}

export default HeaderLink
