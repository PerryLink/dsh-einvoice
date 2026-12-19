export interface EinvoiceXmlFields {
  invoiceNumber: string;
  amountExTaxFen: number;
  taxFen: number;
  totalFen: number;
  amountExTaxFenBigInt: bigint;
  taxFenBigInt: bigint;
  totalFenBigInt: bigint;
  invoiceNumberValid20Digit: boolean;
}

function tagVal(xml: string, name: string): string {
  const m = new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i').exec(xml);
  return m?.[1]?.trim() ?? '';
}

/**
 * Exact decimal string to minor-unit (fen) BigInt parser with HALF_UP rounding.
 * Avoids IEEE-754 float drift on large tax/invoice amounts.
 */
export function parseAmountToFenBigInt(raw: string): bigint {
  const cleaned = raw.replace(/[,¥￥\s]/g, '');
  if (!cleaned) return 0n;
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) return 0n;
  const sign = match[1] === '-' ? -1n : 1n;
  const intPart = BigInt(match[2] ?? '0');
  const fracRaw = match[3] ?? '';
  const fracTwo = BigInt(fracRaw.slice(0, 2).padEnd(2, '0'));
  const roundUp = fracRaw.length > 2 && Number(fracRaw[2]) >= 5 ? 1n : 0n;
  return sign * (intPart * 100n + fracTwo + roundUp);
}

export function parseCnEinvoiceXmlV2(xml: string): {
  schema: 'DomainResult/v1';
  fields: EinvoiceXmlFields;
  arithmeticValid: boolean;
} {
  const invoiceNumber = tagVal(xml, 'Fphm') || tagVal(xml, 'InvoiceNumber');
  const amountExTaxFenBigInt = parseAmountToFenBigInt(tagVal(xml, 'Hjje') || tagVal(xml, 'TotalAmWithoutTax'));
  const taxFenBigInt = parseAmountToFenBigInt(tagVal(xml, 'Hjse') || tagVal(xml, 'TotalTaxAm'));
  const totalFenBigInt = parseAmountToFenBigInt(tagVal(xml, 'Jshj') || tagVal(xml, 'TotalTax-includedAmount'));

  const fields: EinvoiceXmlFields = {
    invoiceNumber,
    amountExTaxFen: Number(amountExTaxFenBigInt),
    taxFen: Number(taxFenBigInt),
    totalFen: Number(totalFenBigInt),
    amountExTaxFenBigInt,
    taxFenBigInt,
    totalFenBigInt,
    invoiceNumberValid20Digit: /^\d{20}$/.test(invoiceNumber),
  };

  return {
    schema: 'DomainResult/v1',
    fields,
    arithmeticValid: amountExTaxFenBigInt + taxFenBigInt === totalFenBigInt,
  };
}
