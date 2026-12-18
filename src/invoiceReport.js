const TAX_RATE = 0.11;
const TAX_PERCENT_LABEL = 11;
const CURRENCY_PREFIX = 'Rp ';
const LOCALE_ID = 'id-ID';

/**
 * Format numeric amount into Indonesian Rupiah display string.
 * @param {number} amount - Monetary value to format.
 * @returns {string} Formatted currency string.
 */
function formatRupiah(amount) {
  const safeValue = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${CURRENCY_PREFIX}${safeValue.toLocaleString(LOCALE_ID)}`;
}

/**
 * Generate a multiline invoice summary with subtotal, tax, and grand total.
 * @param {Array<{name: string, price: number, qty: number}>} items - Line items.
 * @param {string} [customerName] - Customer name shown in header.
 * @returns {string} Formatted text invoice.
 */
function generateInvoiceSummary(items, customerName) {
  if (!Array.isArray(items) || items.length === 0) {
    return 'No items';
  }

  let subtotal = 0;
  const lines = items.map((item, idx) => {
    const lineTotal = item.price * item.qty;
    subtotal += lineTotal;
    const unitPriceText = formatRupiah(item.price);
    const lineTotalText = formatRupiah(lineTotal);
    return `${idx + 1}. ${item.name} x${item.qty} @ ${unitPriceText} = ${lineTotalText}`;
  });

  const tax = subtotal * TAX_RATE;
  const finalTotal = subtotal + tax;
  const resolvedCustomer = customerName || 'Guest';

  return [
    `INVOICE - ${resolvedCustomer}`,
    ...lines,
    `Subtotal: ${formatRupiah(subtotal)}`,
    `Tax (${TAX_PERCENT_LABEL}%): ${formatRupiah(tax)}`,
    `Total: ${formatRupiah(finalTotal)}`,
  ].join('\n');
}

/**
 * Format a single compact receipt line for one purchased item.
 * @param {string} itemName - Name of the product.
 * @param {number} qty - Quantity purchased.
 * @param {number} price - Unit price in IDR.
 * @returns {string} Formatted receipt line.
 */
function generateReceiptLine(itemName, qty, price) {
  const lineTotal = qty * price;
  return `${itemName} (${qty}x @ ${formatRupiah(price)}) => ${formatRupiah(lineTotal)}`;
}

module.exports = {
  formatRupiah,
  generateInvoiceSummary,
  generateReceiptLine,
};
