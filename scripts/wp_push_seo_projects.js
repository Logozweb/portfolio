// Node script to push SEO projects from the local API to a WordPress site.
// Usage: set env vars WP_URL WP_USER WP_APP_PASS, then run `node scripts/wp_push_seo_projects.js`

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const FormData = require('form-data');

const SOURCE_API = process.env.SOURCE_API || 'https://pauladisa.com/api/works?category=seo';
const WP_URL = process.env.WP_URL || 'https://seo.pauladisa.com'; // e.g. https://seo.pauladisa.com
const WP_USER = process.env.WP_USER; // username
const WP_APP_PASS = process.env.WP_APP_PASS; // application password
const DRY_RUN = process.env.DRY_RUN === '1' || process.argv.includes('--dry-run');

if (!WP_URL || !WP_USER || !WP_APP_PASS) {
  console.error('Set WP_URL, WP_USER and WP_APP_PASS environment variables.');
  process.exit(1);
}

const authHeader = 'Basic ' + Buffer.from(`${WP_USER}:${WP_APP_PASS}`).toString('base64');

function buildProjectContent(work) {
  const sections = [];

  if (work.description) {
    sections.push(work.description);
  }
  if (work.challenge) {
    sections.push(`<h3>Challenge</h3>${work.challenge}`);
  }
  if (work.solution) {
    sections.push(`<h3>Solution</h3>${work.solution}`);
  }
  if (work.outcome) {
    sections.push(`<h3>Outcome</h3>${work.outcome}`);
  }
  if (work.tech_stack) {
    sections.push(`<p><strong>Tech Stack:</strong> ${work.tech_stack}</p>`);
  }
  if (work.client_name || work.live_url) {
    const clientInfo = [];
    if (work.client_name) clientInfo.push(`<strong>Client:</strong> ${work.client_name}`);
    if (work.live_url) clientInfo.push(`<strong>Live URL:</strong> <a href="${work.live_url}">${work.live_url}</a>`);
    sections.push(`<p>${clientInfo.join(' · ')}</p>`);
  }
  if (work.started_date || work.completed_date) {
    const timeline = [];
    if (work.started_date) timeline.push(`<strong>Started:</strong> ${work.started_date}`);
    if (work.completed_date) timeline.push(`<strong>Completed:</strong> ${work.completed_date}`);
    sections.push(`<p>${timeline.join(' · ')}</p>`);
  }

  return sections.join('\n\n');
}

(async () => {
  try {
    const res = await fetch(SOURCE_API);
    if (!res.ok) throw new Error('Failed to fetch source projects: ' + res.statusText);
    const works = await res.json();
    const seoWorks = Array.isArray(works) ? works.filter(work => String(work.category || '').toLowerCase() === 'seo') : [];
    console.log(`Found ${seoWorks.length} SEO project(s) to push`);

    for (const work of seoWorks) {
      // Determine featured media handling:
      // - If work.image_path is a public URL, send featured_media_url to upsert (WP will sideload)
      // - If it's a local file, upload it to WP media first and pass featured_media_id to upsert
      let featured_media_id = null;
      let featured_media_url = null;

      if (work.image_path) {
        if (/^https?:\/\//i.test(work.image_path)) {
          featured_media_url = work.image_path;
        } else {
          const localPath = path.join(process.cwd(), work.image_path);
          if (fs.existsSync(localPath)) {
            if (DRY_RUN) {
              console.log('[dry-run] Would upload local file:', localPath);
              // mimic values for dry-run
              featured_media_url = `file://${localPath}`;
            } else {
              const form = new FormData();
              form.append('file', fs.createReadStream(localPath), path.basename(localPath));

              const uploadRes = await fetch(`${WP_URL}/wp-json/wp/v2/media`, {
                method: 'POST',
                headers: { 'Authorization': authHeader, ...form.getHeaders() },
                body: form
              });

              if (!uploadRes.ok) {
                console.error('Media upload failed for', localPath, await uploadRes.text());
              } else {
                const uploadData = await uploadRes.json();
                featured_media_id = uploadData.id;
                featured_media_url = uploadData.source_url;
                console.log('Uploaded media', uploadData.id, uploadData.source_url);
              }
            }
          } else {
            console.warn('Image file not found:', localPath);
          }
        }
      }

      // Prepare meta and content
      const meta = {
        pa_source_id: work.id,
        category: work.category || 'seo',
        live_url: work.live_url || null,
        image_path: work.image_path || null,
        description: work.description || null,
        challenge: work.challenge || null,
        solution: work.solution || null,
        outcome: work.outcome || null,
        tech_stack: work.tech_stack || null,
        client_name: work.client_name || null,
        started_date: work.started_date || null,
        completed_date: work.completed_date || null,
        before_image_path: work.before_image_path || null,
        process_images: work.process_images || [],
        psi_results: work.psi_results || null,
        psi_last_updated: work.psi_last_updated || null
      };

      const upsertBody = {
        title: work.title || 'Untitled',
        content: buildProjectContent(work),
        status: 'publish',
        meta,
      };

      if (featured_media_id) upsertBody.featured_media_id = featured_media_id;
      else if (featured_media_url) upsertBody.featured_media_url = featured_media_url;

      // Call upsert endpoint (idempotent)
      if (DRY_RUN) {
        console.log('[dry-run] Would call upsert with body:', JSON.stringify(upsertBody, null, 2));
      } else {
        const upsertRes = await fetch(`${WP_URL}/wp-json/pauladisa/v1/upsert`, {
          method: 'POST',
          headers: {
            'Authorization': authHeader,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(upsertBody)
        });

        if (!upsertRes.ok) {
          console.error('Failed to upsert post for', work.title, await upsertRes.text());
        } else {
          const createData = await upsertRes.json();
          console.log('Upserted WP post', createData.id, createData.link);
        }
      }

      // small delay to be polite
      await new Promise(r => setTimeout(r, 250));
    }

    console.log('Done pushing projects.');
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
