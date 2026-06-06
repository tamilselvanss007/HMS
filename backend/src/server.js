import app from './app.js';
import { pool } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  try {
    const connection = await pool.getConnection();
    try {
      await connection.query('SELECT 1');
      // eslint-disable-next-line no-console
      console.log(
        `Connected to MySQL ${env.db.user}@${env.db.host}:${env.db.port}/${env.db.database}`
      );
    } finally {
      connection.release();
    }

    app.listen(env.port, () => {
      // eslint-disable-next-line no-console
      console.log(`HMS backend listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to start server:', err.message);
    console.error(
      `Check MySQL settings in .env: host=${env.db.host}, port=${env.db.port}, database=${env.db.database}, user=${env.db.user}`
    );
    process.exit(1);
  }
}

start();
