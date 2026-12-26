# Setting up reminders

Phone notifications work from the start. Each other channel turns on when its settings are present. Until then the app says "Not set up on this server yet". After changing settings, restart the server, then open **Settings** and choose **Send a test**.

Phone numbers must be Sri Lankan mobiles, and people confirm theirs with a code before anything is sent to it.

## Phone notifications

Nothing to set up and nothing to pay. The server makes its own keys on first use and keeps them in the database. Each person turns them on per device in **Settings > Reminders**.

- The site must have an https address. `localhost` also works, for the same computer.
- **iPhone and iPad:** open the site in Safari, choose Share, then Add to Home Screen, and turn notifications on inside the installed app.
- Up to 5 devices per person. A device that stops accepting notifications is removed.
- They carry reminders, price drops, and new offers at shops the person follows.

To use your own keys, set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (make them with `npx web-push generate-vapid-keys`). Changing keys means every device must be turned on again.

## Email

Any SMTP service works.

```bash
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=...
EMAIL_PASS=...
EMAIL_FROM="Price Monitor <offers@example.com>"
```

Password reset links also need email.

## SMS

Choose one provider. Both charge per message.

**Notify.lk** (Sri Lankan). Create an account, add credit and get a sender ID approved.

```bash
SMS_PROVIDER=notifylk
NOTIFYLK_USER_ID=...
NOTIFYLK_API_KEY=...
NOTIFYLK_SENDER_ID=...
```

**Twilio**

```bash
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_SMS_FROM=+1...
```

## WhatsApp

WhatsApp lets a business start a conversation only with a template it has approved. Create one with a single variable in the body, for example:

> Your card offer reminder: {{1}} Reply STOP to opt out.

The app puts the shop, offer, bank, day and link into `{{1}}`.

**Meta Cloud API**

```bash
WHATSAPP_PROVIDER=meta
WHATSAPP_TOKEN=...          # a permanent system user token
WHATSAPP_PHONE_ID=...
WHATSAPP_TEMPLATE=...       # template name
WHATSAPP_TEMPLATE_LANG=en
```

**Twilio**

```bash
WHATSAPP_PROVIDER=twilio
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_FROM=+1...
TWILIO_WHATSAPP_CONTENT_SID=HX...
```

The app does not read replies, so handle "STOP" in your provider's settings, or leave that line out of the template.

## How sending works

- Reminders are checked every minute and go out at the hour each person chose, Sri Lanka time.
- If a channel fails, only that channel is retried, up to 3 attempts in total.
- A reminder is never sent after its day has passed.
- **Reminders** in the app shows what was sent and any error.
