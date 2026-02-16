import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Tenant, ProfileFieldConfig } from '@meadow/shared-types'
import { tenantProfileFields, buildProfileFormSchema } from '@meadow/shared-types'

import { Button } from './ui/Button.js'
import { Input, Textarea } from './ui/Input.js'
import { FieldGroup } from './ui/FieldGroup.js'

const formSchema = buildProfileFormSchema(tenantProfileFields)
type FormValues = z.infer<typeof formSchema>

type ProfileFormProps = {
  tenant: Tenant
  onSubmit: (data: { metadata?: Record<string, unknown>; [key: string]: unknown }) => void
  isPending?: boolean
}

const sortedFields = [...tenantProfileFields].sort((a, b) => a.order - b.order)

function getDefaultValues(tenant: Tenant, fields: ProfileFieldConfig[]): FormValues {
  const values: Record<string, string> = {}
  for (const field of fields) {
    if (field.storage === 'column') {
      values[field.key] = (tenant as Record<string, unknown>)[field.key] as string ?? ''
    } else {
      values[field.key] = ((tenant.metadata as Record<string, unknown>)?.[field.key] as string) ?? ''
    }
  }
  return values as FormValues
}

function splitFormValues(
  values: FormValues,
  fields: ProfileFieldConfig[],
): { metadata?: Record<string, unknown>; [key: string]: unknown } {
  const result: Record<string, unknown> = {}
  const metadata: Record<string, unknown> = {}

  for (const field of fields) {
    const val = (values as Record<string, unknown>)[field.key]
    if (field.storage === 'column') {
      result[field.key] = val
    } else {
      metadata[field.key] = val
    }
  }

  if (Object.keys(metadata).length > 0) {
    result['metadata'] = metadata
  }

  return result
}

export function ProfileForm({ tenant, onSubmit, isPending }: ProfileFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(tenant, tenantProfileFields),
  })

  const submit = (values: FormValues) => {
    onSubmit(splitFormValues(values, tenantProfileFields))
  }

  return (
    <form
      onSubmit={handleSubmit(submit)}
      className="space-y-4"
    >
      <h2 className="font-medium text-foreground">Update Profile</h2>

      {sortedFields.map(field => (
        <FieldGroup
          key={field.key}
          label={field.label}
          required={field.required}
          error={errors[field.key as keyof FormValues]?.message as string}
        >
          {field.type === 'textarea' ? (
            <Textarea
              {...register(field.key as keyof FormValues & string)}
              placeholder={field.placeholder}
              rows={3}
            />
          ) : (
            <Input
              type={field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
              {...register(field.key as keyof FormValues & string)}
              placeholder={field.placeholder}
            />
          )}
        </FieldGroup>
      ))}

      <Button type="submit" disabled={isPending}>
        {isPending ? 'Saving\u2026' : 'Save'}
      </Button>
    </form>
  )
}
