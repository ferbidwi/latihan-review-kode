const crypto = require('crypto');

/**
 * Resolve HMAC signing secret from explicit override or environment variable.
 * Fails fast if no secret is configured to prevent insecure fallback keys.
 * @param {string} [providedSecret] - Optional runtime secret override.
 * @returns {string} Active HMAC secret key.
 */
function getAuthSecret(providedSecret) {
  const secret = providedSecret || process.env.AUTH_SECRET;
  if (!secret || typeof secret !== 'string' || secret.trim().length === 0) {
    throw new Error('AUTH_SECRET environment variable is required');
  }
  return secret;
}

/**
 * Compute deterministic HMAC-SHA256 password hash.
 * @param {string} password - Raw plaintext password.
 * @param {string} [providedSecret] - Optional HMAC secret override.
 * @returns {string} Hex-encoded HMAC digest.
 */
function hashPassword(password, providedSecret) {
  const secret = getAuthSecret(providedSecret);
  return crypto.createHmac('sha256', secret).update(password).digest('hex');
}

/**
 * Authenticate user credentials against registered user records.
 * @param {string} username - Submitted username.
 * @param {string} password - Submitted raw password.
 * @param {Array<object>} users - User repository collection.
 * @param {string} [providedSecret] - Optional HMAC secret override.
 * @returns {{authenticated: boolean, user?: object, token?: string, reason?: string}} Auth outcome.
 */
function authenticateUser(username, password, users, providedSecret) {
  if (!username || !password || !Array.isArray(users)) {
    return { authenticated: false, reason: 'Missing credentials' };
  }

  const matchedUser = users.find((candidate) => candidate.username === username);
  if (!matchedUser) {
    return { authenticated: false, reason: 'User not found' };
  }

  if (matchedUser.active === false) {
    return { authenticated: false, reason: 'Account suspended' };
  }

  const expectedHash = hashPassword(password, providedSecret);
  if (matchedUser.passwordHash !== expectedHash) {
    return { authenticated: false, reason: 'Wrong password' };
  }

  const secret = getAuthSecret(providedSecret);
  const payload = `${matchedUser.username}:${matchedUser.role}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  return {
    authenticated: true,
    user: { id: matchedUser.id, username: matchedUser.username, role: matchedUser.role },
    token: `${matchedUser.username}.${signature}`,
  };
}

/**
 * Check whether an authenticated user satisfies a required RBAC role.
 * @param {{role?: string}|null} user - Authenticated user payload.
 * @param {string} requiredRole - Target permission role.
 * @returns {boolean} True when authorized.
 */
function canAccessResource(user, requiredRole) {
  if (!user || !user.role) {
    return false;
  }
  if (user.role === 'admin') {
    return true;
  }
  return user.role === requiredRole;
}

module.exports = {
  getAuthSecret,
  authenticateUser,
  hashPassword,
  canAccessResource,
};
