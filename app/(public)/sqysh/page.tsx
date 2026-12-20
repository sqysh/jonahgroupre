'use client'

import LinkBody from '@/components/common/LinkBody'
import { SqyshMascot } from '@/components/sqysh/SqyshMascot'
import { motion } from 'framer-motion'
import Link from 'next/link'

// Sqysh-branded splash, themed to Jonah Group Real Estate.
// Colors ride the app's Tailwind tokens — only the APP object changes per site.
const APP = {
  name: 'jonah-group',
  enterLabel: 'jonah group real estate',
  bubble: 'hi — i built jonahgroupre.com.',
  log: [
    'syncing listings from the mls ......... OK',
    'mapping north shore homes ............. OK',
    'building the home search wizard ....... OK',
    'assembling eileen’s portal ............ OK'
  ]
}

const CMD = 0.9
const CMD_DUR = 0.8
const LINE_DUR = 0.4
const LINE_GAP = 0.45
const LINES = APP.log.map((_, i) => CMD + CMD_DUR + 0.2 + i * LINE_GAP)

const T = {
  mascot: 0,
  bubble: 0.3,
  wordmark: 0.55,
  cmd: CMD,
  cmdDur: CMD_DUR,
  lineDur: LINE_DUR,
  lines: LINES,
  badge: LINES[LINES.length - 1] + LINE_DUR + 0.1,
  ctas: LINES[LINES.length - 1] + LINE_DUR + 0.35
}

const fadeUp = (delay: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay, ease: 'easeOut' as const }
})

const pop = (delay: number) => ({
  initial: { opacity: 0, scale: 0.92, y: 6 },
  animate: { opacity: 1, scale: 1, y: 0 },
  transition: { duration: 0.35, delay, ease: 'easeOut' as const }
})

function TypedLine({
  children,
  delay,
  duration,
  className
}: {
  children: React.ReactNode
  delay: number
  duration: number
  className?: string
}) {
  return (
    <p className={`flex ${className ?? ''}`}>
      <motion.span
        initial={{ width: 0 }}
        animate={{ width: '100%' }}
        transition={{ duration, delay, ease: 'linear' }}
        className="inline-block overflow-hidden whitespace-nowrap"
      >
        {children}
      </motion.span>
    </p>
  )
}

export default function SqyshSplash() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-dark px-4 py-10">
      <div className="w-full max-w-xl">
        <motion.div {...fadeUp(T.mascot)} className="flex justify-center">
          <SqyshMascot />
        </motion.div>

        <motion.div {...pop(T.bubble)} className="mt-2 flex justify-center">
          <div className="relative border border-border-dark px-5 py-3">
            <span
              aria-hidden
              className="absolute -top-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t border-border-dark bg-bg-dark"
            />
            <p className="font-mono text-sm text-text-dark">{APP.bubble}</p>
          </div>
        </motion.div>

        <motion.div {...fadeUp(T.wordmark)} className="mt-6 text-center">
          <h1 className="font-mono text-xl font-bold text-text-dark">sqysh</h1>
          <p className="mt-1 font-mono text-[10px] tracking-[0.18em] uppercase text-primary-dark">we build software that powers you</p>
        </motion.div>

        <div className="mx-auto mt-8 w-fit">
          <TypedLine delay={T.cmd} duration={T.cmdDur} className="font-mono text-sm text-text-dark">
            <span className="mr-2 text-primary-dark">$</span>
            sqysh build {APP.name} --full-stack
          </TypedLine>

          <div className="mt-3 space-y-1.5">
            {APP.log.map((l, i) => {
              const label = l.slice(0, l.lastIndexOf(' '))
              const status = l.slice(l.lastIndexOf(' ') + 1)
              return (
                <TypedLine key={l} delay={T.lines[i]} duration={T.lineDur} className="font-mono text-xs text-text2-dark">
                  {'> '}
                  {label} <span className="font-bold text-primary-dark">{status}</span>
                </TypedLine>
              )
            })}
          </div>

          <motion.div {...fadeUp(T.badge)} className="mt-4 flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 bg-primary-dark px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.15em] uppercase text-bg-dark">
              ✓ build complete
            </span>
            <span className="font-mono text-[10px] tracking-[0.15em] uppercase text-text2-dark">deployed to production</span>
          </motion.div>
        </div>

        <motion.div {...fadeUp(T.ctas)} className="mt-10 space-y-2">
          <Link
            href="/"
            className="flex items-center gap-2 border px-4 py-3 font-mono text-sm transition-colors duration-150 border-primary-dark text-primary-dark hover:bg-primary-dark hover:text-bg-dark"
          >
            <span aria-hidden="true">$</span>
            <LinkBody rightIcon={<span aria-hidden="true">↵</span>}>
              <span className="mr-auto">{APP.enterLabel}</span>
            </LinkBody>
          </Link>
          <Link
            href="https://www.sqysh.com/?utm_source=jonahgroupre&utm_medium=referral&utm_campaign=sqysh_page"
            className="flex items-center justify-between border border-border-dark px-4 py-3 font-mono text-sm text-text2-dark transition-colors duration-150 hover:border-secondary-dark hover:text-secondary-dark"
          >
            <span>
              <span className="mr-2">$</span>sqysh visit sqysh.com
            </span>
            <span aria-hidden>→</span>
          </Link>
        </motion.div>
      </div>
    </div>
  )
}
