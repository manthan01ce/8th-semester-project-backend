const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function fetchTablesAndGenerateSQL() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const tablesRes = await client.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
  `);

  const tables = tablesRes.rows.map(row => row.table_name);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(__dirname, `backup-${timestamp}.sql`);

  const writeStream = fs.createWriteStream(backupPath, { flags: 'w' });

  for (const table of tables) {
    // Get CREATE TABLE statement using pg_dump (if available)
    // Fallback: Manual CREATE TABLE from column info
    const columnsRes = await client.query(`
      SELECT column_name, data_type, character_maximum_length 
      FROM information_schema.columns 
      WHERE table_name = $1
    `, [table]);

    let createStmt = `CREATE TABLE "${table}" (\n`;
    createStmt += columnsRes.rows.map(col => {
      let type = col.data_type;
      if (col.character_maximum_length) {
        type += `(${col.character_maximum_length})`;
      }
      return `  "${col.column_name}" ${type}`;
    }).join(',\n');
    createStmt += `\n);\n\n`;
    writeStream.write(createStmt);

    // Dump data
    const dataRes = await client.query(`SELECT * FROM "${table}"`);
    for (const row of dataRes.rows) {
      const columns = Object.keys(row).map(k => `"${k}"`).join(', ');
      const values = Object.values(row).map(v => {
        if (v === null) return 'NULL';
        if (typeof v === 'string') return `'${v.replace(/'/g, "''")}'`;
        if (typeof v === 'object') return `'${JSON.stringify(v)}'`;
        return v;
      }).join(', ');
      const insertStmt = `INSERT INTO "${table}" (${columns}) VALUES (${values});\n`;
      writeStream.write(insertStmt);
    }

    writeStream.write('\n');
  }

  writeStream.end();
  await client.end();

  return backupPath;
}

module.exports = fetchTablesAndGenerateSQL;
