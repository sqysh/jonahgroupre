import { ChevronDown } from 'lucide-react'
import type { Faq } from '@/lib/schema/faq'

// Native <details> keeps every answer in the HTML, so crawlers and AI assistants
// read the full text even when the accordion is closed.
// id: give each FAQ list on a page its own, so their headings don't collide
export default function FaqSection({ title, faqs, id = 'faq-heading' }: { title: string; faqs: Faq[]; id?: string }) {
  return (
    <section aria-labelledby={id} className="max-w-3xl 990:max-w-247.5 xl:max-w-300 mx-auto px-3 py-16">
      <h2
        id={id}
        className="text-2xl sm:text-3xl font-bold uppercase text-text-light dark:text-text-dark mb-2"
      >
        {title}
      </h2>
      <div className="w-10 h-1 bg-primary-light dark:bg-primary-dark mb-8" aria-hidden="true" />
      <div className="border-t border-border-light dark:border-border-dark">
        {faqs.map((faq) => (
          <details key={faq.question} className="group border-b border-border-light dark:border-border-dark">
            <summary className="flex items-center justify-between gap-4 py-5 cursor-pointer list-none font-semibold text-text-light dark:text-text-dark hover:text-primary-light dark:hover:text-primary-dark transition-colors duration-200 [&::-webkit-details-marker]:hidden">
              <h3 className="text-base">{faq.question}</h3>
              <ChevronDown
                className="w-4 h-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="pb-5 text-sm leading-relaxed text-muted-light dark:text-muted-dark">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
