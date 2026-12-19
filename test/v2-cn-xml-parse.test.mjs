import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCnEinvoiceXmlV2 } from '../lib/v2-cn-xml-parse.js';

test('parseCnEinvoiceXmlV2 parses CN digital invoice XML and verifies fen arithmetic', () => {
  const res = parseCnEinvoiceXmlV2('<EInvoice><Fphm>260001</Fphm><Hjje>500.00</Hjje><Hjse>30.00</Hjse><Jshj>530.00</Jshj></EInvoice>');
  assert.equal(res.schema, 'DomainResult/v1');
  assert.equal(res.arithmeticValid, true);
  assert.equal(res.fields.totalFen, 53000);
  assert.equal(res.fields.totalFenBigInt, 53000n);
  assert.equal(res.fields.invoiceNumberValid20Digit, false);
});

test('parseCnEinvoiceXmlV2 validates 20-digit e-invoice numbers and avoids float drift via BigInt', () => {
  const res = parseCnEinvoiceXmlV2(
    '<EInvoice><Fphm>26112000000123456789</Fphm><Hjje>90071992547409.91</Hjje><Hjse>0.10</Hjse><Jshj>90071992547410.01</Jshj></EInvoice>'
  );
  assert.equal(res.fields.invoiceNumberValid20Digit, true);
  assert.equal(res.arithmeticValid, true);
  assert.equal(res.fields.totalFenBigInt, 9007199254741001n);
});
