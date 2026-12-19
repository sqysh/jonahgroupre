import { submitContactForm } from '@/lib/actions/contact-submission/submitContactForm'
import { contactFormSchema, ContactFormValues } from '@/lib/schemas/contact.schema'
import { gtag } from '@/lib/utils/gtag'
import Icicles from '@/components/snow/Icicles'
import { zodResolver } from '@hookform/resolvers/zod'
import { Phone, Send, User, Mail, Home, DollarSign, Clock, MessageSquare } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

const PROPERTY_TYPES = ['Residential', 'Condo', 'Multi-Family', 'Commercial', 'Land', 'Other']
const PRICE_RANGES = ['Under $300k', '$300k–$500k', '$500k–$750k', '$750k–$1M', 'Over $1M']
const TIMEFRAMES = ['ASAP', '1–3 months', '3–6 months', '6–12 months', 'Just exploring']

const initialForm: ContactFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  propertyType: '',
  priceRange: '',
  timeframe: '',
  subject: '',
  message: '',
  website: ''
}

export function ContactForm({ setSubmitted }: { setSubmitted: (submitted: boolean) => void }) {
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: initialForm
  })

  const onSubmit = async (values: ContactFormValues) => {
    setError(null)
    const result = await submitContactForm(values)
    if (result.success) {
      // GA4 lead event; skip honeypot hits, which the server fakes as success
      if (!values.website) gtag('event', 'generate_lead')
      setSubmitted(true)
      reset(initialForm)
    } else {
      setError(result.error ?? 'Something went wrong. Please try again.')
    }
  }

  const inputClass = `w-full bg-bg-light dark:bg-bg-dark border border-border-light dark:border-border-dark px-3 py-2.5 text-sm text-text-light dark:text-text-dark placeholder:text-placeholder-light dark:placeholder:text-placeholder-dark focus:border-primary-light dark:focus:border-primary-dark focus:outline-none transition-colors duration-200`
  // Grey while a select still shows its prompt option ("Select type"), like a placeholder
  const selectClass = `${inputClass} pl-9 appearance-none has-[option[value='']:checked]:text-muted-light dark:has-[option[value='']:checked]:text-on-dark`
  const labelClass = `block text-xs uppercase font-semibold text-muted-light dark:text-muted-dark mb-1.5`
  const iconClass = `absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-light dark:text-muted-dark pointer-events-none`

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-label="Contact form"
      className="flex flex-col gap-4"
    >
      {/* Honeypot: hidden from people, filled in by bots */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor="website">Website</label>
        <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>
      {/* Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="firstName" className={labelClass}>
            First Name{' '}
            <span aria-hidden="true" className="text-red-500">
              *
            </span>
          </label>
          <div className="relative">
            <User className={iconClass} aria-hidden="true" />
            <input
              id="firstName"
              type="text"
              required
              autoComplete="given-name"
              {...register('firstName')}
              placeholder="First name"
              aria-required="true"
              aria-invalid={!!errors.firstName}
              aria-describedby={errors.firstName ? 'firstName-error' : undefined}
              className={`${inputClass} pl-9 ${errors.firstName ? 'border-red-500 focus:border-red-500' : ''}`}
            />
          </div>
          {errors.firstName && (
            <p id="firstName-error" role="alert" className="text-xs text-red-500 mt-1">
              {errors.firstName.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="lastName" className={labelClass}>
            Last Name{' '}
            <span aria-hidden="true" className="text-red-500">
              *
            </span>
          </label>
          <div className="relative">
            <User className={iconClass} aria-hidden="true" />
            <input
              id="lastName"
              type="text"
              required
              autoComplete="family-name"
              {...register('lastName')}
              placeholder="Last name"
              aria-required="true"
              aria-invalid={!!errors.lastName}
              aria-describedby={errors.lastName ? 'lastName-error' : undefined}
              className={`${inputClass} pl-9 ${errors.lastName ? 'border-red-500 focus:border-red-500' : ''}`}
            />
          </div>
          {errors.lastName && (
            <p id="lastName-error" role="alert" className="text-xs text-red-500 mt-1">
              {errors.lastName.message}
            </p>
          )}
        </div>
      </div>

      {/* Email */}
      <div>
        <label htmlFor="email" className={labelClass}>
          Email Address{' '}
          <span aria-hidden="true" className="text-red-500">
            *
          </span>
        </label>
        <div className="relative">
          <Mail className={iconClass} aria-hidden="true" />
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            {...register('email')}
            placeholder="you@example.com"
            aria-required="true"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className={`${inputClass} pl-9 ${errors.email ? 'border-red-500 focus:border-red-500' : ''}`}
          />
        </div>
        {errors.email && (
          <p id="email-error" role="alert" className="text-xs text-red-500 mt-1">
            {errors.email.message}
          </p>
        )}
      </div>

      {/* Phone */}
      <div>
        <label htmlFor="phoneNumber" className={labelClass}>
          Phone Number
        </label>
        <div className="relative">
          <Phone className={iconClass} aria-hidden="true" />
          <input
            id="phoneNumber"
            type="tel"
            autoComplete="tel"
            {...register('phoneNumber')}
            placeholder="(781) 000-0000"
            className={`${inputClass} pl-9`}
          />
        </div>
      </div>

      {/* Property Type + Price Range */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="propertyType" className={labelClass}>
            Property Type
          </label>
          <div className="relative">
            <Home className={iconClass} aria-hidden="true" />
            <select
              id="propertyType"
              {...register('propertyType')}
              aria-label="Property type"
              className={selectClass}
            >
              <option value="">Select type</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="priceRange" className={labelClass}>
            Budget Range
          </label>
          <div className="relative">
            <DollarSign className={iconClass} aria-hidden="true" />
            <select
              id="priceRange"
              {...register('priceRange')}
              aria-label="Budget range"
              className={selectClass}
            >
              <option value="">Select range</option>
              {PRICE_RANGES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Timeframe */}
      <div>
        <label htmlFor="timeframe" className={labelClass}>
          Timeframe
        </label>
        <div className="relative">
          <Clock className={iconClass} aria-hidden="true" />
          <select
            id="timeframe"
            {...register('timeframe')}
            aria-label="Timeframe"
            className={selectClass}
          >
            <option value="">When are you looking?</option>
            {TIMEFRAMES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Subject */}
      <div>
        <label htmlFor="subject" className={labelClass}>
          Subject{' '}
          <span aria-hidden="true" className="text-red-500">
            *
          </span>
        </label>
        <input
          id="subject"
          type="text"
          required
          {...register('subject')}
          placeholder="What can Eileen help you with?"
          aria-required="true"
          aria-invalid={!!errors.subject}
          aria-describedby={errors.subject ? 'subject-error' : undefined}
          className={`${inputClass} ${errors.subject ? 'border-red-500 focus:border-red-500' : ''}`}
        />
        {errors.subject && (
          <p id="subject-error" role="alert" className="text-xs text-red-500 mt-1">
            {errors.subject.message}
          </p>
        )}
      </div>

      {/* Message */}
      <div>
        <label htmlFor="message" className={labelClass}>
          Message{' '}
          <span aria-hidden="true" className="text-red-500">
            *
          </span>
        </label>
        <div className="relative">
          <MessageSquare
            className="absolute left-3 top-3 w-3.5 h-3.5 text-muted-light dark:text-muted-dark pointer-events-none"
            aria-hidden="true"
          />
          <textarea
            id="message"
            required
            rows={5}
            {...register('message')}
            placeholder="Tell Eileen more about what you're looking for..."
            aria-required="true"
            aria-invalid={!!errors.message}
            aria-describedby={errors.message ? 'message-error' : undefined}
            className={`${inputClass} pl-9 resize-none ${errors.message ? 'border-red-500 focus:border-red-500' : ''}`}
          />
        </div>
        {errors.message && (
          <p id="message-error" role="alert" className="text-xs text-red-500 mt-1">
            {errors.message.message}
          </p>
        )}
      </div>

      {/* Error */}
      {error && (
        <p role="alert" className="text-xs text-red-500 font-medium">
          {error}
        </p>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={isSubmitting}
        aria-label="Send message"
        className="relative flex items-center justify-center gap-2 w-full py-3.5 bg-primary-light dark:bg-primary-dark text-white dark:text-bg-dark font-bold uppercase text-sm hover:bg-button-light dark:hover:bg-button-dark transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-light dark:focus-visible:ring-primary-dark focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
      >
        <Icicles seed="send-message" small />
        <Send className="w-4 h-4" aria-hidden="true" />
        {isSubmitting ? 'Sending...' : 'Send Message'}
      </button>

      <p className="text-xs text-muted-light dark:text-muted-dark text-center">
        <span aria-hidden="true" className="text-red-500">
          *
        </span>{' '}
        Required fields
      </p>
    </form>
  )
}
