const { processOrder, processOrderBatch } = require('../src/orderProcessor');
const { authenticateUser, hashPassword, canAccessResource } = require('../src/authService');
const { generateInvoiceSummary, generateReceiptLine } = require('../src/invoiceReport');

describe('Order, Auth, and Invoice Modules', () => {
  test('processOrder computes discount, tax, and free shipping cleanly', () => {
    const res = processOrder(
      { items: [{ name: 'Book', price: 30000, qty: 2 }] },
      { name: 'Febri', tier: 'gold' },
      'HEMAT10'
    );
    expect(res.ok).toBe(true);
    expect(res.subtotal).toBe(60000);
    expect(res.discount).toBe(6000);
    expect(res.shipping).toBe(0);
    expect(res.tax).toBe(5940);
    expect(res.total).toBe(59940);
    expect(res.priority).toBe('REGULER');
  });

  test('processOrderBatch processes multiple orders', () => {
    const results = processOrderBatch(
      [{ items: [{ name: 'Keyboard', price: 250000, qty: 1 }], coupon: 'SUPER30' }],
      { name: 'Dwi', tier: 'regular' }
    );
    expect(results).toHaveLength(1);
    expect(results[0].ok).toBe(true);
    expect(results[0].discount).toBe(75000);
    expect(results[0].priority).toBe('CEPAT');
  });

  test('authenticateUser verifies matching hashed credentials and roles', () => {
    const users = [
      { id: 1, username: 'febri', passwordHash: hashPassword('pass123'), role: 'student', active: true },
    ];
    const auth = authenticateUser('febri', 'pass123', users);
    expect(auth.authenticated).toBe(true);
    expect(auth.user.username).toBe('febri');
    expect(canAccessResource(auth.user, 'student')).toBe(true);
    expect(canAccessResource(auth.user, 'admin')).toBe(false);

    const fail = authenticateUser('febri', 'wrong', users);
    expect(fail.authenticated).toBe(false);
  });

  test('generateInvoiceSummary and generateReceiptLine format totals properly', () => {
    const report = generateInvoiceSummary(
      [{ name: 'Keyboard', price: 100000, qty: 1 }],
      'Febri Dwi'
    );
    expect(report).toContain('INVOICE - Febri Dwi');
    expect(report).toContain('Subtotal:');
    expect(report).toContain('Tax (11%):');
    expect(report).toContain('Total:');

    const line = generateReceiptLine('Mouse', 2, 50000);
    expect(line).toContain('Mouse (2x @');
  });
});
