function generateInvoiceSummary(arr, cust) {
  if (!Array.isArray(arr) || arr.length == 0) {
    return "No items"
  }

  var lines = []
  var t = 0
  for (var i = 0; i < arr.length; i++) {
    var x = arr[i]
    var sub = x.price * x.qty
    t = t + sub
    var pStr = "Rp " + Math.round(x.price).toLocaleString("id-ID")
    var sStr = "Rp " + Math.round(sub).toLocaleString("id-ID")
    lines.push((i + 1) + ". " + x.name + " x" + x.qty + " @ " + pStr + " = " + sStr)
  }

  var tax = t * 0.11
  var finalTotal = t + tax
  var subStr = "Rp " + Math.round(t).toLocaleString("id-ID")
  var taxStr = "Rp " + Math.round(tax).toLocaleString("id-ID")
  var totStr = "Rp " + Math.round(finalTotal).toLocaleString("id-ID")

  var header = "INVOICE - " + (cust ? cust : "Guest")
  lines.unshift(header)
  lines.push("Subtotal: " + subStr)
  lines.push("Tax (11%): " + taxStr)
  lines.push("Total: " + totStr)

  return lines.join("\n")
}

function generateReceiptLine(itemName, qty, price) {
  var total = qty * price
  var pText = "Rp " + Math.round(price).toLocaleString("id-ID")
  var tText = "Rp " + Math.round(total).toLocaleString("id-ID")
  return itemName + " (" + qty + "x @ " + pText + ") => " + tText
}

module.exports = { generateInvoiceSummary, generateReceiptLine }
