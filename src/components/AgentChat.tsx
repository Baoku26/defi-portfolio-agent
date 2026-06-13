'use client'

import { useState, useRef, useEffect } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { UseAgentReturn } from '@/hooks/useAgent'

const URL_RE = /(https?:\/\/[^\s]+)/g

function MessageContent({ content }: { content: string }) {
  const parts = content.split(URL_RE)
  return (
    <p className="whitespace-pre-wrap">
      {parts.map((part, i) =>
        URL_RE.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-blue-400 underline hover:text-blue-300"
          >
            {part}
          </a>
        ) : (
          part
        )
      )}
    </p>
  )
}

interface AgentChatProps {
  agent: UseAgentReturn
}

export function AgentChat({ agent }: AgentChatProps) {
  const { messages, status, error, sendMessage, clearError } = agent
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || status === 'thinking') return
    setInput('')
    await sendMessage(text)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSend()
    }
  }

  return (
    <div className="flex h-full flex-col">
      <ScrollArea className="flex-1 px-4 py-4">
        <div className="flex flex-col gap-3">
          {messages.map(message => (
            <div
              key={message.id}
              className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}
            >
              <div
                className={cn(
                  'max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                  message.role === 'user'
                    ? 'bg-secondary text-secondary-foreground rounded-br-sm'
                    : 'bg-card border border-border text-card-foreground rounded-bl-sm'
                )}
              >
                <MessageContent content={message.content} />
                <p className="mt-1 text-right text-[10px] text-muted-foreground">
                  {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}

          {(status === 'thinking' || status === 'analyzing') && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3">
                <div className="flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <span>{error}</span>
              <button onClick={clearError} className="ml-2 hover:opacity-70">✕</button>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-border px-4 py-3">
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask the agent to analyze or rebalance…"
            rows={1}
            className="flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-ring transition-colors font-sans"
          />
          <Button
            onClick={() => void handleSend()}
            disabled={!input.trim() || status === 'thinking'}
            variant="secondary"
          >
            Send
          </Button>
        </div>
      </div>
    </div>
  )
}
