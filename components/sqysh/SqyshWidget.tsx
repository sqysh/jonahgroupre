'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  CloudSnow,
  Heart,
  Lightbulb,
  Info,
  Loader2,
  MessageCircle,
  MonitorSmartphone,
  Pause,
  Play,
  Send,
  Snowflake,
  Wind,
  X
} from 'lucide-react'
import { SqyshMascot, type SqyshHandle } from './SqyshMascot'
import { sendSiteFeedback } from '@/lib/actions/sqysh/sendSiteFeedback'
import { trackSqyshEvent } from '@/lib/actions/sqysh/trackSqyshEvent'
import { FeedbackKind, SqyshWidgetAction } from '@/lib/schemas/sqysh.schema'
import { SQYSH_SITE } from '@/lib/constants/sqysh.constants'
import { EILEEN } from '@/lib/schema/eileen'
import { SnowLevel, useAppStore } from '@/stores/appStore'

type View = 'menu' | 'snow' | 'about' | 'form' | 'sent'

const SNOW_LEVELS: { level: SnowLevel; label: string; Icon: typeof Snowflake }[] = [
  { level: 'flurries', label: 'Light flurries', Icon: Snowflake },
  { level: 'snow', label: 'Snow', Icon: CloudSnow },
  { level: 'storm', label: 'Full-on storm', Icon: Wind }
]

const FORMS: Record<FeedbackKind, { title: string; prompt: string }> = {
  comment: { title: 'Feedback', prompt: 'I’m all ears! What do you like, what’s not working, or anything else on your mind?' },
  feature: { title: 'Request a feature', prompt: 'Ooh, ideas! What would you love the site to do?' },
  website: {
    title: 'Need a website?',
    prompt: 'I build websites like this one for real estate agents and small businesses. Tell me a little about yours!'
  }
}

// What each menu choice is called in the click stats
const FORM_EVENTS: Record<FeedbackKind, SqyshWidgetAction> = { comment: 'feedback', feature: 'feature', website: 'website' }

/** One id per browser tab, so the stats can tell one visit's clicks apart from another's. Gone when the tab closes */
function visitId() {
  try {
    let id = sessionStorage.getItem('sqysh-visit')
    if (!id) {
      id = crypto.randomUUID()
      sessionStorage.setItem('sqysh-visit', id)
    }
    return id
  } catch {
    return undefined
  }
}

const SPEECH: Record<Exclude<View, 'form'>, string> = {
  menu: 'Hi, I’m Sqysh! I build and look after this website for Eileen. What can I help with?',
  snow: 'Let it snow! Pick how hard it falls, or stop all motion on the site.',
  about: `${EILEEN.name} is a Realtor® and Associate Broker with ${EILEEN.office.name} in ${EILEEN.office.addressLocality}. She has spent ${EILEEN.yearsExperience} years helping buyers and sellers across the North Shore, and was the 2015 Massachusetts REALTOR® of the Year.`,
  sent: 'Thank you! That came straight to me.'
}

const ABOUT_LINKS = [
  { href: '/eileen-jonah', label: 'Meet Eileen' },
  { href: '/listings', label: 'Homes for sale' },
  { href: '/sold', label: 'Recently sold' },
  { href: '/areas', label: 'North Shore towns' }
]

const CHAR_MS = 22

// On a phone, focusing the box throws the keyboard up over Sqysh's question before it's been read
const hasMouse = () => typeof window !== 'undefined' && matchMedia('(pointer: fine)').matches

const eyebrow = 'text-[11px] font-semibold tracking-widest uppercase text-primary-light dark:text-primary-dark'
const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light dark:focus-visible:ring-primary-dark'
const option = `group w-full flex items-center gap-3 px-3 py-2.5 text-left text-sm text-text-light dark:text-text-dark border border-border-light dark:border-border-dark hover:border-primary-light dark:hover:border-primary-dark hover:bg-surface-light dark:hover:bg-surface-dark active:scale-[0.98] transition-[color,background-color,border-color,transform] ${focusRing}`
const field = `w-full px-3 py-2 text-base sm:text-sm bg-bg-light dark:bg-bg-dark text-text-light dark:text-text-dark border border-border-light dark:border-border-dark placeholder:text-placeholder-light dark:placeholder:text-placeholder-dark ${focusRing}`

