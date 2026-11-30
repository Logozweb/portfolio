const fs = require('fs');
const https = require('https');
const initSqlJs = require('sql.js');

const DB_PATH = 'data.db';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fetchPageText(url) {
  return new Promise((resolve) => {
    if (!url || !String(url).trim()) return resolve('');
    const raw = String(url).trim();
    const cleaned = raw.replace(/^https?:\/\//i, '');
    const target = `https://r.jina.ai/http://${cleaned}`;
    https.get(target, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve(data));
    }).on('error', () => resolve(''));
  });
}

function extractPageTitle(text) {
  const m = text.match(/Title:\s*(.+)/i);
  if (m && m[1]) return m[1].trim();
  const m2 = text.match(/<title>(.*?)<\/title>/i);
  return m2 ? m2[1].trim() : '';
}

function extractSnippet(text) {
  if (!text) return '';
  const marker = 'Markdown Content:';
  const body = text.includes(marker) ? text.split(marker)[1] || '' : text;
  const normalized = body
    .replace(/^#+\s*/gm, '')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return normalized.slice(0, 220);
}

function inferIndustry(title, snippet) {
  const text = `${title} ${snippet}`.toLowerCase();
  if (/(mortgage|loan|finance|financial|insurance|investment|bank|credit)/.test(text)) return 'financial services';
  if (/(transport|freight|logistics|shipping|delivery|cargo|truck|haul)/.test(text)) return 'transport and logistics';
  if (/(education|school|training|academy|learning|student|college|tutoring)/.test(text)) return 'education and training';
  if (/(health|medical|wellness|clinic|care|therapy|counseling|patient)/.test(text)) return 'healthcare and wellness';
  if (/(legal|law|attorney|justice|compliance|consulting)/.test(text)) return 'professional services';
  if (/(real estate|property|construction|building|development|estate)/.test(text)) return 'real estate and development';
  if (/(event|wedding|party|venue|hospitality)/.test(text)) return 'events and hospitality';
  if (/(mail|box|postal|fulfillment|packing)/.test(text)) return 'mail and fulfillment services';
  if (/(creative|design|studio|art|culture|brand|agency)/.test(text)) return 'creative and brand services';
  if (/(seo|search|marketing|growth|content|digital|social|media)/.test(text)) return 'digital growth and marketing';
  if (/(technology|software|app|platform|saas|startup|tech)/.test(text)) return 'technology and software';
  if (/(community|nonprofit|charity|foundation|ngo|impact)/.test(text)) return 'community and impact work';
  return 'modern business services';
}

function inferTechStack(category, title, snippet) {
  const text = `${title} ${snippet}`.toLowerCase();
  if (category === 'seo') return 'SEO Strategy, Technical SEO, Analytics, Content Optimization';
  if (/(wordpress|elementor|woocommerce|cms)/.test(text)) return 'WordPress, Elementor, PHP';
  if (/(shopify|shop)/.test(text)) return 'Shopify, Liquid, JavaScript';
  if (/(react|next|gatsby|vite)/.test(text)) return 'React, Next.js, Node.js';
  if (/(svelte|vue)/.test(text)) return 'Vue, JavaScript, CSS';
  return 'JavaScript, HTML, CSS';
}

function buildContent({ title, category, industry, pageTitle, snippet }) {
  const safeTitle = escapeHtml(title);
  const safePageTitle = escapeHtml(pageTitle || title);
  const catLabel = category === 'seo' ? 'search and growth' : category === 'app' ? 'digital product' : 'web presence';
  const industryLabel = industry || 'modern business services';
  const subject = title.replace(/\bseo\b/i, '').trim();
  const shortTitle = subject || title;

  const description = `<p>${safePageTitle} is a professional ${catLabel} designed for ${industryLabel}. The project focuses on presenting ${safeTitle} clearly, building trust with visitors, and creating a polished experience that makes it easy for people to understand the brand and take the next step.</p>`;

  const challenge = `<ul><li><strong>Clarifying the offer:</strong> The main challenge was turning a complex service or brand story into a clear, engaging message that would resonate quickly with visitors.</li><li><strong>Building trust:</strong> The platform needed to feel credible, polished, and easy to navigate so that visitors would feel confident exploring the offer.</li><li><strong>Improving usability:</strong> The experience had to work well across desktop and mobile, with fast load times and a simple path to key actions.</li></ul>`;

  const solution = `<ul><li><strong>Structured digital experience:</strong> The build focused on clean information hierarchy, clear calls to action, and a modern presentation that supports both user experience and brand positioning.</li><li><strong>Performance-minded implementation:</strong> The site was optimized for speed, accessibility, and responsiveness so the experience feels smooth and reliable.</li><li><strong>Conversion-focused design:</strong> The layout was refined to guide visitors naturally toward the most important actions, whether that is exploring services, contacting the business, or learning more.</li></ul>`;

  const outcome = `<ul><li><strong>Stronger digital presence:</strong> The project created a more confident and professional online presence that reflects the quality of the brand or business behind it.</li><li><strong>Better engagement:</strong> Visitors now experience a clearer, more intuitive journey that improves understanding and encourages action.</li><li><strong>Scalable foundation:</strong> The site provides a reliable foundation for future updates, content growth, and continued digital development.</li></ul>`;

  return {
    description,
    challenge,
    solution,
    outcome,
    tech_stack: inferTechStack(category, title, snippet),
    started_date: null,
    completed_date: null,
  };
}

async function main() {
  const SQL = await initSqlJs();
  if (!fs.existsSync(DB_PATH)) {
    console.error('Database not found');
    process.exit(1);
  }
  const buffer = fs.readFileSync(DB_PATH);
  const db = new SQL.Database(buffer);

  const result = db.exec('SELECT id, title, category, live_url, description, challenge, solution, outcome, tech_stack FROM works ORDER BY id');
  const rows = result[0]?.values || [];

  let updated = 0;
  for (const row of rows) {
    const [id, title, category, live_url, description, challenge, solution, outcome, tech_stack] = row;
    const hasDetails = [description, challenge, solution, outcome, tech_stack].some((value) => typeof value === 'string' && value.trim() !== '');
    if (hasDetails) continue;

    const pageText = await fetchPageText(live_url);
    const pageTitle = extractPageTitle(pageText);
    const snippet = extractSnippet(pageText);
    const industry = inferIndustry(title, snippet || pageTitle);
    const content = buildContent({ title, category, industry, pageTitle, snippet });

    db.run(
      `UPDATE works SET description = ?, challenge = ?, solution = ?, outcome = ?, tech_stack = ?, started_date = ?, completed_date = ? WHERE id = ?`,
      [content.description, content.challenge, content.solution, content.outcome, content.tech_stack, content.started_date, content.completed_date, id]
    );
    updated += 1;
    console.log(`Updated #${id} - ${title}`);
  }

  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
  console.log(`Completed. Updated ${updated} project${updated === 1 ? '' : 's'}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
