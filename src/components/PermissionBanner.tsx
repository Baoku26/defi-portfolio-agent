'use client'

import { Button } from '@/components/ui/button'
import type { UseSmartAccountReturn } from '@/hooks/useSmartAccount'

interface PermissionBannerProps {
  account: UseSmartAccountReturn
}

function isFlaskRequired(error: string | null): boolean {
  if (!error) return false
  const lower = error.toLowerCase()
  return (
    lower.includes('does not exist') ||
    lower.includes('not available') ||
    lower.includes('not found') ||
    lower.includes('unsupported method') ||
    lower.includes('-32601')
  )
}

export function PermissionBanner({ account }: PermissionBannerProps) {
  const {
    isConnected,
    isDelegationActive,
    smartAccountAddress,
    minutesRemaining,
    isGranting,
    grantError,
    grantPermission,
    revokeDelegation,
  } = account

  if (!isConnected) return null

  if (isDelegationActive) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-emerald-900 bg-emerald-950/30 px-4 py-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            <p className="text-sm text-emerald-300">
              Agent permission active
              {minutesRemaining !== null && (
                <span className="ml-2 text-xs text-emerald-500">— {minutesRemaining}m remaining</span>
              )}
            </p>
          </div>
          {smartAccountAddress && (
            <p className="pl-4 text-[10px] font-mono text-emerald-700">
              SA: {smartAccountAddress.slice(0, 6)}…{smartAccountAddress.slice(-4)}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={revokeDelegation}
          className="text-xs text-emerald-600 hover:text-emerald-400"
        >
          Revoke
        </Button>
      </div>
    )
  }

  const needsFlask = isFlaskRequired(grantError)

  if (needsFlask) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-zinc-700 bg-zinc-900/60 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-zinc-500" />
            <p className="text-sm text-zinc-300">MetaMask Flask required for ERC-7715</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => { grantPermission().catch(() => {}) }}
              disabled={isGranting}
              className="bg-amber-600 text-white hover:bg-amber-500"
            >
              {isGranting ? 'Requesting…' : 'Try again'}
            </Button>
            <a
              href="https://metamask.io/flask"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="outline" className="border-zinc-600 text-zinc-300 hover:bg-zinc-800">
                Get Flask →
              </Button>
            </a>
          </div>
        </div>
        <p className="text-xs text-zinc-500">
          <span className="text-zinc-400">Already on Flask?</span> Click &quot;Try again&quot; above.{' '}
          If switching from stable MetaMask, disable it in{' '}
          <code className="rounded bg-zinc-800 px-1 text-[10px]">chrome://extensions</code> first.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-amber-900 bg-amber-950/20 px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          <p className="text-sm text-amber-300">Agent needs permission to execute trades</p>
        </div>
        <Button
          size="sm"
          onClick={() => { grantPermission().catch(() => {}) }}
          disabled={isGranting}
          className="bg-amber-600 text-white hover:bg-amber-500"
        >
          {isGranting ? 'Requesting…' : 'Grant Permission'}
        </Button>
      </div>
      {grantError && (
        <p className="text-xs text-destructive">{grantError}</p>
      )}
      <p className="text-xs text-amber-600">
        Uses ERC-7715 delegation — no private key sharing. Expires in 1 hour.
      </p>
    </div>
  )
}
