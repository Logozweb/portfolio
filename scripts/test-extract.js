const ftp = require('basic-ftp');
const fs = require('fs');

async function testExtract() {
  const content = fs.readFileSync('.env.deploy', 'utf8');
  const env = {};
  content.split('\n').forEach(line => {
    const [k, v] = line.split('=');
    if (k && v) env[k.trim()] = v.trim();
  });

  const client = new ftp.Client();
  await client.access({
    host: env.FTP_HOST,
    user: env.FTP_USER,
    password: env.FTP_PASSWORD
  });
  await client.ensureDir(env.REMOTE_DIR);

  const php = `<?php
$out = shell_exec('unzip -o cpanel-production-build.zip 2>&1');
if (!$out) {
    // If shell_exec is disabled, try ZipArchive with full path
    $zip = new ZipArchive();
    $res = $zip->open(__DIR__ . '/cpanel-production-build.zip');
    if ($res === TRUE) {
        $zip->extractTo(__DIR__);
        $zip->close();
        echo "ZIPARCHIVE_SUCCESS";
    } else {
        echo "FAILED_CODE_" . $res;
    }
} else {
    echo "SHELL_SUCCESS:\n" . substr($out, 0, 300);
}
@unlink(__FILE__);
?>`;

  fs.writeFileSync('extract_now.php', php);
  await client.uploadFrom('extract_now.php', 'extract_now.php');
  client.close();
  fs.unlinkSync('extract_now.php');

  const res = await fetch(env.SITE_URL + '/extract_now.php');
  console.log('Result:', await res.text());
}

testExtract().catch(console.error);
