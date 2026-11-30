const fs = require('fs');
const path = require('path');
const ftp = require('basic-ftp');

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

async function deployDirect() {
  console.log('🚀 Initiating Live Production Deployment to cPanel...');
  const env = loadEnv();
  const remoteAppDir = 'public_html/pauladisa.com';

  const client = new ftp.Client();
  client.ftp.verbose = false;

  try {
    console.log(`🔌 Connecting to ${env.FTP_HOST} (User: ${env.FTP_USER})...`);
    await client.access({
      host: env.FTP_HOST,
      user: env.FTP_USER,
      password: env.FTP_PASSWORD,
      port: parseInt(env.FTP_PORT || '21'),
      secure: env.FTP_SECURE === 'true'
    });
    console.log('✅ Connected successfully!');

    console.log(`📂 Switching to application root: /${remoteAppDir}`);
    await client.cd(remoteAppDir);

    // 1. Upload Core Server Files
    console.log('⬆️ Uploading server.js...');
    await client.uploadFrom(path.join(ROOT, 'server.js'), 'server.js');

    console.log('⬆️ Uploading package.json & package-lock.json...');
    await client.uploadFrom(path.join(ROOT, 'package.json'), 'package.json');
    if (fs.existsSync(path.join(ROOT, 'package-lock.json'))) {
      await client.uploadFrom(path.join(ROOT, 'package-lock.json'), 'package-lock.json');
    }

    // Only upload data.db if requested or if missing on remote to prevent overwriting user changes
    const remoteDbExists = await client.size('data.db').then(() => true).catch(() => false);
    if (!remoteDbExists || process.argv.includes('--force-db')) {
      console.log('⬆️ Uploading SQLite database (data.db)...');
      await client.uploadFrom(path.join(ROOT, 'data.db'), 'data.db');
    } else {
      console.log('🛡️ Preserved live production data.db (skipping upload to protect user data and credentials)');
    }

    console.log('⬆️ Uploading og-preview.jpg (1200x630 social card)...');
    await client.uploadFrom(path.join(ROOT, 'og-preview.jpg'), 'og-preview.jpg');

    console.log('⬆️ Uploading robots.txt & sitemap.xml...');
    await client.uploadFrom(path.join(ROOT, 'robots.txt'), 'robots.txt');
    if (fs.existsSync(path.join(ROOT, 'sitemap.xml'))) {
      await client.uploadFrom(path.join(ROOT, 'sitemap.xml'), 'sitemap.xml');
    }

    // 2. Upload Server Engines
    console.log('⬆️ Uploading server/ directory (AI Assistant Engine)...');
    await client.uploadFromDir(path.join(ROOT, 'server'), 'server');

    // Upload mobile image assets if present
    const mobileImgDir = path.join(ROOT, 'assets', 'img', 'mobile');
    if (fs.existsSync(mobileImgDir)) {
      console.log('⬆️ Uploading assets/img/mobile/ directory...');
      await client.ensureDir('assets/img/mobile');
      await client.uploadFromDir(mobileImgDir, 'assets/img/mobile');
      await client.cd('/' + remoteAppDir);
    }

    // 3. Upload built dist/ directory
    console.log('⬆️ Uploading production dist/ bundle (HTML, JS, CSS)...');
    const localDist = path.join(ROOT, 'pauladisa-v2', 'dist');
    await client.uploadFromDir(localDist, 'dist');

    // 4. Trigger Passenger & Process Reload
    console.log('🔄 Triggering Node.js application restart and recycling worker processes...');
    try {
      await client.ensureDir('tmp');
      const restartBuffer = Buffer.from(`${Date.now()}\n`);
      await client.uploadFrom(require('stream').Readable.from(restartBuffer), 'restart.txt');

      // Use helper script in public_html to cleanly recycle node processes via PHP
      await client.cd('/public_html');
      const phpRecycler = `<?php
header('Content-Type: text/plain');
$p = '/home/paulmyha/public_html/pauladisa.com/tmp/restart.txt';
@mkdir(dirname($p), 0755, true);
@touch($p);
if (function_exists('shell_exec')) {
    @shell_exec('pkill -u paulmyha -f node');
}
@unlink(__FILE__);
echo 'RELOADED';
?>`;
      await client.uploadFrom(require('stream').Readable.from(Buffer.from(phpRecycler)), 'deploy_reload.php');
      client.close();

      // Trigger reload script via HTTP
      const fetch = (await import('node-fetch')).default || globalThis.fetch;
      try {
        await fetch('https://pauladisa.com/deploy_reload.php');
      } catch (e) {}
    } catch (e) {
      console.log('Note on restart:', e.message);
      client.close();
    }
    console.log('✅ Upload and reload signal completed!');

    // 5. Verify live site response
    console.log('\n🌐 Verifying live site response at https://pauladisa.com ...');
    try {
      const fetch = (await import('node-fetch')).default || globalThis.fetch;
      const res = await fetch('https://pauladisa.com/', { headers: { 'User-Agent': 'Mozilla/5.0' }, timeout: 15000 });
      const html = await res.text();
      console.log(`📡 Response Status: ${res.status}`);
      const title = html.match(/<title>(.*?)<\/title>/i)?.[1] || 'Unknown';
      console.log(`📄 Page Title: ${title}`);
      const ogImg = html.match(/<meta property="og:image" content="(.*?)"\/>/i)?.[1] || 'None';
      console.log(`🖼️ OG Image: ${ogImg}`);
    } catch (err) {
      console.log('Verification check notice:', err.message);
    }

    console.log('\n======================================================');
    console.log('🎉 DEPLOYMENT TO CPANEL SUCCESSFUL!');
    console.log('======================================================');
    console.log('🌐 Live Portfolio: https://pauladisa.com');
    console.log('🔒 Admin Dashboard: https://pauladisa.com/icu4u');
    console.log('🗺️ Live Sitemap: https://pauladisa.com/sitemap.xml');
    console.log('🖼️ Social Card: https://pauladisa.com/og-preview.jpg');
    console.log('======================================================\n');

  } catch (err) {
    console.error('❌ Direct deployment failed:', err);
    client.close();
  }
}

deployDirect().catch(console.error);
