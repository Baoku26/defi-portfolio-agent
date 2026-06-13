import { NextRequest, NextResponse } from 'next/server'
import { agentChat } from '@/lib/venice/client'
import type { ChatRequest } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as ChatRequest

    if (!body.messages || !Array.isArray(body.messages)) {
      return NextResponse.json({ error: 'messages array required' }, { status: 400 })
    }

    const result = await agentChat(body.messages, body.portfolio)

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    console.error('[/api/agent/chat]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
