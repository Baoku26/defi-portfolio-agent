import type { RelayRequest, RelayResponse } from '@/types'
import { ONESHOT_CONFIG } from '@/config'

export async function relayTransaction(request: RelayRequest): Promise<RelayResponse> {
  // TODO: Wire real 1Shot relay in Phase 3
  // Doc: https://1shotapi.com/docs/quickstarts/gas-sponsorship-eip7710
  const response = await fetch(`${ONESHOT_CONFIG.relayerUrl}/relay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.ONESHOT_API_KEY}`,
    },
    body: JSON.stringify({
      to: request.to,
      data: request.data,
      value: request.value ?? '0',
      gasToken: request.gasToken,
      ...(request.delegation ? { delegationContext: request.delegation.rawContext } : {}),
    }),
  })

  if (!response.ok) {
    throw new Error(`1Shot relay error: ${response.status} ${response.statusText}`)
  }

  const data = await response.json() as { relayId: string; txHash?: string; status: string }

  return {
    relayId: data.relayId,
    txHash: data.txHash as `0x${string}` | undefined,
    status: (data.status as RelayResponse['status']) ?? 'pending',
  }
}

export async function getRelayStatus(relayId: string): Promise<RelayResponse> {
  const response = await fetch(`${ONESHOT_CONFIG.relayerUrl}/relay/${relayId}`, {
    headers: {
      Authorization: `Bearer ${process.env.ONESHOT_API_KEY}`,
    },
  })

  if (!response.ok) {
    throw new Error(`1Shot status error: ${response.status}`)
  }

  const data = await response.json() as {
    relayId: string
    txHash?: string
    status: string
    gasUsedUsdc?: string
  }

  return {
    relayId: data.relayId,
    txHash: data.txHash as `0x${string}` | undefined,
    status: data.status as RelayResponse['status'],
    gasUsedUsdc: data.gasUsedUsdc,
  }
}
