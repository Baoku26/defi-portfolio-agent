import { NextRequest, NextResponse } from 'next/server'
import { encodeFunctionData, erc20Abi, parseUnits } from 'viem'
import { relayTransaction, getRelayStatus } from '@/lib/oneshot/relayer'
import type { ExecuteRequest } from '@/types'
import { TOKENS_SEPOLIA } from '@/config'

// Demo recipient — in production this would be the DEX router or target address
const DEMO_RELAY_RECIPIENT = '0x0000000000000000000000000000000000000001' as const

function buildCalldata(
  action: ExecuteRequest['action'],
): { to: `0x${string}`; data: `0x${string}`; value: string } {
  if (action.type === 'transfer' || action.type === 'swap') {
    // For swaps we approximate as a USDC transfer to prove the relay works.
    // Real swap would call Uniswap router — out of scope for hackathon v1.
    const fromToken = action.fromToken.toUpperCase()
    const isNative = fromToken === 'ETH'

    if (isNative) {
      const valueWei = parseUnits(action.amount, 18)
      return {
        to: DEMO_RELAY_RECIPIENT,
        data: '0x',
        value: valueWei.toString(),
      }
    }

    // ERC-20 transfer
    const tokenAddress =
      fromToken === 'USDC' ? TOKENS_SEPOLIA.USDC
      : fromToken === 'WETH' ? TOKENS_SEPOLIA.WETH
      : TOKENS_SEPOLIA.USDC // fallback

    const decimals = fromToken === 'USDC' ? 6 : 18
    const amountRaw = parseUnits(action.amount, decimals)

    const data = encodeFunctionData({
      abi: erc20Abi,
      functionName: 'transfer',
      args: [DEMO_RELAY_RECIPIENT, amountRaw],
    })

    return { to: tokenAddress, data, value: '0' }
  }

  if (action.type === 'approve') {
    const tokenAddress = TOKENS_SEPOLIA.USDC
    const amountRaw = parseUnits(action.amount, 6)
    const data = encodeFunctionData({
      abi: erc20Abi,
      functionName: 'approve',
      args: [DEMO_RELAY_RECIPIENT, amountRaw],
    })
    return { to: tokenAddress, data, value: '0' }
  }

  // Fallback — no-op
  return { to: DEMO_RELAY_RECIPIENT, data: '0x', value: '0' }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as ExecuteRequest

    if (!body.action || !body.delegation) {
      return NextResponse.json({ error: 'action and delegation required' }, { status: 400 })
    }

    const { action, delegation } = body
    const { to, data, value } = buildCalldata(action)

    const relay = await relayTransaction({
      to,
      data,
      value,
      gasToken: TOKENS_SEPOLIA.USDC,
      delegation,
    })

    // Poll for confirmation (max 30s, check every 3s)
    const maxAttempts = 10
    let statusResult = relay

    for (let i = 0; i < maxAttempts; i++) {
      if (statusResult.status === 'confirmed' || statusResult.status === 'failed') break
      await new Promise<void>(resolve => setTimeout(resolve, 3000))
      statusResult = await getRelayStatus(relay.relayId)
    }

    return NextResponse.json({
      txHash: statusResult.txHash ?? null,
      relayId: statusResult.relayId,
      status: statusResult.status,
      actionId: action.id,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    console.error('[/api/agent/execute]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
