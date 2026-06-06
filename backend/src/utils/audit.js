import { pool } from '../config/db.js';

export async function writeAuditLog({ actorUserId, entity, entityId = null, action, ipAddress, userAgent, meta = null }) {
  await pool.execute(
    `INSERT INTO audit_logs (actor_user_id, entity, entity_id, action, ip_address, user_agent, meta)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [actorUserId || null, entity, entityId, action, ipAddress || null, userAgent || null, meta ? JSON.stringify(meta) : null]
  );
}
