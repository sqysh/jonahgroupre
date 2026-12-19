'use client'

import { KeyboardEvent, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import LinkBody from '@/components/common/LinkBody'
import { ArrowLeft, ArrowRight, Check, MapPin, RotateCcw } from 'lucide-react'
import { NORTH_SHORE_TOWNS } from '@/lib/schema/north-shore-towns'
import { countListings, ListingCountCriteria } from '@/lib/actions/repliers/countListings'
import { useAppStore } from '@/stores/appStore'
import Icicles from '@/components/snow/Icicles'
import Frost from '@/components/snow/Frost'

const BUDGETS: { label: string; minPrice?: number; maxPrice?: number }[] = [
  { label: 'Under $500K', maxPrice: 500_000 },
  { label: '$500K – $750K', minPrice: 500_000, maxPrice: 750_000 },
  { label: '$750K – $1M', minPrice: 750_000, maxPrice: 1_000_000 },
  { label: '$1M – $1.5M', minPrice: 1_000_000, maxPrice: 1_500_000 },
  { label: '$1.5M+', minPrice: 1_500_000 },
  { label: 'Any price' }
]

const BEDROOMS = [
  { label: '1+', value: 1 },
  { label: '2+', value: 2 },
  { label: '3+', value: 3 },
  { label: '4+', value: 4 },
  { label: '5+', value: 5 },
  { label: 'Any', value: 0 }
]

const STEPS = ['Where', 'Budget', 'Bedrooms']

const chipClass = (selected: boolean) =>
  `inline-flex items-center justify-center gap-1.5 border text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark focus-visible:ring-offset-2 focus-visible:ring-offset-surface2-dark ${
    selected
      ? 'border-primary-dark bg-primary-dark text-bg-dark'
      : 'border-white/15 bg-surface-dark text-text2-dark hover:border-primary-dark hover:text-text-dark'
  }`

const joinTowns = (towns: string[]) =>
  towns.length <= 2 ? towns.join(' & ') : `${towns.slice(0, -1).join(', ')} & ${towns.at(-1)}`

export default function HomeSearchWizard({ initialCount }: { initialCount: number | null }) {
  const [step, setStep] = useState(0)
  // 0 until the visitor moves between steps, so the first step doesn't animate in
  const [direction, setDirection] = useState(0)
  const [query, setQuery] = useState('')
  const [cities, setCities] = useState<string[]>([])
  const [budget, setBudget] = useState<number | null>(null)
  const [beds, setBeds] = useState<number | null>(null)
  const [count, setCount] = useState(initialCount)
  const [counting, setCounting] = useState(false)
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const latestRequest = useRef(0)
  const motionOff = useAppStore((s) => s.motionOff)

  // Cycle the input's placeholder through real towns to invite typing, unless motion is stopped
  useEffect(() => {
    if (motionOff) return
    const id = setInterval(
      () => setPlaceholderIndex((i) => (i + 1) % NORTH_SHORE_TOWNS.length),
      2200
    )
    return () => clearInterval(id)
  }, [motionOff])

  const criteriaFor = (
    nextCities: string[],
    nextBudget: number | null,
    nextBeds: number | null
  ): ListingCountCriteria => {
    const range = nextBudget === null ? undefined : BUDGETS[nextBudget]
    return {
      cities: nextCities,
      minPrice: range?.minPrice,
      maxPrice: range?.maxPrice,
      minBedrooms: nextBeds || undefined
    }
  }

  const refreshCount = (criteria: ListingCountCriteria) => {
    const id = ++latestRequest.current
    setCounting(true)
    countListings(criteria)
      .then((n) => {
        if (id === latestRequest.current) setCount(n)
      })
      .catch(() => {})
      .finally(() => {
        if (id === latestRequest.current) setCounting(false)
      })
  }

  const goTo = (next: number) => {
    setDirection(next > step ? 1 : -1)
    setStep(next)
  }

  const toggleCity = (city: string) => {
    const next = cities.includes(city) ? cities.filter((c) => c !== city) : [...cities, city]
    setCities(next)
    refreshCount(criteriaFor(next, budget, beds))
  }

  const pickBudget = (index: number) => {
    setBudget(index)
    refreshCount(criteriaFor(cities, index, beds))
    goTo(2)
  }

  const pickBeds = (value: number) => {
    setBeds(value)
    refreshCount(criteriaFor(cities, budget, value))
    goTo(3)
  }

  const startOver = () => {
    setCities([])
    setBudget(null)
    setBeds(null)
    setQuery('')
    refreshCount(criteriaFor([], null, null))
    goTo(0)
  }

  const needle = query.trim().toLowerCase()
  const matches = NORTH_SHORE_TOWNS.filter((t) => t.toLowerCase().includes(needle))
  const visibleTowns = NORTH_SHORE_TOWNS.filter((t) => matches.includes(t) || cities.includes(t))

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const first = matches.find((t) => !cities.includes(t))
    if (needle && first) {
      toggleCity(first)
      setQuery('')
    } else if (!needle) {
      goTo(1)
    }
  }

  const criteria = criteriaFor(cities, budget, beds)
  const params = new URLSearchParams()
  cities.forEach((c) => params.append('city', c))
  if (criteria.minPrice) params.set('minPrice', String(criteria.minPrice))
  if (criteria.maxPrice) params.set('maxPrice', String(criteria.maxPrice))
  if (criteria.minBedrooms) params.set('minBedrooms', String(criteria.minBedrooms))
  const resultsHref = `/listings${params.size ? `?${params.toString()}` : ''}`

  const summary = [
    cities.length ? `in ${joinTowns(cities)}` : 'across the North Shore',
    budget !== null && BUDGETS[budget].label !== 'Any price' ? BUDGETS[budget].label : null,
    beds ? `${beds}+ bedrooms` : null
  ].filter(Boolean)

  const countLabel = count === null ? null : count.toLocaleString()

  return (
    <section
      aria-labelledby="home-search-heading"
      className="relative bg-surface-dark w-full overflow-clip py-14 sm:py-20 px-3"
    >
      {/* Outlined watermark that glides sideways as the section scrolls by */}
      <p
        aria-hidden="true"
        className="absolute left-0 top-4 sm:top-6 whitespace-nowrap select-none pointer-events-none text-[28vw] md:text-[16vw] font-bold uppercase leading-none text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.07)] scroll-drift"
      >
        North Shore
      </p>

      <div className="relative max-w-300 mx-auto w-full grid grid-cols-12 gap-y-8 md:gap-x-10 items-center">
        {/* Pitch */}
        <div className="col-span-12 md:col-span-5">
          <p className="flex items-center gap-3 uppercase text-xs font-bold tracking-widest text-primary-dark mb-4 scroll-rise">
            <span
              className="h-px w-10 bg-primary-dark origin-left scroll-draw"
              aria-hidden="true"
            />
            Discover your epic journey
          </p>
          <h2
            id="home-search-heading"
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-text-dark leading-tight mb-5 scroll-rise"
          >
            Find your place on the North Shore
          </h2>
          <p className="text-text2-dark text-base sm:text-lg leading-relaxed max-w-md scroll-rise scroll-reveal-late">
            Three quick questions, then every matching home for sale, straight from the MLS and
            updated daily.
          </p>
        </div>

        {/* Wizard */}
        <div className="relative isolate col-span-12 md:col-span-7 bg-surface2-dark/80 backdrop-blur-md border border-white/10 scroll-rise scroll-reveal-late">
          <Icicles seed="home-search" />
          <Frost />
          {/* Progress */}
          <div className="grid grid-cols-3 gap-1 p-4 sm:p-6 pb-0 sm:pb-0">
            {STEPS.map((label, i) => {
              const reached = i < step || (step === 3 && i <= 2)
              const current = i === step
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => goTo(i)}
                  disabled={!reached && !current}
                  aria-current={current ? 'step' : undefined}
                  className="group text-left disabled:cursor-default focus-visible:outline-none"
                >
                  <span
                    className={`block h-1 mb-2 transition-colors duration-300 ${
                      reached || current ? 'bg-primary-dark' : 'bg-white/10'
                    }`}
                  />
                  <span
                    className={`text-xs font-semibold uppercase tracking-wider ${
                      current ? 'text-text-dark' : reached ? 'text-primary-dark' : 'text-white/40'
                    } group-focus-visible:underline`}
                  >
                    {label}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Step body */}
          <div className="p-4 sm:p-6 min-h-80">
            <div
              key={step}
              className={`motion-reduce:animate-none ${
                direction > 0
                  ? 'animate-slide-in-right'
                  : direction < 0
                    ? 'animate-slide-in-left'
                    : ''
              }`}
            >
              {step === 0 && (
                <div>
                  <label
                    htmlFor="home-search-town"
                    className="block text-xl sm:text-2xl font-bold text-text-dark mb-4"
                  >
                    Where do you want to live?
                  </label>
                  <div className="relative mb-4">
                    <MapPin
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-dark pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="home-search-town"
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={`Try “${NORTH_SHORE_TOWNS[placeholderIndex]}”`}
                      autoComplete="off"
                      enterKeyHint="done"
                      aria-describedby="home-search-town-hint"
                      className="w-full h-14 pl-12 pr-4 bg-surface-dark border border-white/15 text-lg text-text-dark placeholder:text-white/35 outline-none focus:border-primary-dark transition-colors duration-150"
                    />
                  </div>

                  <div role="group" aria-label="Towns" className="flex flex-wrap gap-2 mb-3">
                    {visibleTowns.map((town) => {
                      const selected = cities.includes(town)
                      return (
                        <button
                          key={town}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleCity(town)}
                          className={`${chipClass(selected)} px-3.5 py-2`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                          {town}
                        </button>
                      )
                    })}
                  </div>

                  <p id="home-search-town-hint" className="text-sm text-white/50">
                    {visibleTowns.length === 0
                      ? `Eileen doesn't cover “${query.trim()}” yet, but these 11 North Shore towns are her home turf.`
                      : 'Pick one or more towns, or skip to search all of them.'}
                  </p>
                </div>
              )}

              {step === 1 && (
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-text-dark mb-4">
                    What&apos;s your budget?
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BUDGETS.map((option, i) => (
                      <button
                        key={option.label}
                        type="button"
                        aria-pressed={budget === i}
                        onClick={() => pickBudget(i)}
                        className={`${chipClass(budget === i)} px-2 py-4 text-center`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-text-dark mb-4">
                    How many bedrooms?
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {BEDROOMS.map((option) => (
                      <button
                        key={option.label}
                        type="button"
                        aria-pressed={beds === option.value}
                        onClick={() => pickBeds(option.value)}
                        className={`${chipClass(beds === option.value)} py-4 text-lg`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div aria-live="polite">
                  <p className="uppercase text-xs font-bold tracking-widest text-primary-dark mb-3">
                    Your search
                  </p>
                  <p className="text-text-dark mb-6">
                    <span className="block text-5xl sm:text-6xl font-bold leading-none mb-2">
                      {counting ? '…' : (countLabel ?? 'Homes')}
                    </span>
                    <span className="text-lg text-text2-dark">
                      {count === 1 ? 'home' : 'homes'} for sale {summary.join(' · ')}
                    </span>
                  </p>

                  {count === 0 && !counting ? (
                    <Link
                      href="/contact"
                      className="flex items-center justify-center gap-2 w-full sm:w-fit px-6 py-4 bg-primary-dark text-bg-dark font-bold uppercase text-sm hover:bg-button-dark transition-colors duration-200 mb-5"
                    >
                      <LinkBody>Ask Eileen about upcoming homes</LinkBody>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <Link
                      href={resultsHref}
                      className="flex items-center justify-center gap-2 w-full sm:w-fit px-6 py-4 bg-primary-dark text-bg-dark font-bold uppercase text-sm hover:bg-button-dark transition-colors duration-200 mb-5"
                    >
                      <LinkBody>
                        {countLabel && !counting ? `See ${countLabel} homes` : 'See homes'}
                      </LinkBody>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  )}

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                    <button
                      type="button"
                      onClick={startOver}
                      className="inline-flex items-center gap-1.5 text-text2-dark hover:text-text-dark transition-colors duration-150"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Start over
                    </button>
                    <Link
                      href="/contact"
                      className="text-primary-dark hover:underline underline-offset-4"
                    >
                      <LinkBody>Have Eileen send you new matches</LinkBody>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer: live count + navigation */}
          {step < 3 && (
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-t border-white/10">
              <p
                className="flex items-center gap-2 text-sm text-text2-dark min-w-0"
                aria-live="polite"
              >
                <span className="relative flex w-2 h-2 shrink-0" aria-hidden="true">
                  <span className="absolute inset-0 rounded-full bg-primary-dark animate-ping opacity-60" />
                  <span className="relative w-2 h-2 rounded-full bg-primary-dark" />
                </span>
                {countLabel !== null && (
                  <span className="truncate">
                    <span className={`font-bold text-text-dark ${counting ? 'opacity-50' : ''}`}>
                      {countLabel}
                    </span>{' '}
                    {count === 1 ? 'home' : 'homes'}
                    <span className="hidden sm:inline"> {count === 1 ? 'matches' : 'match'}</span>
                  </span>
                )}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => goTo(step - 1)}
                    aria-label="Back"
                    className="w-11 h-11 flex items-center justify-center border border-white/15 text-text2-dark hover:border-primary-dark hover:text-text-dark transition-colors duration-150"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => goTo(step + 1)}
                  className="h-11 px-5 flex items-center gap-2 bg-primary-dark text-bg-dark text-sm font-bold uppercase hover:bg-button-dark transition-colors duration-200"
                >
                  {step === 0 || (step === 1 && budget !== null) || (step === 2 && beds !== null)
                    ? 'Next'
                    : 'Skip'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
