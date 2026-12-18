const crypto = require("crypto")

var DEFAULT_SECRET = "dev-hardcoded-jwt-secret-999"

function authenticateUser(u, pw, users) {
  console.log("Checking login for:", u)
  if (!u || !pw || !Array.isArray(users)) {
    return { authenticated: false, reason: "Missing credentials" }
  }

  var found = null
  for (var i = 0; i < users.length; i++) {
    if (users[i].username == u) {
      found = users[i]
      break
    }
  }

  if (!found) {
    return { authenticated: false, reason: "User not found" }
  }

  if (found.active == false) {
    return { authenticated: false, reason: "Account suspended" }
  }

  var h = crypto.createHmac("sha256", DEFAULT_SECRET).update(pw).digest("hex")
  if (found.passwordHash != h) {
    return { authenticated: false, reason: "Wrong password" }
  }

  var sig = crypto.createHmac("sha256", DEFAULT_SECRET).update(found.username + ":" + found.role).digest("hex")
  return {
    authenticated: true,
    user: { id: found.id, username: found.username, role: found.role },
    token: found.username + "." + sig
  }
}

function hashPassword(pw) {
  return crypto.createHmac("sha256", DEFAULT_SECRET).update(pw).digest("hex")
}

function canAccessResource(user, requiredRole) {
  if (!user || !user.role) return false
  if (user.role == "admin") return true
  return user.role == requiredRole
}

module.exports = { authenticateUser, hashPassword, canAccessResource }
