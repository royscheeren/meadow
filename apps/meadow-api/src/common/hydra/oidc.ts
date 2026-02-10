import type { OAuth2Client } from '@ory/hydra-client'

import type { HydraAdmin } from './client.js'

export const acceptLogin = (hydra: HydraAdmin) => (challenge: string, subject: string) =>
  hydra.acceptOAuth2LoginRequest({
    loginChallenge: challenge,
    acceptOAuth2LoginRequest: { subject, remember: false, remember_for: 0, acr: '0' },
  })

export const acceptConsent = (hydra: HydraAdmin) => async (challenge: string) => {
  const { data } = await hydra.getOAuth2ConsentRequest({ consentChallenge: challenge })
  return hydra.acceptOAuth2ConsentRequest({
    consentChallenge: challenge,
    acceptOAuth2ConsentRequest: {
      grant_scope: data.requested_scope,
      grant_access_token_audience: data.requested_access_token_audience,
      remember: false,
      remember_for: 0,
    },
  })
}

export const createClient = (hydra: HydraAdmin) => (clientData: OAuth2Client) =>
  hydra.createOAuth2Client({ oAuth2Client: clientData })

export const getClient = (hydra: HydraAdmin) => (clientId: string) =>
  hydra.getOAuth2Client({ id: clientId })

export const updateClient = (hydra: HydraAdmin) => (clientId: string, clientData: Partial<OAuth2Client>) =>
  hydra.setOAuth2Client({ id: clientId, oAuth2Client: clientData as OAuth2Client })

export const deleteClient = (hydra: HydraAdmin) => (clientId: string) =>
  hydra.deleteOAuth2Client({ id: clientId })
