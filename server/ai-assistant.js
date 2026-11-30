/**
 * AI Portfolio Assistant Engine for Paul Adisa Portfolio.
 * Works out-of-the-box with an intelligent local semantic matcher,
 * and automatically upgrades to Gemini or OpenAI when an API key is provided.
 */

const fetch = typeof globalThis.fetch === 'function' ? globalThis.fetch : null;

// Static background knowledge about Paul Adisa
const PAUL_BIO = {
  name: 'Paul Adisa O.',
  role: 'Full-Stack Web Developer, WordPress Specialist, Technical SEO Expert & AI Engineer',
  location: 'Lagos, Nigeria (Works globally with clients in USA, UK, Nigeria, Pakistan, India)',
  experience: '5+ years of production experience',
  stats: '120+ projects completed, 90+ satisfied clients across 5+ countries',
  availability: '🟢 Available immediately for freelance projects, contracts, and full-time roles',
  calendly: 'https://calendly.com/paulvictor433/30minutes',
  email: 'hello@pauladisa.com',
  phone: '+234 703 695 3951',
  github: 'https://github.com/Logozweb',
  linkedin: 'https://www.linkedin.com/in/paul-adisa-575318242/',
  education: [
    'Post-Graduate Diploma in ICT — SQI College of ICT (2024)',
    'B.Tech in Computer Engineering — Ladoke Akintola University of Technology (LAUTECH, 2021)'
  ],
  certifications: [
    'A.I Agent & Engineering — ConCreap (2025)',
    'Certificate of Completion — Udemy (2025)',
    'Advanced WordPress, Web Development & SEO courses'
  ],
  services: [
    'Website Development (React, Next.js, HTML5/CSS3, JavaScript, clean responsive code)',
    'WordPress Development (Custom themes, Elementor, Divi, WooCommerce, ACF, custom plugins)',
    'Web App Development (Interactive React dashboards, Node.js/Express APIs, secure databases)',
    'Search Engine Optimization (Technical SEO, Core Web Vitals, PageSpeed Insights 90-100 scores)',
    'A.I Engineering & Workflow Automation (Custom AI assistants, chatbots, workflow automations)',
    'E-commerce Solutions (WooCommerce, Shopify store setups, payment gateway integrations)'
  ],
  companies: [
    { name: 'MNIKS Purple (Nigeria)', role: 'WordPress Developer (Mar 2026 — Present)', highlight: 'Optimized platform performance and managed catalog migration for 1,600+ live e-commerce products.' },
    { name: 'Ditrop (United Kingdom)', role: 'WordPress Developer (Sep 2025 — Jan 2026)', highlight: 'Built custom company websites and custom plugins from Figma designs.' },
    { name: 'Wellfareway Consulting LLC (USA)', role: 'WordPress Developer (Aug 2025 — Sep 2025)', highlight: 'Developed sleek corporate layouts and technical SEO improvements.' },
    { name: 'Mediv Consult (Nigeria)', role: 'WordPress Developer (Mar 2024 — Sep 2025)', highlight: 'Built Elementor & ACF sites boosting user engagement by 30%.' },
    { name: 'PowerWeb Design (Miami, USA)', role: 'Website Developer (Sep 2023 — Aug 2025)', highlight: 'Created user-centered cross-device client websites with SEO.' },
    { name: 'ProfitableChoice LLC (Nigeria)', role: 'WordPress Developer (Mar 2020 — May 2024)', highlight: 'Boosted organic traffic by 45% via Core Web Vitals and security tuning.' }
  ]
};

/**
 * Fetch all works from the database for contextual knowledge.
 */
function getAllWorksFromDB(db) {
  try {
    const res = db.exec('SELECT id, title, category, live_url, description, challenge, solution, outcome, tech_stack, client_name FROM works');
    if (!res || res.length === 0 || !res[0].values) return [];
    return res[0].values.map(row => ({
      id: row[0],
      title: row[1],
      category: row[2],
      live_url: row[3],
      description: row[4],
      challenge: row[5],
      solution: row[6],
      outcome: row[7],
      tech_stack: row[8],
      client_name: row[9]
    }));
  } catch (err) {
    console.error('Error fetching works for AI:', err);
    return [];
  }
}

/**
 * Intelligent rule-based and semantic response engine.
 */
