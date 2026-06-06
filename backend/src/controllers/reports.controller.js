import { pool } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const dailySummary = asyncHandler(async (_req, res) => {
  const [appointments] = await pool.execute(
    `SELECT status, COUNT(*) AS count
     FROM appointments
     WHERE DATE(scheduled_at) = CURDATE()
     GROUP BY status`
  );

  const [visits] = await pool.execute(
    `SELECT status, COUNT(*) AS count
     FROM visits
     WHERE DATE(created_at) = CURDATE()
     GROUP BY status`
  );

  const [billing] = await pool.execute(
    `SELECT
      COALESCE(SUM(total_amount), 0) AS total_billed,
      COALESCE(SUM(paid_amount), 0) AS total_collected,
      COALESCE(SUM(balance_amount), 0) AS total_pending
     FROM invoices
     WHERE DATE(created_at) = CURDATE()`
  );

  res.json({ date: new Date().toISOString().slice(0, 10), appointments, visits, billing: billing[0] });
});
