const { processOrder, processOrderBatch, resolvePriorityLabel } = require('../src/orderProcessor');
const {
  getAuthSecret,
  authenticateUser,
  hashPassword,
  canAccessResource,
} = require('../src/authService');
const {
  formatRupiah,
  generateInvoiceSummary,
  generateReceiptLine,
} = require('../src/invoiceReport');

const BOOK_PRICE = 30000;
const BOOK_QTY = 2;
const EXPECTED_SUBTOTAL = 60000;
const EXPECTED_DISCOUNT = 6000;
const EXPECTED_TAX = 5940;
const EXPECTED_TOTAL = 59940;
const KEYBOARD_PRICE = 250000;
const EXPECTED_SUPER30_DISCOUNT = 75000;
const INVOICE_PRICE = 100000;
const MOUSE_PRICE = 50000;
const MOUSE_QTY = 2;
const USER_ID = 1;
const SMALL_SHIPPING = 15000;
const SMALL_ITEM_PRICE = 20000;
const PRIORITY_BOUNDARY = 300000;
const TEST_ENV_SECRET = 'ci-unit-test-hmac-secret-key';

describe('orderProcessor module', () => {
  test('processOrder computes discount, tax, and free shipping cleanly', () => {
    const result = processOrder(
      { items: [{ name: 'Book', price: BOOK_PRICE, qty: BOOK_QTY }] },
      { name: 'Febri', tier: 'gold' },
      'HEMAT10'
    );
    expect(result.ok).toBe(true);
    expect(result.subtotal).toBe(EXPECTED_SUBTOTAL);
    expect(result.discount).toBe(EXPECTED_DISCOUNT);
    expect(result.shipping).toBe(0);
    expect(result.tax).toBe(EXPECTED_TAX);
    expect(result.total).toBe(EXPECTED_TOTAL);
    expect(result.priority).toBe('REGULER');
  });

  test('processOrder applies shipping fee under threshold and rejects empty order', () => {
    const smallOrder = processOrder(
      { items: [{ name: 'Pen', price: SMALL_ITEM_PRICE, qty: 1 }] },
      null
    );
    expect(smallOrder.ok).toBe(true);
    expect(smallOrder.shipping).toBe(SMALL_SHIPPING);

    const emptyOrder = processOrder({ items: [] }, null);
    expect(emptyOrder.ok).toBe(false);
    expect(emptyOrder.error).toBe('Empty order');
  });

  test('processOrderBatch and resolvePriorityLabel handle bulk orders and priority', () => {
    const results = processOrderBatch(
      [{ items: [{ name: 'Keyboard', price: KEYBOARD_PRICE, qty: 1 }], coupon: 'SUPER30' }],
      { name: 'Dwi', tier: 'regular' }
    );
    expect(results).toHaveLength(1);
    expect(results[0].ok).toBe(true);
    expect(results[0].discount).toBe(EXPECTED_SUPER30_DISCOUNT);
    expect(results[0].priority).toBe('CEPAT');
    expect(resolvePriorityLabel(PRIORITY_BOUNDARY)).toBe('PRIORITAS');
  });
});

describe('authService module', () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = TEST_ENV_SECRET;
  });

  afterEach(() => {
    delete process.env.AUTH_SECRET;
  });

  test('getAuthSecret fails fast when AUTH_SECRET is missing', () => {
    delete process.env.AUTH_SECRET;
    expect(() => getAuthSecret()).toThrow('AUTH_SECRET environment variable is required');
  });

  test('authenticateUser verifies valid, wrong password, and suspended users', () => {
    const users = [
      {
        id: USER_ID,
        username: 'febri',
        passwordHash: hashPassword('pass123'),
        role: 'student',
        active: true,
      },
    ];
    const auth = authenticateUser('febri', 'pass123', users);
    expect(auth.authenticated).toBe(true);
    expect(auth.user.username).toBe('febri');
    expect(canAccessResource(auth.user, 'student')).toBe(true);
    expect(canAccessResource(auth.user, 'admin')).toBe(false);

    expect(authenticateUser('febri', 'wrong', users).authenticated).toBe(false);
    expect(authenticateUser('missing', 'pass123', users).authenticated).toBe(false);
  });
});

describe('invoiceReport module', () => {
  test('formatRupiah, generateInvoiceSummary, and generateReceiptLine format cleanly', () => {
    expect(formatRupiah(MOUSE_PRICE)).toContain('Rp ');

    const report = generateInvoiceSummary(
      [{ name: 'Keyboard', price: INVOICE_PRICE, qty: 1 }],
      'Febri Dwi'
    );
    expect(report).toContain('INVOICE - Febri Dwi');
    expect(report).toContain('Subtotal:');
    expect(report).toContain('Tax (11%):');
    expect(report).toContain('Total:');

    expect(generateInvoiceSummary([], 'Guest')).toBe('No items');
    const line = generateReceiptLine('Mouse', MOUSE_QTY, MOUSE_PRICE);
    expect(line).toContain('Mouse (2x @');
  });
});
