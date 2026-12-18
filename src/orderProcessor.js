const TAX_RATE = 0.11;
const BASE_SHIPPING_FEE = 15000;
const FREE_SHIPPING_THRESHOLD = 50000;
const PRIORITAS_THRESHOLD = 250000;
const CEPAT_THRESHOLD = 150000;
const SUPER30_MIN_SUBTOTAL = 200000;
const SUPER30_RATE = 0.3;

const COUPON_RATES = {
  HEMAT10: 0.1,
  VIP20: 0.2,
};

const TIER_RATES = {
  gold: 0.05,
  platinum: 0.08,
};

/**
 * Validate items and compute order subtotal.
 * @param {Array<{name: string, price: number, qty: number}>} items - Order line items.
 * @returns {{ok: boolean, subtotal?: number, error?: string}} Validation outcome and subtotal.
 */
function calculateOrderSubtotal(items) {
  let subtotal = 0;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const invalidPrice = typeof item?.price !== 'number' || item.price < 0;
    const invalidQty = typeof item?.qty !== 'number' || item.qty <= 0;
    if (invalidPrice || invalidQty) {
      return { ok: false, error: 'Invalid item' };
    }
    subtotal += item.price * item.qty;
  }
  return { ok: true, subtotal };
}

/**
 * Compute discount based on coupon code or customer loyalty tier.
 * @param {number} subtotal - Gross order subtotal.
 * @param {{tier?: string}|null} customer - Customer profile.
 * @param {string|undefined} couponCode - Promotional coupon code.
 * @returns {number} Computed monetary discount.
 */
function calculateOrderDiscount(subtotal, customer, couponCode) {
  if (couponCode === 'SUPER30' && subtotal >= SUPER30_MIN_SUBTOTAL) {
    return subtotal * SUPER30_RATE;
  }
  if (couponCode && Object.prototype.hasOwnProperty.call(COUPON_RATES, couponCode)) {
    return subtotal * COUPON_RATES[couponCode];
  }
  if (
    customer &&
    customer.tier &&
    Object.prototype.hasOwnProperty.call(TIER_RATES, customer.tier)
  ) {
    return subtotal * TIER_RATES[customer.tier];
  }
  return 0;
}

/**
 * Determine shipping fee and delivery priority tier from totals.
 * @param {number} netAmount - Amount after discount before tax.
 * @returns {number} Shipping fee in IDR.
 */
function resolveShippingFee(netAmount) {
  if (netAmount >= FREE_SHIPPING_THRESHOLD) {
    return 0;
  }
  return BASE_SHIPPING_FEE;
}

/**
 * Classify delivery priority level from grand total.
 * @param {number} grandTotal - Final rounded order total.
 * @returns {string} Delivery priority tier.
 */
function resolvePriorityLabel(grandTotal) {
  if (grandTotal >= PRIORITAS_THRESHOLD) {
    return 'PRIORITAS';
  }
  if (grandTotal >= CEPAT_THRESHOLD) {
    return 'CEPAT';
  }
  return 'REGULER';
}

/**
 * Process a single customer order with validation, discount, tax, and shipping.
 * @param {{items?: Array}} order - Order payload containing line items.
 * @param {{name?: string, tier?: string}|null} customer - Customer metadata.
 * @param {string} [couponCode] - Optional coupon code.
 * @returns {object} Order calculation result or error status.
 */
function processOrder(order, customer, couponCode) {
  if (!order || !Array.isArray(order.items) || order.items.length === 0) {
    return { ok: false, error: 'Empty order' };
  }

  const subtotalResult = calculateOrderSubtotal(order.items);
  if (!subtotalResult.ok) {
    return subtotalResult;
  }

  const subtotal = subtotalResult.subtotal;
  const discount = calculateOrderDiscount(subtotal, customer, couponCode);
  const afterDiscount = subtotal - discount;
  const tax = afterDiscount * TAX_RATE;
  const shipping = resolveShippingFee(afterDiscount);
  const grandTotal = Math.round(afterDiscount + tax + shipping);
  const priority = resolvePriorityLabel(grandTotal);
  const customerSuffix = customer && customer.name ? ` (${customer.name})` : '';

  return {
    ok: true,
    subtotal,
    discount: Math.round(discount),
    tax: Math.round(tax),
    shipping,
    total: grandTotal,
    priority,
    summary: `Order total Rp ${grandTotal}${customerSuffix}`,
  };
}

/**
 * Process multiple orders for a single customer.
 * @param {Array<object>} orders - List of order payloads.
 * @param {{name?: string, tier?: string}|null} customer - Customer metadata.
 * @returns {Array<object>} Processed results for each order.
 */
function processOrderBatch(orders, customer) {
  if (!Array.isArray(orders)) {
    return [];
  }
  return orders.map((entry) => processOrder(entry, customer, entry?.coupon));
}

module.exports = {
  processOrder,
  processOrderBatch,
  calculateOrderDiscount,
  resolveShippingFee,
  resolvePriorityLabel,
};
