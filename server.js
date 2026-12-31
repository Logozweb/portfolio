const express = require('express');
const compression = require('compression');
const path = require('path');
const fs = require('fs');
const session = require('express-session');
const multer = require('multer');
const sharp = require('sharp');
const bcrypt = require('bcryptjs');
const initSqlJs = require('sql.js');
const nodemailer = require('nodemailer');
const { handleAIChat } = require('./server/ai-assistant');
const {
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
} = require('./server/whatsapp-notifier');

const app = express();
app.set('trust proxy', 1);

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} ${ms}ms`);
  });
  next();
});

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const IMG_DIR = path.join(ROOT, 'assets', 'img');
const PUBLIC_IMG_DIR = path.join(ROOT, 'pauladisa-v2', 'public');
const DB_PATH = path.join(ROOT, 'data.db');
const REACT_DIST = fs.existsSync(path.join(ROOT, 'dist'))
  ? path.join(ROOT, 'dist')
  : path.join(ROOT, 'pauladisa-v2', 'dist');

// Ensure image folders exist
['web', 'app', 'seo', 'mobile'].forEach((dir) => {
  const p = path.join(IMG_DIR, dir);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

// Global DB instance
let SQL;
let db;

// Initialize SQL.js database
const initDB = async () => {
  SQL = await initSqlJs();
  
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Create tables
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS works (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT CHECK(category IN ('web','app','seo','mobile')),
    image_path TEXT,
    live_url TEXT,
    sort_order INTEGER DEFAULT 0,
    description TEXT,
    challenge TEXT,
    solution TEXT,
    outcome TEXT,
    tech_stack TEXT,
    client_name TEXT,
    started_date TEXT,
    completed_date TEXT,
    before_image_path TEXT,
    process_images TEXT,
    psi_results TEXT,
    psi_last_updated TEXT
  )`);

  // Migration: Upgrade works table CHECK constraint to include 'mobile'
  try {
    const tableSqlRes = db.exec("SELECT sql FROM sqlite_master WHERE name='works'");
    const currentSql = tableSqlRes[0]?.values[0][0] || '';
    if (currentSql.includes("CHECK(category IN ('web','app','seo'))") && !currentSql.includes("'mobile'")) {
      console.log('🔄 Migrating works table to support mobile category...');
      db.run("BEGIN TRANSACTION;");
      db.run(`CREATE TABLE works_migrated (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        category TEXT CHECK(category IN ('web','app','seo','mobile')),
        image_path TEXT,
        live_url TEXT,
        sort_order INTEGER DEFAULT 0,
        description TEXT,
        challenge TEXT,
        solution TEXT,
        outcome TEXT,
        tech_stack TEXT,
        client_name TEXT,
        started_date TEXT,
        completed_date TEXT,
        before_image_path TEXT,
        process_images TEXT,
        psi_results TEXT,
        psi_last_updated TEXT
      )`);
      db.run(`INSERT INTO works_migrated SELECT 
        id, title, category, image_path, live_url, sort_order, 
        description, challenge, solution, outcome, tech_stack, client_name, 
        started_date, completed_date, before_image_path, process_images, 
        psi_results, psi_last_updated 
        FROM works`);
      db.run("DROP TABLE works;");
      db.run("ALTER TABLE works_migrated RENAME TO works;");
      db.run("COMMIT;");
      saveDB();
      console.log('✅ Works table successfully migrated with mobile category support!');
    }
  } catch (migErr) {
    console.error('Mobile category migration error:', migErr);
  }

  // Migration: Add new columns to existing works table if they don't exist
  try {
    const checkCol = db.exec("PRAGMA table_info(works)");
    const existingCols = checkCol[0]?.values.map(row => row[1]) || [];
    
    const newCols = [
      'description', 'challenge', 'solution', 'outcome', 
      'tech_stack', 'client_name', 'started_date', 'completed_date',
      'before_image_path', 'process_images'
    ];
    
    newCols.forEach(col => {
      if (!existingCols.includes(col)) {
        try {
          db.run(`ALTER TABLE works ADD COLUMN ${col} TEXT`);
        } catch (e) {
          // Column might already exist
        }
      }
    });
    // Add PSI columns if missing
    if (!existingCols.includes('psi_results')) {
      try { db.run('ALTER TABLE works ADD COLUMN psi_results TEXT'); } catch (e) {}
    }
    if (!existingCols.includes('psi_last_updated')) {
      try { db.run('ALTER TABLE works ADD COLUMN psi_last_updated TEXT'); } catch (e) {}
    }
    if (!existingCols.includes('all_order')) {
      try { db.run('ALTER TABLE works ADD COLUMN all_order INTEGER DEFAULT 0'); } catch (e) {}
    }
    if (!existingCols.includes('show_in_all')) {
      try { db.run('ALTER TABLE works ADD COLUMN show_in_all INTEGER DEFAULT 1'); } catch (e) {}
    }
  } catch (e) {
    console.log('Migration check skipped:', e.message);
  }

  // Create Experiences, Certifications, Education, Services, and Testimonials tables
  db.run(`CREATE TABLE IF NOT EXISTS experiences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    period TEXT,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    location TEXT,
    desc TEXT,
    sort_order INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS certifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year TEXT,
    title TEXT NOT NULL,
    issuer TEXT NOT NULL,
    image_path TEXT,
    verify_url TEXT,
    credential_id TEXT,
    description TEXT,
    sort_order INTEGER DEFAULT 0
  )`);

  // Migration: Add image_path, verify_url, credential_id, description to existing certifications table
  try {
    const certColRes = db.exec("PRAGMA table_info(certifications)");
    const certCols = certColRes[0]?.values.map(r => r[1]) || [];
    ['image_path', 'verify_url', 'credential_id', 'description'].forEach(col => {
      if (!certCols.includes(col)) {
        try { db.run(`ALTER TABLE certifications ADD COLUMN ${col} TEXT`); } catch (e) {}
      }
    });
  } catch (e) {}

  db.run(`CREATE TABLE IF NOT EXISTS education (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year TEXT,
    degree TEXT NOT NULL,
    school TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    num TEXT,
    title TEXT NOT NULL,
    desc TEXT,
    tags TEXT,
    sort_order INTEGER DEFAULT 0
  )`);

    // Site Settings & WhatsApp Configuration Table
  db.run(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )`);

  // Visitor Presence Logs Table
  db.run(`CREATE TABLE IF NOT EXISTS visitor_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ip TEXT,
    city TEXT,
    region TEXT,
    country TEXT,
    country_code TEXT,
    isp TEXT,
    device TEXT,
    page TEXT,
    referrer TEXT,
    user_agent TEXT,
    alert_sent INTEGER DEFAULT 0,
    alert_error TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Pre-seed WhatsApp defaults
  try {
    const checkSettings = db.exec("SELECT COUNT(*) FROM settings WHERE key='whatsapp_phone'");
    if (!checkSettings.length || !checkSettings[0].values[0][0]) {
      db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp_phone', '+2347036953951')");
      db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp_enabled', '1')");
      db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp_cooldown_mins', '30')");
      db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp_provider', 'callmebot')");
      db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('whatsapp_apikey', '')");
    }
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('ai_chat_enabled', '1')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('works_default_view', 'list')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('works_default_category', 'all')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('works_per_page', '8')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('works_all_per_page', '9')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('availability_status', 'open_fulltime')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('availability_note', 'Available immediately • Remote / Relocation')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('cv_download_enabled', '1')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('cv_file_path', '/Paul Adisa.pdf')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('default_theme', 'dark')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('preloader_mode', 'on')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('smooth_scroll_enabled', '1')");
    db.run(`INSERT OR IGNORE INTO settings (key, value) VALUES ('visible_sections', '{"about":true,"resume":true,"services":true,"works":true,"testimonials":true,"contact":true}')`);
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('maintenance_mode', '0')");
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('maintenance_message', 'Portfolio is currently undergoing scheduled updates. Please check back shortly or reach out via hello@pauladisa.com.')");
  } catch (e) {
    console.error('Settings initialization notice:', e.message);
  }

  db.run(`CREATE TABLE IF NOT EXISTS testimonials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_name TEXT NOT NULL,
    client_project TEXT,
    platform TEXT,
    quote TEXT NOT NULL,
    rating TEXT DEFAULT '5.0',
    sort_order INTEGER DEFAULT 0
  )`);

  // Pre-seed tables if empty so current portfolio data is preserved
  try {
    const expCount = db.exec("SELECT COUNT(*) as c FROM experiences")[0]?.values[0][0] || 0;
    if (expCount === 0) {
      const SEED_EXP = [
        ['Aug 2026 — Present', 'Buckler Systems Limited', 'Nigeria', 'Web Developer / E-commerce Officer', 'Managed end-to-end storefront operations, inventory synchronization, and custom schema optimization. Engineered cross-functional digital workflows pairing e-commerce with CRM tools, automated notification pipelines, custom PHP plugins, and cPanel/DNS server tuning.', 1],
        ['Mar 2026 — Jul 2026', 'MNIKS Purple', 'Nigeria (Remote)', 'WordPress & Web Developer', 'Optimized platform performance using lazy loading, font preloading, caching, and database cleaning. Restructured data to migrate 1,600+ products, created AI-generated visuals, and established a unified design system.', 2],
        ['Sep 2025 — Jan 2026', 'Ditrop', 'United Kingdom (Remote)', 'Web Developer', 'Developed a custom service cost calculator plugin to boost quote request conversions. Built the main company website from scratch, translated complex Figma designs into responsive interfaces, and launched product-specific landing sites.', 3],
        ['Aug 2025 — Sep 2025', 'Wellfareway Consulting LLC', 'United States (Remote)', 'Web & SEO Developer', 'Engineered a sleek, responsive corporate web layout and executed technical on-page optimizations to maximize visibility and indexing on search engines.', 4],
        ['Mar 2024 — Sep 2025', 'Mediv Consult', 'Nigeria (Remote)', 'Web Developer', 'Built custom dynamic web systems with Elementor and Advanced Custom Fields (ACF). Improved UI accessibility resulting in a 30% increase in engagement metrics, and optimized Core Web Vitals via code minification.', 5],
        ['Sep 2023 — Aug 2025', 'PowerWeb Design', 'Miami, USA (Remote)', 'Website Developer', 'Collaborated with design teams to translate requirements into accessible, responsive interfaces using HTML5, CSS3, and JavaScript, while executing technical SEO to drive organic search traffic.', 6],
        ['Sep 2021 — Dec 2024', 'Elior Digital Agency', 'United States (Remote)', 'Web Developer', 'Developed bespoke client websites in a digital agency setting, standardizing UI consistency and boosting mobile responsiveness to improve conversion by 30%.', 7],
        ['Mar 2020 — May 2024', 'ProfitableChoice LLC', 'Nigeria', 'Web Developer', 'Developed full-stack web platforms from scratch, boosting organic traffic by 45% via Core Web Vitals, Google Lighthouse tuning, and robust WordPress security hardening.', 8]
      ];
      SEED_EXP.forEach(row => {
        db.run('INSERT INTO experiences (period, company, location, role, desc, sort_order) VALUES (?, ?, ?, ?, ?, ?)', row);
      });
      console.log('Seeded initial experiences');
    }

    const certCount = db.exec("SELECT COUNT(*) as c FROM certifications")[0]?.values[0][0] || 0;
    if (certCount === 0) {
      const SEED_CERTS = [
        ['2026', 'Microsoft Azure Essentials', 'Microsoft & LinkedIn', 1],
        ['2026', 'Sales & Marketing', 'Jobberman', 2],
        ['2025', 'A.I Agent & Engineering', 'ConCreap', 3],
        ['2025', 'Prompt Engineering', 'Udemy', 4],
        ['2025', 'WordPress Web Design', 'Udemy', 5]
      ];
      SEED_CERTS.forEach(row => {
        db.run('INSERT INTO certifications (year, title, issuer, sort_order) VALUES (?, ?, ?, ?)', row);
      });
      console.log('Seeded initial certifications');
    }

    const eduCount = db.exec("SELECT COUNT(*) as c FROM education")[0]?.values[0][0] || 0;
    if (eduCount === 0) {
      const SEED_EDU = [
        ['2024', 'Post-Graduate Diploma — ICT', 'SQI College of ICT', 1],
        ['2021', 'B.Tech, Computer Engineering', 'Ladoke Akintola University of Technology (LAUTECH)', 2]
      ];
      SEED_EDU.forEach(row => {
        db.run('INSERT INTO education (year, degree, school, sort_order) VALUES (?, ?, ?, ?)', row);
      });
      console.log('Seeded initial education');
    }

    const srvCount = db.exec("SELECT COUNT(*) as c FROM services")[0]?.values[0][0] || 0;
    if (srvCount === 0) {
      const SEED_SRV = [
        ['01', 'Full-Stack Web Development & Modern Web Apps', 'Bespoke, high-converting digital platforms and interactive web applications engineered with clean React.js, modern JavaScript (ES6+), HTML5, and CSS3. Built for lightning-fast speeds, seamless interactivity, and pixel-perfect responsiveness across all screen sizes.', 'React.js, Node.js, JavaScript (ES6+), Clean Code, Responsive UI', 1],
        ['02', 'Backend Architecture & REST API Engineering', 'Scalable server-side architectures, REST API integrations, and robust database design using Node.js, Express, Python, and MySQL. Structured to handle high-traffic concurrency, secure authentication, and real-time data synchronization.', 'Node.js, Python, REST APIs, MySQL, Database Design', 2],
        ['03', 'CRM Systems & Automated Workflow Pipelines', 'End-to-end CRM integrations (HubSpot, GoHighLevel), automated webhook pipelines, and notification bots. Connecting frontend customer touchpoints directly into automated operational workflows to supercharge conversion tracking and team productivity.', 'CRM Integrations, Webhooks, Automations, API Pipelines', 3],
        ['04', 'Custom WordPress & Bespoke Plugin Architecture', 'Advanced custom theme development from scratch, bespoke WordPress plugins, and high-performance builder setups (Elementor, Divi, ACF, WPLMS). Enterprise-grade content architecture tailored for maintainability, speed, and zero plugin bloat.', 'Custom Themes, Plugin Development, ACF, Elementor, WooCommerce', 4],
        ['05', 'Technical SEO & Core Web Vitals Optimization', 'Comprehensive technical SEO audits, structured JSON-LD schema markup, font preloading, image optimization, and server-side caching. Proven track record tuning web platforms to achieve consistent 95–100 Google PageSpeed scores and top organic visibility.', 'Core Web Vitals, PageSpeed 100, JSON-LD Schema, Technical Audits', 5],
        ['06', 'E-Commerce Storefronts & Cloud Infrastructure', 'Scalable e-commerce systems (WooCommerce, Shopify) handling thousands of live products, optimized checkout funnels, and payment gateway integrations. Backed by secure cPanel/WHM server tuning and Microsoft Azure cloud essentials.', 'WooCommerce, Payment Gateways, cPanel / WHM, Azure, Security', 6]
      ];
      SEED_SRV.forEach(row => {
        db.run('INSERT INTO services (num, title, desc, tags, sort_order) VALUES (?, ?, ?, ?, ?)', row);
      });
      console.log('Seeded initial services');
    }

    const testCount = db.exec("SELECT COUNT(*) as c FROM testimonials")[0]?.values[0][0] || 0;
    if (testCount === 0) {
      const SEED_TEST = [
        ['Fintech & SaaS Founder', 'WordPress Website Development with Animations', 'Upwork Verified', 'Paul is a very good and skilled website developer. He converted my requirements into a responsive, visually pleasing website and communicated professionally throughout.', '5.0', 1],
        ['E-Commerce Director', 'Custom WordPress Architecture & Speed Optimization', 'Upwork Verified', 'It was simple and effortless working with Paul. Clean code, sharp eye for design, and prompt delivery. I would definitely rehire him for any future high-impact projects.', '5.0', 2],
        ['Creative Agency Principal', 'Interactive Showcase (Elementor & Custom Code)', 'Upwork Verified', 'I was so lucky to find Paul. The website he built was beautiful, user-friendly and exactly what I envisioned. He exceeded my expectations and I recommend him without hesitation.', '5.0', 3],
        ['Tech Startup CTO', 'Full-Stack Web App & Strong PHP Integration', 'Upwork Verified', "Paul absolutely crushed it with a super fast turnaround. There is no aspect of performance, bespoke scripting, or responsive layout he can't optimize. Outstanding talent.", '5.0', 4],
        ['Healthcare & Corporate Lead', 'Enterprise Bug Fix & Landing Page Re-architecture', 'Upwork Verified', 'Paul was absolutely outstanding and did a great job. Timely, professional and patient even when our internal communication was slow. We highly recommend his skills.', '5.0', 5]
      ];
      SEED_TEST.forEach(row => {
        db.run('INSERT INTO testimonials (client_name, client_project, platform, quote, rating, sort_order) VALUES (?, ?, ?, ?, ?, ?)', row);
      });
      console.log('Seeded initial testimonials');
    }
    saveDB();
  } catch (e) {
    console.error('Error pre-seeding portfolio entities:', e);
  }

  // Seed admin if needed
  const users = db.exec("SELECT COUNT(*) as c FROM users");
  if (users.length === 0 || users[0].values.length === 0) {
    const hash = await bcrypt.hash('admin123', 10);
    const adminEmail = process.env.ADMIN_EMAIL || 'hello@pauladisa.com';
    db.run('INSERT INTO users(username, password_hash, email) VALUES(?, ?, ?)', 
      ['admin', hash, adminEmail]);
    saveDB();
    console.log('Seeded admin user: admin / admin123');
  }

  console.log('Database initialized');
};

