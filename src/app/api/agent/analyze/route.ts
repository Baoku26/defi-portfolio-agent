import { NextRequest, NextResponse } from 'next/server'
import { analyzePortfolio } from '@/lib/venice/client'
import type { AnalyzeRequest } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as AnalyzeRequest

    if (!body.portfolio) {
      return NextResponse.json({ error: 'portfolio required' }, { status: 400 })
    }

    let result
    try {
      result = await analyzePortfolio(body.portfolio)
    } catch (firstErr) {
      // Retry once on invalid JSON
      if (firstErr instanceof Error && firstErr.message.includes('Invalid JSON')) {
        result = await analyzePortfolio(body.portfolio)
      } else {
        throw firstErr
      }
    }

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    console.error('[/api/agent/analyze]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
