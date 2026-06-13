'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn, formatUsd } from '@/lib/utils'
import type { UseAgentReturn } from '@/hooks/useAgent'
import type { ActionStatus, DelegationContext } from '@/types'

interface ActionQueueProps {
  agent: UseAgentReturn
  delegation: DelegationContext | null
}

const STATUS_BADGE: Record<ActionStatus, { label: string; className: string }> = {
  pending:   { label: 'Pending',     className: 'bg-amber-950/50 text-amber-400 border-amber-900 hover:bg-amber-950/50' },
  approved:  { label: 'Approved',    className: 'bg-blue-950/50 text-blue-400 border-blue-900 hover:bg-blue-950/50' },
  executing: { label: 'Executing…',  className: 'bg-violet-950/50 text-violet-400 border-violet-900 hover:bg-violet-950/50' },
  completed: { label: 'Completed',   className: 'bg-emerald-950/50 text-emerald-400 border-emerald-900 hover:bg-emerald-950/50' },
  failed:    { label: 'Failed',      className: 'bg-destructive/10 text-destructive border-destructive/30 hover:bg-destructive/10' },
}

export function ActionQueue({ agent, delegation }: ActionQueueProps) {
  const { actions, approveAction, rejectAction, status } = agent

  if (actions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <p className="text-sm text-muted-foreground">No pending actions</p>
        <p className="mt-1 text-xs text-muted-foreground/50">Ask the agent to suggest a rebalance</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {actions.map(action => {
        const badge = STATUS_BADGE[action.status]
        return (
          <Card key={action.id} className="border-border bg-card">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold capitalize text-foreground">{action.type}</span>
                    <Badge variant="outline" className={cn('text-[10px] uppercase tracking-wide', badge.className)}>
                      {badge.label}
                    </Badge>
                  </div>

                  <p className="mt-1 text-sm text-foreground">
                    {action.amount} {action.fromToken}
                    {action.toToken && <span className="text-muted-foreground"> → {action.toToken}</span>}
                    {action.amountUsd && (
                      <span className="ml-2 text-xs text-muted-foreground">({formatUsd(action.amountUsd)})</span>
                    )}
                  </p>

                  <p className="mt-1.5 text-xs text-muted-foreground">{action.reasoning}</p>

                  {action.txHash && (
                    <a
                      href={`https://sepolia.basescan.org/tx/${action.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block font-mono text-[10px] text-blue-400 underline hover:text-blue-300"
                    >
                      {action.txHash.slice(0, 10)}…{action.txHash.slice(-6)}
                    </a>
                  )}

                  {action.error && (
                    <p className="mt-1 text-xs text-destructive">{action.error}</p>
                  )}
                </div>
              </div>

              {action.status === 'pending' && (
                <div className="mt-3 flex gap-2 border-t border-border pt-3">
                  <Button
                    size="sm"
                    onClick={() => delegation && void approveAction(action.id, delegation)}
                    disabled={!delegation || status === 'executing'}
                    className={cn(
                      'flex-1',
                      delegation
                        ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-900 hover:bg-emerald-950'
                        : 'bg-muted text-muted-foreground cursor-not-allowed'
                    )}
                    variant="ghost"
                  >
                    {!delegation ? 'Grant permission first' : status === 'executing' ? 'Executing…' : 'Approve & Execute'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => rejectAction(action.id)}
                  >
                    Reject
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