// Save database to file
const saveDB = () => {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
};

const IMAGE_WIDTHS = [140, 400, 800, 1200, 1600];

const optimizeImageFile = async (filePath) => {
  try {
    const ext = path.extname(filePath).toLowerCase();
    const optimizedPath = `${filePath}.opt`;
    let pipeline = sharp(filePath).rotate().resize({ width: 1600, withoutEnlargement: true });

    // Base optimization (replace original if smaller)
    if (['.jpg', '.jpeg'].includes(ext)) {
      await pipeline.jpeg({ quality: 80, mozjpeg: true }).toFile(optimizedPath);
    } else if (ext === '.png') {
      await pipeline.png({ quality: 80, compressionLevel: 9, adaptiveFiltering: true }).toFile(optimizedPath);
    } else if (ext === '.webp') {
      await pipeline.webp({ quality: 80 }).toFile(optimizedPath);
    } else {
      return;
    }

    const originalSize = fs.statSync(filePath).size;
    const optimizedSize = fs.statSync(optimizedPath).size;
    if (optimizedSize < originalSize) {
      fs.renameSync(optimizedPath, filePath);
    } else {
      fs.unlinkSync(optimizedPath);
    }

    // Generate responsive variants (WebP + AVIF)
    const base = filePath.replace(path.extname(filePath), '');
    await Promise.all(IMAGE_WIDTHS.map(async (w) => {
      try {
        const webpPath = `${base}-${w}.webp`;
        const avifPath = `${base}-${w}.avif`;
        await sharp(filePath).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 72 }).toFile(webpPath);
        await sharp(filePath).rotate().resize({ width: w, withoutEnlargement: true }).avif({ quality: 50 }).toFile(avifPath);
      } catch (e) {
        console.error('variant generation failed for', filePath, w, e.message);
      }
    }));

  } catch (err) {
    console.error('Image optimization failed:', err);
  }
};

