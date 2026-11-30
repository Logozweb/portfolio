const ftp = require('basic-ftp');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ENV_PATH = path.join(ROOT, '.env.deploy');

function loadEnv() {
  const content = fs.readFileSync(ENV_PATH, 'utf8');
  const env = {};
  content.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const idx = trimmed.indexOf('=');
    if (idx !== -1) {
      const key = trimmed.substring(0, idx).trim();
      const val = trimmed.substring(idx + 1).trim().replace(/^['"]|['"]$/g, '');
      env[key] = val;
    }
  });
  return env;
}

async function backup() {
  const env = loadEnv();
  const client = new ftp.Client();
  client.ftp.verbose = false;

  try {
    console.log(`🔌 Connecting to ${env.FTP_HOST} to download live data.db...`);
    await client.access({
      host: env.FTP_HOST,
      user: env.FTP_USER,
      password: env.FTP_PASSWORD,
      port: parseInt(env.FTP_PORT || '21'),
      secure: env.FTP_SECURE === 'true'
    });

    console.log('📂 Switching to /public_html/pauladisa.com ...');
    await client.cd('/public_html/pauladisa.com');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(ROOT, 'backup', `data_backup_cpanel_${timestamp}.db`);
    const latestBackup = path.join(ROOT, 'backup', 'data_cpanel_latest.db');

    console.log(`⬇️ Downloading data.db to ${backupFile} ...`);
    await client.downloadTo(backupFile, 'data.db');
    fs.copyFileSync(backupFile, latestBackup);

    const stats = fs.statSync(backupFile);
    console.log(`✅ Backup successfully created! Size: ${(stats.size / 1024).toFixed(2)} KB`);

    client.close();
  } catch (err) {
    console.error('❌ Backup failed:', err);
    client.close();
    process.exit(1);
  }
}

backup();
