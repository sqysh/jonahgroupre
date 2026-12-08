import { Quote, Star } from 'lucide-react'
import { REVIEW_SOURCES, TESTIMONIALS } from '@/lib/schema/eileen'

export default function ReviewsSection() {
  return (
    <section
      aria-labelledby="reviews-heading"
      className="max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto px-3 py-16"
    >
      <h2
        id="reviews-heading"
        className="text-2xl sm:text-3xl font-bold uppercase text-text-light dark:text-text-dark mb-2"
      >
        What Clients Say About Eileen
      </h2>
      <div className="w-10 h-1 bg-primary-light dark:bg-primary-dark mb-8" aria-hidden="true" />

      {/* Ratings across review platforms */}
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        {REVIEW_SOURCES.map((r) => {
          const content = (
            <>
              <p className="flex items-center gap-1.5 text-2xl font-bold text-text-light dark:text-text-dark">
                {r.rating.toFixed(1)}
                <Star className="w-5 h-5 fill-primary-light text-primary-light dark:fill-primary-dark dark:text-primary-dark" aria-hidden="true" />
              </p>
              <p className="text-sm font-semibold text-text-light dark:text-text-dark mt-1">{r.source}</p>
              <p className="text-xs text-muted-light dark:text-muted-dark">{r.count} reviews</p>
            </>
          )
          return (
            <li
              key={r.source}
              className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark p-5"
            >
              {r.url ? (
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="block hover:opacity-80">
                  {content}
                </a>
              ) : (
                content
              )}
            </li>
          )
        })}
      </ul>

      {/* Client testimonials */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {TESTIMONIALS.map((t) => (
          <figure
            key={t.author}
            className="border border-border-light dark:border-border-dark p-6 flex flex-col gap-4"
          >
            <Quote className="w-5 h-5 text-primary-light dark:text-primary-dark" aria-hidden="true" />
            <blockquote className="text-sm leading-relaxed text-text-light dark:text-text-dark flex-1">
              {t.text}
            </blockquote>
            <figcaption className="text-xs font-semibold uppercase tracking-wide text-muted-light dark:text-muted-dark">
              {t.author} · {t.source} review
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