const optimizeExistingUploads = async () => {
  const walk = (dir) => {
    const items = [];
    for (const name of fs.readdirSync(dir)) {
      const fullPath = path.join(dir, name);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        items.push(...walk(fullPath));
      } else if (stat.isFile()) {
        const ext = path.extname(fullPath).toLowerCase();
        if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
          items.push(fullPath);
        }
      }
    }
    return items;
  };

  try {
    const existingImages = [
      ...walk(IMG_DIR),
      ...(fs.existsSync(PUBLIC_IMG_DIR) ? walk(PUBLIC_IMG_DIR) : []),
      ...(fs.existsSync(REACT_DIST) ? walk(REACT_DIST) : []),
    ];
    console.log(`Optimizing ${existingImages.length} existing uploaded image(s)...`);
    for (const imagePath of existingImages) {
      await optimizeImageFile(imagePath);
    }
    console.log('Existing image optimization complete.');
  } catch (err) {
    console.error('Failed to optimize existing uploads:', err);
  }
};

app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'portfolio-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    }
  })
);

// Serve Static Assets with cache headers
app.use('/assets', express.static(path.join(ROOT, 'assets'), {
  maxAge: '1y',
  immutable: true,
  etag: false,
}));

const requireAuth = (req, res, next) => {
  if (req.session && req.session.userId) return next();
  res.status(401).json({ error: 'Not authenticated' });
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      const cat = req.body.category || 'misc';
      const dest = path.join(IMG_DIR, String(cat));
      if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    } catch (err) {
      cb(err);
    }
  },
  filename: (_req, file, cb) => {
    const safe = Date.now() + '-' + file.originalname.replace(/[^\w.\- ]+/g, '');
    cb(null, safe);
  }
});

const upload = multer({ 
  storage, 
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only images allowed'));
    }
  }
});

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain');
  res.send(`User-agent: *
Allow: /

Disallow: /icu4u/

Sitemap: https://www.pauladisa.com/sitemap.xml
`);
});

app.get('/llms.txt', (_req, res) => {
  const llmsPath = path.join(REACT_DIST, 'llms.txt');
  if (fs.existsSync(llmsPath)) {
    res.type('text/markdown; charset=utf-8');
    return res.sendFile(llmsPath);
  }
  res.type('text/markdown; charset=utf-8');
  res.send('# Paul Adisa — Full-Stack Web Developer & WordPress Specialist\n\n- Portfolio: https://pauladisa.com\n- Works API: https://pauladisa.com/api/works\n- Services API: https://pauladisa.com/api/services\n- Contact: hello@pauladisa.com\n');
});

app.get(['/.well-known/ai-catalog.json', '/.well-known/ard.json'], (_req, res) => {
  const ardPath = path.join(REACT_DIST, '.well-known', 'ai-catalog.json');
  if (fs.existsSync(ardPath)) {
    res.type('application/json; charset=utf-8');
    return res.sendFile(ardPath);
  }
  res.json({
    specVersion: '1.0',
    host: {
      displayName: 'Paul Adisa Portfolio',
      identifier: 'pauladisa.com'
    },
    entries: [
      {
        identifier: 'urn:air:pauladisa.com:api:works',
        displayName: 'Portfolio Projects Catalog',
        type: 'application/json',
        url: 'https://pauladisa.com/api/works'
      },
      {
        identifier: 'urn:air:pauladisa.com:api:services',
        displayName: 'Engineering & Consulting Services',
        type: 'application/json',
        url: 'https://pauladisa.com/api/services'
      },
      {
        identifier: 'urn:air:pauladisa.com:api:certifications',
        displayName: 'Verified Certifications',
        type: 'application/json',
        url: 'https://pauladisa.com/api/certifications'
      }
    ]
  });
});

// Dynamic Sitemap Generation for Google & Bing Indexing
app.get('/sitemap.xml', (req, res) => {
  try {
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.get('host') || 'pauladisa.com';
    const base = `${proto}://${host}`;
    const today = new Date().toISOString().split('T')[0];

    const worksRes = db.exec('SELECT id, completed_date FROM works');
    const projectUrls = (worksRes.length > 0 && worksRes[0].values)
      ? worksRes[0].values.map(row => {
          const id = row[0];
          const lastmod = row[1] || today;
          return `  <url>
    <loc>${base}/project/${id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`;
        }).join('\n')
      : '';

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${base}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${base}/#works</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${base}/#services</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${base}/#resume</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${base}/#testimonials</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${base}/#contact</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
${projectUrls}
</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err) {
    console.error('Sitemap error:', err);
    res.status(500).send('Error generating sitemap');
  }
});

// Auth endpoints
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = db.exec(
      'SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1',
      [username, username]
    );
    
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result[0].values[0];
    const [id, user_username, hash, email] = user;
    
    const ok = await bcrypt.compare(password, hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    
    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'Session error' });
      req.session.userId = id;
      req.session.save((err) => {
        if (err) return res.status(500).json({ error: 'Session error' });
        res.json({ ok: true });
      });
    });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/me', (req, res) => {
  res.json({ userId: req.session.userId || null });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

