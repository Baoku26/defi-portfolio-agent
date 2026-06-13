// ─── Token / Portfolio ─────────────────────────────────────────────────────

export interface TokenPosition {
  symbol: string
  name: string
  address: `0x${string}`
  balance: string
  balanceRaw: bigint
  usdValue: number
  allocation: number
  change24h: number
  decimals: number
  logoUrl?: string
}

export interface Portfolio {
  positions: TokenPosition[]
  totalUsdValue: number
  lastUpdated: number
}

// ─── Agent / Chat ──────────────────────────────────────────────────────────

export type MessageRole = 'user' | 'assistant' | 'system'

export interface AgentMessage {
  id: string
  role: MessageRole
  content: string
  timestamp: number
  actions?: AgentAction[]
}

export type ActionType = 'swap' | 'transfer' | 'approve'
export type ActionStatus = 'pending' | 'approved' | 'executing' | 'completed' | 'failed'

export interface AgentAction {
  id: string
  type: ActionType
  fromToken: string
  toToken?: string
  amount: string
  amountUsd?: number
  reasoning: string
  status: ActionStatus
  txHash?: `0x${string}`
  error?: string
  createdAt: number
}

// ─── Delegation / Smart Account ────────────────────────────────────────────

export interface Permission {
  type: string
  data: Record<string, unknown>
}

export interface DelegationContext {
  delegatorAddress: `0x${string}`
  delegateAddress: `0x${string}`
  authority: string
  expiry: number
  permissions: Permission[]
  rawContext?: unknown
}

export interface SmartAccountState {
  isConnected: boolean
  eoaAddress: `0x${string}` | null
  smartAccountAddress: `0x${string}` | null
  delegation: DelegationContext | null
  isDelegationActive: boolean
  delegationExpiresAt: number | null
}

// ─── Relay ─────────────────────────────────────────────────────────────────

export interface RelayRequest {
  to: `0x${string}`
  data: `0x${string}`
  value?: string
  gasToken: `0x${string}`
  delegation?: DelegationContext
}

export interface RelayResponse {
  relayId: string
  txHash?: `0x${string}`
  status: 'pending' | 'submitted' | 'confirmed' | 'failed'
  gasUsedUsdc?: string
}

// ─── API shapes ────────────────────────────────────────────────────────────

export interface ChatRequest {
  messages: Pick<AgentMessage, 'role' | 'content'>[]
  portfolio?: Portfolio
}

export interface ChatResponse {
  message: string
  actions: AgentAction[]
}

export interface AnalyzeRequest {
  portfolio: Portfolio
}

export interface AnalyzeResponse {
  analysis: string
  suggestions: string[]
}

export interface ExecuteRequest {
  action: AgentAction
  delegation: DelegationContext
}

export interface ExecuteResponse {
  txHash: `0x${string}`
  relayId: string
  status: 'submitted' | 'confirmed' | 'failed'
}
