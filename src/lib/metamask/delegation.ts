import type { DelegationContext, Permission } from '@/types'
import { METAMASK_CONFIG, TOKENS_SEPOLIA, APP_CONFIG } from '@/config'

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}

function extractRpcError(err: unknown): string {
  if (err instanceof Error) return err.message
  if (typeof err === 'object' && err !== null) {
    const e = err as Record<string, unknown>
    if (typeof e.message === 'string') return e.message
    if (typeof e.error === 'object' && e.error !== null) {
      const inner = e.error as Record<string, unknown>
      if (typeof inner.message === 'string') return inner.message
    }
  }
  return 'Permission request failed'
}

export async function requestAdvancedPermissions(
  eoaAddress: `0x${string}`
): Promise<DelegationContext> {
  if (!window.ethereum) throw new Error('MetaMask not detected')

  const provider = window.ethereum as EthereumProvider
  const expiry = Math.floor((Date.now() + METAMASK_CONFIG.delegationTtl * 1000) / 1000)
  const chainIdHex = `0x${APP_CONFIG.defaultChainId.toString(16)}`

  // Max allowance: $1000 USDC (6 decimals) expressed in hex
  const usdcAllowance = `0x${(BigInt(METAMASK_CONFIG.maxSwapUsd) * 1_000_000n).toString(16)}`

  const permissions: Permission[] = [
    {
      type: 'erc20-token-transfer',
      data: {
        address: TOKENS_SEPOLIA.USDC,
        allowance: usdcAllowance,
      },
    },
  ]

  let result: unknown
  try {
    // ERC-7715: wallet_grantPermissions
    // Spec: https://eips.ethereum.org/EIPS/eip-7715
    result = await provider.request({
      method: 'wallet_grantPermissions',
      params: [
        {
          chainId: chainIdHex,
          expiry,
          signer: {
            type: 'account',
            data: { id: eoaAddress },
          },
          permissions: permissions.map(p => ({
            type: p.type,
            data: p.data,
          })),
        },
      ],
    })
  } catch (err) {
    throw new Error(extractRpcError(err))
  }

  const res = result as { context?: string; permissionsContext?: string; grantedPermissions?: unknown[] }
  const authority = res.context ?? res.permissionsContext ?? ''

  return {
    delegatorAddress: eoaAddress,
    delegateAddress: eoaAddress,
    authority,
    expiry,
    permissions,
    rawContext: result,
  }
}

export async function redeemDelegation(
  delegation: DelegationContext,
  executions: { target: `0x${string}`; calldata: `0x${string}`; value: bigint }[]
): Promise<`0x${string}`> {
  // Redemption is handled server-side via the 1Shot relay API.
  // This client-side function is a no-op placeholder.
  void delegation
  void executions
  throw new Error('redeemDelegation: use /api/agent/execute → 1Shot relay instead')
}
