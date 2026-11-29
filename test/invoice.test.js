var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function compare(order, expectedInvoice, expectedCheckout) {
  var printed = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(order.items, order.coupon);

  var { subtotal, discount, tax, cgst, sgst, total } = printed;
  assert.deepStrictEqual({
    subtotal, discount, tax, cgst, sgst, total,
    lines: printed.rows.map(function (row) {
      return { rate: row.gstPercent, gross: row.line, tax: row.lineTax };
    })
  }, expectedInvoice, 'printable invoice');

  assert.deepStrictEqual({
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    cgst: checkout.cgst,
    sgst: checkout.sgst,
    total: checkout.total,
    lines: checkout.lines.map(function (line) {
      return { rate: line.gstPercent, gross: line.gross, tax: line.tax };
    })
  }, expectedCheckout, 'checkout');
}

test('CURRENT BEHAVIOUR: #1001 invoice uses checkout rates for mixed HSNs', function () {
  // A missing stored gstRate lets checkout resolve each HSN.
  compare({
    id: 1001,
    coupon: '',
    items: [
      { name: 'Rice', price: 100, qty: 2, hsn: '1006' },
      { name: 'Ghee', price: 300, qty: 1, hsn: '0405' }
    ]
  }, {
    subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546,
    lines: [
      { rate: 5, gross: 200, tax: 10 },
      { rate: 12, gross: 300, tax: 36 }
    ]
  }, {
    subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546,
    lines: [
      { rate: 5, gross: 200, tax: 10 },
      { rate: 12, gross: 300, tax: 36 }
    ]
  });
});

test('CURRENT BEHAVIOUR: #1002 invoice applies SAVE10 before calculating GST', function () {
  compare({
    id: 1002,
    coupon: 'SAVE10',
    items: [{ name: 'Ghee', price: 300, qty: 2, hsn: '0405', gstRate: 12 }]
  }, {
    subtotal: 600, discount: 60, tax: 64.8, cgst: 32.4, sgst: 32.4, total: 604.8,
    lines: [{ rate: 12, gross: 600, tax: 64.8 }]
  }, {
    subtotal: 600, discount: 60, tax: 64.8, cgst: 32.4, sgst: 32.4, total: 604.8,
    lines: [{ rate: 12, gross: 600, tax: 64.8 }]
  });
});

test('CURRENT BEHAVIOUR: #1004 invoice honors the SAVE10 cap on 2240', function () {
  compare({
    id: 1004,
    coupon: 'SAVE10',
    items: [{ name: 'Tea', price: 560, qty: 4, hsn: '0902', gstRate: 18 }]
  }, {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2,
    lines: [{ rate: 18, gross: 2240, tax: 376.2 }]
  }, {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2,
    lines: [{ rate: 18, gross: 2240, tax: 376.2 }]
  });
});

test('CURRENT BEHAVIOUR: #1008 invoice and checkout agree at 18% without a coupon', function () {
  var expected = {
    subtotal: 400, discount: 0, tax: 72, cgst: 36, sgst: 36, total: 472,
    lines: [
      { rate: 18, gross: 200, tax: 36 },
      { rate: 18, gross: 200, tax: 36 }
    ]
  };
  compare({
    id: 1008,
    coupon: '',
    items: [
      { name: 'Tea', price: 100, qty: 2, hsn: '0902' },
      { name: 'Coffee', price: 200, qty: 1, hsn: '0901', gstRate: 18 }
    ]
  }, expected, expected);
});

test('invoice uses checkout GST and capped SAVE10 for a mixed-HSN order', function () {
  var order = {
    coupon: 'SAVE10',
    total: 2267.65,
    items: [
      { name: 'Rice', price: 160, qty: 7, hsn: '1006' },
      { name: 'Ghee', price: 560, qty: 2, hsn: '0405' }
    ]
  };
  var checkout = pricing.computeTotals(order.items, order.coupon);
  assert.equal(checkout.discount, 150);
  assert.equal(checkout.total, order.total);
  compare(order, {
    subtotal: 2240, discount: 150, tax: 177.65, cgst: 88.83, sgst: 88.82, total: 2267.65,
    lines: [
      { rate: 5, gross: 1120, tax: 52.25 },
      { rate: 12, gross: 1120, tax: 125.4 }
    ]
  }, {
    subtotal: 2240, discount: 150, tax: 177.65, cgst: 88.83, sgst: 88.82, total: 2267.65,
    lines: [
      { rate: 5, gross: 1120, tax: 52.25 },
      { rate: 12, gross: 1120, tax: 125.4 }
    ]
  });

  var html = invoice.render(order);
  assert.match(html, /Invoice Total<\/td><td class="r">₹2267\.65<\/td>/);
  assert.match(html, /Total GST\)<\/td><td class="r">₹177\.65<\/td>/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
