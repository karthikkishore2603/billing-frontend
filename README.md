# KBillings frontend

This Next.js preview uses the original application screens with sample data. Use fictional information only. No database, desktop service or API server is required.

## Run
Use Node.js 22 and run `npm ci`, then `npm run dev`. The dashboard opens directly. The login screen at /login accepts demo for both fields. The setup wizard is available at /setup.

## Deploy
Run `npm run build` to create the static site in out. On Vercel use the repository root, npm ci, npm run build and output directory out with the Other preset. No environment variables are needed.

## Demo scope
src/lib/demo handles requests locally in the browser. Data is per tab and survives reload. Close the tab to discard transactions. Some preferences are saved locally. Company and year switching demonstrate the UI and do not partition accounting data. Sample reports are illustrative. Sign-in is simulated. No real backups, live verification, message delivery or financial posting occurs.

The original app has no quotation, delivery challan or bank reconciliation page. These menu entries show an explanation. The ledger, ageing and profit/loss links open the corresponding available screens.