/** Reveals `text` a character at a time while `run` is on. Starts over when the text changes or it runs again */
function useTypewriter(text: string, run: boolean, still: boolean) {
  const [count, setCount] = useState(0)
  const line = run ? text : ''
  const [typed, setTyped] = useState(line)

  // A new line starts from nothing. Reset while rendering rather than in an effect, so the old line never flashes
  if (typed !== line) {
    setTyped(line)
    setCount(0)
  }

  useEffect(() => {
    if (!run || still) return
    const timer = setInterval(() => setCount((c) => (c >= text.length ? c : c + 1)), CHAR_MS)
    return () => clearInterval(timer)
  }, [text, run, still])

  const shown = still ? text.length : count
  return { shown: text.slice(0, shown), done: shown >= text.length }
}

/**
 * How much of the screen the on-screen keyboard covers. iOS Safari leaves fixed elements behind the keyboard, but
 * the visual viewport shrinks to the part still showing, so the difference is the keyboard
 */
function useKeyboard(active: boolean) {
  const [state, setState] = useState({ inset: 0, height: 0 })

  useEffect(() => {
    const vv = window.visualViewport
    if (!active || !vv) return
    const update = () => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      // Small differences are browser toolbars sliding, not a keyboard
      setState(inset > 80 ? { inset, height: vv.height } : { inset: 0, height: 0 })
    }
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
      setState({ inset: 0, height: 0 })
    }
  }, [active])

  return state
}

// What follows the speech rises in one item at a time once he's finished talking
const after = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } }
}
const item = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' as const } }
}

/**
 * Sqysh in the corner of the public site. He types out a greeting, then offers to tell you about Eileen or take
 * feedback, a feature request or a website inquiry for the developer. Questions for Eileen go to her contact page.
 */
