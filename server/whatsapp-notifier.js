const https = require('https');
const http = require('http');
const url = require('url');

// In-memory debounce cache: { [ip]: lastNotificationTimestamp }
const ipNotificationCache = new Map();

// Helper to make an HTTP/HTTPS GET or POST request
function makeRequest(targetUrl, options = {}) {
  return new Promise((resolve, reject) => {
    try {
      const parsed = url.parse(targetUrl);
      const isHttps = parsed.protocol === 'https:';
      const transport = isHttps ? https : http;

      const reqOptions = {
        hostname: parsed.hostname,
        port: parsed.port || (isHttps ? 443 : 80),
        path: parsed.path,
        method: options.method || 'GET',
        headers: options.headers || {},
        timeout: options.timeout || 8000
      };

      const req = transport.request(reqOptions, (res) => {
        let body = '';
        res.on('data', chunk => { body += chunk; });
        res.on('end', () => {
          resolve({ statusCode: res.statusCode, headers: res.headers, body });
        });
      });

      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timed out'));
      });

      req.on('error', (err) => reject(err));

      if (options.body) {
        req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
      }
      req.end();
    } catch (e) {
      reject(e);
    }
  });
}

// Bot User-Agent detector
function isBot(userAgent) {
  if (!userAgent || typeof userAgent !== 'string') return false;
  const botRegex = /bot|spider|crawl|slurp|facebookexternalhit|bingbot|googlebot|yandex|duckduckbot|baiduspider|headless|phantomjs|lighthouse|ptst|semrush|ahrefs|uptime|monitoring|monitor|curl|wget|python-requests|node-fetch|postman|passenger/i;
  return botRegex.test(userAgent);
}

// Parse device and browser from User-Agent
function parseDeviceInfo(userAgent) {
  if (!userAgent) return 'Unknown Device';
  const ua = userAgent.toLowerCase();

  let device = 'Desktop';
  if (/mobile|android|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua)) {
    device = 'Mobile';
  } else if (/ipad|tablet/i.test(ua)) {
    device = 'Tablet';
  }

  let os = 'Unknown OS';
  if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/windows/i.test(ua)) os = 'Windows';
  else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/edg/i.test(ua)) browser = 'Edge';
  else if (/chrome/i.test(ua) && !/edg/i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
  else if (/firefox/i.test(ua)) browser = 'Firefox';
  else if (/opera|opr/i.test(ua)) browser = 'Opera';

  return `${device} (${os} / ${browser})`;
}

// Geolocation lookup via ip-api.com
async function lookupIpLocation(ip) {
  // Check for local or private IPs
  if (!ip || ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
    return {
      city: 'Local Dev',
      region: 'Local Network',
      country: 'Localhost',
      countryCode: 'LOC',
      isp: 'Internal'
    };
  }

  try {
    const res = await makeRequest(`http://ip-api.com/json/${ip}?fields=status,country,countryCode,regionName,city,isp,query`, { timeout: 4000 });
    if (res.statusCode === 200) {
      const data = JSON.parse(res.body);
      if (data && data.status === 'success') {
        return {
          city: data.city || 'Unknown City',
          region: data.regionName || 'Unknown Region',
          country: data.country || 'Unknown Country',
          countryCode: data.countryCode || '',
          isp: data.isp || ''
        };
      }
    }
  } catch (err) {
    console.warn(`[WhatsAppNotifier] Geo lookup failed for IP ${ip}:`, err.message);
  }

  return {
    city: 'Unknown City',
    region: 'Unknown Region',
    country: 'Unknown Country',
    countryCode: '',
    isp: ''
  };
}

// Settings DB Helpers
function getSetting(db, key, defaultValue = '') {
  try {
    const res = db.exec('SELECT value FROM settings WHERE key = ? LIMIT 1', [key]);
    if (res.length > 0 && res[0].values.length > 0) {
      return res[0].values[0][0];
    }
  } catch (e) {}
  return defaultValue;
}

function setSetting(db, key, value) {
  try {
    db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, String(value)]);
  } catch (e) {
    console.error(`[WhatsAppNotifier] Failed to save setting ${key}:`, e);
  }
}

