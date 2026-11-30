import { useState, useEffect } from 'react'
import {
  IcWhatsApp, IcCheck, IcRefreshCw, IcTrash,
  IcGlobe, IcSmartphone, IcSend, IcEye, IcCheckCircle
} from '../icons'

export default function WhatsAppAlertsManager({ toast }) {
  const [config, setConfig] = useState({
    enabled: true,
    phone: '+2347036953951',
    apiKey: '',
    provider: 'callmebot',
    cooldownMins: 30,
    webhookUrl: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)

  const [logs, setLogs] = useState([])
  const [stats, setStats] = useState({ totalVisitors: 0, alertsToday: 0 })
  const [logsLoading, setLogsLoading] = useState(false)

  // Load config & logs
  const loadData = async () => {
    try {
      setLogsLoading(true)
      const [cfgRes, logsRes] = await Promise.all([
        fetch('/api/settings/whatsapp', { credentials: 'same-origin' }),
        fetch('/api/visitor-logs', { credentials: 'same-origin' })
      ])

      if (cfgRes.ok) {
        const c = await cfgRes.json()
        setConfig(c)
      }

      if (logsRes.ok) {
        const l = await logsRes.json()
        setLogs(l.logs || [])
        setStats({
          totalVisitors: l.totalVisitors || 0,
          alertsToday: l.alertsToday || 0
        })
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
      setLogsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Save WhatsApp settings
  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setTestResult(null)
    try {
      const res = await fetch('/api/settings/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(config)
      })
      const j = await res.json()
      if (res.ok && j.ok) {
        toast.show('WhatsApp notification settings saved!', 'ok')
        setConfig(j.config)
      } else {
        toast.show(j.error || 'Failed to save settings', 'err')
      }
    } catch {
      toast.show('Network error while saving settings', 'err')
    } finally {
      setSaving(false)
    }
  }

  // Send Test Alert
  const handleTestNotification = async () => {
    if (!config.apiKey && config.provider === 'callmebot') {
      toast.show('Please enter your CallMeBot API key first!', 'err')
      return
    }

    setTesting(true)
    setTestResult(null)
    try {
      const res = await fetch('/api/settings/whatsapp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          phone: config.phone,
          apiKey: config.apiKey
        })
      })
      const j = await res.json()
      if (res.ok && j.ok) {
        toast.show('✅ WhatsApp test alert sent! Check your phone.', 'ok')
        setTestResult({ ok: true, msg: 'Test message delivered to your WhatsApp!' })
      } else {
        toast.show(j.error || 'Test notification failed', 'err')
        setTestResult({ ok: false, msg: j.error || 'Failed to send WhatsApp test message.' })
      }
    } catch (e) {
      toast.show('Network error sending test message', 'err')
      setTestResult({ ok: false, msg: e.message || 'Network error' })
    } finally {
      setTesting(false)
    }
  }

  // Clear logs
  const handleClearLogs = async () => {
    if (!confirm('Clear all visitor presence logs? This will reset the history.')) return
    try {
      const res = await fetch('/api/visitor-logs/clear', {
        method: 'POST',
        credentials: 'same-origin'
      })
      if (res.ok) {
        toast.show('Visitor logs cleared', 'ok')
        setLogs([])
        setStats(s => ({ ...s, totalVisitors: 0 }))
      } else {
        toast.show('Failed to clear logs', 'err')
      }
    } catch {
      toast.show('Network error', 'err')
    }
  }

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>Loading WhatsApp notification settings...</div>
  }

  const isConfigured = Boolean(config.apiKey) && config.enabled

  return (
    <div className="whatsapp-manager">
      {/* Top Header */}
      <div className="admin-topbar">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ margin: 0 }}>WhatsApp Visitor Alerts</h1>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                padding: '3px 10px',
                borderRadius: 999,
                background: isConfigured ? 'rgba(37, 211, 102, 0.15)' : 'rgba(234, 179, 8, 0.15)',
                color: isConfigured ? '#25D366' : '#eab308',
                border: `1px solid ${isConfigured ? 'rgba(37, 211, 102, 0.3)' : 'rgba(234, 179, 8, 0.3)'}`
              }}
            >
              {isConfigured ? '● Active & Monitoring' : '● Setup Required'}
            </span>
          </div>
          <p style={{ marginTop: 4 }}>
            Get instant WhatsApp notifications to your phone whenever someone explores your portfolio.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="admin-stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="admin-stat">
          <div className="admin-stat-n" style={{ color: 'var(--cyan)' }}>{stats.totalVisitors}</div>
          <div className="admin-stat-l">Total Visitors Logged</div>
        </div>
        <div className="admin-stat">
          <div className="admin-stat-n" style={{ color: '#25D366' }}>{stats.alertsToday}</div>
          <div className="admin-stat-l">WhatsApp Alerts Today</div>
        </div>
        <div className="admin-stat">
          <div className="admin-stat-n">{config.cooldownMins}m</div>
          <div className="admin-stat-l">Debounce Cooldown per IP</div>
        </div>
        <div className="admin-stat">
          <div className="admin-stat-n" style={{ fontSize: 16, wordBreak: 'break-all' }}>{config.phone}</div>
          <div className="admin-stat-l">Recipient Phone</div>
        </div>
      </div>

      {/* Main Settings Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24, marginBottom: 28 }}>
        
        {/* Configuration Card */}
        <div className="admin-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <IcWhatsApp style={{ color: '#25D366', width: 22, height: 22 }} />
              Alert Settings
            </h2>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14 }}>
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={e => setConfig(c => ({ ...c, enabled: e.target.checked }))}
                style={{ width: 16, height: 16, accentColor: '#25D366' }}
              />
              <span style={{ fontWeight: 600, color: config.enabled ? 'var(--text)' : 'var(--text-3)' }}>
                {config.enabled ? 'Enabled' : 'Disabled'}
              </span>
            </label>
          </div>
          <p className="sub">Configure recipient phone number, provider, and debounce cooldown.</p>

          <form onSubmit={handleSave}>
            <div className="field" style={{ marginBottom: 16 }}>
              <label>WhatsApp Recipient Phone *</label>
              <input
                type="text"
                required
                value={config.phone}
                onChange={e => setConfig(c => ({ ...c, phone: e.target.value }))}
                placeholder="+2347036953951"
              />
              <span style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                Enter international format with country code (e.g. +234 703 695 3951).
              </span>
            </div>

            <div className="field" style={{ marginBottom: 16 }}>
              <label>Notification Provider</label>
              <select
                value={config.provider}
                onChange={e => setConfig(c => ({ ...c, provider: e.target.value }))}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,.04)',
                  color: 'var(--text)',
                  fontSize: 14,
                  fontFamily: 'var(--font)',
                  outline: 'none',
                  width: '100%'
                }}
              >
                <option value="callmebot">CallMeBot (Free, Instant to your Personal WhatsApp)</option>
                <option value="custom_webhook">Custom Webhook / Zapier / Make / n8n</option>
              </select>
            </div>

            {config.provider === 'callmebot' ? (
              <div className="field" style={{ marginBottom: 16 }}>
                <label>CallMeBot API Key *</label>
                <input
                  type="text"
                  value={config.apiKey}
                  onChange={e => setConfig(c => ({ ...c, apiKey: e.target.value }))}
                  placeholder="e.g. 123456"
                />
                <span style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                  Obtained free in 10 seconds via WhatsApp (see instructions on the right).
                </span>
              </div>
            ) : (
              <div className="field" style={{ marginBottom: 16 }}>
                <label>Custom Webhook URL *</label>
                <input
                  type="url"
                  value={config.webhookUrl}
                  onChange={e => setConfig(c => ({ ...c, webhookUrl: e.target.value }))}
                  placeholder="https://hooks.zapier.com/hooks/catch/..."
                />
              </div>
            )}

            <div className="field" style={{ marginBottom: 20 }}>
              <label>Debounce Cooldown per Visitor IP</label>
              <select
                value={config.cooldownMins}
                onChange={e => setConfig(c => ({ ...c, cooldownMins: parseInt(e.target.value, 10) }))}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,.04)',
                  color: 'var(--text)',
                  fontSize: 14,
                  fontFamily: 'var(--font)',
                  outline: 'none',
                  width: '100%'
                }}
              >
                <option value="15">15 minutes (Notify on frequent visits)</option>
                <option value="30">30 minutes (Recommended balance)</option>
                <option value="60">1 hour</option>
                <option value="120">2 hours</option>
                <option value="360">6 hours</option>
                <option value="1440">24 hours (Once per day per IP)</option>
              </select>
              <span style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                Prevents spamming when the same visitor reloads or clicks multiple pages.
              </span>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                {saving ? 'Saving…' : <><IcCheck style={{ width: 14, height: 14 }} /> Save Settings</>}
              </button>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ borderColor: '#25D366', color: '#25D366' }}
                disabled={testing}
                onClick={handleTestNotification}
              >
                {testing ? 'Sending Test…' : <><IcSend style={{ width: 14, height: 14 }} /> Send Test WhatsApp Alert</>}
              </button>
            </div>

            {testResult && (
              <div
                style={{
                  marginTop: 14,
                  padding: '10px 14px',
                  borderRadius: 6,
                  fontSize: 13,
                  background: testResult.ok ? 'rgba(37, 211, 102, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  color: testResult.ok ? '#25D366' : '#ef4444',
                  border: `1px solid ${testResult.ok ? 'rgba(37, 211, 102, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
                }}
              >
                {testResult.msg}
              </div>
            )}
          </form>
        </div>

        {/* Free Setup Guide Card */}
        <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
              ⚡ Free 10-Second Setup Guide
            </h2>
            <p className="sub" style={{ marginBottom: 16 }}>
              Follow these simple steps to activate free, instant WhatsApp notifications directly to your phone.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13, lineHeight: 1.6, color: 'var(--text-2)' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 24, height: 24, borderRadius: '50%', background: 'rgba(37, 211, 102, 0.15)', color: '#25D366', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 12 }}>
                  1
                </div>
                <div>
                  <strong>Text CallMeBot on WhatsApp:</strong>
                  <div>Click the button below to message the official active CallMeBot number (<strong>+34 694 25 79 52</strong>):</div>
                  <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <a
                      href="https://wa.me/34694257952?text=I%20allow%20callmebot%20to%20send%20me%20messages"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm"
                      style={{
                        background: '#25D366',
                        color: '#000',
                        fontWeight: 600,
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <IcWhatsApp style={{ width: 16, height: 16 }} />
                      Message CallMeBot (+34 694 25 79 52)
                    </a>
                  </div>
                  <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-3)' }}>
                    💡 <em>Tip: If WhatsApp says "number isn't on WhatsApp" when clicking the link, simply save <strong>+34 694 25 79 52</strong> to your phone contacts as "CallMeBot", then start a new chat with it in WhatsApp.</em>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 24, height: 24, borderRadius: '50%', background: 'rgba(37, 211, 102, 0.15)', color: '#25D366', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 12 }}>
                  2
                </div>
                <div>
                  <strong>Send the activation message:</strong>
                  <div>Send <code style={{ background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: 4, color: 'var(--cyan)' }}>I allow callmebot to send me messages</code></div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 24, height: 24, borderRadius: '50%', background: 'rgba(37, 211, 102, 0.15)', color: '#25D366', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 12 }}>
                  3
                </div>
                <div>
                  <strong>Receive your personal API key:</strong>
                  <div>CallMeBot will reply immediately with: <em>"CallMeBot API activated... Your APIKEY is: 123456"</em>.</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 24, height: 24, borderRadius: '50%', background: 'rgba(37, 211, 102, 0.15)', color: '#25D366', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 12 }}>
                  4
                </div>
                <div>
                  <strong>Paste and Test:</strong>
                  <div>Paste your API key into the <strong>CallMeBot API Key</strong> input on the left, click <strong>Save Settings</strong>, then test it by clicking <strong>Send Test WhatsApp Alert</strong>!</div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 20, padding: 12, borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', fontSize: 12, color: 'var(--text-3)' }}>
            💡 <strong>Privacy &amp; Security:</strong> Only real human visits trigger notifications. Automated search bots, Googlebot, and admin dashboard edits are automatically filtered out. Official setup reference: <a href="https://www.callmebot.com/blog/free-api-whatsapp-messages/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cyan)' }}>callmebot.com documentation</a>.
          </div>
        </div>
      </div>

      {/* Visitor Logs Table */}
      <div className="admin-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0 }}>Recent Visitor Presence Logs</h2>
            <p className="sub" style={{ margin: '4px 0 0 0' }}>Latest 50 visits tracked across your portfolio.</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={loadData}
              disabled={logsLoading}
              title="Refresh logs"
            >
              <IcRefreshCw style={{ width: 14, height: 14 }} /> Refresh
            </button>
            {logs.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                onClick={handleClearLogs}
                title="Clear all logs"
              >
                <IcTrash style={{ width: 14, height: 14 }} /> Clear
              </button>
            )}
          </div>
        </div>

        {logs.length === 0 ? (
          <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-3)', fontSize: 14 }}>
            No visitor logs recorded yet. Visit <a href="/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cyan)' }}>pauladisa.com</a> in a new tab to see your first presence record!
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-3)' }}>
                  <th style={{ padding: '10px 12px' }}>Time</th>
                  <th style={{ padding: '10px 12px' }}>Location</th>
                  <th style={{ padding: '10px 12px' }}>Device</th>
                  <th style={{ padding: '10px 12px' }}>Page Visited</th>
                  <th style={{ padding: '10px 12px' }}>Referrer</th>
                  <th style={{ padding: '10px 12px' }}>Alert Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => {
                  const locParts = [log.city, log.country].filter(Boolean)
                  const locStr = locParts.length > 0 ? locParts.join(', ') : 'Unknown'
                  const isSent = log.alert_sent === 1

                  return (
                    <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '10px 12px', whiteSpace: 'nowrap', color: 'var(--text-2)' }}>
                        {log.created_at || 'Recently'}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text)' }}>{locStr}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{log.ip}</div>
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-2)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.device}>
                        {log.device || 'Desktop'}
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--cyan)', fontFamily: 'monospace' }}>
                        {log.page || '/'}
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-3)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.referrer}>
                        {log.referrer && log.referrer !== 'Direct' ? log.referrer : 'Direct Visit'}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        {isSent ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 4, background: 'rgba(37, 211, 102, 0.15)', color: '#25D366', fontSize: 11, fontWeight: 600 }}>
                            <IcCheck style={{ width: 12, height: 12 }} /> Sent
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 4, background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-3)', fontSize: 11 }}>
                            {log.alert_error ? log.alert_error : 'Debounced'}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
