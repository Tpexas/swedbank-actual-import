# Swedbank Lithuania → Actual Budget Importer

Free tool to import transactions from Swedbank Lithuania into [Actual Budget](https://actualbudget.org/) (self-hosted).

## Why?

Actual Budget's official bank sync services (SimpleFIN, GoCardless) are paid and don't support Lithuanian banks well. This tool automates the process for free using browser automation.

## Requirements

- Node.js (v18+)
- Python 3.8+
- [Playwright](https://playwright.dev/python/) for Python
- Self-hosted Actual Budget server

## Setup

1. Clone this repository

2. Install Node.js dependencies:
   ```bash
   npm install
   ```

3. Install Python Playwright:
   ```bash
   pip install playwright
   playwright install chromium
   ```

4. Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```

5. Configure `.env`:
   - `ACTUAL_PASSWORD` - Your Actual Budget server password
   - `ACTUAL_SYNC_ID` - Budget sync ID (find in Actual Budget settings)
   - `ACTUAL_SWED_ACCOUNT_ID` - Account ID where transactions will be imported
   - `ACTUAL_DATA_DIR` - Path to your Actual Budget data directory
   - `ACTUAL_SERVER_URL` - Your Actual Budget server URL (default: `http://localhost:5006`)

## Usage

```bash
npm start
# or
node actual_import.js
```

The script will:
1. Connect to your Actual Budget server
2. Find the latest transaction date in your account
3. Open Swedbank website in a browser
4. **Wait for you to log in with Smart-ID or Mobile-ID** (manual step)
5. Download transactions since the last import date
6. Import new transactions into Actual Budget

## How to find your Account ID

1. Open Actual Budget
2. Go to the account you want to import to
3. The URL will look like: `http://localhost:5006/budget/.../accounts/YOUR_ACCOUNT_ID`
4. Copy that ID to your `.env` file

## Notes

- This tool is specifically for **Swedbank Lithuania** (swedbank.lt)
- Login requires manual authentication (Smart-ID/Mobile-ID) - this cannot be automated for security reasons
- The browser will open in non-headless mode so you can complete the login

## License

MIT