function localAIEngine(message, works = []) {
  const q = (message || '').trim().toLowerCase();

  // 1. Greetings
  if (/^(hi|hello|hey|good\s*(morning|afternoon|evening)|yo|greetings)/i.test(q)) {
    return {
      reply: `Hello! 👋 I'm **Paul Adisa's AI Assistant**.\n\nI can tell you about Paul's **89+ delivered projects**, his experience with **React, WordPress, and Technical SEO**, or help you **schedule a consultation** directly on his calendar.\n\nWhat are you looking to build or learn about?`,
      suggestions: [
        'Tell me about Paul',
        'Show top WordPress projects',
        'What are his SEO results?',
        'Book a free consultation'
      ]
    };
  }

  // 2. Booking / Contact / Hire
  if (/(book|call|schedule|hire|contact|calendly|email|phone|whatsapp|reach|rate|price|cost|quote)/i.test(q)) {
    return {
      reply: `Paul is currently **🟢 available for new projects, contracts, and full-time roles**.\n\nHere are the fastest ways to connect:\n\n* 📅 **Book a Free 30-min Strategy Call**: [Schedule on Calendly](${PAUL_BIO.calendly})\n* 📧 **Email**: [${PAUL_BIO.email}](mailto:${PAUL_BIO.email})\n* 📱 **Phone / WhatsApp**: \`${PAUL_BIO.phone}\`\n* 📍 **Location**: ${PAUL_BIO.location}\n\nWould you like to discuss a specific project scope or review his previous work first?`,
      suggestions: [
        'See Web Development projects',
        'See Web App projects',
        'What is Paul’s background?'
      ]
    };
  }

  // 3. Who is Paul / Bio / Background / About
  if (/(who is paul|about paul|background|bio|introduce|overview|tell me about paul)/i.test(q)) {
    return {
      reply: `**Paul Adisa O.** is a professional **Web Developer, WordPress Expert, and Technical SEO Specialist** based in Lagos, Nigeria, working globally with clients in the US, UK, Nigeria, and beyond.\n\n### Key Highlights:\n* 🏆 **5+ years** of production experience with 120+ completed projects & 90+ happy clients.\n* 💻 **Full-Stack Proficiency**: React, JavaScript (ES6+), Node.js, Express, HTML5/CSS3, PHP, Python, Vite.\n* ⚙️ **CMS Master**: Custom WordPress themes, plugins, WooCommerce, Elementor, Divi, ACF.\n* 📈 **Performance & SEO**: Consistently achieves **90-100 PageSpeed scores** and significant organic traffic growth.\n* 🤖 **AI & Automations**: Trained in AI agent architecture and workflow automation tools.\n\nWould you like to explore his case studies or check his educational credentials?`,
      suggestions: [
        'View Education & Certifications',
        'What companies has he worked with?',
        'Book a 30-min call'
      ]
    };
  }

  // 4. Education & Certifications
  if (/(education|degree|lautech|sqi|certificate|certified|credentials|school|university|qualification)/i.test(q)) {
    const eduList = PAUL_BIO.education.map(e => `* 🎓 **${e}**`).join('\n');
    const certList = PAUL_BIO.certifications.map(c => `* 📜 **${c}**`).join('\n');
    return {
      reply: `### Education\n${eduList}\n\n### Professional Certifications\n${certList}\n\nPaul blends solid academic foundations in Computer Engineering with continuous modern learning in modern web technologies and AI agents.`,
      suggestions: [
        'What are his core services?',
        'Show me his projects',
        'Let’s work together'
      ]
    };
  }

  // 5. Work Experience / Companies
  if (/(experience|company|companies|work history|where has he worked|mniks|ditrop|wellfareway|mediv)/i.test(q)) {
    const compList = PAUL_BIO.companies.map(c => `* **${c.name}** — *${c.role}*\n  ${c.highlight}`).join('\n\n');
    return {
      reply: `### Work Experience\n\n${compList}\n\nPaul has collaborated with international agencies and direct corporate clients to ship reliable, high-converting platforms.`,
      suggestions: [
        'Explore live projects',
        'Check his tech stack',
        'Contact Paul'
      ]
    };
  }

  // 6. Services Offered
  if (/(service|offer|what do you do|what can paul do|capabilities|skills)/i.test(q)) {
    const sList = PAUL_BIO.services.map(s => `* ⚡ **${s}**`).join('\n');
    return {
      reply: `### What Paul Delivers:\n\n${sList}\n\nWhether you need a custom web application, an e-commerce platform that handles thousands of orders, or a technical audit to rank on Google Page 1, Paul delivers with measurable results.`,
      suggestions: [
        'Show WordPress work',
        'Show SEO case studies',
        'Book a free call'
      ]
    };
  }

  // 7. Tech Stack specific inquiries (React, Node, WordPress, SEO, Python, etc.)
  const keywords = ['react', 'wordpress', 'seo', 'node', 'python', 'php', 'elementor', 'woocommerce', 'shopify', 'figma', 'pagespeed'];
  const matchedKw = keywords.find(k => q.includes(k));

  if (matchedKw || /(project|portfolio|work|case study|sample|app)/i.test(q)) {
    let targetCategory = null;
    if (q.includes('seo') || q.includes('search engine')) targetCategory = 'seo';
    else if (q.includes('app') || q.includes('dashboard') || q.includes('saas')) targetCategory = 'app';
    else if (q.includes('web') || q.includes('wordpress') || q.includes('site')) targetCategory = 'web';

    let matchingWorks = works.filter(w => {
      const haystack = `${w.title} ${w.description || ''} ${w.tech_stack || ''} ${w.category || ''} ${w.client_name || ''}`.toLowerCase();
      if (targetCategory && w.category === targetCategory) return true;
      if (matchedKw && haystack.includes(matchedKw)) return true;
      return false;
    });

    if (matchingWorks.length === 0) {
      matchingWorks = works.slice(0, 4);
    }

    const previewCount = Math.min(matchingWorks.length, 4);
    const selected = matchingWorks.slice(0, previewCount);

    const projectLines = selected.map(w => {
      const link = w.live_url ? `[Live Site](${w.live_url})` : '';
      const stack = w.tech_stack ? `*Stack: ${w.tech_stack}*` : '';
      return `* 🚀 **${w.title}** (${w.category.toUpperCase()}) ${link}\n  ${w.description || 'Full case study available.'}\n  ${stack}`;
    }).join('\n\n');

    return {
      reply: `Here are some standout projects matching your search:\n\n${projectLines}\n\n*(You can click any project directly in the portfolio to view the full case study including challenge, solution, and outcome).*`,
      suggestions: [
        'Show Web Apps',
        'Show SEO Projects',
        'Book a call to discuss a project'
      ],
      projects: selected.map(w => ({ id: w.id, title: w.title, category: w.category }))
    };
  }

  // 8. General fallback
  return {
    reply: `I can help you with anything regarding **Paul Adisa's** work!\n\n* Ask about specific technologies: *React, Node.js, WordPress, SEO, WooCommerce*\n* Inquire about his *89+ case studies and client results*\n* Ask about his *work experience, certifications, and availability*\n* Or directly **book a call** to discuss your project.`,
    suggestions: [
      'Who is Paul Adisa?',
      'Show WordPress projects',
      'Show Web App projects',
      'How to book a call?'
    ]
  };
}

