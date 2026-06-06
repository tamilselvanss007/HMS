import bcrypt from 'bcrypt';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/tokens.js';
import { unauthorized } from '../utils/http.js';

function isLocked(lockedUntil) {
  return lockedUntil && new Date(lockedUntil).getTime() > Date.now();
}

export async function loginWithPassword(emailOrPhone, password) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.email, u.phone, u.password_hash, u.failed_login_attempts, u.locked_until, u.status, r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE (u.email = ? OR u.phone = ?)
     LIMIT 1`,
    [emailOrPhone, emailOrPhone]
  );

  if (!rows.length) {
    throw unauthorized('Invalid credentials');
  }

  const user = rows[0];
  if (user.status !== 'active') {
    throw unauthorized('User is not active');
  }

  if (isLocked(user.locked_until)) {
    throw unauthorized('Account is temporarily locked');
  }

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    const attempts = Number(user.failed_login_attempts || 0) + 1;
    let lockedUntil = null;
    if (attempts >= env.lockMaxAttempts) {
      lockedUntil = new Date(Date.now() + env.lockMinutes * 60 * 1000);
    }

    await pool.execute(
      `UPDATE users
       SET failed_login_attempts = ?, locked_until = ?
       WHERE id = ?`,
      [attempts, lockedUntil, user.id]
    );

    throw unauthorized('Invalid credentials');
  }

  const payload = { userId: user.id, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await pool.execute(
    `UPDATE users
     SET failed_login_attempts = 0,
         locked_until = NULL,
         refresh_token_hash = ?,
         last_login_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [hashToken(refreshToken), user.id]
  );

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, email: user.email, phone: user.phone, role: user.role }
  };
}

export async function refreshSession(refreshToken) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (_err) {
    throw unauthorized('Invalid refresh token');
  }

  const [rows] = await pool.execute(
    `SELECT u.id, u.email, u.phone, u.refresh_token_hash, u.status, r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = ?
     LIMIT 1`,
    [payload.userId]
  );

  if (!rows.length || rows[0].status !== 'active') {
    throw unauthorized('User not available');
  }

  const user = rows[0];
  const incomingHash = hashToken(refreshToken);
  if (!user.refresh_token_hash || user.refresh_token_hash !== incomingHash) {
    throw unauthorized('Refresh token mismatch');
  }

  const nextPayload = { userId: user.id, role: user.role };
  const accessToken = signAccessToken(nextPayload);
  const nextRefresh = signRefreshToken(nextPayload);

  await pool.execute(
    `UPDATE users
     SET refresh_token_hash = ?
     WHERE id = ?`,
    [hashToken(nextRefresh), user.id]
  );

  return {
    accessToken,
    refreshToken: nextRefresh,
    user: { id: user.id, email: user.email, phone: user.phone, role: user.role }
  };
}

export async function logoutUser(userId) {
  await pool.execute(
    `UPDATE users
     SET refresh_token_hash = NULL
     WHERE id = ?`,
    [userId]
  );
}
