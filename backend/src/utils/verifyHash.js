/**
 * Diagnostic script — verifies bcrypt hashes in DB are correct.
 * Run: node src/utils/verifyHash.js
 */
import bcrypt from 'bcrypt';
import { pool } from '../config/db.js';

const TEST_USERS = [
  { emailOrPhone: 'admin@hms.local',      password: 'Admin@123' },
  { emailOrPhone: 'doctor@hms.local',     password: 'Doctor@123' },
  { emailOrPhone: 'reception@hms.local',  password: 'Reception@123' }
];

async function verify() {
  console.log('\n🔑  Bcrypt Hash Verification\n' + '─'.repeat(50));

  for (const { emailOrPhone, password } of TEST_USERS) {
    const [rows] = await pool.execute(
      `SELECT u.id, u.email, u.password_hash, u.status, u.failed_login_attempts,
              u.locked_until, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE (u.email = ? OR u.phone = ?) LIMIT 1`,
      [emailOrPhone, emailOrPhone]
    );

    if (!rows.length) {
      console.log(`❌  ${emailOrPhone}  → NOT FOUND IN DB`);
      continue;
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    const locked = user.locked_until && new Date(user.locked_until) > new Date();

    console.log(`\n👤  ${user.email}`);
    console.log(`    Role    : ${user.role}`);
    console.log(`    Status  : ${user.status}`);
    console.log(`    Hash OK : ${match ? '✅ YES' : '❌ NO'}`);
    console.log(`    Locked  : ${locked ? `⚠️  YES (until ${user.locked_until})` : '✅ NO'}`);
    console.log(`    Failures: ${user.failed_login_attempts}`);

    if (!match) {
      console.log(`    ⚠️  Hash mismatch — re-hashing password now...`);
      const rounds = Number(process.env.BCRYPT_ROUNDS || 12);
      const newHash = await bcrypt.hash(password, rounds);
      await pool.execute(
        `UPDATE users SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL WHERE id = ?`,
        [newHash, user.id]
      );
      console.log(`    ✅  Password re-hashed and saved for ${user.email}`);
    }

    if (locked) {
      console.log(`    🔓  Unlocking account...`);
      await pool.execute(
        `UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?`,
        [user.id]
      );
      console.log(`    ✅  Account unlocked for ${user.email}`);
    }

    if (user.status !== 'active') {
      console.log(`    🔄  Setting status to active...`);
      await pool.execute(`UPDATE users SET status = 'active' WHERE id = ?`, [user.id]);
      console.log(`    ✅  Status set to active for ${user.email}`);
    }
  }

  console.log('\n' + '─'.repeat(50));
  console.log('✅  Verification complete. All issues fixed if any were found.\n');
}

verify()
  .catch(err => {
    console.error('❌  Verification error:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
