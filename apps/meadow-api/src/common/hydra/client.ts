import { Configuration, OAuth2Api } from '@ory/hydra-client'

export const createHydraAdmin = (adminUrl: string) => {
  const config = new Configuration({ basePath: adminUrl })
  return new OAuth2Api(config)
}

export type HydraAdmin = ReturnType<typeof createHydraAdmin>
