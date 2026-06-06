import { pool } from '../config/db.js';
import { verifyAccessToken } from '../utils/tokens.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Missing access token' });
    }

    const decoded = verifyAccessToken(token);
    const [rows] = await pool.execute(
      `SELECT u.id, u.email, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = ? AND u.status = 'active'`,
      [decoded.userId]
    );

    if (!rows.length) {
      return res.status(401).json({ message: 'Invalid user' });
    }

    req.user = rows[0];
    next();
  } catch (_err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
}

export function requirePermission(permissionCode) {
  return async (req, res, next) => {
    const [rows] = await pool.execute(
      `SELECT 1
       FROM users u
       JOIN roles r ON r.id = u.role_id
       JOIN role_permissions rp ON rp.role_id = r.id
       JOIN permissions p ON p.id = rp.permission_id
       WHERE u.id = ? AND p.code = ?
       LIMIT 1`,
      [req.user.id, permissionCode]
    );

    if (!rows.length) {
      return res.status(403).json({ message: 'Permission denied' });
    }

    next();
  };
}
