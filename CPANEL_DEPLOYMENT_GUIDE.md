# 🚀 Production Deployment Guide for cPanel — Paul Adisa Portfolio

This guide provides step-by-step instructions for launching your high-performance portfolio on cPanel.

---

## 📦 What's Included in the Deployment Package

A turnkey deployment zip has been prepared for you:
- **Zip Archive**: `cpanel-production-build.zip`
- **Deploy Folder**: `cpanel-deploy/`

The package contains:
1. `server.js` — High-speed Express production server with crawler Open Graph meta injection, REST API, and SQLite database connection.
2. `dist/` — Built Vite React 18 production bundle (pre-minified, code-split with CSS & JS assets).
3. `data.db` — SQLite database with all your works, experiences, certifications, education, services, and testimonials already populated.
4. `assets/` — All portfolio project screenshots and optimized WebP/AVIF variants.
5. `server/` — AI Assistant engine (`ai-assistant.js`).
6. `og-preview.jpg` — 1200×630px high-resolution social card for WhatsApp, LinkedIn, Twitter/X, and Facebook.
7. `robots.txt` & `sitemap.xml` — Complete search engine index containing all project case study URLs.
8. `.htaccess` — Apache configuration protecting `data.db` and routing to Node.js.
9. `.env.example` — Configuration template for session security and webmail SMTP.

---

## 🛠️ Step-by-Step cPanel Deployment (Standard Node.js App)

### Step 1: Create the Node.js Application in cPanel
1. Log into your **cPanel Dashboard**.
2. Under the **Software** section, click **Setup Node.js App**.
3. Click the blue **Create Application** button.
4. Fill in the following settings:
   - **Node.js version**: Select `v18.x`, `v20.x`, or higher.
   - **Application mode**: `Production`.
   - **Application root**: `public_html` (or your chosen subfolder, e.g., `pauladisa`).
   - **Application URL**: `pauladisa.com` (select your primary domain).
   - **Application startup file**: `server.js`.
5. Click **Create** in the top right corner.
6. The app will start in a default template state. Copy the **Command for entering to the virtual environment** shown at the top if you plan to use terminal.

---

### Step 2: Upload the Deployment Files
1. In cPanel, go to **Tools** -> **File Manager**.
2. Navigate to your application root (e.g., `public_html` or the folder you set in Step 1).
3. Click **Upload** at the top bar and upload `cpanel-production-build.zip`.
4. Once the upload reaches 100%, go back to File Manager, right-click `cpanel-production-build.zip`, and click **Extract**.
5. Confirm extraction into the current directory. You will see:
   - `dist/`
   - `assets/`
   - `server/`
   - `server.js`
   - `package.json`
   - `data.db`
   - `og-preview.jpg`
   - `robots.txt`
   - `sitemap.xml`
   - `.htaccess`
   - `.env.example`
6. You may now delete the `.zip` file from the server to save disk space.

---

### Step 3: Configure Environment Variables (`.env`)
1. In File Manager (ensure "Show Hidden Files" is enabled in File Manager Settings), look for `.env.example`.
2. Right-click `.env.example`, click **Rename**, and name it `.env` (or create a new `.env` file).
3. Right-click `.env` and click **Edit**.
4. Configure your production settings:
   ```env
   PORT=3000
   NODE_ENV=production
   SESSION_SECRET=create_a_unique_random_secret_here_98f12c8b746

   # Notifications & Admin
   ADMIN_EMAIL=hello@pauladisa.com
   CONTACT_TO=hello@pauladisa.com

   # SMTP Webmail Configuration (cPanel Email)
   SMTP_HOST=mail.pauladisa.com
   SMTP_PORT=465
   SMTP_USER=hello@pauladisa.com
   SMTP_PASS=YourEmailPasswordHere
   SMTP_FROM=hello@pauladisa.com
   ```
5. Click **Save Changes**.

---

### Step 4: Install Production Dependencies
Choose either method **A** (cPanel UI) or **B** (cPanel Terminal):

#### Method A: Via cPanel "Setup Node.js App" UI
1. Go back to **cPanel** -> **Setup Node.js App**.
2. Click the pencil icon to **Edit** your application.
3. In the "Application Configuration" section, click the **Run NPM Install** button.
4. cPanel will install dependencies listed in `package.json` automatically.

#### Method B: Via cPanel Terminal (Fastest)
1. In cPanel, open **Terminal**.
2. Paste the virtual environment command from Step 1 (e.g., `source /home/USERNAME/nodevenv/.../bin/activate`).
3. Navigate to your app directory: `cd /home/USERNAME/public_html`
4. Run:
   ```bash
   npm install --omit=dev
   ```

---

### Step 5: Start / Restart the Application
1. In **Setup Node.js App**, click the orange **Restart** button.
2. Visit `https://pauladisa.com` in your browser.
3. Your portfolio is now LIVE! 🎉

---

## 🔒 Accessing Your Admin Dashboard (`/icu4u`)

Your secret admin dashboard path is:
- **URL**: `https://pauladisa.com/icu4u`
- **Default Username**: `admin`
- **Default Password**: `admin123` (or your existing updated password)

Inside `/icu4u`, you can:
- **Manage Works**: Add new case studies, reorder categories with 1-click arrows, upload before/after photos, write challenge/solution/outcome details.
- **Manage Services**: Add new services, edit descriptions, adjust number tags and skill badges.
- **Manage Experience**: Add new career positions, update dates, companies, roles, and descriptions.
- **Manage Credentials**: Add and edit verified certifications and academic degrees.
- **Manage Testimonials**: Add client recommendations, ratings, and quotes.
- **Account Settings**: Update your admin password and email (`hello@pauladisa.com`).

---

## 🔍 SEO & Social Link Preview Verification

When you share your link anywhere:
- **Root URL**: `https://pauladisa.com/`
- **Case Study URLs**: `https://pauladisa.com/project/:id`

The server automatically serves the custom **1200×630px social card** (`og-preview.jpg`) and dynamic Open Graph and Twitter Card tags.

You can verify the preview immediately on these free debugging tools:
1. **Facebook / WhatsApp Debugger**: [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
   - Paste `https://pauladisa.com/` -> Click "Fetch new scrape information".
2. **LinkedIn Post Inspector**: [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/)
   - Paste `https://pauladisa.com/` -> Inspect preview.
3. **Twitter Card Validator / Tweet Preview**:
   - Compose a tweet or DM with `https://pauladisa.com/` to see the large card preview.
4. **Google Search Console**:
   - Submit your sitemap at `https://pauladisa.com/sitemap.xml`.
