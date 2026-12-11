'use client'

import { Suspense, useEffect } from 'react'
import { useForm, UseFormReset } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ALL_TYPES_OPTIONS,
  BATHROOM_OPTIONS,
  BEDROOM_OPTIONS,
  MAX_PRICE_OPTIONS,
  MIN_PRICE_OPTIONS,
  STATUS_OPTIONS
} from '@/lib/constants/form-select-options.constants'
import {
  emptyPropertySearch,
  propertySearchSchema,
  PropertySearchQuery,
  PropertySearchValues
} from '@/lib/schemas/propertySearch.schema'
import { useRouter, useSearchParams } from 'next/navigation'
import { Filter, Rotate3d, Search } from 'lucide-react'
import { getPropertySearchFormStyles } from '@/lib/utils/listings.utils'

// Fill the form from the URL (the params written by onSubmit below). Kept in its own
// Suspense boundary so useSearchParams doesn't force the whole page to render client-side.
function SyncFormFromUrl({ reset }: { reset: UseFormReset<PropertySearchValues> }) {
  const searchParams = useSearchParams()

  useEffect(() => {
    const plus = (value: string | null) => (value ? `${value}+` : '')
    reset({
      class: searchParams.get('class') ?? '',
      status: searchParams.get('standardStatus') ?? '',
      bedrooms: plus(searchParams.get('minBedrooms')),
      totalBaths: plus(searchParams.get('minBaths')),
      minPrice: searchParams.get('minPrice') ?? '',
      maxPrice: searchParams.get('maxPrice') ?? '',
      mlsNumber: searchParams.get('mlsNumber') ?? ''
    })
  }, [searchParams, reset])

  return null
}

export default function PropertySearchForm({ type }: { type: string }) {
  const router = useRouter()
  const styles = getPropertySearchFormStyles(type)
  const { register, handleSubmit, reset } = useForm<
    PropertySearchValues,
    unknown,
    PropertySearchQuery
  >({
    resolver: zodResolver(propertySearchSchema),
    defaultValues: emptyPropertySearch
  })

  const onSubmit = (values: PropertySearchQuery) => {
    // Map form fields to Repliers API params, dropping empty ones
    const mapped: Record<string, string> = {
      class: values.class,
      standardStatus: values.status,
      minBedrooms: values.bedrooms.replace('+', ''),
      minBaths: values.totalBaths.replace('+', ''),
      minPrice: values.minPrice,
      maxPrice: values.maxPrice,
      mlsNumber: values.mlsNumber
    }
    const params = new URLSearchParams(Object.entries(mapped).filter(([, value]) => value !== ''))

    if (params.size > 0) router.push(`/listings?${params.toString()}`)
  }

  const handleReset = (e: { preventDefault: () => void }) => {
    e.preventDefault()
    reset(emptyPropertySearch)
    router.push('/listings')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Suspense fallback={null}>
        <SyncFormFromUrl reset={reset} />
      </Suspense>
      <div className={styles.form}>
        <select
          {...register('class')}
          className={styles.inputs}
          aria-label="Property Type"
          tabIndex={0}
        >
          {ALL_TYPES_OPTIONS.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>

        <select
          {...register('status')}
          className={styles.inputs}
          aria-label="Property Status"
          tabIndex={0}
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>

        <select
          {...register('bedrooms')}
          className={styles.inputs}
          aria-label="Bedrooms"
          tabIndex={0}
        >
          {BEDROOM_OPTIONS.map((bedroom, index) => (
            <option key={bedroom} value={index === 0 ? '' : bedroom}>
              {bedroom}
            </option>
          ))}
        </select>

        <select
          {...register('totalBaths')}
          className={styles.inputs}
          aria-label="Bathrooms"
          tabIndex={0}
        >
          {BATHROOM_OPTIONS.map((bathroom, index) => (
            <option key={bathroom} value={index === 0 ? '' : bathroom}>
              {bathroom}
            </option>
          ))}
        </select>

        <div className={styles.minMaxContainer}>
          <select
            {...register('minPrice')}
            className={`w-full ${styles.inputs}`}
            aria-label="Min Price"
            tabIndex={0}
          >
            {MIN_PRICE_OPTIONS.map((minPrice, index) => (
              <option key={minPrice} value={index === 0 ? '' : minPrice}>
                {minPrice}
              </option>
            ))}
          </select>
          <select
            {...register('maxPrice')}
            className={`w-full ${styles.inputs}`}
            aria-label="Max Price"
            tabIndex={0}
          >
            {MAX_PRICE_OPTIONS.map((maxPrice, index) => (
              <option key={maxPrice} value={index === 0 ? '' : maxPrice}>
                {maxPrice}
              </option>
            ))}
          </select>
        </div>

        <input
          {...register('mlsNumber')}
          className={styles.inputs}
          aria-label="MLS Number"
          placeholder="MLS Number"
          maxLength={20}
        />

        <div className={`${styles.button} flex gap-x-2 items-center w-full justify-end`}>
          <button
            type="submit"
            aria-label={type === 'listings' ? 'Apply filters' : 'Search properties'}
            className="gap-1.5 flex justify-center w-28 shrink-0 items-center py-2.5 bg-primary-light dark:bg-primary-dark border-2 border-primary-light dark:border-primary-dark group duration-200 hover:bg-transparent"
          >
            {type === 'listings' ? (
              <Filter className="text-sm text-white dark:text-bg-dark group-hover:text-primary-light dark:group-hover:text-primary-dark" />
            ) : (
              <Search className="text-sm text-white dark:text-bg-dark group-hover:text-primary-light dark:group-hover:text-primary-dark" />
            )}
          </button>
        </div>

        {type === 'listings' && (
          <button
            onClick={handleReset}
            type="button"
            className="bg-surface2-dark flex items-center justify-center gap-x-1 px-5 py-2.5 text-muted-dark text-center w-full hover:bg-border-dark transition-colors duration-200"
          >
            <Rotate3d className="w-3 h-3" />
            <span className="text-sm">Reset</span>
          </button>
        )}
      </div>
    </form>
  )
}
