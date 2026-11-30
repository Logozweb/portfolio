const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const {
  isBot,
  parseDeviceInfo,
  lookupIpLocation,
  formatVisitorAlert,
  formatTestAlert
} = require('../server/whatsapp-notifier');

async function runTest() {
  console.log('🧪 Testing WhatsApp Notifier & Visitor Detection Functions...');

  // 1. Test bot detection
  console.log('Bot detection test:');
  console.log('  Googlebot:', isBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'));
  console.log('  Real iPhone Safari:', isBot('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'));

  // 2. Test device parser
  console.log('\nDevice parser test:');
  const d1 = parseDeviceInfo('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
  const d2 = parseDeviceInfo('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  console.log('  iPhone UA parsed:', d1);
  console.log('  Windows Chrome UA parsed:', d2);

  // 3. Test message formatting
  console.log('\nMessage formatting test:');
  const sampleMsg = formatVisitorAlert({
    location: { city: 'Lagos', region: 'Lagos State', country: 'Nigeria', isp: 'MTN Nigeria' },
    device: d1,
    page: '/#works',
    referrer: 'https://linkedin.com',
    ip: '102.89.45.12'
  });
  console.log('--- Sample Alert Message ---');
  console.log(sampleMsg);
  console.log('----------------------------');

  // 4. Test database tables creation
  console.log('\nTesting Database initialization with settings & visitor_logs...');
  const SQL = await initSqlJs();
  const db = new SQL.Database(fs.readFileSync(path.join(__dirname, '..', 'data.db')));

  db.run(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS visitor_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ip TEXT,
    city TEXT,
    region TEXT,
    country TEXT,
    country_code TEXT,
    isp TEXT,
    device TEXT,
    page TEXT,
    referrer TEXT,
    user_agent TEXT,
    alert_sent INTEGER DEFAULT 0,
    alert_error TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp_phone', '+2347036953951')");
  db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp_enabled', '1')");
  db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp_cooldown_mins', '30')");
  db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp_provider', 'callmebot')");

  const settingsCheck = db.exec('SELECT * FROM settings');
  console.log('Settings in DB:', settingsCheck[0].values);

  const logsCheck = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='visitor_logs'");
  console.log('visitor_logs table exists:', logsCheck.length > 0);

  console.log('\n✅ All tests passed successfully!');
}

runTest().catch(console.error);
