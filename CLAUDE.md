# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Automation tool for importing bank transactions from Swedbank Lithuania into Actual Budget (self-hosted personal finance app). The workflow involves browser automation to download CSV exports from the bank, then parsing and importing them via the Actual Budget API.

## Commands

```bash
# Run full import workflow (downloads statement + imports to Actual)
npm start
# or: node actual_import.js

# Download statement only (called automatically by actual_import.js)
python download_statement.py [YYYY-MM-DD]

# Install dependencies
npm install
pip install playwright && playwright install chromium
```

## Architecture

**Two-stage import process:**

1. `actual_import.js` (Node.js) - Orchestrates the workflow:
   - Connects to Actual Budget server (URL configured via env)
   - Retrieves latest transaction date from the target account
   - Calls Python script with that date
   - Parses downloaded CSV and imports transactions via `@actual-app/api`

2. `download_statement.py` (Python/Playwright) - Browser automation:
   - Opens Swedbank Lithuania website
   - Waits for manual user authentication (Smart-ID/Mobile-ID)
   - Filters by date range and downloads CSV to `statement_import.csv`

## Environment Variables (.env)

- `ACTUAL_PASSWORD` - Password for Actual Budget server
- `ACTUAL_SYNC_ID` - Budget sync ID for `downloadBudget()`
- `ACTUAL_SWED_ACCOUNT_ID` - Account ID where transactions are imported
- `ACTUAL_DATA_DIR` - Path to Actual Budget data directory
- `ACTUAL_SERVER_URL` - Actual Budget server URL (e.g., `http://localhost:5006`)

## CSV Format (Swedbank Lithuania)

Lithuanian column headers:
- `Data` - Transaction date (YYYY-MM-DD)
- `Suma` - Amount (uses comma as decimal separator)
- `D/K` - Debit (D) or Credit (K)
- `Gavėjas` - Payee name
- `Paaiškinimai` - Description/notes

Balance summary rows are skipped: `Likutis pradžiai`, `Apyvarta`, `Likutis pabaigai`