export default function SqyshWidget() {
  const pathname = usePathname()
  const router = useRouter()
  const { motionOff, snowLevel, setMotionOff, setSnowLevel } = useAppStore()
  const osReduced = useReducedMotion()
  const mascotRef = useRef<SqyshHandle>(null)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<View>('menu')
  const [kind, setKind] = useState<FeedbackKind>('comment')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [renderedAt, setRenderedAt] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const speech = view === 'form' ? FORMS[kind].prompt : SPEECH[view]
  const { shown, done } = useTypewriter(speech, open, motionOff || !!osReduced)

  // Never awaited: the widget doesn't wait on the stats, and a failure there is not the visitor's problem
  const track = (action: SqyshWidgetAction, detail?: string) => {
    void trackSqyshEvent({ action, detail, page: pathname, sessionId: visitId() }).catch(() => {})
  }

  const close = () => {
    // Which screen they left on, so the stats show where people stop
    track('close', view === 'form' ? kind : view)
    setOpen(false)
    // Back to the start next time, but keep a half-written message in case it was closed by mistake
    if (view !== 'form') setView('menu')
  }

  // Escape closes him. Re-subscribed each render so it always closes with the current view
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const keyboard = useKeyboard(open)

  const toggle = () => {
    if (open) return close()
    track('open')
    setOpen(true)
  }

  const showAbout = () => {
    track('about')
    setView('about')
  }

  const showSnow = () => {
    track('snow-controls')
    setView('snow')
  }

  const pickSnow = (level: SnowLevel) => {
    track('snow-level', level)
    setSnowLevel(level)
    // Picking a snow level is a request for motion
    if (motionOff) setMotionOff(false)
    // He conjures it up
    mascotRef.current?.play('present')
  }

  const toggleMotion = () => {
    track('motion', motionOff ? 'on' : 'off')
    setMotionOff(!motionOff)
  }

  const startForm = (k: FeedbackKind) => {
    track(FORM_EVENTS[k])
    setKind(k)
    setError(null)
    // Stamped when the form opens, so the bot check measures typing time rather than how long the page sat open
    setRenderedAt(Date.now())
    setView('form')
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    startTransition(async () => {
      setError(null)
      const result = await sendSiteFeedback({ kind, message, email, page: pathname, website, renderedAt })
      if (!result.success) {
        setError(result.error ?? "That didn't send. Please try again.")
        return
      }
      track('sent', kind)
      setMessage('')
      setEmail('')
      setView('sent')
    })
  }

  return (
    // "Stop all motion" in his snow menu also stills his panel's springs and slides
    <MotionConfig reducedMotion={motionOff ? 'always' : 'user'}>
      <AnimatePresence>
        {open && (
          <motion.div
            key="sqysh-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={close}
            aria-hidden="true"
            // Clear while picking snow, so the page and its snowfall show through
            className={`fixed inset-0 z-75 ${view === 'snow' ? '' : 'bg-black/20 dark:bg-black/50 backdrop-blur-sm'}`}
          />
        )}
      </AnimatePresence>

      <div
        className="fixed left-3 sm:left-5 z-80 flex flex-col items-start gap-2 pointer-events-none print:hidden"
        // Clear of the iPhone home indicator. With the on-screen keyboard up, the panel rides just above it instead
        style={{ bottom: keyboard.inset ? `${keyboard.inset + 8}px` : 'max(12px, env(safe-area-inset-bottom))' }}
      >
        <AnimatePresence>
          {open && (
            <motion.div
              role="dialog"
              aria-label="Sqysh"
              initial={{ opacity: 0, y: 12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              style={{ transformOrigin: 'bottom left', ...(keyboard.inset ? { maxHeight: keyboard.height - 16 } : {}) }}
              className="pointer-events-auto relative flex flex-col w-80 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-8rem)] bg-bg-light dark:bg-bg-dark border border-border-light dark:border-border-dark shadow-2xl"
            >
              {/* Speech-bubble tail pointing down at Sqysh */}
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 left-8 w-3 h-3 rotate-45 bg-bg-light dark:bg-bg-dark border-r border-b border-border-light dark:border-border-dark"
              />

              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border-light dark:border-border-dark">
                <div className="flex items-center gap-2 min-w-0">
                  {(view === 'snow' || view === 'about' || view === 'form') && (
                    <button
                      type="button"
                      onClick={() => setView('menu')}
                      aria-label="Back"
                      className={`p-2 -m-2 text-muted-light dark:text-muted-dark hover:text-text-light dark:hover:text-text-dark ${focusRing}`}
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <p className={eyebrow}>
                    {view === 'form'
                      ? FORMS[kind].title
                      : view === 'about'
                        ? 'Eileen Jonah'
                        : view === 'snow'
                          ? 'Snow & motion'
                          : 'Sqysh'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className={`p-2 -m-2 text-muted-light dark:text-muted-dark hover:text-text-light dark:hover:text-text-dark ${focusRing}`}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="p-4 space-y-3 min-h-0 overflow-y-auto overscroll-contain">
                {/* The whole line is read out at once; the typing is only for sighted visitors */}
                <p className="sr-only">{speech}</p>
                <p aria-hidden="true" className="min-h-10 text-sm text-text-light dark:text-text-dark leading-relaxed">
                  {shown}
                  {!done && <span className="inline-block w-px h-4 -mb-0.5 ml-0.5 bg-primary-light dark:bg-primary-dark animate-pulse" />}
                </p>

                {done && view === 'menu' && (
                  <motion.div variants={after} initial="hidden" animate="show" className="space-y-2">
                    {[
                      { icon: Snowflake, label: 'Snow & motion', onClick: showSnow },
                      { icon: Info, label: 'About Eileen', onClick: showAbout },
                      { icon: Heart, label: 'Share feedback', onClick: () => startForm('comment') },
                      { icon: Lightbulb, label: 'Request a feature', onClick: () => startForm('feature') },
                      { icon: MonitorSmartphone, label: 'Need a website refresh?', onClick: () => startForm('website') }
                    ].map(({ icon: Icon, label, onClick }) => (
                      <motion.button key={label} variants={item} type="button" onClick={onClick} className={option}>
                        <Icon className="w-4 h-4 shrink-0 text-primary-light dark:text-primary-dark" aria-hidden="true" />
                        {label}
                      </motion.button>
                    ))}
                  </motion.div>
                )}

                {done && view === 'snow' && (
                  <motion.div variants={after} initial="hidden" animate="show" className="space-y-2">
                    {SNOW_LEVELS.map(({ level, label, Icon }) => {
                      const active = !motionOff && snowLevel === level
                      return (
                        <motion.button
                          key={level}
                          variants={item}
                          type="button"
                          aria-pressed={active}
                          onClick={() => pickSnow(level)}
                          className={`${option} ${active ? 'border-primary-light! dark:border-primary-dark! bg-surface-light dark:bg-surface-dark font-semibold' : ''}`}
                        >
                          <Icon className="w-4 h-4 shrink-0 text-primary-light dark:text-primary-dark" aria-hidden="true" />
                          {label}
                        </motion.button>
                      )
                    })}
                    <motion.button variants={item} type="button" onClick={toggleMotion} className={option}>
                      {motionOff ? (
                        <Play className="w-4 h-4 shrink-0 text-primary-light dark:text-primary-dark" aria-hidden="true" />
                      ) : (
                        <Pause className="w-4 h-4 shrink-0 text-primary-light dark:text-primary-dark" aria-hidden="true" />
                      )}
                      {motionOff ? 'Start motion again' : 'Stop all motion'}
                    </motion.button>
                  </motion.div>
                )}

                {done && view === 'about' && (
                  <motion.div variants={after} initial="hidden" animate="show" className="space-y-3">
                    <ul className="space-y-1 text-sm">
                      {ABOUT_LINKS.map((l) => (
                        <motion.li key={l.href} variants={item}>
                          <Link
                            href={l.href}
                            onClick={() => {
                              track('link', l.href)
                              close()
                            }}
                            className={`text-primary-light dark:text-primary-dark hover:underline ${focusRing}`}
                          >
                            {l.label} →
                          </Link>
                        </motion.li>
                      ))}
                    </ul>
                    <motion.button
                      variants={item}
                      type="button"
                      onClick={() => {
                        track('ask-eileen')
                        close()
                        router.push('/contact')
                      }}
                      className={option}
                    >
                      <MessageCircle className="w-4 h-4 shrink-0 text-primary-light dark:text-primary-dark" aria-hidden="true" />
                      Ask Eileen a question
                    </motion.button>
                  </motion.div>
                )}

                {done && view === 'form' && (
                  <motion.form variants={after} initial="hidden" animate="show" onSubmit={submit} className="relative space-y-3">
                    {/* Hidden from people, filled in by bots */}
                    <input
                      type="text"
                      name="website"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="absolute w-px h-px overflow-hidden -left-96"
                    />
                    <motion.div variants={item}>
                      <label htmlFor="sqysh-message" className="sr-only">
                        {FORMS[kind].prompt}
                      </label>
                      <textarea
                        id="sqysh-message"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={4}
                        maxLength={3000}
                        required
                        autoFocus={hasMouse()}
                        className={`${field} resize-none`}
                      />
                    </motion.div>
                    <motion.div variants={item} className="space-y-1">
                      <label htmlFor="sqysh-email" className="block text-xs text-muted-light dark:text-muted-dark">
                        {kind === 'website' ? 'Your email, so I can get back to you' : 'Your email, if you’d like a reply (optional)'}
                      </label>
                      <input
                        id="sqysh-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required={kind === 'website'}
                        className={field}
                      />
                    </motion.div>
                    {kind === 'website' && (
                      <motion.a
                        variants={item}
                        href={SQYSH_SITE}
                        target="_blank"
                        rel="noopener"
                        onClick={() => track('sqysh-site')}
                        className={`block text-xs text-primary-light dark:text-primary-dark hover:underline ${focusRing}`}
                      >
                        See my work at sqysh.com →
                      </motion.a>
                    )}
                    {error && (
                      <p role="alert" className="text-xs text-red-500 dark:text-red-400">
                        {error}
                      </p>
                    )}
                    <motion.button
                      variants={item}
                      type="submit"
                      disabled={pending || !message.trim()}
                      className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold uppercase bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark hover:bg-button-light dark:hover:bg-button-dark transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${focusRing}`}
                    >
                      {pending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {pending ? 'Sending' : 'Send to Sqysh'}
                    </motion.button>
                  </motion.form>
                )}

                {done && view === 'sent' && (
                  <motion.div variants={after} initial="hidden" animate="show" role="status">
                    <motion.button
                      variants={item}
                      type="button"
                      onClick={() => setView('menu')}
                      className={`text-[11px] font-semibold tracking-widest uppercase text-muted-light dark:text-muted-dark hover:text-primary-light dark:hover:text-primary-dark ${focusRing}`}
                    >
                      Back to start
                    </motion.button>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* No room for him above the keyboard; he's back when it closes */}
        <div className={keyboard.inset ? 'hidden' : 'pointer-events-auto'}>
          <SqyshMascot
            ref={mascotRef}
            catchSnow
            winterGear
            size={open ? 72 : 52}
            onBoop={toggle}
            talking={open && !done}
            label={open ? 'Close Sqysh' : 'Snow controls, feedback and help from Sqysh'}
            expanded={open}
          />
        </div>
      </div>
    </MotionConfig>
  )
}