function getWhatsAppConfig(db) {
  const enabledStr = getSetting(db, 'whatsapp_enabled', '1');
  return {
    enabled: enabledStr === '1' || enabledStr === 'true',
    phone: getSetting(db, 'whatsapp_phone', '+2347036953951'),
    apiKey: getSetting(db, 'whatsapp_apikey', ''),
    provider: getSetting(db, 'whatsapp_provider', 'callmebot'),
    cooldownMins: parseInt(getSetting(db, 'whatsapp_cooldown_mins', '30'), 10) || 30,
    webhookUrl: getSetting(db, 'whatsapp_webhook_url', '')
  };
}

// Dispatch message to WhatsApp via CallMeBot or Custom Webhook
async function dispatchWhatsApp({ phone, apiKey, provider, message, webhookUrl }) {
  if (provider === 'custom_webhook' && webhookUrl) {
    const res = await makeRequest(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { phone, message, timestamp: new Date().toISOString() }
    });
    return { ok: res.statusCode >= 200 && res.statusCode < 300, response: res.body };
  }

  // Default: CallMeBot
  if (!apiKey) {
    throw new Error('CallMeBot API key is missing. Please set it in Admin Dashboard -> Visitor Alerts.');
  }

  // Format phone: remove spaces, dashes, brackets, leading '+'
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!cleanPhone) {
    throw new Error('Invalid WhatsApp phone number.');
  }

  // CallMeBot endpoint: https://api.callmebot.com/whatsapp.php?phone=[phone]&text=[text]&apikey=[apikey]
  const encodedText = encodeURIComponent(message);
  const targetUrl = `https://api.callmebot.com/whatsapp.php?phone=${cleanPhone}&text=${encodedText}&apikey=${encodeURIComponent(apiKey.trim())}`;

  const res = await makeRequest(targetUrl, { timeout: 10000 });
  const bodyText = res.body || '';

  // CallMeBot returns HTTP 200 and messages containing "Message queued" or "Success" on delivery
  if (res.statusCode === 200 && !bodyText.toLowerCase().includes('error')) {
    return { ok: true, response: bodyText };
  } else {
    throw new Error(`CallMeBot returned status ${res.statusCode}: ${bodyText.slice(0, 150)}`);
  }
}

// Format message for new visitor
function formatVisitorAlert({ location, device, page, referrer, ip }) {
  const now = new Date();
  const timeStr = now.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Lagos'
  });

  const locParts = [location.city, location.region, location.country].filter(Boolean);
  const locStr = locParts.length > 0 ? locParts.join(', ') : 'Unknown Location';
  const networkStr = location.isp ? `\n🏢 *Network:* ${location.isp}` : '';
  const refClean = referrer && referrer !== 'Direct' ? referrer : 'Direct Visit';

  return `🔔 *New Visitor on pauladisa.com!*

📍 *Location:* ${locStr}${networkStr}
📱 *Device:* ${device}
📄 *Page:* ${page || '/'}
🔗 *Referrer:* ${refClean}
⏰ *Time:* ${timeStr} (WAT)
🌐 *IP:* ${ip}`;
}

// Format test notification
function formatTestAlert(phone) {
  const now = new Date();
  const timeStr = now.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Lagos'
  });

  return `🔔 *Test Notification from pauladisa.com*

✅ *WhatsApp Visitor Alerts are ACTIVE!*
📱 Phone: ${phone}
⏰ Delivered: ${timeStr} (WAT)

Whenever a new visitor lands on your portfolio, you will instantly receive real-time location and device alerts right here!`;
}

// Clean old IP debounce entries periodically (every hour)
setInterval(() => {
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
  for (const [ip, ts] of ipNotificationCache.entries()) {
    if (ts < oneDayAgo) {
      ipNotificationCache.delete(ip);
    }
  }
}, 60 * 60 * 1000);

module.exports = {
  isBot,
  parseDeviceInfo,
  lookupIpLocation,
  getSetting,
  setSetting,
  getWhatsAppConfig,
  dispatchWhatsApp,
  formatVisitorAlert,
  formatTestAlert,
  ipNotificationCache
};
