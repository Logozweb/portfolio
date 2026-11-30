const fs = require('fs');
const initSqlJs = require('sql.js');

async function exportJson() {
  const SQL = await initSqlJs();
  const db = new SQL.Database(fs.readFileSync('data.db'));
  const res = db.exec("SELECT * FROM works ORDER BY sort_order ASC, id ASC");
  const cols = res[0].columns;
  const list = res[0].values.map(row => {
    const obj = {};
    cols.forEach((c, i) => obj[c] = row[i]);
    return obj;
  });

  fs.writeFileSync('pauladisa-v2/public/works.json', JSON.stringify(list, null, 2));
  console.log(`Exported ${list.length} works with all_order to pauladisa-v2/public/works.json`);
}

exportJson().catch(console.error);
