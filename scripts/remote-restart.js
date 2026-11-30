const ftp = require('basic-ftp');
const fs = require('fs');

async function triggerPassengerRestart() {
  const content = fs.readFileSync('.env.deploy', 'utf8');
  const env = {};
  content.split('\n').forEach(l => {
    const [k, v] = l.split('=');
    if (k && v) env[k.trim()] = v.trim();
  });

  const client = new ftp.Client();
  await client.access({
    host: env.FTP_HOST,
    user: env.FTP_USER,
    password: env.FTP_PASSWORD
  });

  // Check public_html/pauladisa.com
  await client.cd('public_html/pauladisa.com');

  const php = `<?php
$file = __DIR__ . '/tmp/restart.txt';
if (!is_dir(__DIR__ . '/tmp')) {
    @mkdir(__DIR__ . '/tmp', 0755, true);
}
@touch($file);
$ok = file_exists($file);
echo $ok ? "RESTART_TOUCHED_AT_" . filemtime($file) : "FAILED_CANNOT_WRITE_TMP";
@unlink(__FILE__);
?>`;

  fs.writeFileSync('reload_app.php', php);
  await client.uploadFrom('reload_app.php', 'reload_app.php');
  fs.unlinkSync('reload_app.php');

  // Also in public_html directly just in case Passenger document root watches public_html/tmp
  await client.cd('..');
  fs.writeFileSync('reload_app2.php', php);
  await client.uploadFrom('reload_app2.php', 'reload_app2.php');
  fs.unlinkSync('reload_app2.php');

  client.close();

  // Call both scripts via HTTP
  const res1 = await fetch('https://pauladisa.com/reload_app2.php');
  console.log('public_html touch response:', await res1.text());

  const res2 = await fetch('https://pauladisa.com/pauladisa.com/reload_app.php');
  console.log('pauladisa.com touch response:', await res2.text());
}

triggerPassengerRestart().catch(console.error);
