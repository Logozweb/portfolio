const ftp = require('basic-ftp');
const fs = require('fs');
const stream = require('stream');

const content = fs.readFileSync('.env.deploy', 'utf8');
const env = {};
content.split('\n').forEach(l => {
  const i = l.indexOf('=');
  if (i !== -1) env[l.substring(0, i).trim()] = l.substring(i + 1).trim().replace(/^['"]|['"]$/g, '');
});

const correctHtaccess = `# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION BEGIN
PassengerAppRoot "/home/paulmyha/public_html/pauladisa.com"
PassengerBaseURI "/"
PassengerNodejs "/home/paulmyha/nodevenv/public_html/pauladisa.com/18/bin/node"
PassengerAppType node
PassengerStartupFile server.js
# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION END
# DO NOT REMOVE OR MODIFY. CLOUDLINUX ENV VARS CONFIGURATION BEGIN
<IfModule Litespeed>
</IfModule>
# DO NOT REMOVE OR MODIFY. CLOUDLINUX ENV VARS CONFIGURATION END
`;

async function fixHtaccess() {
  const client = new ftp.Client();
  try {
    await client.access({
      host: env.FTP_HOST,
      user: env.FTP_USER,
      password: env.FTP_PASSWORD,
      port: 21,
      secure: env.FTP_SECURE === 'true'
    });

    console.log('Writing correct .htaccess to /public_html/pauladisa.com/.htaccess...');
    await client.cd('/public_html/pauladisa.com');
    await client.uploadFrom(stream.Readable.from(Buffer.from(correctHtaccess)), '.htaccess');

    console.log('Uploading restart.txt to /public_html/pauladisa.com/tmp/restart.txt...');
    await client.cd('/public_html/pauladisa.com/tmp');
    const now = `${Date.now()}\n`;
    await client.uploadFrom(stream.Readable.from(Buffer.from(now)), 'restart.txt');

    console.log('Uploading restart.txt to /public_html/tmp/restart.txt...');
    await client.cd('/public_html/tmp');
    await client.uploadFrom(stream.Readable.from(Buffer.from(now)), 'restart.txt');

    console.log('Uploading restart.txt to /pauladisa.com/tmp/restart.txt...');
    await client.cd('/pauladisa.com/tmp');
    await client.uploadFrom(stream.Readable.from(Buffer.from(now)), 'restart.txt');

    console.log('✅ All restart.txt files updated successfully!');
  } catch (err) {
    console.error(err);
  } finally {
    client.close();
  }
}
fixHtaccess();
