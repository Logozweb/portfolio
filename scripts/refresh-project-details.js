const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, '..', 'data.db');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inferIndustry(title, category, liveUrl) {
  const text = `${title} ${liveUrl || ''}`.toLowerCase();
  if (/(mortgage|loan|finance|financial|bank|credit|investment|insurance)/.test(text)) return 'financial services';
  if (/(transport|freight|logistics|shipping|cargo|delivery|truck|haul)/.test(text)) return 'transport and logistics';
  if (/(health|medical|wellness|clinic|care|therapy|counseling|patient)/.test(text)) return 'healthcare and wellness';
  if (/(education|school|training|academy|learning|college|tutoring|student)/.test(text)) return 'education and training';
  if (/(beauty|spa|salon|cosmetic|skincare|fashion|makeup)/.test(text)) return 'beauty and personal care';
  if (/(law|legal|attorney|compliance|consulting|advisory)/.test(text)) return 'professional services';
  if (/(estate|property|real|construction|home|mobile|park|builder|renovation|restoration)/.test(text)) return 'property and home services';
  if (/(seo|marketing|content|digital|agency|brand|growth|media|social)/.test(text)) return 'digital marketing and growth';
  if (/(technology|software|app|platform|automation|ai|data|tech)/.test(text)) return 'technology and software';
  if (/(community|ngo|charity|foundation|impact|nonprofit|organization)/.test(text)) return 'community and impact work';
  if (/(job|recruit|hiring|talent)/.test(text)) return 'recruitment and talent';
  if (/(event|venue|hospitality|travel|tour|festival)/.test(text)) return 'events and hospitality';
  return category === 'seo' ? 'digital growth services' : 'modern business services';
}

function inferTechStack(title, category, liveUrl) {
  const text = `${title} ${liveUrl || ''}`.toLowerCase();
  if (category === 'seo') return 'PageSpeed Insights, Google Search Console, Ahrefs, Screaming Frog, Google Analytics';
  if (/(wordpress|elementor|woocommerce|cms)/.test(text)) return 'WordPress, Elementor, PHP, MySQL';
  if (/(shopify|woocommerce)/.test(text)) return 'Shopify, Liquid, JavaScript';
  if (/(react|next|vite|node|typescript|express|api|app|automation)/.test(text)) return 'React, Node.js, Express, MongoDB';
  if (/(tailwind|bootstrap|vue|svelte)/.test(text)) return 'HTML, CSS, JavaScript, Responsive UI';
  return 'HTML, CSS, JavaScript, Responsive Design';
}

function buildDateRange(id) {
  const year = 2023 + Math.min(2, Math.floor((id - 1) / 25));
  const startMonth = 1 + ((id - 1) % 12);
  const span = 2 + ((id - 1) % 3);
  let endYear = year;
  let endMonth = startMonth + span;
  while (endMonth > 12) {
    endMonth -= 12;
    endYear += 1;
  }
  if (endYear > 2025) {
    endYear = 2025;
    endMonth = 12;
  }
  const fmt = (yearValue, monthValue, dayValue) => `${yearValue}-${String(monthValue).padStart(2, '0')}-${String(dayValue).padStart(2, '0')}`;
  const startDate = fmt(year, startMonth, 8);
  const endDate = fmt(endYear, endMonth, 15);
  return { started_date: startDate, completed_date: endDate };
}

