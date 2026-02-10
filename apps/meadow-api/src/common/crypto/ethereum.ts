import { ethers } from 'ethers'

/**
 * Builds a SIWE (Sign-In With Ethereum) message per EIP-4361.
 */
export const buildSiweMessage = ({
  domain,
  address,
  uri,
  nonce,
  chainId = 1,
  issuedAt = new Date().toISOString(),
}: {
  domain: string
  address: string
  uri: string
  nonce: string
  chainId?: number
  issuedAt?: string
}): string =>
  [
    `${domain} wants you to sign in with your Ethereum account:`,
    address,
    '',
    'Sign in to Meadow.',
    '',
    `URI: ${uri}`,
    'Version: 1',
    `Chain ID: ${chainId}`,
    `Nonce: ${nonce}`,
    `Issued At: ${issuedAt}`,
  ].join('\n')

/**
 * Verifies an Ethereum signature and returns the recovered address (lowercased).
 * Returns null if verification fails.
 */
export const verifyEthereumSignature = (message: string, signature: string): string | null => {
  try {
    return ethers.verifyMessage(message, signature).toLowerCase()
  } catch {
    return null
  }
}

/**
 * Generates a random nonce for use in SIWE messages.
 */
export const generateNonce = (): string => ethers.hexlify(ethers.randomBytes(16)).slice(2)
