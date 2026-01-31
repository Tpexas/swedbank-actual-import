import sys
import asyncio
from playwright.async_api import async_playwright
from datetime import datetime, timedelta

async def run():
    since_date = None
    if len(sys.argv) > 1:
        # Parse date from argument and add 1 day
        arg_date = datetime.strptime(sys.argv[1], "%Y-%m-%d")
        since_date = (arg_date + timedelta(days=1)).strftime("%Y-%m-%d")
        print(f"➡ Filtering transactions from {since_date}")

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context(accept_downloads=True)
        page = await context.new_page()

        await page.goto("https://www.swedbank.lt/private")

        try:
            await page.get_by_role("button", name="Patvirtinti visus slapukus").click(timeout=5000)
        except:
            pass

        print("👉 Please log in with Smart-ID / Mobile-ID...")
        await page.wait_for_selector("text=Sveiki", timeout=120000)
        print("✅ Logged in!")

        await page.get_by_role("link", name="Išrašas").click()

        # If date filters exist, fill them
        today = datetime.today().strftime("%Y-%m-%d")
        if since_date:
            try:
                await page.fill('input[name="statementOrder.periodBeg"]', since_date)
                await page.fill('input[name="statementOrder.periodEnd"]', today)
                print(f"📅 Set date range: {since_date} → {today}")
            except:
                print("⚠ Could not set date filters (check selectors)")

        await page.get_by_role("button", name="Pateikti užklausą").click()
        await page.get_by_role("button", name="Atsisiųsti").click()

        async with page.expect_download() as download_info:
            await page.get_by_role("link", name="CSV").click()
        download = await download_info.value

        path = "statement_import.csv"
        await download.save_as(path)
        print(f"💾 Transactions saved to {path}")

        await browser.close()

asyncio.run(run())
