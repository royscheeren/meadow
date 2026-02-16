import { z } from 'zod'

export type ProfileFieldConfig = {
  key: string
  label: string
  type: 'text' | 'email' | 'url' | 'textarea'
  required: boolean
  storage: 'column' | 'metadata'
  placeholder?: string
  minLength?: number
  maxLength?: number
  pattern?: string
  patternMessage?: string
  order: number
}

export const tenantProfileFields: ProfileFieldConfig[] = [
  {
    key: 'name',
    label: 'Display Name',
    type: 'text',
    required: true,
    storage: 'column',
    placeholder: 'Enter your display name',
    minLength: 1,
    maxLength: 100,
    order: 0,
  },
  {
    key: 'email',
    label: 'Email',
    type: 'email',
    required: false,
    storage: 'metadata',
    placeholder: 'you@example.com',
    order: 1,
  },
]

export const buildFieldSchema = (field: ProfileFieldConfig): z.ZodTypeAny => {
  let schema: z.ZodTypeAny

  if (field.type === 'email') {
    let s = z.string().email()
    if (field.minLength) s = s.min(field.minLength)
    if (field.maxLength) s = s.max(field.maxLength)
    schema = s
  } else if (field.type === 'url') {
    let s = z.string().url()
    if (field.minLength) s = s.min(field.minLength)
    if (field.maxLength) s = s.max(field.maxLength)
    schema = s
  } else {
    let s = z.string()
    if (field.minLength) s = s.min(field.minLength)
    if (field.maxLength) s = s.max(field.maxLength)
    if (field.pattern) s = s.regex(new RegExp(field.pattern), field.patternMessage)
    schema = s
  }

  if (!field.required) {
    schema = schema.optional().or(z.literal(''))
  }

  return schema
}

export const buildProfileUpdateSchema = (fields: ProfileFieldConfig[] = tenantProfileFields) => {
  const columnShape: Record<string, z.ZodTypeAny> = {}
  const metadataShape: Record<string, z.ZodTypeAny> = {}

  for (const field of fields) {
    const fieldSchema = buildFieldSchema(field)
    if (field.storage === 'column') {
      columnShape[field.key] = field.required ? fieldSchema : fieldSchema.optional()
    } else {
      metadataShape[field.key] = fieldSchema
    }
  }

  if (Object.keys(metadataShape).length > 0) {
    columnShape['metadata'] = z.object(metadataShape).optional()
  }

  return z.object(columnShape)
}

export const buildProfileFormSchema = (fields: ProfileFieldConfig[] = tenantProfileFields) => {
  const shape: Record<string, z.ZodTypeAny> = {}

  for (const field of fields) {
    shape[field.key] = buildFieldSchema(field)
  }

  return z.object(shape)
}
