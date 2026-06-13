'use client'

import { useMemo, useCallback } from 'react'
import { useAccount, useBalance } from 'wagmi'
import { TOKENS_SEPOLIA, APP_CONFIG } from '@/config'
import type { Portfolio, TokenPosition } from '@/types'

// Hardcoded demo prices — good enough for hackathon, real prices need a price oracle
const DEMO_PRICES_USD: Record<string, number> = {
  ETH: 3500,
  WETH: 3500,
  USDC: 1.0,
  cbETH: 3600,
}

const MOCK_PORTFOLIO: Portfolio = {
  positions: [
    {
      symbol: 'ETH',
      name: 'Ethereum',
      address: TOKENS_SEPOLIA.ETH,
      balance: '0.5',
      balanceRaw: 500000000000000000n,
      usdValue: 1750,
      allocation: 50.4,
      change24h: 2.3,
      decimals: 18,
    },
    {
      symbol: 'USDC',
      name: 'USD Coin',
      address: TOKENS_SEPOLIA.USDC,
      balance: '1000.00',
      balanceRaw: 1000000000n,
      usdValue: 1000,
      allocation: 28.8,
      change24h: 0.01,
      decimals: 6,
    },
    {
      symbol: 'WETH',
      name: 'Wrapped ETH',
      address: TOKENS_SEPOLIA.WETH,
      balance: '0.2',
      balanceRaw: 200000000000000000n,
      usdValue: 700,
      allocation: 20.8,
      change24h: 2.1,
      decimals: 18,
    },
  ],
  totalUsdValue: 3450,
  lastUpdated: Date.now(),
}

export function usePortfolio() {
  const { address, isConnected } = useAccount()

  const enabled = isConnected && !!address

  const ethQuery = useBalance({
    address,
    chainId: APP_CONFIG.defaultChainId,
    query: { enabled },
  })

  const usdcQuery = useBalance({
    address,
    token: TOKENS_SEPOLIA.USDC,
    chainId: APP_CONFIG.defaultChainId,
    query: { enabled },
  })

  const wethQuery = useBalance({
    address,
    token: TOKENS_SEPOLIA.WETH,
    chainId: APP_CONFIG.defaultChainId,
    query: { enabled },
  })

  const portfolio = useMemo<Portfolio>(() => {
    // Fall back to mock when no wallet connected or queries haven't loaded yet
    if (!isConnected || !address || !ethQuery.data) return MOCK_PORTFOLIO

    const buildPosition = (
      symbol: string,
      name: string,
      tokenAddress: `0x${string}`,
      balanceData: { value: bigint; decimals: number; formatted: string } | undefined,
      fallbackBalance: string,
      fallbackRaw: bigint,
    ): TokenPosition => {
      const raw = balanceData?.value ?? fallbackRaw
      const decimals = balanceData?.decimals ?? 18
      const balanceNum = balanceData ? parseFloat(balanceData.formatted) : parseFloat(fallbackBalance)
      const price = DEMO_PRICES_USD[symbol] ?? 0
      const usdValue = balanceNum * price
      return {
        symbol,
        name,
        address: tokenAddress,
        balance: balanceNum.toFixed(symbol === 'USDC' ? 2 : 4),
        balanceRaw: raw,
        usdValue,
        allocation: 0, // recalculated below
        change24h: 0,  // no live price feed — omit for now
        decimals,
      }
    }

    const positions: TokenPosition[] = [
      buildPosition('ETH', 'Ethereum', TOKENS_SEPOLIA.ETH, ethQuery.data, '0', 0n),
      buildPosition('USDC', 'USD Coin', TOKENS_SEPOLIA.USDC, usdcQuery.data, '0', 0n),
      buildPosition('WETH', 'Wrapped ETH', TOKENS_SEPOLIA.WETH, wethQuery.data, '0', 0n),
    ].filter(p => p.usdValue > 0 || p.balance !== '0.0000')

    const total = positions.reduce((sum, p) => sum + p.usdValue, 0)
    for (const p of positions) {
      p.allocation = total > 0 ? (p.usdValue / total) * 100 : 0
    }

    return { positions, totalUsdValue: total, lastUpdated: Date.now() }
  }, [isConnected, address, ethQuery.data, usdcQuery.data, wethQuery.data])

  const isLoading = enabled && (ethQuery.isLoading || usdcQuery.isLoading || wethQuery.isLoading)
  const error = ethQuery.error ?? usdcQuery.error ?? wethQuery.error ?? null

  const refresh = useCallback(() => {
    void ethQuery.refetch()
    void usdcQuery.refetch()
    void wethQuery.refetch()
  }, [ethQuery, usdcQuery, wethQuery])

  return { portfolio, isLoading, error, refresh }
}

export type UsePortfolioReturn = ReturnType<typeof usePortfolio>
