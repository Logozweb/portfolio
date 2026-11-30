const fs = require('fs');
const https = require('https');
const http = require('http');
const { URL } = require('url');

const list = JSON.parse(fs.readFileSync('backup/projects_list.json', 'utf8'));

function fetchMeta(targetUrl) {
  return new Promise((resolve) => {
    let urlObj;
    try {
      urlObj = new URL(targetUrl);
    } catch {
      return resolve({ success: false, error: 'Invalid URL' });
    }

    const lib = urlObj.protocol === 'https:' ? https : http;
    const req = lib.get(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      timeout: 10000
    }, (res) => {
      // Handle redirects
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        let redirect = res.headers.location;
        if (!redirect.startsWith('http')) {
          redirect = new URL(redirect, targetUrl).toString();
        }
        return fetchMeta(redirect).then(resolve);
      }

      if (res.statusCode >= 400) {
        return resolve({ success: false, status: res.statusCode });
      }

      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => {
        if (data.length < 150000) data += chunk; // collect first 150kb
      });
      res.on('end', () => {
        // Extract title
        const titleMatch = data.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '';

        // Extract meta description
        const descMatch = data.match(/<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["']/i) ||
                          data.match(/<meta[^>]*content=["']([\s\S]*?)["'][^>]*name=["']description["']/i);
        const description = descMatch ? descMatch[1].replace(/\s+/g, ' ').trim() : '';

        // Extract OG description
        const ogDescMatch = data.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([\s\S]*?)["']/i);
        const ogDesc = ogDescMatch ? ogDescMatch[1].replace(/\s+/g, ' ').trim() : '';

        // Extract H1 / H2
        const h1Matches = [...data.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
        const h2Matches = [...data.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 5);

        // Tech indicators
        const isWP = /wp-content|wp-includes|wordpress/i.test(data);
        const isWoo = /woocommerce/i.test(data);
        const isElementor = /elementor/i.test(data);
        const isShopify = /cdn\.shopify\.com/i.test(data);
        const isReact = /react|__next|_next/i.test(data);

        resolve({
          success: true,
          status: res.statusCode,
          title,
          description: description || ogDesc,
          h1: h1Matches,
          h2: h2Matches,
          tech: { isWP, isWoo, isElementor, isShopify, isReact }
        });
      });
    });

    req.on('error', (err) => resolve({ success: false, error: err.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ success: false, error: 'Timeout' });
    });
  });
}

async function run() {
  console.log(`Starting scan of ${list.length} projects...`);
  const results = {};

  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    console.log(`[${i + 1}/${list.length}] Scraping: ${p.title} (${p.category}) -> ${p.live_url}`);

    let targetUrl = p.live_url;
    // If it's a pagespeed URL, extract the underlying domain!
    if (targetUrl.includes('pagespeed.web.dev/analysis/')) {
      const match = targetUrl.match(/analysis\/([^\/]+)/);
      if (match && match[1]) {
        const cleanedDomain = match[1].replace(/^https?-/, '').replace(/-/g, '.');
        targetUrl = `https://${cleanedDomain}`;
        console.log(`   ↳ Underlying domain for SEO analysis: ${targetUrl}`);
      }
    }

    const res = await fetchMeta(targetUrl);
    results[p.id] = {
      project: p,
      targetUrl,
      scraped: res
    };

    if (res.success) {
      console.log(`   ✓ Title: ${res.title.slice(0, 60)}...`);
      if (res.description) console.log(`   ✓ Desc: ${res.description.slice(0, 75)}...`);
    } else {
      console.log(`   ✗ Notice: ${res.error || res.status}`);
    }

    // Small delay to be polite
    await new Promise(r => setTimeout(r, 200));
  }

  fs.writeFileSync('backup/scraped_project_data.json', JSON.stringify(results, null, 2));
  console.log('✅ Finished scraping! Saved to backup/scraped_project_data.json');
}

run().catch(console.error);
