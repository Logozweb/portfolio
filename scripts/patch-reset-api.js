const fs = require('fs');
let code = fs.readFileSync('server.js', 'utf8');

const resetEndpoint = `
// Self-Service Admin Password Reset API
app.post('/api/reset-password', async (req, res) => {
  const { email, new_password, recovery_key } = req.body || {};
  if (!email || !new_password) {
    return res.status(400).json({ error: 'Email/username and new password are required' });
  }

  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d]{8,}$/;
  if (!passwordRegex.test(new_password)) {
    return res.status(400).json({ error: 'Password must be 8+ chars with letters and numbers' });
  }

  const MASTER_KEY = process.env.ADMIN_RECOVERY_KEY || 'PaulAdminRecovery2026!';
  if (recovery_key !== MASTER_KEY) {
    return res.status(401).json({ error: 'Invalid recovery key. Please use your master admin recovery key.' });
  }

  try {
    const result = db.exec('SELECT id, username, email FROM users WHERE email = ? OR username = ? LIMIT 1', [email, email]);
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: 'Admin account not found with this email or username' });
    }

    const userId = result[0].values[0][0];
    const hash = await bcrypt.hash(new_password, 12);
    db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hash, userId]);
    saveDB();

    res.json({ ok: true, message: 'Password reset successfully! You can now log in.' });
  } catch (e) {
    console.error('Password reset error:', e);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});
`;

if (!code.includes("app.post('/api/reset-password'")) {
  const target = "app.post('/api/logout', (req, res) => {\n  req.session.destroy(() => res.json({ ok: true }));\n});";
  const targetCRLF = "app.post('/api/logout', (req, res) => {\r\n  req.session.destroy(() => res.json({ ok: true }));\r\n});";

  if (code.includes(target)) {
    code = code.replace(target, target + '\n' + resetEndpoint);
    fs.writeFileSync('server.js', code);
    console.log('Inserted /api/reset-password into server.js!');
  } else if (code.includes(targetCRLF)) {
    code = code.replace(targetCRLF, targetCRLF + '\r\n' + resetEndpoint.replace(/\n/g, '\r\n'));
    fs.writeFileSync('server.js', code);
    console.log('Inserted /api/reset-password into server.js (CRLF)!');
  } else {
    console.log('Target not found in server.js');
  }
}
