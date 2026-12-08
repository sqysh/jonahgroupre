export const addCommas = (value: string | number) => {
  // Convert the input to a string (if it's a number)
  const strValue = value?.toString()

  // Use a regular expression to add commas
  return strValue?.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

// JSON.stringify for <script type="application/ld+json">. Escapes "<" so
// listing text containing "</script>" can't break out of the tag.
export const toJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')
