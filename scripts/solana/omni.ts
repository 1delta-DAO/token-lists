// @ts-ignore-next-line
import * as fs from 'fs'
import { OmniCurrencyList } from '../utils/types'

/**
 * Folds `solana.json` into the omni list (`omni-list.json`), the cross-chain
 * asset groups the frontend's bridge picker is built from.
 *
 * `solana.json` already speaks the omni vocabulary: `solana.ts` joins a mint
 * to the group our EVM lists publish whenever CoinGecko says it is the same
 * asset (USDC → `USDC`, wSOL → `SOL`, the Ondo book, …) and scopes everything
 * else to `<name>::<symbol>::solana`. So the merge is mechanical — every token
 * is appended to its `assetGroup`, creating the group when it is Solana-only.
 *
 * Solana is never run through the generic list pipeline: that lower-cases
 * addresses, and a base58 mint's case IS the address. Entries keep the mint
 * verbatim. Native SOL keeps the API's spelling (`1111…1111`) and the
 * `native` tag, like the zero-address entries injected for EVM chains, and
 * names the `SOL` group (which otherwise reads "Wrapped SOL (Wormhole)").
 *
 * Idempotent: Solana entries already in `omnis` are dropped first, so the
 * standalone run (`npm run solana:omni`) can patch a published omni list
 * without a full `generate` (`omniCli.ts`).
 */

const SOLANA = 'solana'

export function mergeSolanaIntoOmnis(omnis: OmniCurrencyList, solanaListPath: string): number {
  // drop a previous merge (and any group it alone created)
  for (const [id, group] of Object.entries(omnis)) {
    const kept = group.currencies.filter((c: any) => String(c.chainId) !== SOLANA)
    if (kept.length === group.currencies.length) continue
    if (kept.length === 0) delete omnis[id]
    else omnis[id].currencies = kept
  }

  // a bare checkout has no solana.json — Solana is then simply absent
  if (!fs.existsSync(solanaListPath)) return 0
  const list: Record<string, any> = JSON.parse(fs.readFileSync(solanaListPath, 'utf8')).list ?? {}
  let added = 0
  for (const t of Object.values(list)) {
    const assetGroup: string | undefined = t?.assetGroup
    if (!assetGroup || !t.address || typeof t.decimals !== 'number') continue
    const isNative = t.props?.isNative === true
    const entry = {
      decimals: t.decimals,
      name: t.name,
      address: t.address,
      symbol: t.symbol,
      chainId: SOLANA,
      logoURI: t.logoURI,
      ...(t.props && Object.keys(t.props).length > 0 && { props: t.props }),
      ...(isNative && { tags: ['native'] }),
    }
    if (!omnis[assetGroup]) {
      // @ts-ignore — the group takes its name from its first (only) currency
      omnis[assetGroup] = { id: assetGroup, name: t.name, symbol: t.symbol, logoURI: t.logoURI, currencies: [] }
    }
    const group = omnis[assetGroup]
    if (isNative) {
      // the gas asset names its group, as the EVM native injection does
      group.name = t.name
      group.symbol = t.symbol
      group.logoURI = t.logoURI
    }
    group.currencies.push(entry as any)
    added++
  }
  return added
}
