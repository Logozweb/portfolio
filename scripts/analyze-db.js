const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

async function analyze() {
  const SQL = await initSqlJs();
  const dbBuffer = fs.readFileSync(path.join(__dirname, '..', 'backup', 'data_cpanel_latest.db'));
  const db = new SQL.Database(dbBuffer);

  const res = db.exec('SELECT id, title, category, live_url, client_name, description, challenge, solution, outcome, tech_stack FROM works ORDER BY id ASC');
  const rows = res[0].values;
  console.log(`Total projects in database: ${rows.length}\n`);

  console.log('--- Sample 5 projects details ---');
  rows.slice(0, 5).forEach(r => {
    console.log(`\nID ${r[0]}: "${r[1]}" (${r[2]})`);
    console.log(`URL: ${r[3]}`);
    console.log(`Client: ${r[4]}`);
    console.log(`Desc: ${r[5]?.slice(0, 160)}...`);
    console.log(`Challenge: ${r[6]?.slice(0, 120)}...`);
    console.log(`Solution: ${r[7]?.slice(0, 120)}...`);
    console.log(`Outcome: ${r[8]?.slice(0, 120)}...`);
    console.log(`Tech: ${r[9]}`);
  });

  console.log('\n--- Category breakdown & Live URLs count ---');
  const withUrls = rows.filter(r => r[3] && r[3].trim().length > 0);
  console.log(`Projects with live URLs: ${withUrls.length} / ${rows.length}`);
  
  const cats = {};
  rows.forEach(r => {
    cats[r[2]] = (cats[r[2]] || 0) + 1;
  });
  console.log('Categories:', cats);
}

analyze().catch(console.error);