// Self-Service Admin Password Reset API
app.post('/api/reset-password', async (req, res) => {
  const { email, new_password, recovery_key } = req.body || {};
  if (!email || !new_password) {
    return res.status(400).json({ error: 'Email/username and new password are required' });
  }

  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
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


// Works API
app.get('/api/works', (req, res) => {
  try {
    const result = db.exec(
      'SELECT * FROM works ORDER BY sort_order ASC, id ASC'
    );

    const requestedCategory = typeof req.query.category === 'string' ? req.query.category.toLowerCase() : null;
    if (requestedCategory && !['web', 'app', 'seo', 'mobile'].includes(requestedCategory)) {
      return res.status(400).json({ error: 'Invalid category' });
    }

    const cols = result.length > 0 ? result[0].columns : [];
    const works = result.length > 0 ? result[0].values.map(row => {
      const obj = {};
      cols.forEach((c, i) => { obj[c] = row[i]; });
      if (obj.process_images && typeof obj.process_images === 'string') {
        try { obj.process_images = JSON.parse(obj.process_images); } catch { obj.process_images = []; }
      } else if (!obj.process_images) {
        obj.process_images = [];
      }
      if (obj.psi_results && typeof obj.psi_results === 'string') {
        try { obj.psi_results = JSON.parse(obj.psi_results); } catch { obj.psi_results = null; }
      }
      return obj;
    }) : [];

    const filteredWorks = requestedCategory ? works.filter(work => work.category === requestedCategory) : works;
    res.json(filteredWorks);
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

// Single Work API
app.get('/api/works/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = db.exec('SELECT * FROM works WHERE id = ? LIMIT 1', [id]);
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: 'Work not found' });
    }
    const cols = result[0].columns;
    const row = result[0].values[0];
    const work = {};
    cols.forEach((c, i) => { work[c] = row[i]; });
    if (work.process_images && typeof work.process_images === 'string') {
      try { work.process_images = JSON.parse(work.process_images); } catch { work.process_images = []; }
    } else if (!work.process_images) {
      work.process_images = [];
    }
    if (work.psi_results && typeof work.psi_results === 'string') {
      try { work.psi_results = JSON.parse(work.psi_results); } catch { work.psi_results = null; }
    }
    res.json(work);
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

// AI Assistant Chat API
// --- WhatsApp Notification & Visitor Detection Endpoints ---

// Public Visitor Presence Beacon
app.post('/api/visitor-ping', async (req, res) => {
  // Respond immediately so frontend isn't waiting
  res.json({ ok: true });

  try {
    const userAgent = req.headers['user-agent'] || '';
    if (isBot(userAgent)) {
      return; // Filter out automated bots and crawlers
    }

    // Ignore admin sessions
    if (req.session && req.session.userId) {
      return;
    }

    const { page, referrer, screen } = req.body || {};
    if (page && (page.includes('/icu4u') || page.includes('admin'))) {
      return; // Do not alert on admin dashboard visits
    }

    const forwarded = req.headers['x-forwarded-for'];
    const clientIp = (forwarded ? forwarded.split(',')[0].trim() : (req.headers['cf-connecting-ip'] || req.headers['x-real-ip'] || req.socket.remoteAddress || req.ip || '')).replace('::ffff:', '');

    const config = getWhatsAppConfig(db);
    const cooldownMs = (config.cooldownMins || 30) * 60 * 1000;
    const lastAlert = ipNotificationCache.get(clientIp);
    const isDebounced = lastAlert && (Date.now() - lastAlert < cooldownMs);

    const device = parseDeviceInfo(userAgent) + (screen ? ` [${screen}]` : '');
    const location = await lookupIpLocation(clientIp);

    let alertSent = 0;
    let alertError = null;

    if (!isDebounced && config.enabled && config.apiKey) {
      try {
        const msg = formatVisitorAlert({
          location,
          device,
          page: page || '/',
          referrer: referrer || 'Direct Visit',
          ip: clientIp
        });
        await dispatchWhatsApp({
          phone: config.phone,
          apiKey: config.apiKey,
          provider: config.provider,
          message: msg,
          webhookUrl: config.webhookUrl
        });
        alertSent = 1;
        ipNotificationCache.set(clientIp, Date.now());
        console.log(`[WhatsAppNotifier] ✅ Alert dispatched for visitor from ${location.city}, ${location.country} (${clientIp})`);
      } catch (sendErr) {
        alertError = sendErr.message;
        console.error('[WhatsAppNotifier] ❌ Failed to dispatch alert:', sendErr.message);
      }
    } else if (isDebounced) {
      alertError = 'Debounced (visited recently)';
    } else if (!config.apiKey) {
      alertError = 'API key not configured';
    } else if (!config.enabled) {
      alertError = 'Notifications disabled';
    }

    // Save record to visitor_logs
    try {
      db.run(
        `INSERT INTO visitor_logs (ip, city, region, country, country_code, isp, device, page, referrer, user_agent, alert_sent, alert_error)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          clientIp,
          location.city || '',
          location.region || '',
          location.country || '',
          location.countryCode || '',
          location.isp || '',
          device,
          (page || '/').slice(0, 255),
          (referrer || '').slice(0, 255),
          userAgent.slice(0, 255),
          alertSent,
          alertError || ''
        ]
      );
      saveDB();
    } catch (dbErr) {
      console.error('[WhatsAppNotifier] Failed to log visitor to DB:', dbErr.message);
    }
  } catch (err) {
    console.error('[WhatsAppNotifier] Error in /api/visitor-ping:', err);
  }
});

// Admin: Get WhatsApp Configuration
app.get('/api/settings/whatsapp', requireAuth, (req, res) => {
  try {
    const config = getWhatsAppConfig(db);
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read settings' });
  }
});

// Admin: Save WhatsApp Configuration
app.post('/api/settings/whatsapp', requireAuth, (req, res) => {
  try {
    const { enabled, phone, apiKey, provider, cooldownMins, webhookUrl } = req.body || {};
    if (enabled !== undefined) setSetting(db, 'whatsapp_enabled', enabled ? '1' : '0');
    if (phone) setSetting(db, 'whatsapp_phone', phone.trim());
    if (apiKey !== undefined) setSetting(db, 'whatsapp_apikey', apiKey.trim());
    if (provider) setSetting(db, 'whatsapp_provider', provider.trim());
    if (cooldownMins !== undefined) setSetting(db, 'whatsapp_cooldown_mins', String(parseInt(cooldownMins, 10) || 30));
    if (webhookUrl !== undefined) setSetting(db, 'whatsapp_webhook_url', webhookUrl.trim());
    saveDB();
    res.json({ ok: true, config: getWhatsAppConfig(db) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

// Admin: Send Instant Test WhatsApp Notification
app.post('/api/settings/whatsapp/test', requireAuth, async (req, res) => {
  try {
    const config = getWhatsAppConfig(db);
    const targetPhone = req.body.phone || config.phone;
    const targetApiKey = req.body.apiKey !== undefined ? req.body.apiKey : config.apiKey;

    if (!targetApiKey && config.provider === 'callmebot') {
      return res.status(400).json({ error: 'Please enter your CallMeBot API key before sending a test notification.' });
    }

    const testMsg = formatTestAlert(targetPhone);
    const result = await dispatchWhatsApp({
      phone: targetPhone,
      apiKey: targetApiKey,
      provider: config.provider,
      message: testMsg,
      webhookUrl: config.webhookUrl
    });

    res.json({ ok: true, message: 'Test message sent to your WhatsApp successfully!', details: result });
  } catch (err) {
    console.error('Test notification failed:', err);
    res.status(400).json({ error: err.message || 'Failed to dispatch test WhatsApp alert' });
  }
});

// Admin: View Visitor Logs & Statistics
app.get('/api/visitor-logs', requireAuth, (req, res) => {
  try {
    const countRes = db.exec('SELECT COUNT(*) FROM visitor_logs');
    const totalVisitors = countRes.length > 0 ? countRes[0].values[0][0] : 0;

    const todayRes = db.exec("SELECT COUNT(*) FROM visitor_logs WHERE alert_sent = 1 AND date(created_at) = date('now')");
    const alertsToday = todayRes.length > 0 ? todayRes[0].values[0][0] : 0;

    const logsRes = db.exec('SELECT id, ip, city, region, country, device, page, referrer, alert_sent, alert_error, created_at FROM visitor_logs ORDER BY id DESC LIMIT 50');
    const cols = logsRes.length > 0 ? logsRes[0].columns : [];
    const logs = logsRes.length > 0 ? logsRes[0].values.map(row => {
      const obj = {};
      cols.forEach((c, i) => { obj[c] = row[i]; });
      return obj;
    }) : [];

    res.json({ totalVisitors, alertsToday, logs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load visitor logs' });
  }
});

// Admin: Clear Visitor Logs
app.post('/api/visitor-logs/clear', requireAuth, (req, res) => {
  try {
    db.run('DELETE FROM visitor_logs');
    saveDB();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear visitor logs' });
  }
});

const resumeStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      const dest = path.join(ROOT, 'assets', 'resume');
      if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    } catch (err) {
      cb(err);
    }
  },
  filename: (_req, _file, cb) => {
    cb(null, 'Paul-Adisa-CV.pdf');
  }
});

const uploadPdf = multer({
  storage: resumeStorage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

const DEFAULT_VISIBLE_SECTIONS = {
  about: true,
  resume: true,
  services: true,
  works: true,
  testimonials: true,
  contact: true
};

function getSiteSettings(database) {
  let visibleSections = { ...DEFAULT_VISIBLE_SECTIONS };
  try {
    const rawSec = getSetting(database, 'visible_sections', '');
    if (rawSec) {
      visibleSections = { ...DEFAULT_VISIBLE_SECTIONS, ...JSON.parse(rawSec) };
    }
  } catch {}

  const rawView = getSetting(database, 'works_default_view', 'list');
  const rawCat = getSetting(database, 'works_default_category', 'all');
  const rawPerPage = parseInt(getSetting(database, 'works_per_page', '8'), 10);
  const rawAllPerPage = parseInt(getSetting(database, 'works_all_per_page', '9'), 10);
  const rawAvail = getSetting(database, 'availability_status', 'open_fulltime');
  const rawTheme = getSetting(database, 'default_theme', 'dark');
  const rawPreloader = getSetting(database, 'preloader_mode', 'on');

  return {
    aiChatEnabled: getSetting(database, 'ai_chat_enabled', '1') !== '0',
    worksDefaultView: rawView === 'grid' ? 'grid' : 'list',
    worksDefaultCategory: ['all', 'web', 'app', 'seo', 'mobile'].includes(rawCat) ? rawCat : 'all',
    worksPerPage: [6, 8, 12].includes(rawPerPage) ? rawPerPage : 8,
    worksAllPerPage: [6, 9, 12].includes(rawAllPerPage) ? rawAllPerPage : 9,
    availabilityStatus: ['open_fulltime', 'available_freelance', 'limited', 'hidden'].includes(rawAvail) ? rawAvail : 'open_fulltime',
    availabilityNote: getSetting(database, 'availability_note', 'Available immediately • Remote / Relocation'),
    cvDownloadEnabled: getSetting(database, 'cv_download_enabled', '1') !== '0',
    cvFilePath: getSetting(database, 'cv_file_path', '/Paul Adisa.pdf'),
    defaultTheme: ['dark', 'light', 'system'].includes(rawTheme) ? rawTheme : 'dark',
    preloaderMode: ['on', 'fast', 'off'].includes(rawPreloader) ? rawPreloader : 'on',
    smoothScrollEnabled: getSetting(database, 'smooth_scroll_enabled', '1') !== '0',
    visibleSections,
    maintenanceMode: getSetting(database, 'maintenance_mode', '0') === '1',
    maintenanceMessage: getSetting(database, 'maintenance_message', 'Portfolio is currently undergoing scheduled updates. Please check back shortly or reach out via hello@pauladisa.com.')
  };
}

// Public Site Settings (for frontend feature flags)
app.get('/api/settings/public', (req, res) => {
  try {
    res.json(getSiteSettings(db));
  } catch (err) {
    res.json({
      aiChatEnabled: true,
      worksDefaultView: 'list',
      worksDefaultCategory: 'all',
      worksPerPage: 8,
      worksAllPerPage: 9,
      availabilityStatus: 'open_fulltime',
      availabilityNote: 'Available immediately • Remote / Relocation',
      cvDownloadEnabled: true,
      cvFilePath: '/Paul Adisa.pdf',
      defaultTheme: 'dark',
      preloaderMode: 'on',
      smoothScrollEnabled: true,
      visibleSections: DEFAULT_VISIBLE_SECTIONS,
      maintenanceMode: false,
      maintenanceMessage: ''
    });
  }
});

// Admin: Get Full Site Settings
app.get('/api/settings/site', requireAuth, (req, res) => {
  try {
    res.json(getSiteSettings(db));
  } catch (err) {
    res.status(500).json({ error: 'Failed to read site settings' });
  }
});

// Admin: Save Full Site Settings
app.post('/api/settings/site', requireAuth, (req, res) => {
  try {
    const b = req.body || {};
    if (b.aiChatEnabled !== undefined) setSetting(db, 'ai_chat_enabled', b.aiChatEnabled ? '1' : '0');
    if (b.worksDefaultView !== undefined) setSetting(db, 'works_default_view', b.worksDefaultView === 'grid' ? 'grid' : 'list');
    if (b.worksDefaultCategory !== undefined && ['all', 'web', 'app', 'seo', 'mobile'].includes(b.worksDefaultCategory)) {
      setSetting(db, 'works_default_category', b.worksDefaultCategory);
    }
    if (b.worksPerPage !== undefined) {
      const n = parseInt(b.worksPerPage, 10);
      if ([6, 8, 12].includes(n)) setSetting(db, 'works_per_page', String(n));
    }
    if (b.worksAllPerPage !== undefined) {
      const n = parseInt(b.worksAllPerPage, 10);
      if ([6, 9, 12].includes(n)) setSetting(db, 'works_all_per_page', String(n));
    }
    if (b.availabilityStatus !== undefined && ['open_fulltime', 'available_freelance', 'limited', 'hidden'].includes(b.availabilityStatus)) {
      setSetting(db, 'availability_status', b.availabilityStatus);
    }
    if (b.availabilityNote !== undefined) setSetting(db, 'availability_note', String(b.availabilityNote).slice(0, 160));
    if (b.cvDownloadEnabled !== undefined) setSetting(db, 'cv_download_enabled', b.cvDownloadEnabled ? '1' : '0');
    if (b.defaultTheme !== undefined && ['dark', 'light', 'system'].includes(b.defaultTheme)) {
      setSetting(db, 'default_theme', b.defaultTheme);
    }
    if (b.preloaderMode !== undefined && ['on', 'fast', 'off'].includes(b.preloaderMode)) {
      setSetting(db, 'preloader_mode', b.preloaderMode);
    }
    if (b.smoothScrollEnabled !== undefined) setSetting(db, 'smooth_scroll_enabled', b.smoothScrollEnabled ? '1' : '0');
    if (b.visibleSections && typeof b.visibleSections === 'object') {
      const cleanSec = { ...DEFAULT_VISIBLE_SECTIONS };
      Object.keys(DEFAULT_VISIBLE_SECTIONS).forEach(k => {
        if (b.visibleSections[k] !== undefined) cleanSec[k] = Boolean(b.visibleSections[k]);
      });
      setSetting(db, 'visible_sections', JSON.stringify(cleanSec));
    }
    if (b.maintenanceMode !== undefined) setSetting(db, 'maintenance_mode', b.maintenanceMode ? '1' : '0');
    if (b.maintenanceMessage !== undefined) setSetting(db, 'maintenance_message', String(b.maintenanceMessage).slice(0, 400));

    saveDB();
    res.json({ ok: true, settings: getSiteSettings(db) });
  } catch (err) {
    console.error('Failed to save site settings:', err);
    res.status(500).json({ error: 'Failed to save site settings' });
  }
});

// Admin: Upload / Replace CV PDF
app.post('/api/settings/cv-upload', requireAuth, uploadPdf.single('cv'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please select a PDF file.' });
    const relPath = '/assets/resume/Paul-Adisa-CV.pdf';
    setSetting(db, 'cv_file_path', relPath);
    saveDB();
    res.json({ ok: true, cvFilePath: relPath, filename: req.file.originalname });
  } catch (err) {
    res.status(500).json({ error: err.message || 'CV upload failed' });
  }
});

// Public: Download CV PDF
app.get('/api/resume/download', (req, res) => {
  try {
    const customPdf = path.join(ROOT, 'assets', 'resume', 'Paul-Adisa-CV.pdf');
    const rootPdf = path.join(ROOT, 'Paul Adisa.pdf');
    const distPdf = path.join(REACT_DIST, 'Paul Adisa.pdf');
    const target = fs.existsSync(customPdf)
      ? customPdf
      : fs.existsSync(rootPdf)
      ? rootPdf
      : distPdf;

    if (!fs.existsSync(target)) {
      return res.status(404).send('Resume PDF not found');
    }
    res.download(target, 'Paul-Adisa-CV.pdf');
  } catch (err) {
    res.status(500).send('Download error');
  }
});

// Admin: Get Default Works View Mode
app.get('/api/settings/works-view', requireAuth, (req, res) => {
  try {
    const rawView = getSetting(db, 'works_default_view', 'list');
    res.json({ defaultView: rawView === 'grid' ? 'grid' : 'list' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read works view setting' });
  }
});

// Admin: Set Default Works View Mode ('list' or 'grid')
app.post('/api/settings/works-view', requireAuth, (req, res) => {
  try {
    const { defaultView } = req.body || {};
    const val = defaultView === 'grid' ? 'grid' : 'list';
    setSetting(db, 'works_default_view', val);
    saveDB();
    res.json({ ok: true, defaultView: val });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update works view setting' });
  }
});

// Admin: Get AI Chat Toggle Status
app.get('/api/settings/ai-chat', requireAuth, (req, res) => {
  try {
    const enabled = getSetting(db, 'ai_chat_enabled', '1') !== '0';
    res.json({ enabled });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read AI chat setting' });
  }
});

// Admin: Toggle AI Chat Bot
app.post('/api/settings/ai-chat', requireAuth, (req, res) => {
  try {
    const { enabled } = req.body || {};
    const val = enabled ? '1' : '0';
    setSetting(db, 'ai_chat_enabled', val);
    saveDB();
    res.json({ ok: true, enabled: val === '1' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update AI chat setting' });
  }
});

// AI Assistant Chat API
app.post('/api/chat', async (req, res) => {
  try {
    if (getSetting(db, 'ai_chat_enabled', '1') === '0') {
      return res.status(403).json({ error: 'Paul AI assistant is currently disabled.' });
    }
    const { message, history } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }
    const response = await handleAIChat(message, history, db);
    res.json(response);
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: 'Chat service error' });
  }
});

app.post('/api/works', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const { 
      title, category, live_url, 
      description, challenge, solution, outcome,
      tech_stack, client_name, started_date, completed_date
    } = req.body;
    
    if (!req.file) return res.status(400).json({ error: 'Image required' });
    if (!['web','app','seo','mobile'].includes(category)) return res.status(400).json({ error: 'Invalid category' });
    
    // Optimize image file
    await optimizeImageFile(req.file.path);
    const imgRel = path.relative(ROOT, req.file.path).replace(/\\/g, '/');
    
    const maxResult = db.exec('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM works WHERE category = ?', [category]);
    const next = maxResult.length > 0 && maxResult[0].values.length > 0 ? maxResult[0].values[0][0] : 0;
    
    db.run(
      `INSERT INTO works(title, category, image_path, live_url, sort_order, description, challenge, solution, outcome, tech_stack, client_name, started_date, completed_date) 
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        title, category, imgRel, live_url || null, next,
        description || null, challenge || null, solution || null, outcome || null,
        tech_stack || null, client_name || null, started_date || null, completed_date || null
      ]
    );
    saveDB();
    
    const result = db.exec('SELECT last_insert_rowid() as id');
    const id = result[0].values[0][0];
    
    res.json({ 
      id, title, category, image_path: imgRel, live_url, sort_order: next,
      description, challenge, solution, outcome, tech_stack, client_name, started_date, completed_date
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/works/:id/toggle-all', requireAuth, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const val = req.body && req.body.show_in_all !== undefined ? (req.body.show_in_all ? 1 : 0) : 1;
    db.run('UPDATE works SET show_in_all = ? WHERE id = ?', [val, id]);
    saveDB();
    res.json({ ok: true, id, show_in_all: val });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/works/save-sort-order', requireAuth, (req, res) => {
  const items = req.body.items || req.body.order || [];
  const category = (req.body.category || '').toLowerCase();
  try {
    for (const item of items) {
      if (category === 'all') {
        db.run('UPDATE works SET all_order = ? WHERE id = ?', [item.sort_order, item.id]);
      } else {
        db.run('UPDATE works SET sort_order = ? WHERE id = ?', [item.sort_order, item.id]);
      }
    }
    saveDB();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/works/:id', requireAuth, (req, res) => {
  try {
    db.run('DELETE FROM works WHERE id = ?', [parseInt(req.params.id)]);
    saveDB();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/works/:id/edit', requireAuth, upload.single('image'), async (req, res) => {
  const id = parseInt(req.params.id);
  const { 
    title, category, live_url,
    description, challenge, solution, outcome,
    tech_stack, client_name, started_date, completed_date
  } = req.body;
  
  try {
    let imgRel = null;
    if (req.file) {
      await optimizeImageFile(req.file.path);
      imgRel = path.relative(ROOT, req.file.path).replace(/\\/g, '/');
    }
    
    const existingWork = db.exec('SELECT sort_order FROM works WHERE id = ?', [id]);
    const currentOrder = existingWork.length > 0 && existingWork[0].values.length > 0 ? existingWork[0].values[0][0] : 0;
    const nextOrder = (req.body.sort_order !== undefined && req.body.sort_order !== null && req.body.sort_order !== '')
      ? parseInt(req.body.sort_order)
      : currentOrder;
    
    if (imgRel) {
      db.run(
        `UPDATE works SET title = ?, category = ?, live_url = ?, image_path = ?, sort_order = ?, 
         description = ?, challenge = ?, solution = ?, outcome = ?, tech_stack = ?, client_name = ?, 
         started_date = ?, completed_date = ? WHERE id = ?`,
        [title, category, live_url || null, imgRel, nextOrder,
         description || null, challenge || null, solution || null, outcome || null,
         tech_stack || null, client_name || null, started_date || null, completed_date || null, id]
      );
    } else {
      db.run(
        `UPDATE works SET title = ?, category = ?, live_url = ?, sort_order = ?, 
         description = ?, challenge = ?, solution = ?, outcome = ?, tech_stack = ?, client_name = ?, 
         started_date = ?, completed_date = ? WHERE id = ?`,
        [title, category, live_url || null, nextOrder,
         description || null, challenge || null, solution || null, outcome || null,
         tech_stack || null, client_name || null, started_date || null, completed_date || null, id]
      );
    }
    saveDB();
    
    const result = db.exec('SELECT * FROM works WHERE id = ?', [id]);
    const work = result.length > 0 && result[0].values.length > 0 ? {
      id: result[0].values[0][0],
      title: result[0].values[0][1],
      category: result[0].values[0][2],
      image_path: result[0].values[0][3],
      live_url: result[0].values[0][4],
      sort_order: result[0].values[0][5],
      description: result[0].values[0][6],
      challenge: result[0].values[0][7],
      solution: result[0].values[0][8],
      outcome: result[0].values[0][9],
      tech_stack: result[0].values[0][10],
      client_name: result[0].values[0][11],
      started_date: result[0].values[0][12],
      completed_date: result[0].values[0][13],
      before_image_path: result[0].values[0][14],
      process_images: result[0].values[0][15] ? JSON.parse(result[0].values[0][15]) : [],
      psi_results: result[0].values[0][16] ? JSON.parse(result[0].values[0][16]) : null,
      psi_last_updated: result[0].values[0][17] || null
    } : null;
    
    res.json({ ok: true, work });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/change-credentials', requireAuth, async (req, res) => {
  const { current_password, new_username, new_email, new_password } = req.body;
  
  if (!current_password || !new_username || !new_email || !new_password) {
    return res.status(400).json({ error: 'All fields required' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(new_email)) return res.status(400).json({ error: 'Invalid email' });
  if (new_username.length < 3) return res.status(400).json({ error: 'Username too short' });

  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
  if (!passwordRegex.test(new_password)) {
    return res.status(400).json({ error: 'Password must be 8+ chars with letters and numbers' });
  }

  try {
    const result = db.exec('SELECT * FROM users WHERE id = ?', [req.session.userId]);
    if (result.length === 0) return res.status(500).json({ error: 'User not found' });
    
    const user = result[0].values[0];
    const ok = await bcrypt.compare(current_password, user[2]);
    if (!ok) return res.status(401).json({ error: 'Current password incorrect' });
    
    const hash = await bcrypt.hash(new_password, 12);
    db.run(
      'UPDATE users SET username = ?, password_hash = ?, email = ? WHERE id = ?',
      [new_username, hash, new_email, req.session.userId]
    );
    saveDB();
    
    res.json({ ok: true });
  } catch (e) {
    const msg = String(e);
    if (msg.includes('UNIQUE') && msg.includes('username')) return res.status(409).json({ error: 'Username taken' });
    if (msg.includes('UNIQUE') && msg.includes('email')) return res.status(409).json({ error: 'Email in use' });
    res.status(500).json({ error: 'Update failed' });
  }
});

// Admin Graceful Server Reload Endpoint
app.post('/api/restart-server', requireAuth, (req, res) => {
  res.json({ ok: true, message: 'Server restarting...' });
  setTimeout(() => {
    console.log('Restarting server process...');
    process.exit(0);
  }, 400);
});

// ==========================================
// EXPERIENCES CRUD API
// ==========================================
app.get('/api/experiences', (_req, res) => {
  try {
    const result = db.exec('SELECT id, period, company, role, location, desc, sort_order FROM experiences ORDER BY sort_order ASC, id ASC');
    const items = result.length > 0 ? result[0].values.map(row => ({
      id: row[0],
      period: row[1],
      company: row[2],
      role: row[3],
      location: row[4],
      desc: row[5],
      sort_order: row[6]
    })) : [];
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/experiences', requireAuth, (req, res) => {
  try {
    const { period, company, role, location, desc, sort_order } = req.body;
    if (!company || !role) return res.status(400).json({ error: 'Company and Role are required' });
    const order = parseInt(sort_order) || 0;
    db.run(
      'INSERT INTO experiences (period, company, role, location, desc, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [period || '', company, role, location || '', desc || '', order]
    );
    saveDB();
    const result = db.exec('SELECT last_insert_rowid() as id');
    const id = result[0].values[0][0];
    res.json({ id, period, company, role, location, desc, sort_order: order });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.put('/api/experiences/:id', requireAuth, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { period, company, role, location, desc, sort_order } = req.body;
    if (!company || !role) return res.status(400).json({ error: 'Company and Role are required' });
    const order = parseInt(sort_order) || 0;
    db.run(
      'UPDATE experiences SET period = ?, company = ?, role = ?, location = ?, desc = ?, sort_order = ? WHERE id = ?',
      [period || '', company, role, location || '', desc || '', order, id]
    );
    saveDB();
    res.json({ id, period, company, role, location, desc, sort_order: order });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/experiences/:id', requireAuth, (req, res) => {
  try {
    db.run('DELETE FROM experiences WHERE id = ?', [parseInt(req.params.id)]);
    saveDB();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

// ==========================================
// CERTIFICATIONS CRUD API
// ==========================================
const certStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      const dest = path.join(IMG_DIR, 'certifications');
      if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    } catch (err) {
      cb(err);
    }
  },
  filename: (_req, file, cb) => {
    const safe = Date.now() + '-' + file.originalname.replace(/[^\w.\- ]+/g, '');
    cb(null, safe);
  }
});

const uploadCert = multer({
  storage: certStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only images allowed'));
    }
  }
});

app.get('/api/certifications', (_req, res) => {
  try {
    const result = db.exec('SELECT id, year, title, issuer, image_path, verify_url, credential_id, description, sort_order FROM certifications ORDER BY sort_order ASC, id ASC');
    const items = result.length > 0 ? result[0].values.map(row => ({
      id: row[0],
      year: row[1],
      title: row[2],
      issuer: row[3],
      image_path: row[4] || '',
      verify_url: row[5] || '',
      credential_id: row[6] || '',
      description: row[7] || '',
      sort_order: row[8]
    })) : [];
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/certifications', requireAuth, uploadCert.single('image'), async (req, res) => {
  try {
    const { year, title, issuer, verify_url, credential_id, description, sort_order } = req.body || {};
    if (!title || !issuer) return res.status(400).json({ error: 'Title and Issuer are required' });
    const order = parseInt(sort_order) || 0;
    let imgRel = req.body.image_path || '';
    if (req.file) {
      await optimizeImageFile(req.file.path);
      imgRel = path.relative(ROOT, req.file.path).replace(/\\/g, '/');
    }
    db.run(
      'INSERT INTO certifications (year, title, issuer, image_path, verify_url, credential_id, description, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [year || '', title, issuer, imgRel, verify_url || '', credential_id || '', description || '', order]
    );
    saveDB();
    const result = db.exec('SELECT last_insert_rowid() as id');
    const id = result[0].values[0][0];
    res.json({
      id,
      year: year || '',
      title,
      issuer,
      image_path: imgRel,
      verify_url: verify_url || '',
      credential_id: credential_id || '',
      description: description || '',
      sort_order: order
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error' });
  }
});

app.put('/api/certifications/:id', requireAuth, uploadCert.single('image'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { year, title, issuer, verify_url, credential_id, description, sort_order, existing_image_path } = req.body || {};
    if (!title || !issuer) return res.status(400).json({ error: 'Title and Issuer are required' });
    const order = parseInt(sort_order) || 0;

    let imgRel = existing_image_path || '';
    if (!imgRel) {
      const cur = db.exec('SELECT image_path FROM certifications WHERE id = ? LIMIT 1', [id]);
      if (cur.length > 0 && cur[0].values.length > 0) imgRel = cur[0].values[0][0] || '';
    }
    if (req.file) {
      await optimizeImageFile(req.file.path);
      imgRel = path.relative(ROOT, req.file.path).replace(/\\/g, '/');
    }

    db.run(
      'UPDATE certifications SET year = ?, title = ?, issuer = ?, image_path = ?, verify_url = ?, credential_id = ?, description = ?, sort_order = ? WHERE id = ?',
      [year || '', title, issuer, imgRel, verify_url || '', credential_id || '', description || '', order, id]
    );
    saveDB();
    res.json({
      id,
      year: year || '',
      title,
      issuer,
      image_path: imgRel,
      verify_url: verify_url || '',
      credential_id: credential_id || '',
      description: description || '',
      sort_order: order
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/certifications/:id', requireAuth, (req, res) => {
  try {
    db.run('DELETE FROM certifications WHERE id = ?', [parseInt(req.params.id)]);
    saveDB();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

// ==========================================
// EDUCATION CRUD API
// ==========================================
app.get('/api/education', (_req, res) => {
  try {
    const result = db.exec('SELECT id, year, degree, school, sort_order FROM education ORDER BY sort_order ASC, id ASC');
    const items = result.length > 0 ? result[0].values.map(row => ({
      id: row[0],
      year: row[1],
      degree: row[2],
      school: row[3],
      sort_order: row[4]
    })) : [];
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/education', requireAuth, (req, res) => {
  try {
    const { year, degree, school, sort_order } = req.body;
    if (!degree || !school) return res.status(400).json({ error: 'Degree and School are required' });
    const order = parseInt(sort_order) || 0;
    db.run(
      'INSERT INTO education (year, degree, school, sort_order) VALUES (?, ?, ?, ?)',
      [year || '', degree, school, order]
    );
    saveDB();
    const result = db.exec('SELECT last_insert_rowid() as id');
    const id = result[0].values[0][0];
    res.json({ id, year, degree, school, sort_order: order });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.put('/api/education/:id', requireAuth, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { year, degree, school, sort_order } = req.body;
    if (!degree || !school) return res.status(400).json({ error: 'Degree and School are required' });
    const order = parseInt(sort_order) || 0;
    db.run(
      'UPDATE education SET year = ?, degree = ?, school = ?, sort_order = ? WHERE id = ?',
      [year || '', degree, school, order, id]
    );
    saveDB();
    res.json({ id, year, degree, school, sort_order: order });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/education/:id', requireAuth, (req, res) => {
  try {
    db.run('DELETE FROM education WHERE id = ?', [parseInt(req.params.id)]);
    saveDB();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

// ==========================================
// SERVICES CRUD API
// ==========================================
app.get('/api/services', (_req, res) => {
  try {
    const result = db.exec('SELECT id, num, title, desc, tags, sort_order FROM services ORDER BY sort_order ASC, id ASC');
    const items = result.length > 0 ? result[0].values.map(row => ({
      id: row[0],
      num: row[1],
      title: row[2],
      desc: row[3],
      tags: row[4] ? (row[4].startsWith('[') ? JSON.parse(row[4]) : row[4].split(',').map(s => s.trim())) : [],
      raw_tags: row[4] || '',
      sort_order: row[5]
    })) : [];
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/services', requireAuth, (req, res) => {
  try {
    const { num, title, desc, tags, sort_order } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });
    const order = parseInt(sort_order) || 0;
    const tagStr = Array.isArray(tags) ? tags.join(', ') : (tags || '');
    db.run(
      'INSERT INTO services (num, title, desc, tags, sort_order) VALUES (?, ?, ?, ?, ?)',
      [num || '', title, desc || '', tagStr, order]
    );
    saveDB();
    const result = db.exec('SELECT last_insert_rowid() as id');
    const id = result[0].values[0][0];
    res.json({
      id,
      num,
      title,
      desc,
      tags: tagStr ? tagStr.split(',').map(s => s.trim()) : [],
      raw_tags: tagStr,
      sort_order: order
    });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.put('/api/services/:id', requireAuth, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { num, title, desc, tags, sort_order } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });
    const order = parseInt(sort_order) || 0;
    const tagStr = Array.isArray(tags) ? tags.join(', ') : (tags || '');
    db.run(
      'UPDATE services SET num = ?, title = ?, desc = ?, tags = ?, sort_order = ? WHERE id = ?',
      [num || '', title, desc || '', tagStr, order, id]
    );
    saveDB();
    res.json({
      id,
      num,
      title,
      desc,
      tags: tagStr ? tagStr.split(',').map(s => s.trim()) : [],
      raw_tags: tagStr,
      sort_order: order
    });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/services/:id', requireAuth, (req, res) => {
  try {
    db.run('DELETE FROM services WHERE id = ?', [parseInt(req.params.id)]);
    saveDB();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

// ==========================================
// TESTIMONIALS CRUD API
// ==========================================
app.get('/api/testimonials', (_req, res) => {
  try {
    const result = db.exec('SELECT id, client_name, client_project, platform, quote, rating, sort_order FROM testimonials ORDER BY sort_order ASC, id ASC');
    const items = result.length > 0 ? result[0].values.map(row => ({
      id: row[0],
      client: row[1],
      client_name: row[1],
      project: row[2],
      client_project: row[2],
      platform: row[3],
      quote: row[4],
      rating: row[5] || '5.0',
      sort_order: row[6]
    })) : [];
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/testimonials', requireAuth, (req, res) => {
  try {
    const { client_name, client_project, platform, quote, rating, sort_order } = req.body;
    if (!client_name || !quote) return res.status(400).json({ error: 'Client Name and Quote are required' });
    const order = parseInt(sort_order) || 0;
    db.run(
      'INSERT INTO testimonials (client_name, client_project, platform, quote, rating, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [client_name, client_project || '', platform || 'Upwork Verified', quote, rating || '5.0', order]
    );
    saveDB();
    const result = db.exec('SELECT last_insert_rowid() as id');
    const id = result[0].values[0][0];
    res.json({
      id,
      client: client_name,
      client_name,
      project: client_project,
      client_project,
      platform: platform || 'Upwork Verified',
      quote,
      rating: rating || '5.0',
      sort_order: order
    });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.put('/api/testimonials/:id', requireAuth, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { client_name, client_project, platform, quote, rating, sort_order } = req.body;
    if (!client_name || !quote) return res.status(400).json({ error: 'Client Name and Quote are required' });
    const order = parseInt(sort_order) || 0;
    db.run(
      'UPDATE testimonials SET client_name = ?, client_project = ?, platform = ?, quote = ?, rating = ?, sort_order = ? WHERE id = ?',
      [client_name, client_project || '', platform || 'Upwork Verified', quote, rating || '5.0', order, id]
    );
    saveDB();
    res.json({
      id,
      client: client_name,
      client_name,
      project: client_project,
      client_project,
      platform: platform || 'Upwork Verified',
      quote,
      rating: rating || '5.0',
      sort_order: order
    });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/testimonials/:id', requireAuth, (req, res) => {
  try {
    db.run('DELETE FROM testimonials WHERE id = ?', [parseInt(req.params.id)]);
    saveDB();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'DB error' });
  }
});

// Contact API
const mailTransport = (() => {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  return nodemailer.createTransport({
    host,
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: parseInt(process.env.SMTP_PORT || '465') === 465,
    auth: { user, pass },
  });
})();

app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, message } = req.body || {};
    if (!name || !email || !message) return res.status(400).json({ error: 'Missing fields' });
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) return res.status(400).json({ error: 'Invalid email' });
    if (!mailTransport) return res.status(503).json({ error: 'Email not configured' });
    
    const to = process.env.CONTACT_TO || process.env.ADMIN_EMAIL || 'hello@pauladisa.com';
    await mailTransport.sendMail({
      from: `Portfolio <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to,
      subject: `New contact from ${name}`,
      replyTo: `${name} <${email}>`,
      text: message,
      html: `<p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p>${message.replace(/\n/g,'<br>')}</p>`
    });
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Serve root assets like the CV PDF directly
app.use(express.static(ROOT, {
  index: false,
  maxAge: '1h',
  setHeaders: (res, filePath) => {
    if (path.extname(filePath).toLowerCase() === '.pdf') {
      res.setHeader('Content-Type', 'application/pdf');
    }
  }
}));

// REACT BUILD SERVING
app.use(express.static(PUBLIC_IMG_DIR));
app.use(express.static(REACT_DIST, {
  maxAge: '1y',
  immutable: true,
  setHeaders: (res, filePath) => {
    if (path.extname(filePath) === '.html') {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    }
  }
}));
// Fallback static alias for nested routes (e.g. /project/assets, /work/assets)
app.use(['/project/assets', '/work/assets'], express.static(path.join(REACT_DIST, 'assets')));


function escapeMetaAttr(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Explicit OG Preview Image route
app.get('/og-preview.jpg', (_req, res) => {
  const p = path.join(ROOT, 'og-preview.jpg');
  if (fs.existsSync(p)) {
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(p);
  }
  const fallback = path.join(PUBLIC_IMG_DIR, 'og-preview.jpg');
  if (fs.existsSync(fallback)) {
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(fallback);
  }
  res.status(404).send('Not found');
});

function getAbsoluteUrl(req, relativePath) {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.get('host') || 'pauladisa.com';
  const cleanPath = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  return `${proto}://${host}${cleanPath}`;
}

// Dynamic Meta for Shared Project Case Studies (OpenGraph & Twitter Cards)
app.get(['/project/:id', '/work/:id'], (req, res) => {
  const indexPath = path.join(REACT_DIST, 'index.html');
  if (!fs.existsSync(indexPath)) return res.status(404).send('Site build not found');
  let html = fs.readFileSync(indexPath, 'utf8');
  try {
    const id = parseInt(req.params.id);
    const result = db.exec('SELECT title, description, image_path, category, client_name FROM works WHERE id = ? LIMIT 1', [id]);
    if (result.length > 0 && result[0].values.length > 0) {
      const [title, description, image_path, category, client_name] = result[0].values[0];
      const pageTitle = `${title} — Case Study | Paul Adisa`;
      const cleanDesc = description
        ? description.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)
        : `Explore the ${String(category || 'web').toUpperCase()} case study for ${title}${client_name ? ` (${client_name})` : ''} by Paul Adisa.`;
      
      const fullUrl = encodeURI(getAbsoluteUrl(req, `/project/${id}`));
      const rawImg = image_path
        ? (image_path.startsWith('http') ? image_path : getAbsoluteUrl(req, image_path))
        : getAbsoluteUrl(req, '/og-preview.jpg');
      const imgUrl = encodeURI(rawImg);

      html = html.replace(/<title>.*?<\/title>/i, `<title>${escapeMetaAttr(pageTitle)}</title>`);
      html = html.replace(/<meta name="description" content=".*?"\/>/i, `<meta name="description" content="${escapeMetaAttr(cleanDesc)}"/>`);
      html = html.replace(/<meta property="og:title" content=".*?"\/>/i, `<meta property="og:title" content="${escapeMetaAttr(pageTitle)}"/>`);
      html = html.replace(/<meta property="og:description" content=".*?"\/>/i, `<meta property="og:description" content="${escapeMetaAttr(cleanDesc)}"/>`);
      html = html.replace(/<meta property="og:image" content=".*?"\/>/i, `<meta property="og:image" content="${escapeMetaAttr(imgUrl)}"/>`);
      html = html.replace(/<meta property="og:image:secure_url" content=".*?"\/>/i, `<meta property="og:image:secure_url" content="${escapeMetaAttr(imgUrl)}"/>`);
      html = html.replace(/<meta property="og:url" content=".*?"\/>/i, `<meta property="og:url" content="${escapeMetaAttr(fullUrl)}"/>`);
      html = html.replace(/<meta name="twitter:title" content=".*?"\/>/i, `<meta name="twitter:title" content="${escapeMetaAttr(pageTitle)}"/>`);
      html = html.replace(/<meta name="twitter:description" content=".*?"\/>/i, `<meta name="twitter:description" content="${escapeMetaAttr(cleanDesc)}"/>`);
      html = html.replace(/<meta name="twitter:image" content=".*?"\/>/i, `<meta name="twitter:image" content="${escapeMetaAttr(imgUrl)}"/>`);
    }
  } catch (e) {
    console.error('Error generating dynamic meta:', e);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// Dynamic Root Meta Injection (guarantees WhatsApp/LinkedIn/Twitter crawlers always receive live absolute OG meta)
app.get(['/', '/index.html'], (req, res) => {
  const indexPath = path.join(REACT_DIST, 'index.html');
  if (!fs.existsSync(indexPath)) return res.status(404).send('Site build not found');
  let html = fs.readFileSync(indexPath, 'utf8');
  const fullUrl = getAbsoluteUrl(req, '/');
  const imgUrl = getAbsoluteUrl(req, '/og-preview.jpg');

  html = html.replace(/<meta property="og:url" content=".*?"\/>/i, `<meta property="og:url" content="${escapeMetaAttr(fullUrl)}"/>`);
  html = html.replace(/<meta property="og:image" content=".*?"\/>/i, `<meta property="og:image" content="${escapeMetaAttr(imgUrl)}"/>`);
  html = html.replace(/<meta property="og:image:secure_url" content=".*?"\/>/i, `<meta property="og:image:secure_url" content="${escapeMetaAttr(imgUrl)}"/>`);
  html = html.replace(/<meta name="twitter:image" content=".*?"\/>/i, `<meta name="twitter:image" content="${escapeMetaAttr(imgUrl)}"/>`);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// SPA Fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(REACT_DIST, 'index.html'));
});

app.post('/api/optimize-images', requireAuth, async (_req, res) => {
  optimizeExistingUploads().catch((err) => console.error('Manual image optimization failed:', err));
  res.json({ ok: true, message: 'Image optimization started in background.' });
});

// Simple image upload endpoint for WYSIWYG editors
app.post('/api/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    await optimizeImageFile(req.file.path);
    const imgRel = path.relative(ROOT, req.file.path).replace(/\\/g, '/');
    res.json({ ok: true, path: imgRel });
  } catch (e) {
    console.error('Upload failed:', e);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Error handler
app.use((err, req, res, _next) => {
  console.error('Error:', err);
  if (!res.headersSent) res.status(500).json({ error: 'Server error' });
});

process.on('unhandledRejection', (reason) => console.error('Rejection:', reason));
process.on('uncaughtException', (err) => console.error('Exception:', err));

// Start server
initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to initialize DB:', err);
    process.exit(1);
  });