/**
 * Reset or change admin credentials directly in the database.
 * Usage:
 *   node scripts/reset-admin.js [username] [password] [email]
 * Example:
 *   node scripts/reset-admin.js admin MySecurePass123! paulvictor433@gmail.com
 */

const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data.db');

async function main() {
  const username = process.argv[2] || 'admin';
  const password = process.argv[3] || 'PaulAdisa2026!';
  const email = process.argv[4] || 'paulvictor433@gmail.com';

  if (!fs.existsSync(DB_PATH)) {
    console.error(`Error: Database file not found at ${DB_PATH}`);
    process.exit(1);
  }

  const SQL = await initSqlJs();
  const buffer = fs.readFileSync(DB_PATH);
  const db = new SQL.Database(buffer);

  const hash = await bcrypt.hash(password, 12);

  const check = db.exec('SELECT id FROM users LIMIT 1');
  if (check.length === 0 || check[0].values.length === 0) {
    db.run(
      'INSERT INTO users (username, password_hash, email) VALUES (?, ?, ?)',
      [username, hash, email]
    );
  } else {
    const id = check[0].values[0][0];
    db.run(
      'UPDATE users SET username = ?, password_hash = ?, email = ? WHERE id = ?',
      [username, hash, email, id]
    );
  }

  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));

  console.log('✅ Admin credentials updated successfully in data.db:');
  console.log(`   Username : ${username}`);
  console.log(`   Email    : ${email}`);
  console.log(`   Password : ${password}`);
}

main().catch((err) => {
  console.error('Failed to reset admin credentials:', err);
  process.exit(1);
});
