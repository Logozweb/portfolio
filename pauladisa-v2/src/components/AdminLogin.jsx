import { useState } from 'react'
import { IcArrow, IcChevL, IcCheckCircle } from '../icons'

export default function AdminLogin({ onLogin }) {
  const [mode, setMode] = useState('login') // 'login' | 'reset'
  const [err, setErr] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  // Login form state
  const [loginUser, setLoginUser] = useState('')
  const [loginPass, setLoginPass] = useState('')

  // Reset form state
  const [resetIdentifier, setResetIdentifier] = useState('')
  const [recoveryKey, setRecoveryKey] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErr('')
    setSuccess('')
    const data = new URLSearchParams()
    data.append('username', loginUser)
    data.append('password', loginPass)

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        credentials: 'same-origin',
        body: data,
      })
      const j = await res.json()
      if (j.ok) {
        onLogin()
      } else {
        setErr(j.error || 'Login failed')
      }
    } catch {
      setErr('Network error — is the server running?')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    setErr('')
    setSuccess('')

    if (!resetIdentifier.trim()) {
      setErr('Please enter your admin username or email')
      return
    }
    if (!recoveryKey.trim()) {
      setErr('Please enter the Master Recovery Key')
      return
    }
    if (newPassword.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)/.test(newPassword)) {
      setErr('Password must be at least 8 characters and contain both letters and numbers')
      return
    }
    if (newPassword !== confirmPassword) {
      setErr('New password and confirmation do not match')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetIdentifier.trim(),
          recovery_key: recoveryKey.trim(),
          new_password: newPassword,
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setSuccess('Password reset successfully! You can now sign in with your new password.')
        setLoginUser(resetIdentifier.trim())
        setLoginPass('')
        setResetIdentifier('')
        setRecoveryKey('')
        setNewPassword('')
        setConfirmPassword('')
        setTimeout(() => {
          setMode('login')
        }, 1800)
      } else {
        setErr(data.error || 'Failed to reset password. Please verify your recovery key.')
      }
    } catch {
      setErr('Network error while resetting password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="login-mark">PA</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Portfolio Admin</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>pauladisa.com</div>
          </div>
        </div>

        {mode === 'login' ? (
          <>
            <h2>Welcome back</h2>
            <p className="sub">Sign in to manage your portfolio and site content.</p>

            <form className="login-form" onSubmit={handleLogin}>
              <div className="field">
                <label>Username or Email</label>
                <input
                  name="username"
                  autoComplete="username"
                  required
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                />
              </div>

              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ margin: 0 }}>Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setErr('')
                      setSuccess('')
                      setMode('reset')
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--cyan)',
                      fontSize: 12,
                      cursor: 'pointer',
                      fontWeight: 600,
                      textDecoration: 'underline',
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                />
              </div>

              {err && <div className="login-error">{err}</div>}
              {success && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--r-sm)',
                    background: 'rgba(0, 229, 255, 0.1)',
                    border: '1px solid rgba(0, 229, 255, 0.3)',
                    color: '#00e5ff',
                    fontSize: 13,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <IcCheckCircle /> <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ width: '100%', marginTop: 4 }}
              >
                {loading ? 'Signing in…' : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                    <span>Sign In</span> <IcArrow />
                  </span>
                )}
              </button>
            </form>
          </>
        ) : (
          <>
            <h2>Reset Credentials</h2>
            <p className="sub">Enter your account identifier and Master Recovery Key to set a new password.</p>

            <form className="login-form" onSubmit={handleReset}>
              <div className="field">
                <label>Admin Username or Email</label>
                <input
                  type="text"
                  required
                  value={resetIdentifier}
                  onChange={(e) => setResetIdentifier(e.target.value)}
                />
              </div>

              <div className="field">
                <label>Master Recovery Key</label>
                <input
                  type="password"
                  required
                  placeholder="Enter master admin recovery key"
                  value={recoveryKey}
                  onChange={(e) => setRecoveryKey(e.target.value)}
                />
              </div>

              <div className="field">
                <label>New Password</label>
                <input
                  type="password"
                  required
                  placeholder="Min 8 characters, letters & numbers"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="field">
                <label>Confirm New Password</label>
                <input
                  type="password"
                  required
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              {err && <div className="login-error">{err}</div>}
              {success && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--r-sm)',
                    background: 'rgba(0, 229, 255, 0.1)',
                    border: '1px solid rgba(0, 229, 255, 0.3)',
                    color: '#00e5ff',
                    fontSize: 13,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <IcCheckCircle /> <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ width: '100%', marginTop: 4 }}
              >
                {loading ? 'Updating Credentials…' : 'Set New Password'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setErr('')
                  setSuccess('')
                  setMode('login')
                }}
                className="btn btn-secondary"
                style={{ width: '100%', marginTop: 2, background: 'transparent', border: '1px solid var(--border)' }}
              >
                ← Back to Sign In
              </button>
            </form>
          </>
        )}

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-3)' }}>
          <a href="/" style={{ color: 'var(--cyan)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <IcChevL /> <span>Back to portfolio</span>
          </a>
        </p>
      </div>
    </div>
  )
}
