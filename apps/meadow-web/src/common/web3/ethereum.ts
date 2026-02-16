import { BrowserProvider, Eip1193Provider, JsonRpcSigner } from 'ethers'

declare global {
  interface Window {
    ethereum?: Record<string, unknown>
  }
}

export const connectWallet = async (): Promise<{ provider: BrowserProvider; signer: JsonRpcSigner; address: string }> => {
  if (!window.ethereum) throw new Error('No Ethereum wallet detected. Please install MetaMask.')

  const provider = new BrowserProvider(window.ethereum as unknown as Eip1193Provider)
  await provider.send('eth_requestAccounts', [])
  const signer = await provider.getSigner()
  const address = await signer.getAddress()

  return { provider, signer, address }
}

export const signMessage = (signer: JsonRpcSigner) => (message: string): Promise<string> =>
  signer.signMessage(message)

export const disconnectWallet = (): void => {
  // MetaMask does not support programmatic disconnect.
  // Callers should clear local session state instead.
}
