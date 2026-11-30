const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

async function generateOGImage() {
  const width = 1200;
  const height = 630;

  // Resize Paul's cutout image to fit on right side of the card
  const picHeight = 600;
  const picResized = await sharp(path.join(__dirname, '..', 'My Pic.png'))
    .resize({ height: picHeight, fit: 'inside' })
    .toBuffer();

  const picMeta = await sharp(picResized).metadata();
  const picWidth = picMeta.width;

  // Background SVG with modern Dennis Snellenberg dark palette, sleek gradients and crisp typography
  const svgOverlay = `
  <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0a0a0c" />
        <stop offset="60%" stop-color="#111217" />
        <stop offset="100%" stop-color="#181a22" />
      </linearGradient>
      <radialGradient id="glow" cx="20%" cy="30%" r="50%">
        <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.18" />
        <stop offset="100%" stop-color="#3b82f6" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="glow2" cx="80%" cy="70%" r="60%">
        <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.12" />
        <stop offset="100%" stop-color="#06b6d4" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="cyanGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#38bdf8" />
        <stop offset="100%" stop-color="#818cf8" />
      </linearGradient>
    </defs>

    <!-- Background Base -->
    <rect width="${width}" height="${height}" fill="url(#bgGrad)" />
    <rect width="${width}" height="${height}" fill="url(#glow)" />
    <rect width="${width}" height="${height}" fill="url(#glow2)" />

    <!-- Subtle Grid Lines -->
    <path d="M 0 100 L 1200 100 M 0 200 L 1200 200 M 0 300 L 1200 300 M 0 400 L 1200 400 M 0 500 L 1200 500" stroke="#ffffff" stroke-opacity="0.02" stroke-width="1" />
    <path d="M 200 0 L 200 630 M 400 0 L 400 630 M 600 0 L 600 630 M 800 0 L 800 630 M 1000 0 L 1000 630" stroke="#ffffff" stroke-opacity="0.02" stroke-width="1" />

    <!-- Border highlight -->
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="0" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="2" />

    <!-- Status Badge -->
    <g transform="translate(80, 80)">
      <rect width="260" height="36" rx="18" fill="#1e293b" fill-opacity="0.8" stroke="#334155" stroke-width="1" />
      <circle cx="20" cy="18" r="5" fill="#10b981" />
      <text x="36" y="23" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="600" fill="#94a3b8" letter-spacing="1.5">AVAILABLE FOR PROJECTS</text>
    </g>

    <!-- Main Title -->
    <text x="80" y="200" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="64" font-weight="800" fill="#f8fafc" letter-spacing="-1.5">Paul Adisa</text>

    <!-- Subtitle / Role -->
    <text x="80" y="252" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="28" font-weight="600" fill="url(#cyanGrad)" letter-spacing="-0.5">Full-Stack Web Developer &amp; WordPress Specialist</text>

    <!-- Short Pitch / Bio -->
    <text x="80" y="310" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="18" font-weight="400" fill="#94a3b8">Bespoke interactive web applications, high-performance WordPress systems,</text>
    <text x="80" y="338" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="18" font-weight="400" fill="#94a3b8">Core Web Vitals tuning (95–100 PageSpeed), and technical SEO.</text>

    <!-- Feature Metrics -->
    <g transform="translate(80, 400)">
      <!-- Metric 1 -->
      <g>
        <rect width="140" height="74" rx="10" fill="#ffffff" fill-opacity="0.04" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1" />
        <text x="20" y="34" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="700" fill="#38bdf8">150+</text>
        <text x="20" y="56" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="500" fill="#94a3b8">Projects Shipped</text>
      </g>
      <!-- Metric 2 -->
      <g transform="translate(154, 0)">
        <rect width="140" height="74" rx="10" fill="#ffffff" fill-opacity="0.04" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1" />
        <text x="20" y="34" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="700" fill="#34d399">5.0 ★</text>
        <text x="20" y="56" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="500" fill="#94a3b8">Upwork Rating</text>
      </g>
      <!-- Metric 3 -->
      <g transform="translate(308, 0)">
        <rect width="140" height="74" rx="10" fill="#ffffff" fill-opacity="0.04" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1" />
        <text x="20" y="34" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="700" fill="#a78bfa">5+ Yrs</text>
        <text x="20" y="56" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="500" fill="#94a3b8">Experience</text>
      </g>
      <!-- Metric 4 -->
      <g transform="translate(462, 0)">
        <rect width="140" height="74" rx="10" fill="#ffffff" fill-opacity="0.04" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1" />
        <text x="20" y="34" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="700" fill="#f43f5e">5</text>
        <text x="20" y="56" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="500" fill="#94a3b8">Countries Served</text>
      </g>
    </g>

    <!-- Footer URL & Verification -->
    <g transform="translate(80, 560)">
      <text x="0" y="0" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16" font-weight="600" fill="#64748b">https://pauladisa.com</text>
      <text x="240" y="0" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="500" fill="#475569">· Lagos, Nigeria · Worldwide Delivery</text>
    </g>
  </svg>
  `;

  // Position portrait on right side
  const picLeft = width - picWidth - 40;
  const picTop = height - picHeight;

  // Composite SVG and portrait
  const ogBuffer = await sharp(Buffer.from(svgOverlay))
    .composite([
      {
        input: picResized,
        top: picTop,
        left: Math.max(0, picLeft),
      }
    ])
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();

  const outPublic = path.join(__dirname, '..', 'pauladisa-v2', 'public', 'og-preview.jpg');
  const outAssets = path.join(__dirname, '..', 'assets', 'img', 'og-preview.jpg');
  const outRoot = path.join(__dirname, '..', 'og-preview.jpg');

  fs.writeFileSync(outPublic, ogBuffer);
  fs.writeFileSync(outAssets, ogBuffer);
  fs.writeFileSync(outRoot, ogBuffer);

  console.log('Generated og-preview.jpg successfully at:', outPublic, outAssets, outRoot);
}

generateOGImage().catch(console.error);
