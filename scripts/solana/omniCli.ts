// @ts-ignore-next-line
import * as fs from 'fs'
// @ts-ignore-next-line
import * as path from 'path'
// @ts-ignore-next-line
import { fileURLToPath } from 'url'
import { OmniCurrencyList } from '../utils/types'
import { mergeSolanaIntoOmnis } from './omni'

/** `npm run solana:omni`: patch the published omni-list.json with solana.json, in place */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const omniPath = path.join(root, 'omni-list.json')
const omnis: OmniCurrencyList = JSON.parse(fs.readFileSync(omniPath, 'utf8'))
const added = mergeSolanaIntoOmnis(omnis, path.join(root, 'solana.json'))
fs.writeFileSync(omniPath, JSON.stringify(omnis))
console.log(`omni-list: ${added} Solana currencies merged`)