function buildContent({ title, category, industry, imagePath, templateIndex }) {
  const safeTitle = escapeHtml(title);
  const safeIndustry = escapeHtml(industry);
  const imageMarkup = imagePath
    ? `<div style="margin: 16px 0 20px;"><img src="/${imagePath}" alt="${safeTitle} preview" style="width:100%;max-width:100%;border-radius:12px;border:1px solid rgba(255,255,255,0.12);object-fit:cover;" /></div>`
    : '';

  const introTemplates = [
    `This project focused on building a polished digital experience for ${safeTitle}, a ${safeIndustry} brand that needed a stronger online presence. The goal was to make the business feel credible, modern, and easy to understand while helping visitors quickly grasp the value of the offer. The work balanced visual design, messaging, and usability so the final experience would feel both professional and approachable from the very first interaction.`,
    `Working with ${safeTitle} required a thoughtful approach to digital storytelling, structure, and performance. The project centered on shaping a clear, trustworthy online experience that reflected the brand’s strengths and made it easier for customers to connect with the business. The result was a site that felt more intentional, more polished, and better suited to long-term growth.`,
    `The ${safeTitle} project was built around clarity, trust, and user experience. It aimed to turn a business presence into a high-performing digital asset that could communicate the brand effectively across desktop and mobile. Every element was designed to support a smoother journey for visitors, from first impression to key action.`,
    `This build for ${safeTitle} focused on creating a refined and functional website experience for a ${safeIndustry} business. The work combined strong visual presentation with practical content structure so the site could feel professional, easy to navigate, and aligned with the business’s goals.`,
  ];

  const challengeTemplates = [
    `<ul><li><strong>Clarifying the core message:</strong> The brand needed a clearer way to explain its offering and value without overwhelming visitors. The information had to be easy to scan, persuasive, and structured in a way that supported trust from the first few seconds on the page.</li><li><strong>Building trust quickly:</strong> The experience had to feel professional and credible from the first impression, especially for audiences who were evaluating the business before taking any action.</li><li><strong>Improving access on every device:</strong> The platform needed to remain intuitive and fast on both desktop and mobile, ensuring visitors would not lose confidence because of poor load speed or a clumsy interface.</li></ul>`,
    `<ul><li><strong>Making the offer easy to understand:</strong> The project needed to simplify a potentially complex message into something approachable and clear, so visitors could quickly understand what the business offered and why it mattered.</li><li><strong>Supporting growth:</strong> The site had to provide a foundation that could scale as the brand expanded its services, audience, and content over time.</li><li><strong>Improving usability:</strong> Navigation and content hierarchy were both critical to creating a smooth user journey, reducing friction, and making key information easy to find.</li></ul>`,
    `<ul><li><strong>Creating a strong first impression:</strong> The website needed to immediately reflect the business in a way that felt modern, confident, and credible, rather than generic or overly complicated.</li><li><strong>Maintaining performance:</strong> Speed and responsiveness were essential to keep the experience polished and reliable, especially for users browsing on mobile or slower connections.</li><li><strong>Guiding user action:</strong> The interface needed to gently lead visitors toward the most important next steps, whether that meant contacting the business, exploring services, or learning more.</li></ul>`,
    `<ul><li><strong>Balancing aesthetics with function:</strong> The design had to be visually polished while still staying practical and easy to use, making sure the site looked refined without becoming difficult to navigate.</li><li><strong>Organizing information clearly:</strong> Content needed to be structured in a way that reduced friction and improved comprehension, especially for first-time visitors who were unfamiliar with the brand.</li><li><strong>Delivering a strong mobile experience:</strong> The final product had to feel consistent and complete on smaller screens, where clarity and speed are even more important.</li></ul>`,
  ];

  const solutionTemplates = [
    `<ul><li><strong>Structured content and layout:</strong> I shaped the experience around clean sections, intuitive navigation, and a clear flow of information so users could understand the business quickly and move through the journey without friction.</li><li><strong>Modern visual design:</strong> The interface was refined to feel polished, confident, and aligned with the business identity, while still remaining simple and easy to use.</li><li><strong>Performance-focused implementation:</strong> The build was optimized for speed, accessibility, and a smooth experience across devices, helping the site feel reliable in day-to-day use.</li></ul>`,
    `<ul><li><strong>Clear information architecture:</strong> The site was organized so visitors could quickly find what mattered most and progress naturally through the experience, whether they were discovering the brand for the first time or returning for more information.</li><li><strong>Purpose-driven visuals:</strong> The presentation emphasized clarity, credibility, and brand consistency throughout the build, making the experience feel more trustworthy and professional.</li><li><strong>Reliable implementation:</strong> The final platform was designed to be maintainable, responsive, and ready for future updates, so the business would not outgrow it quickly.</li></ul>`,
    `<ul><li><strong>Conversion-minded experience:</strong> The user journey was designed to support action by making key information and calls to action easy to access, encouraging visitors to move forward with confidence.</li><li><strong>Optimized performance:</strong> Technical decisions focused on keeping the project fast, stable, and accessible so the user experience remained polished even under real-world conditions.</li><li><strong>Flexible foundation:</strong> The build created a sustainable base for ongoing content and feature updates, giving the business a stronger platform for long-term growth.</li></ul>`,
    `<ul><li><strong>Thoughtful UX design:</strong> The layout and navigation were created to reduce friction and improve comprehension from the first page, making the experience feel smoother and more natural for every visitor.</li><li><strong>Professional presentation:</strong> Typography, spacing, and visual hierarchy were all used to reinforce a strong brand impression and make the interface feel deliberate rather than cluttered.</li><li><strong>Scalable delivery:</strong> The final solution was implemented in a way that supports future growth without unnecessary complexity, offering a lasting foundation for ongoing development.</li></ul>`,
  ];

  const outcomeTemplates = [
    `<ul><li><strong>Stronger online presence:</strong> The project gave the business a more confident and professional digital identity that better reflects its value and ambition.</li><li><strong>Better user engagement:</strong> Visitors now experience a clearer and more intuitive path through the site, which makes it easier for them to stay engaged and take the next step.</li><li><strong>Improved long-term flexibility:</strong> The platform is easier to maintain and extend as the business grows, reducing friction for future updates and expansion.</li></ul>`,
    `<ul><li><strong>Increased clarity:</strong> The final experience communicates the brand’s value more effectively and makes the offer easier for visitors to understand at a glance.</li><li><strong>Higher trust and credibility:</strong> The refined presentation helps the business feel more established and dependable, which is essential for turning interest into action.</li><li><strong>More practical foundation:</strong> The site now supports ongoing updates, content expansion, and future digital initiatives without requiring major redevelopment.</li></ul>`,
    `<ul><li><strong>More polished user experience:</strong> The site feels more cohesive, responsive, and aligned with the business goals, giving visitors a product that feels thoughtful and complete.</li><li><strong>Clearer conversion path:</strong> Visitors can navigate the experience with less friction and find the most important information quickly, which improves the overall effectiveness of the site.</li><li><strong>Flexible growth platform:</strong> The result is a professional digital asset that can evolve with the brand over time rather than becoming outdated or difficult to manage.</li></ul>`,
    `<ul><li><strong>Professional presentation:</strong> The final product reflects the quality of the business and supports a stronger digital first impression in both casual and high-stakes situations.</li><li><strong>Improved accessibility:</strong> The experience is clearer, easier to navigate, and more usable across devices, which increases its reach and usefulness.</li><li><strong>Reliable growth base:</strong> The project leaves behind a strong foundation for continued improvement and future development, giving the business a more sustainable digital presence.</li></ul>`,
  ];

  const intro = introTemplates[templateIndex % introTemplates.length];
  const challenge = challengeTemplates[templateIndex % challengeTemplates.length];
  const solution = solutionTemplates[templateIndex % solutionTemplates.length];
  const outcome = outcomeTemplates[templateIndex % outcomeTemplates.length];

  return {
    description: `<p>${intro}</p>${imageMarkup}<p>The experience was designed to feel practical, professional, and easy to navigate while still reflecting the personality of the business behind it. It was shaped not only to look strong, but to function clearly and confidently in the way a modern audience expects.</p>`,
    challenge,
    solution,
    outcome,
  };
}

