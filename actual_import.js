require('dotenv').config();
const actual = require('@actual-app/api');
const { execSync } = require('child_process');
const fs = require('fs');
const csv = require('csv-parser');

const REQUIRED_ENV_VARS = [
  'ACTUAL_PASSWORD',
  'ACTUAL_SYNC_ID',
  'ACTUAL_SWED_ACCOUNT_ID',
  'ACTUAL_DATA_DIR',
  'ACTUAL_SERVER_URL'
];

const missing = REQUIRED_ENV_VARS.filter(v => !process.env[v]);
if (missing.length > 0) {
  console.error('Missing required environment variables:');
  missing.forEach(v => console.error(`  - ${v}`));
  console.error('\nCopy .env.example to .env and fill in your values.');
  process.exit(1);
}

async function getLatestTransactionDate(accountId) {
  let txns = await actual.getTransactions(accountId, '1900-01-01', '2100-01-01');

  if (txns.length === 0) {
    return '2000-01-01'; // fallback if empty
  }

  let latestDate = txns.reduce((max, t) => {
    return t.date > max ? t.date : max;
  }, '1900-01-01');

  console.log("Latest transaction date in Actual:", latestDate);
  return latestDate;
}

async function importCsv(accountId, csvFile) {
  let transactions = [];

await new Promise((resolve, reject) => {
    fs.createReadStream(csvFile)
      .pipe(csv({ separator: ',' }))
      .on('data', (row) => {
        try {
          const desc = row['Paaiškinimai']?.trim();

          // Skip unnecessary rows
          if (
            desc === 'Likutis pradžiai' ||
            desc === 'Apyvarta' ||
            desc === 'Likutis pabaigai'
          ) {
            return;
          }

          // Parse date
          let date = row['Data'];

          // Parse amount
          // Strip spaces (incl. non-breaking) used as thousands separators and
          // reject anything that is not a plain number, so a malformed amount is
          // never imported with a silently truncated value.
          const rawAmount = row['Suma'].replace(/\s/g, '').replace(',', '.');
          if (!/^-?\d+(\.\d+)?$/.test(rawAmount)) {
            console.error('Skipping row with unparseable amount:', row);
            return;
          }
          let amount = parseFloat(rawAmount) * 100;
          if (row['D/K'] === 'D') {
            amount = -Math.abs(amount);
          }

          transactions.push({
            date,
            amount: Math.round(amount),
            payee_name: row['Gavėjas'],
            notes: desc,
            imported_id: row['Įrašo Nr.']?.trim() || null,
          });
        } catch (err) {
          console.error('Error parsing row:', row, err);
        }
      })
      .on('end', resolve)
      .on('error', reject);
  });

  console.log(`Parsed ${transactions.length} transactions from CSV`);

  if (transactions.length > 0) {
    let result = await actual.importTransactions(accountId, transactions);
    console.log('Import result:', result);
  }

  await actual.shutdown();

  // return new Promise((resolve, reject) => {
  //   fs.createReadStream(csvFile)
  //     .pipe(csv({
  //       separator: ',', // Swedbank uses commas
  //       headers: false  // no headers in your file
  //     }))
  //     .on('data', (row) => {
  //       try {
  //         const desc = row[4];
  //         // Skip rows with balance/apvyarta
  //         if (desc.includes('Likutis') || desc.includes('Apyvarta')) return;

  //         let amount = parseFloat(row[5].replace(',', '.')) * 100; // cents
  //         if (row[7] === 'K') {
  //           amount = -amount; // debit
  //         }

  //         transactions.push({
  //           date: row[3] || row[2],   // usually "operation date"
  //           amount: Math.round(amount),
  //           payee_name: desc,
  //           notes: row[11] || ''
  //         });
  //       } catch (err) {
  //         console.warn("Skipping row (parse error):", row, err.message);
  //       }
  //     })
  //     .on('end', async () => {
  //       console.log(`Parsed ${transactions.length} transactions from CSV`);

  //       if (transactions.length > 0) {
  //         let result = await actual.importTransactions(accountId, transactions);
  //         console.log("Import result:", result);
  //       }
  //       resolve();
  //     })
  //     .on('error', reject);
  // });
}

async function main() {
  await actual.init({
    dataDir: process.env.ACTUAL_DATA_DIR,
    serverURL: process.env.ACTUAL_SERVER_URL,
    password: process.env.ACTUAL_PASSWORD,
  });

  await actual.downloadBudget(process.env.ACTUAL_SYNC_ID);

  const accountId = process.env.ACTUAL_SWED_ACCOUNT_ID;

  // 1. Get latest transaction date
  const latestDate = await getLatestTransactionDate(accountId);

  // 2. Call Python script with this date
  console.log("Running Python downloader...");
  execSync(`python download_statement.py ${latestDate}`, { stdio: 'inherit' });

  // 3. Import new transactions from CSV
  await importCsv(accountId, 'statement_import.csv');

  await actual.shutdown();
}

main().catch(err => {
  console.error("Error:", err);
  process.exitCode = 1;
});
