import type { Portfolio, ChatResponse, AnalyzeResponse } from '@/types'
import { VENICE_CONFIG } from '@/config'

interface VeniceMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

const PORTFOLIO_SYSTEM_PROMPT = `You are an autonomous DeFi portfolio advisor. You analyze token positions on Base and suggest rebalancing actions.

When you want to suggest an on-chain action, include a JSON block in your response:
<action>{"type":"swap","fromToken":"ETH","toToken":"USDC","amount":"0.1","reasoning":"Reducing ETH exposure to lock in gains"}</action>

Keep responses concise. Think like a trader, not a financial advisor. Be direct.`

const ANALYSIS_SYSTEM_PROMPT = `You are a DeFi portfolio analyst. Analyze the provided portfolio and give a concise assessment.
Return a JSON object with keys: "analysis" (string, 2-3 sentences) and "suggestions" (string[], 2-4 bullet points).
Respond ONLY with valid JSON. No preamble. No markdown fences.`

export async function agentChat(
  messages: VeniceMessage[],
  portfolio?: Portfolio
): Promise<ChatResponse> {
  const systemContent = portfolio
    ? `${PORTFOLIO_SYSTEM_PROMPT}\n\nCurrent portfolio:\n${JSON.stringify(portfolio.positions.map(p => ({ symbol: p.symbol, balance: p.balance, usdValue: p.usdValue, allocation: p.allocation })), null, 2)}`
    : PORTFOLIO_SYSTEM_PROMPT

  const response = await fetch(`${VENICE_CONFIG.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.VENICE_API_KEY}`,
    },
    body: JSON.stringify({
      model: VENICE_CONFIG.model,
      messages: [{ role: 'system', content: systemContent }, ...messages],
      max_tokens: 1024,
      temperature: 0.7,
    }),
  })

  if (!response.ok) {
    throw new Error(`Venice AI error: ${response.status} ${response.statusText}`)
  }

  const data = await response.json() as { choices: { message: { content: string } }[] }
  const raw = data.choices[0]?.message?.content ?? ''

  const actionRegex = /<action>([\s\S]*?)<\/action>/g
  const actions = []
  let match
  let cleanedMessage = raw

  while ((match = actionRegex.exec(raw)) !== null) {
    try {
      const parsed = JSON.parse(match[1]) as {
        type: 'swap' | 'transfer' | 'approve'
        fromToken: string
        toToken?: string
        amount: string
        reasoning: string
      }
      actions.push({
        id: crypto.randomUUID(),
        type: parsed.type,
        fromToken: parsed.fromToken,
        toToken: parsed.toToken,
        amount: parsed.amount,
        reasoning: parsed.reasoning,
        status: 'pending' as const,
        createdAt: Date.now(),
      })
    } catch {
      // malformed action block — skip
    }
    cleanedMessage = cleanedMessage.replace(match[0], '').trim()
  }

  return { message: cleanedMessage, actions }
}

export async function analyzePortfolio(portfolio: Portfolio): Promise<AnalyzeResponse> {
  const response = await fetch(`${VENICE_CONFIG.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.VENICE_API_KEY}`,
    },
    body: JSON.stringify({
      model: VENICE_CONFIG.model,
      messages: [
        { role: 'system', content: ANALYSIS_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Analyze this DeFi portfolio:\n${JSON.stringify(portfolio.positions.map(p => ({ symbol: p.symbol, balance: p.balance, usdValue: p.usdValue, allocation: p.allocation, change24h: p.change24h })), null, 2)}\nTotal: $${portfolio.totalUsdValue}`,
        },
      ],
      max_tokens: 512,
      temperature: 0.3,
    }),
  })

  if (!response.ok) {
    throw new Error(`Venice AI error: ${response.status} ${response.statusText}`)
  }

  const data = await response.json() as { choices: { message: { content: string } }[] }
  const raw = data.choices[0]?.message?.content ?? '{}'

  try {
    return JSON.parse(raw) as AnalyzeResponse
  } catch {
    // Retry once with stricter prompt
    throw new Error('Invalid JSON from Venice AI analysis — retry')
  }
}
