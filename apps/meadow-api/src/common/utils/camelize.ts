const toCamelCase = (value: string) =>
  value.replace(/[_-]([a-z])/g, (_, letter: string) => letter.toUpperCase())

export const camelize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(camelize)

  if (value && typeof value === 'object' && value.constructor === Object) {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [toCamelCase(key), camelize(nestedValue)]),
    )
  }

  return value
}
