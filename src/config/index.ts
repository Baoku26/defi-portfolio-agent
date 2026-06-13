import { http, createConfig } from 'wagmi'
import { base, baseSepolia } from 'wagmi/chains'
import { metaMask } from 'wagmi/connectors'

export const wagmiConfig = createConfig({
  chains: [base, baseSepolia],
  connectors: [metaMask()],
  transports: {
    [base.id]: http(process.env.NEXT_PUBLIC_BASE_RPC_URL),
    [baseSepolia.id]: http(process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL),
  },
})

// Token addresses — Base mainnet
export const TOKENS = {
  ETH: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' as `0x${string}`,
  USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as `0x${string}`,
  WETH: '0x4200000000000000000000000000000000000006' as `0x${string}`,
  cbETH: '0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22' as `0x${string}`,
} as const

// Token addresses — Base Sepolia (testnet)
export const TOKENS_SEPOLIA = {
  ETH: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' as `0x${string}`,
  USDC: '0x036CbD53842c5426634e7929541eC2318f3dCF7e' as `0x${string}`,
  WETH: '0x4200000000000000000000000000000000000006' as `0x${string}`,
} as const

// Venice AI
export const VENICE_CONFIG = {
  baseUrl: 'https://api.venice.ai/api/v1',
  model: 'llama-3.3-70b',
} as const

// 1Shot
export const ONESHOT_CONFIG = {
  relayerUrl: 'https://api.1shot.link/v1',
} as const

// MetaMask
export const METAMASK_CONFIG = {
  delegationTtl: 3600,
  maxSwapUsd: 1000,
} as const

// App
export const APP_CONFIG = {
  name: 'DeFi Portfolio Agent',
  defaultChainId: baseSepolia.id,
  supportedChainIds: [base.id, baseSepolia.id],
} as const
