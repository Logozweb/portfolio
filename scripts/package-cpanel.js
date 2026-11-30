const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DEPLOY_DIR = path.join(ROOT, 'cpanel-deploy');

console.log('🚀 Preparing cPanel Production Deployment Package...');

// 1. Build Vite frontend
console.log('📦 Step 1: Building Vite production bundle...');
execSync('npm --prefix pauladisa-v2 run build', { stdio: 'inherit', cwd: ROOT });

// 2. Generate updated OpenGraph social card
console.log('🖼️ Step 2: Generating latest 1200x630 OpenGraph social card...');
execSync('node scripts/generate-og-image.js', { stdio: 'inherit', cwd: ROOT });

// 3. Clean and recreate deploy directory
if (fs.existsSync(DEPLOY_DIR)) {
  fs.rmSync(DEPLOY_DIR, { recursive: true, force: true });
}
fs.mkdirSync(DEPLOY_DIR, { recursive: true });

// Helper to copy directory recursively
function copyDirSync(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// 4. Copy required production files
console.log('📂 Step 3: Copying server and runtime files...');
const filesToCopy = [
  'server.js',
  'package.json',
  'package-lock.json',
  'data.db',
  'og-preview.jpg',
  'robots.txt',
  'sitemap.xml',
  '.htaccess',
  '.env.example'
];

filesToCopy.forEach(file => {
  const src = path.join(ROOT, file);
  const dest = path.join(DEPLOY_DIR, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`  ✓ Copied ${file}`);
  }
});

// Copy directories
console.log('📂 Step 4: Copying assets, server engines, and built client...');
copyDirSync(path.join(ROOT, 'assets'), path.join(DEPLOY_DIR, 'assets'));
console.log('  ✓ Copied assets/');

copyDirSync(path.join(ROOT, 'server'), path.join(DEPLOY_DIR, 'server'));
console.log('  ✓ Copied server/ (AI Assistant Engine)');

copyDirSync(path.join(ROOT, 'pauladisa-v2', 'dist'), path.join(DEPLOY_DIR, 'dist'));
console.log('  ✓ Copied pauladisa-v2/dist/ -> dist/');

// Also copy root CV if present
const cvPdf = path.join(ROOT, 'Paul Adisa.pdf');
if (fs.existsSync(cvPdf)) {
  fs.copyFileSync(cvPdf, path.join(DEPLOY_DIR, 'Paul Adisa.pdf'));
  console.log('  ✓ Copied Paul Adisa.pdf');
}

// 5. Create zip archive for 1-click cPanel File Manager upload
console.log('🗜️ Step 5: Creating cpanel-production-build.zip...');
const zipOutput = path.join(ROOT, 'cpanel-production-build.zip');
if (fs.existsSync(zipOutput)) {
  fs.unlinkSync(zipOutput);
}

try {
  // Use high-speed native tar to create standard zip archive
  execSync(`tar -a -c -f "${zipOutput}" -C "${DEPLOY_DIR}" .`, {
    stdio: 'inherit',
    cwd: ROOT
  });
  const zipStats = fs.statSync(zipOutput);
  const mb = (zipStats.size / (1024 * 1024)).toFixed(2);
  console.log(`\n🎉 SUCCESS! Production deployment zip created:`);
  console.log(`   File: ${zipOutput} (${mb} MB)`);
  console.log(`   Deploy folder: ${DEPLOY_DIR}`);
} catch (err) {
  console.error('Failed to create zip archive automatically, but cpanel-deploy/ directory is ready:', err.message);
}
