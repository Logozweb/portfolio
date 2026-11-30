const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');
const ftp = require('basic-ftp');

const ROOT = path.join(__dirname, '..');
const ENV_PATH = path.join(ROOT, '.env.deploy');

// Parse .env.deploy manually without extra dependencies
function loadEnv() {
  if (!fs.existsSync(ENV_PATH)) {
    console.error('❌ Error: .env.deploy file not found.');
    console.log('👉 Please create .env.deploy using .env.deploy.example as a template:');
    console.log('   FTP_HOST=ftp.pauladisa.com');
    console.log('   FTP_USER=your_cpanel_username');
    console.log('   FTP_PASSWORD=your_password');
    console.log('   REMOTE_DIR=public_html');
    process.exit(1);
  }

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

async function runDeploy() {
  console.log('🚀 Starting Automated cPanel Deployment...');
  const env = loadEnv();

  const {
    FTP_HOST,
    FTP_USER,
    FTP_PASSWORD,
    FTP_PORT = '21',
    FTP_SECURE = 'false',
    REMOTE_DIR = 'public_html',
    SITE_URL = 'https://pauladisa.com'
  } = env;

  if (!FTP_HOST || !FTP_USER || !FTP_PASSWORD) {
    console.error('❌ Error: FTP_HOST, FTP_USER, and FTP_PASSWORD are required in .env.deploy');
    process.exit(1);
  }

  const zipPath = path.join(ROOT, 'cpanel-production-build.zip');
  if (!fs.existsSync(zipPath)) {
    console.log('📦 Building latest production package...');
    execSync('node scripts/package-cpanel.js', { stdio: 'inherit', cwd: ROOT });
  }

  const zipStats = fs.statSync(zipPath);
  const zipSizeMB = (zipStats.size / (1024 * 1024)).toFixed(2);
  console.log(`📦 Found deployment bundle: cpanel-production-build.zip (${zipSizeMB} MB)`);

  // Generate a one-time random security key for server-side unzipping
  const secretKey = crypto.randomBytes(16).toString('hex');
  const phpScriptContent = `<?php
if (!isset($_GET['key']) || $_GET['key'] !== '${secretKey}') {
    http_response_code(403);
    die('Forbidden');
}

$zip = new ZipArchive();
if ($zip->open('cpanel-production-build.zip') === TRUE) {
    $zip->extractTo(__DIR__);
    $zip->close();
    @unlink('cpanel-production-build.zip');
    @unlink(__FILE__);
    echo "SUCCESS_EXTRACTED";
} else {
    http_response_code(500);
    echo "ERROR_ZIP_OPEN_FAILED";
}
?>`;

  const helperFileName = `unzip_${Date.now()}.php`;
  const localHelperPath = path.join(ROOT, helperFileName);
  fs.writeFileSync(localHelperPath, phpScriptContent);

  const client = new ftp.Client();
  client.ftp.verbose = false;

  try {
    console.log(`🔌 Connecting to FTP host: ${FTP_HOST} (User: ${FTP_USER})...`);
    await client.access({
      host: FTP_HOST,
      user: FTP_USER,
      password: FTP_PASSWORD,
      port: parseInt(FTP_PORT),
      secure: FTP_SECURE === 'true'
    });
    console.log('✅ FTP Connected successfully!');

    // Navigate to remote directory
    console.log(`📂 Switching to remote directory: /${REMOTE_DIR}`);
    await client.ensureDir(REMOTE_DIR);

    // Track upload progress
    let lastLogged = 0;
    client.trackProgress(info => {
      const pct = Math.floor((info.bytes / zipStats.size) * 100);
      if (pct >= lastLogged + 10 || pct === 100) {
        lastLogged = pct;
        process.stdout.write(`⬆️ Uploading package: ${pct}%\r`);
      }
    });

    console.log('🚀 Uploading cpanel-production-build.zip...');
    await client.uploadFrom(zipPath, 'cpanel-production-build.zip');
    client.trackProgress(); // clear tracker
    console.log('\n✅ Package uploaded successfully!');

    console.log('🚀 Uploading extraction helper...');
    await client.uploadFrom(localHelperPath, helperFileName);
    console.log('✅ Extraction helper uploaded.');

    // Ensure tmp directory exists and touch restart.txt for Passenger
    try {
      await client.ensureDir('tmp');
      const restartBuffer = Buffer.from(`${Date.now()}\n`);
      await client.uploadFrom(require('stream').Readable.from(restartBuffer), 'restart.txt');
      await client.cd('..'); // back to app root
      console.log('✅ Touched tmp/restart.txt to trigger Node.js app reload.');
    } catch (e) {
      // tmp may be handled automatically by cPanel
    }

    client.close();

    // Trigger instant extraction via HTTP
    const triggerUrl = `${SITE_URL.replace(/\/+$/, '')}/${helperFileName}?key=${secretKey}`;
    console.log(`⚡ Triggering instant server-side unzipping via: ${triggerUrl}...`);

    let extracted = false;
    try {
      const fetch = (await import('node-fetch')).default || globalThis.fetch;
      const res = await fetch(triggerUrl, { timeout: 30000 });
      const text = await res.text();
      if (text.includes('SUCCESS_EXTRACTED')) {
        console.log('🎉 Server extracted files successfully and cleaned up temporary files!');
        extracted = true;
      } else {
        console.log(`ℹ️ Server response: ${text.slice(0, 100)}`);
      }
    } catch (err) {
      console.log(`ℹ️ Note: Auto-trigger reached timeout or DNS not resolving yet (${err.message}).`);
      console.log(`👉 If DNS is still propagating, you can also extract the uploaded zip in cPanel File Manager.`);
    }

    console.log('\n======================================================');
    console.log('🌟 DEPLOYMENT SUMMARY');
    console.log('======================================================');
    console.log(`🌐 Live Site: ${SITE_URL}`);
    console.log(`🔒 Admin Backend: ${SITE_URL}/icu4u`);
    console.log('✅ All files uploaded to cPanel.');
    if (extracted) {
      console.log('✅ Production bundle extracted & live!');
    } else {
      console.log('👉 To finalize: In cPanel File Manager, right-click cpanel-production-build.zip and click Extract.');
    }
    console.log('======================================================\n');

  } catch (err) {
    console.error('❌ FTP Deployment failed:', err.message);
  } finally {
    // Clean up local helper file
    if (fs.existsSync(localHelperPath)) {
      fs.unlinkSync(localHelperPath);
    }
  }
}

runDeploy().catch(console.error);
