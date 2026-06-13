'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAccount, usePublicClient, useWalletClient } from 'wagmi'
import {
  toMetaMaskSmartAccount,
  Implementation,
  getDeleGatorEnvironment,
} from '@metamask/delegation-toolkit'
import { requestAdvancedPermissions } from '@/lib/metamask/delegation'
import { APP_CONFIG } from '@/config'
import type { SmartAccountState } from '@/types'

const INITIAL_STATE: SmartAccountState = {
  isConnected: false,
  eoaAddress: null,
  smartAccountAddress: null,
  delegation: null,
  isDelegationActive: false,
  delegationExpiresAt: null,
}

export function useSmartAccount() {
  const { address, isConnected } = useAccount()
  const publicClient = usePublicClient({ chainId: APP_CONFIG.defaultChainId })
  const { data: walletClient } = useWalletClient()
  const [state, setState] = useState<SmartAccountState>(INITIAL_STATE)
  const [isGranting, setIsGranting] = useState(false)
  const [grantError, setGrantError] = useState<string | null>(null)

  useEffect(() => {
    setState(prev => ({
      ...prev,
      isConnected,
      eoaAddress: address ?? null,
      ...(isConnected ? {} : { delegation: null, isDelegationActive: false, delegationExpiresAt: null, smartAccountAddress: null }),
    }))
  }, [address, isConnected])

  // Derive counterfactual smart account address whenever the wallet connects
  useEffect(() => {
    if (!address || !publicClient || !walletClient) {
      setState(prev => ({ ...prev, smartAccountAddress: null }))
      return
    }

    let cancelled = false

    const deriveSmartAccount = async () => {
      try {
        const environment = getDeleGatorEnvironment(APP_CONFIG.defaultChainId)
        const smartAccount = await toMetaMaskSmartAccount({
          client: publicClient,
          implementation: Implementation.Hybrid,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          signer: { walletClient: walletClient as any },
          deployParams: [address, [], [], []],
          deploySalt: '0x0000000000000000000000000000000000000000000000000000000000000001',
          environment,
        })
        if (!cancelled) {
          setState(prev => ({ ...prev, smartAccountAddress: smartAccount.address }))
        }
      } catch {
        // Non-critical — address display degrades gracefully
      }
    }

    void deriveSmartAccount()
    return () => { cancelled = true }
  }, [address, publicClient, walletClient])

  // Poll for delegation expiry every 30s
  useEffect(() => {
    if (!state.delegationExpiresAt) return
    const interval = setInterval(() => {
      const now = Math.floor(Date.now() / 1000)
      if (state.delegationExpiresAt && now >= state.delegationExpiresAt) {
        setState(prev => ({
          ...prev,
          isDelegationActive: false,
          delegation: null,
          delegationExpiresAt: null,
        }))
      }
    }, 30_000)
    return () => clearInterval(interval)
  }, [state.delegationExpiresAt])

  const grantPermission = useCallback(async () => {
    if (!address) return
    setIsGranting(true)
    setGrantError(null)
    try {
      const delegation = await requestAdvancedPermissions(address)
      setState(prev => ({
        ...prev,
        delegation,
        isDelegationActive: true,
        delegationExpiresAt: delegation.expiry,
      }))
    } catch (err) {
      // MetaMask throws plain RPC error objects {code, message}, not Error instances
      const message =
        err instanceof Error ? err.message
        : typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Permission request failed'
      setGrantError(message)
    } finally {
      setIsGranting(false)
    }
  }, [address])

  const revokeDelegation = useCallback(() => {
    setState(prev => ({
      ...prev,
      delegation: null,
      isDelegationActive: false,
      delegationExpiresAt: null,
    }))
  }, [])

  const minutesRemaining = state.delegationExpiresAt
    ? Math.max(0, Math.floor((state.delegationExpiresAt - Math.floor(Date.now() / 1000)) / 60))
    : null

  return {
    ...state,
    isGranting,
    grantError,
    minutesRemaining,
    grantPermission,
    revokeDelegation,
  }
}

export type UseSmartAccountReturn = ReturnType<typeof useSmartAccount>