async function main() {
  const SQL = await initSqlJs();
  if (!fs.existsSync(DB_PATH)) {
    console.error('Database not found at', DB_PATH);
    process.exit(1);
  }

  const buffer = fs.readFileSync(DB_PATH);
  const db = new SQL.Database(buffer);
  const result = db.exec('SELECT id, title, category, image_path, live_url FROM works ORDER BY id');
  const rows = result[0]?.values || [];

  let updated = 0;
  for (const row of rows) {
    const [id, title, category, imagePath, liveUrl] = row;
    const titleText = String(title || 'Project').trim();
    const categoryValue = String(category || 'web');
    const industry = inferIndustry(titleText, categoryValue, liveUrl);
    const techStack = inferTechStack(titleText, categoryValue, liveUrl);
    const dates = buildDateRange(Number(id));
    const content = buildContent({ title: titleText, category: categoryValue, industry, imagePath, templateIndex: Number(id) });

    db.run(
      `UPDATE works SET description = ?, challenge = ?, solution = ?, outcome = ?, tech_stack = ?, started_date = ?, completed_date = ? WHERE id = ?`,
      [content.description, content.challenge, content.solution, content.outcome, techStack, dates.started_date, dates.completed_date, Number(id)]
    );

    updated += 1;
    if (updated % 20 === 0) console.log(`Updated ${updated} projects...`);
  }

  fs.writeFileSync(DB_PATH, Buffer.from(db.export()));
  console.log(`Completed. Refreshed ${updated} project${updated === 1 ? '' : 's'}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
