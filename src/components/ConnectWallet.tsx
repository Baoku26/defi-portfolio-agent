'use client'

import { useAccount, useConnect, useDisconnect } from 'wagmi'
import { Button } from '@/components/ui/button'
import { truncateAddress } from '@/lib/utils'

export function ConnectWallet() {
  const { address, isConnected, chain } = useAccount()
  const { connect, connectors, isPending } = useConnect()
  const { disconnect } = useDisconnect()

  const metaMaskConnector = connectors.find(c => c.name === 'MetaMask')

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="font-mono text-sm text-foreground">{truncateAddress(address)}</span>
          {chain && (
            <span className="text-xs text-muted-foreground">{chain.name}</span>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => disconnect()}
        >
          Disconnect
        </Button>
      </div>
    )
  }

  return (
    <Button
      onClick={() => metaMaskConnector && connect({ connector: metaMaskConnector })}
      disabled={isPending || !metaMaskConnector}
      className="bg-orange-500 text-white hover:bg-orange-600"
    >
      {isPending ? 'Connecting…' : 'Connect MetaMask'}
    </Button>
  )
}
