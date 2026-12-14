ColeInvoice — high-urgency Web Push update
This is a two-file incremental update based on the GitHub main tree inspected December 14, 2026. It is not a standalone Vercel project. Keep the rest of your repository unchanged.

1. Extract the ZIP. Upload public/sw.js to the same path in your existing GitHub repository and let Vercel deploy. Do not delete other files.
2. In Supabase > Edge Functions > payment-notify, compare the live function with the replacement (especially the existing working webhook authentication). If the live function differs from the GitHub baseline, preserve those live changes and only add urgency: 'high' to the existing webpush.sendNotification options. Otherwise deploy the supplied complete index.ts to the existing function. This is a separate deployment from Vercel. Retain the currently working JWT verification setting, webhook headers, secrets and VAPID keys. Do not create another webhook or run SQL.
3. Open the installed ColeInvoice web app online, close and reopen it after the Vercel deploy so its service worker can update. Verify notifications are still enabled in the admin dashboard.
4. Enable banners/heads-up alerts, sound and lock-screen notifications in your phone's notification settings. On iOS, use the Home Screen web app. On Android, ensure the relevant app/browser notification category is alerting and supports pop-on-screen. Focus/DND and device/browser policy may suppress alerts.
5. Submit a new controlled subscription payment proof and check the push notification while the app is closed. No actual payment approval is performed by this update.

Urgency requests prompt transport delivery. It cannot force a heads-up banner, custom sound, vibration, persistence or bypass Focus/DND. Vibration and requireInteraction are best-effort browser features.
No live deployment or phone delivery test was performed. No SQL or secrets changes are included.
