'use client'

import { useEffect, useRef } from 'react'
import { useAgent } from '@/hooks/useAgent'
import { usePortfolio } from '@/hooks/usePortfolio'
import { useSmartAccount } from '@/hooks/useSmartAccount'
import { ConnectWallet } from '@/components/ConnectWallet'
import { PortfolioDashboard } from '@/components/PortfolioDashboard'
import { AgentChat } from '@/components/AgentChat'
import { ActionQueue } from '@/components/ActionQueue'
import { PermissionBanner } from '@/components/PermissionBanner'

export default function Home() {
  const agent = useAgent()
  const portfolio = usePortfolio()
  const account = useSmartAccount()
  const prevActionStates = useRef<Record<string, string>>({})

  // Refresh portfolio whenever any action transitions to 'completed'
  useEffect(() => {
    for (const action of agent.actions) {
      const prev = prevActionStates.current[action.id]
      if (prev !== 'completed' && action.status === 'completed') {
        const timer = setTimeout(() => portfolio.refresh(), 3000)
        prevActionStates.current[action.id] = action.status
        return () => clearTimeout(timer)
      }
      prevActionStates.current[action.id] = action.status
    }
  }, [agent.actions, portfolio])

  const handleAnalyze = () => {
    void agent.analyzePortfolio(portfolio.portfolio)
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      {/* Nav */}
      <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold tracking-tight text-zinc-100">DeFi Agent</span>
          <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest text-zinc-400">
            Beta
          </span>
        </div>
        <ConnectWallet />
      </header>

      {/* Permission banner */}
      {account.isConnected && (
        <div className="px-6 pt-4">
          <PermissionBanner account={account} />
        </div>
      )}

      {/* Main grid */}
      <main className="flex flex-1 gap-0 overflow-hidden">
        {/* Left — portfolio */}
        <aside className="w-[420px] shrink-0 overflow-y-auto border-r border-zinc-800 px-6 py-6">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-zinc-500">
            Portfolio
          </h2>
          <PortfolioDashboard
            portfolio={portfolio}
            onAnalyze={handleAnalyze}
            isAnalyzing={agent.status === 'analyzing'}
          />
        </aside>

        {/* Right — chat + action queue */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Agent chat — takes most vertical space */}
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-3">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                Agent
              </h2>
              <div className="flex items-center gap-2">
                <span className={`h-1.5 w-1.5 rounded-full ${agent.status === 'idle' ? 'bg-zinc-600' : 'bg-emerald-500 animate-pulse'}`} />
                <span className="text-xs capitalize text-zinc-600">{agent.status}</span>
              </div>
            </div>
            <div className="flex-1 overflow-hidden">
              <AgentChat agent={agent} />
            </div>
          </div>

          {/* Action queue — fixed height at bottom */}
          {agent.actions.length > 0 && (
            <div className="border-t border-zinc-800 max-h-64 overflow-y-auto">
              <div className="flex items-center justify-between px-6 py-3">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                  Action Queue
                </h2>
                <span className="rounded-full bg-amber-900/50 px-2 py-0.5 text-[10px] font-medium text-amber-400">
                  {agent.actions.filter(a => a.status === 'pending').length} pending
                </span>
              </div>
              <div className="px-6 pb-4">
                <ActionQueue agent={agent} delegation={account.delegation} />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