/**
 * Handle incoming chat request.
 */
async function handleAIChat(message, history, db) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const works = getAllWorksFromDB(db);

  // If Gemini API Key is provided, use Google Gemini 1.5 Flash
  if (geminiKey) {
    try {
      const systemContext = `You are the friendly, expert AI Assistant for Paul Adisa's personal portfolio website (pauladisa.com).
Paul Adisa O. is a Senior Web Developer, WordPress Specialist, Technical SEO Expert, and AI Engineer based in Lagos, Nigeria.
Contact details:
- Email: ${PAUL_BIO.email}
- Calendly: ${PAUL_BIO.calendly}
- Phone: ${PAUL_BIO.phone}
- Experience: 5+ years, 120+ projects, 90+ happy clients.
- Tech Stack: React, JavaScript, Node.js, Express, PHP, Python, WordPress (Elementor, WooCommerce, Divi), Technical SEO, Core Web Vitals.
- Current Status: Available for freelance, contracts, and full-time positions.

Here is a summary of Paul's delivered projects in the database:
${works.slice(0, 30).map(w => `- [${w.category.toUpperCase()}] ${w.title}: ${w.description || ''} (Tech: ${w.tech_stack || 'N/A'})`).join('\n')}

Always be professional, concise, enthusiastic, and provide helpful markdown formatting. Encourage booking a call on Calendly when relevant.`;

      const contents = [];
      if (Array.isArray(history)) {
        history.slice(-6).forEach(h => {
          contents.push({
            role: h.sender === 'user' ? 'user' : 'model',
            parts: [{ text: h.text }]
          });
        });
      }
      contents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      if (!fetch) return null;
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemContext }] },
          contents,
          generationConfig: { maxOutputTokens: 500, temperature: 0.7 }
        })
      });

      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return {
            reply: text,
            suggestions: ['Book a 30-min call', 'Show Web App projects', 'Tell me about Paul’s stack']
          };
        }
      }
    } catch (e) {
      console.error('Gemini API call error, falling back to local AI:', e.message);
    }
  }

  // Default: Intelligent local engine
  return localAIEngine(message, works);
}

module.exports = { handleAIChat, PAUL_BIO };
