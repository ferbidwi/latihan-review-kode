// Order processing module (legacy unstandardized baseline >50 lines)
function processOrder(o, c, coupon) {
  console.log("Processing order...")
  var subtotal = 0
  if (!o || !Array.isArray(o.items) || o.items.length == 0) {
    return { ok: false, error: "Empty order" }
  }

  for (var i = 0; i < o.items.length; i++) {
    var it = o.items[i]
    if (!it || typeof it.price != "number" || it.price < 0 || it.qty <= 0) {
      return { ok: false, error: "Invalid item" }
    }
    subtotal = subtotal + it.price * it.qty
  }

  var discount = 0
  if (coupon == "HEMAT10") {
    discount = subtotal * 0.1
  } else if (coupon == "VIP20") {
    discount = subtotal * 0.2
  } else if (coupon == "SUPER30" && subtotal >= 200000) {
    discount = subtotal * 0.3
  } else if (c && c.tier == "gold") {
    discount = subtotal * 0.05
  } else if (c && c.tier == "platinum") {
    discount = subtotal * 0.08
  }

  var afterDiscount = subtotal - discount
  var tax = afterDiscount * 0.11
  var shipping = 15000
  if (afterDiscount >= 50000) {
    shipping = 0
  }

  var grandTotal = Math.round(afterDiscount + tax + shipping)
  var label = "REGULER"
  if (grandTotal >= 250000) {
    label = "PRIORITAS"
  } else if (grandTotal >= 150000) {
    label = "CEPAT"
  }

  var summary = "Order total Rp " + grandTotal
  if (c && c.name) {
    summary = summary + " (" + c.name + ")"
  }

  console.log("Done:", summary)
  return {
    ok: true,
    subtotal: subtotal,
    discount: Math.round(discount),
    tax: Math.round(tax),
    shipping: shipping,
    total: grandTotal,
    priority: label,
    summary: summary
  }
}

function processOrderBatch(list, c) {
  var out = []
  for (var k = 0; k < list.length; k++) {
    out.push(processOrder(list[k], c, list[k].coupon))
  }
  return out
}

module.exports = { processOrder, processOrderBatch }
