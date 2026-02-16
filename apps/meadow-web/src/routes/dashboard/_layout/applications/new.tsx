import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { createApplication, type CreateApplicationInput } from '../../../../common/api/applications/index.js'
import { Button } from '../../../../common/components/ui/Button.js'
import { Input, Textarea } from '../../../../common/components/ui/Input.js'
import { Select } from '../../../../common/components/ui/Select.js'
import { FieldGroup } from '../../../../common/components/ui/FieldGroup.js'

export const Route = createFileRoute('/dashboard/_layout/applications/new')({
  component: NewApplicationPage,
})

type FormValues = {
  name: string
  redirectUris: string
  postLogoutRedirectUris: string
  grantTypes: string[]
  responseTypes: string[]
  scope: string
  tokenEndpointAuthMethod: string
  clientUri: string
  logoUri: string
  allowedCorsOrigins: string
}

const GRANT_TYPE_OPTIONS = [
  { value: 'authorization_code', label: 'Authorization Code' },
  { value: 'refresh_token', label: 'Refresh Token' },
  { value: 'client_credentials', label: 'Client Credentials' },
  { value: 'implicit', label: 'Implicit' },
] as const

const RESPONSE_TYPE_OPTIONS = [
  { value: 'code', label: 'Code' },
  { value: 'id_token', label: 'ID Token' },
  { value: 'token', label: 'Token' },
] as const

function NewApplicationPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<FormValues>({
    defaultValues: {
      name: '',
      redirectUris: '',
      postLogoutRedirectUris: '',
      grantTypes: ['authorization_code', 'refresh_token'],
      responseTypes: ['code'],
      scope: 'openid profile email offline_access',
      tokenEndpointAuthMethod: 'client_secret_basic',
      clientUri: '',
      logoUri: '',
      allowedCorsOrigins: '',
    },
  })

  const mutation = useMutation({
    mutationFn: (data: CreateApplicationInput) => createApplication(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] })
      navigate({ to: '/dashboard/applications' })
    },
  })

  const onSubmit = handleSubmit(data => {
    const toLines = (s: string) =>
      s.split('\n').map(l => l.trim()).filter(Boolean)

    mutation.mutate({
      name: data.name,
      redirectUris: toLines(data.redirectUris),
      postLogoutRedirectUris: toLines(data.postLogoutRedirectUris),
      grantTypes: data.grantTypes,
      responseTypes: data.responseTypes,
      scope: data.scope,
      tokenEndpointAuthMethod: data.tokenEndpointAuthMethod,
      clientUri: data.clientUri || undefined,
      logoUri: data.logoUri || undefined,
      allowedCorsOrigins: toLines(data.allowedCorsOrigins),
    })
  })

  const grantTypes = watch('grantTypes')
  const responseTypes = watch('responseTypes')

  const toggleArrayValue = (field: 'grantTypes' | 'responseTypes', value: string) => {
    const current = field === 'grantTypes' ? grantTypes : responseTypes
    const next = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value]
    setValue(field, next)
  }

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold text-foreground">New Application</h1>

      <form onSubmit={onSubmit} className="space-y-5 bg-card rounded-lg border border-border p-6">
        {/* Name */}
        <FieldGroup label="Name" required error={errors.name?.message || (errors.name ? 'Required' : undefined)}>
          <Input {...register('name', { required: true })} placeholder="My App" autoComplete="off" />
        </FieldGroup>

        {/* Redirect URIs */}
        <FieldGroup
          label="Redirect URIs"
          required
          error={errors.redirectUris?.message || (errors.redirectUris ? 'At least one URI required' : undefined)}
        >
          <Textarea
            {...register('redirectUris', { required: true })}
            rows={3}
            placeholder={'https://app.example.com/callback\nhttps://localhost:3000/callback'}
            className="font-mono text-xs"
          />
        </FieldGroup>

        {/* Post-Logout Redirect URIs */}
        <FieldGroup label="Post-Logout Redirect URIs">
          <Textarea
            {...register('postLogoutRedirectUris')}
            rows={2}
            placeholder="https://app.example.com"
            className="font-mono text-xs"
          />
        </FieldGroup>

        {/* Grant Types */}
        <FieldGroup label="Grant Types">
          <div className="flex flex-wrap gap-2 mt-1">
            {GRANT_TYPE_OPTIONS.map(opt => {
              const active = grantTypes.includes(opt.value)
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleArrayValue('grantTypes', opt.value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/20'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </FieldGroup>

        {/* Response Types */}
        <FieldGroup label="Response Types">
          <div className="flex flex-wrap gap-2 mt-1">
            {RESPONSE_TYPE_OPTIONS.map(opt => {
              const active = responseTypes.includes(opt.value)
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleArrayValue('responseTypes', opt.value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/20'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </FieldGroup>

        {/* Scope */}
        <FieldGroup label="Scope">
          <Input {...register('scope')} placeholder="openid profile email offline_access" />
        </FieldGroup>

        {/* Token Endpoint Auth Method */}
        <FieldGroup label="Token Endpoint Auth Method">
          <Select {...register('tokenEndpointAuthMethod')}>
            <option value="client_secret_basic">Client Secret Basic</option>
            <option value="client_secret_post">Client Secret Post</option>
            <option value="none">None (public client)</option>
          </Select>
        </FieldGroup>

        {/* Client URI */}
        <FieldGroup label="Client URI">
          <Input {...register('clientUri')} type="url" placeholder="https://app.example.com" />
        </FieldGroup>

        {/* Logo URI */}
        <FieldGroup label="Logo URI">
          <Input {...register('logoUri')} type="url" placeholder="https://app.example.com/logo.png" />
        </FieldGroup>

        {/* Allowed CORS Origins */}
        <FieldGroup label="Allowed CORS Origins">
          <Textarea
            {...register('allowedCorsOrigins')}
            rows={2}
            placeholder="https://app.example.com"
            className="font-mono text-xs"
          />
        </FieldGroup>

        {/* Error */}
        {mutation.isError && (
          <p className="text-sm text-destructive">{(mutation.error as Error).message}</p>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Creating\u2026' : 'Create Application'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate({ to: '/dashboard/applications' })}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
