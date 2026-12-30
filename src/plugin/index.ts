/** DSH Host entry for SKU-04 S1. */

import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { createTools } from './tools.js'
import { openInvoiceTable } from './storage.js'

export const name = 'dsh-einvoice'
export const inject = ['tools', 'storageDomain']

export { parseAmountToFenBigInt, parseCnEinvoiceXmlV2 } from '../v2-cn-xml-parse.js'
export type { EinvoiceXmlFields } from '../v2-cn-xml-parse.js'

export async function apply(ctx: Context): Promise<void> {
  const baseDir =
    process.env.DSH_EINVOICE_HOME ??
    path.join(process.env.DSH_HOME ?? process.cwd(), 'storages', 'dsh-einvoice')
  const roots = (process.env.DSH_EINVOICE_INPUT_ROOTS ?? process.cwd())
    .split(path.delimiter)
    .map((entry) => entry.trim())
    .filter(Boolean)
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; uid?: number | null; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const table = await openInvoiceTable(ctx)
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const registerTools = () => {
    const disposers = createTools({ table, baseDir, inputRoots: roots }).map((tool) => ctx.tools.register(tool))
    return () => {
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        if (typeof disposers[i] === 'function') disposers[i]()
      }
    }
  }
  if (typeof ctx.effect === 'function') ctx.effect(registerTools, 'dsh-einvoice: tools')
  else registerTools()
}
