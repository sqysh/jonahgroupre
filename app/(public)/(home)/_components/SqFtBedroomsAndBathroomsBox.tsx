import { Bed, DraftingCompass, ShowerHead } from 'lucide-react'

type Props = {
  sqFt: string
  bedrooms: number
  bathrooms: number
  iconColor?: string
  // Follow the site theme; off for the home hero's always-light strip
  themed?: boolean
}

export default function SqFtBedroomsAndBathroomsBox({
  sqFt,
  bedrooms,
  bathrooms,
  iconColor,
  themed = false
}: Props) {
  const icon = iconColor ?? 'text-primary-light dark:text-primary-dark'
  const value = themed ? 'text-text-light dark:text-text-dark' : 'text-text-light'
  const label = themed ? 'text-muted-light dark:text-muted-dark' : 'text-muted-light'

  return (
    <div className="flex items-start md:items-center justify-between gap-y-4 min-[600px]:gap-8 w-full flex-col min-[600px]:flex-row">
      <div className="flex items-center gap-2">
        <DraftingCompass className={`${icon} w-5 h-5`} aria-hidden="true" />
        <div className="flex flex-col">
          <p className={`${value} font-bold text-sm leading-4`}>{sqFt} SqFt</p>
          <p className={`${label} font-normal text-xs leading-4`}>Size</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Bed className={`${icon} w-5 h-5`} aria-hidden="true" />
        <div className="flex flex-col">
          <p className={`${value} font-bold leading-4 text-sm`}>{bedrooms}</p>
          <p className={`${label} font-normal leading-4 text-xs`}>Bedrooms</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ShowerHead className={`${icon} w-5 h-5`} aria-hidden="true" />
        <div className="flex flex-col">
          <p className={`${value} font-bold leading-4 text-sm`}>{bathrooms}</p>
          <p className={`${label} font-normal leading-4 text-xs`}>Bathrooms</p>
        </div>
      </div>
    </div>
  )
}
