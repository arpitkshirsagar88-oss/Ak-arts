# AK Artworks upgrade setup

## Included
- Updated index.html, style.css, core.js, main.js, client.js, admin.js
- config.example.js (copy to config.js)
- SUPABASE_SCHEMA.sql
- Existing bundled artwork images retained

## Local test
1. Serve this folder from localhost or a static host (do not open index.html as file://).
2. Edit config.js (a blank starter is included). Leave Supabase values blank to use IndexedDB local fallback.
3. Open the site. Fresh installs start with no fictional sample orders/customers/courses. Existing local data is preserved.
4. Artist admin login is reached from Account > Artist login. Set the PIN on first login.

## Pricing
- Graphite A1 single: INR 19,900.
- Polychromos Colour A1 single: INR 24,900.
- Prices remain editable in Admin > Settings > Rates. The couple prices are prefilled estimates and can be edited.
- Artist admin email is set to arpitkshirsagar88@gmail.com.

## Razorpay live payments
1. Create a Razorpay account and use a TEST key first. Configure the Key ID and your create-order + verify-payment HTTPS endpoint URLs in Admin > Settings.
2. Implement the two server endpoints. Create-order must use the Razorpay secret key server-side and return Razorpay order id, amount (paise), and currency. Verify-payment must validate the Razorpay signature server-side before returning {"verified":true}.
3. Never put the Razorpay secret key in client JavaScript or config.js. The browser code intentionally requires a server endpoint and does not trust a client success callback alone.
4. Test success, failure, dismiss, duplicate callback, webhook reconciliation and refunds before switching to live keys.
5. UPI QR/UPI ID remains available as manual fallback; the artist verifies the UTR in Admin.

## Supabase sync
1. Create a Supabase project and run SUPABASE_SCHEMA.sql.
2. Create a private Storage bucket named `ak-media`.
3. Copy config.example.js to config.js and fill the project URL and anon/publishable key. The key is public; never use service_role in the browser.
4. Configure Auth/RLS or Edge Functions before live use. Do not expose unrestricted anonymous write access: customers must not be able to alter prices, payment states, or admin settings.
5. The app mirrors structured records to `ak_records` and media to `ak-media` when configured. IndexedDB remains the fallback. Storage permissions and signed/private media access must be configured before cross-device production use.
6. Existing records stored only in a browser are not automatically migrated. Export a backup from Admin > Settings > Data and migrate deliberately.

## Important production limitations
- The browser PIN is a convenience gate, not production-grade admin authentication. Replace it with Supabase Auth / server-side authorization before public launch.
- Payment status must only be confirmed by the server-side Razorpay verification endpoint/webhook.
- Configure RLS and private storage policies before entering real customer data.
- Keep regular backups.
