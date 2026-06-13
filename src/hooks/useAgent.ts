'use client'

import { useState, useCallback } from 'react'
import type { AgentMessage, AgentAction, Portfolio, DelegationContext } from '@/types'

export type AgentStatus = 'idle' | 'analyzing' | 'thinking' | 'executing'

export function useAgent() {
  const [messages, setMessages] = useState<AgentMessage[]>([
    {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: 'I\'m your DeFi portfolio agent. I can analyze your positions and execute rebalancing trades on your behalf via MetaMask Smart Accounts. What would you like to do?',
      timestamp: Date.now(),
    },
  ])
  const [actions, setActions] = useState<AgentAction[]>([])
  const [status, setStatus] = useState<AgentStatus>('idle')
  const [error, setError] = useState<string | null>(null)

  const sendMessage = useCallback(async (content: string, portfolio?: Portfolio) => {
    const userMessage: AgentMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: Date.now(),
    }

    setMessages(prev => [...prev, userMessage])
    setStatus('thinking')
    setError(null)

    try {
      const history = messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role, content: m.content }))

      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...history, { role: 'user', content }], portfolio }),
      })

      if (!response.ok) throw new Error(`Chat error: ${response.status}`)

      const data = await response.json() as { message: string; actions: AgentAction[] }

      const assistantMessage: AgentMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.message,
        timestamp: Date.now(),
        actions: data.actions,
      }

      setMessages(prev => [...prev, assistantMessage])

      if (data.actions.length > 0) {
        setActions(prev => [...prev, ...data.actions])
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong'
      setError(msg)
      setMessages(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `I ran into an error: ${msg}. Please try again.`,
          timestamp: Date.now(),
        },
      ])
    } finally {
      setStatus('idle')
    }
  }, [messages])

  const analyzePortfolio = useCallback(async (portfolio: Portfolio) => {
    setStatus('analyzing')
    setError(null)

    try {
      const response = await fetch('/api/agent/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ portfolio }),
      })

      if (!response.ok) throw new Error(`Analyze error: ${response.status}`)

      const data = await response.json() as { analysis: string; suggestions: string[] }

      const analysisMessage: AgentMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `**Portfolio Analysis**\n\n${data.analysis}\n\n**Suggestions:**\n${data.suggestions.map(s => `• ${s}`).join('\n')}`,
        timestamp: Date.now(),
      }

      setMessages(prev => [...prev, analysisMessage])
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Analysis failed'
      setError(msg)
    } finally {
      setStatus('idle')
    }
  }, [])

  const approveAction = useCallback(async (actionId: string, delegation: DelegationContext) => {
    const action = actions.find(a => a.id === actionId)
    if (!action) return

    setActions(prev => prev.map(a => a.id === actionId ? { ...a, status: 'executing' } : a))
    setStatus('executing')

    try {
      const response = await fetch('/api/agent/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, delegation }),
      })

      if (!response.ok) throw new Error(`Execute error: ${response.status}`)

      const data = await response.json() as { txHash: string; relayId?: string; status: string }

      setActions(prev =>
        prev.map(a =>
          a.id === actionId
            ? { ...a, status: 'completed', txHash: data.txHash as `0x${string}` }
            : a
        )
      )

      const confirmMessage: AgentMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.txHash && data.txHash !== 'null'
          ? `Transaction confirmed. View on BaseScan:\nhttps://sepolia.basescan.org/tx/${data.txHash}`
          : `Transaction submitted (relay ID: ${data.relayId ?? 'pending'}).`,
        timestamp: Date.now(),
      }
      setMessages(prev => [...prev, confirmMessage])
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Execution failed'
      setActions(prev =>
        prev.map(a => a.id === actionId ? { ...a, status: 'failed', error: msg } : a)
      )
      setError(msg)
    } finally {
      setStatus('idle')
    }
  }, [actions])

  const rejectAction = useCallback((actionId: string) => {
    setActions(prev => prev.filter(a => a.id !== actionId))
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return {
    messages,
    actions,
    status,
    error,
    sendMessage,
    analyzePortfolio,
    approveAction,
    rejectAction,
    clearError,
  }
}

export type UseAgentReturn = ReturnType<typeof useAgent>
