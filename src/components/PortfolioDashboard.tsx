'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { formatUsd, formatPercent } from '@/lib/utils'
import type { UsePortfolioReturn } from '@/hooks/usePortfolio'

const TOKEN_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-amber-500']

interface PortfolioDashboardProps {
  portfolio: UsePortfolioReturn
  onAnalyze: () => void
  isAnalyzing: boolean
}

export function PortfolioDashboard({ portfolio, onAnalyze, isAnalyzing }: PortfolioDashboardProps) {
  const { portfolio: data, isLoading, refresh } = portfolio

  return (
    <div className="flex flex-col gap-4">
      {/* Total value header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Total Portfolio</p>
          {isLoading ? (
            <Skeleton className="mt-1 h-9 w-32" />
          ) : (
            <p className="text-3xl font-bold tracking-tight text-foreground">
              {formatUsd(data.totalUsdValue)}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={refresh} disabled={isLoading}>
            {isLoading ? 'Refreshing…' : 'Refresh'}
          </Button>
          <Button variant="secondary" size="sm" onClick={onAnalyze} disabled={isAnalyzing}>
            {isAnalyzing ? 'Analyzing…' : 'Analyze'}
          </Button>
        </div>
      </div>

      {/* Allocation bar */}
      <div className="flex h-1.5 overflow-hidden rounded-full bg-muted">
        {data.positions.map((position, i) => (
          <div
            key={position.symbol}
            className={TOKEN_COLORS[i % TOKEN_COLORS.length]}
            style={{ width: `${position.allocation}%` }}
          />
        ))}
      </div>

      {/* Position cards */}
      <div className="flex flex-col gap-2">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))
          : data.positions.map((position, i) => (
              <Card key={position.symbol} className="border-border bg-card">
                <CardContent className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${TOKEN_COLORS[i % TOKEN_COLORS.length]}/20 text-xs font-bold`}>
                      {position.symbol.slice(0, 2)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">{position.symbol}</p>
                        <Badge
                          variant={position.change24h >= 0 ? 'default' : 'destructive'}
                          className={`text-[10px] ${position.change24h >= 0 ? 'bg-emerald-950/50 text-emerald-400 border-emerald-900 hover:bg-emerald-950/50' : ''}`}
                        >
                          {formatPercent(position.change24h)}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{position.balance} {position.symbol}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <p className="text-sm font-semibold text-foreground">{formatUsd(position.usdValue)}</p>
                    <div className="flex w-24 flex-col gap-1">
                      <Progress value={position.allocation} className="h-1" />
                      <p className="text-right text-[10px] text-muted-foreground">{position.allocation.toFixed(1)}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
      </div>

      <p className="text-right text-xs text-muted-foreground/50" suppressHydrationWarning>
        Updated {new Date(data.lastUpdated).toLocaleTimeString()}
      </p>
    </div>
  )
}
