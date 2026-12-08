# Put WedKhmer online

One small server runs everything. These files have not been run on a real server yet, so expect to fix something on the first try.

## 1. What you need
- A domain name.
- A Linux server (Ubuntu 24.04), at least 2 GB RAM. For automatic payment detection, read section 7 **before choosing where to rent it**.
- Your partner's KHQR image (saved from the bank app, not photographed), the exact recipient name and bank. Confirm with the bank that the account may receive business income.

## 2. Point the domain at the server
At your domain provider add two `A` records, `@` and `www`, both with the server's IP address.

## 3. Prepare the server
```bash
ssh root@SERVER_IP
curl -fsSL https://get.docker.com | sh
apt-get install -y unzip
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
```

## 4. Upload and start
From your own computer:
```bash
scp wedkhmer.zip root@SERVER_IP:/opt/
```
On the server:
```bash
cd /opt && unzip wedkhmer.zip && cd wedkhmer
cp .env.production.example .env.production
nano .env.production          # DOMAIN, POSTGRES_PASSWORD (openssl rand -hex 24), contact details
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
docker compose -f docker-compose.prod.yml --env-file .env.production ps
docker compose -f docker-compose.prod.yml --env-file .env.production logs --tail 50
```

## 5. Create the administrators
Register your account and your partner's on `https://YOURDOMAIN/register`, using long unique passwords. Then, for each:
```bash
docker compose -f docker-compose.prod.yml --env-file .env.production exec backend python -m app.services.make_admin name@example.com
```
Anyone with the admin role can change where the money goes. Give it only to people you trust.

## 6. Turn on payments
Open `https://YOURDOMAIN/admin`, enter the recipient name and bank, upload the KHQR, and scan it yourself to check the name.


## 7. Unlock plans automatically
Without this section, every payment is confirmed by hand. With it, checkout shows a one-time KHQR for the exact amount and the order code, the server asks Bakong whether that code was paid, and the plan unlocks by itself.

1. **Get a token.** Register on the Bakong Open API developer site (see the [Open API document](https://bakong.nbc.gov.kh/download/KHQR/integration/Bakong%20Open%20API%20Document.pdf)). Put `BAKONG_TOKEN` and the registration e-mail `BAKONG_EMAIL` in `.env.production`. Tokens expire after about 90 days; the server asks for a new one using that e-mail.
2. **Upload the KHQR** in `/admin` (section 6). It must say automatic detection is on and show your partner's Bakong ID.
3. Restart with the `up -d` command, then press **Test the bank connection** in `/admin`.

| Result | Meaning |
|---|---|
| Connected | The server can reach Bakong. Still do the real payment test below |
| Token refused | Wrong or expired token |
| Server refused | Bakong is reported to accept only Cambodian IP addresses. Host in Cambodia, or use a relay |
| Cannot be reached | Network or address problem |

### Relay, if your server is outside Cambodia
Run `deploy/bakong-relay/Caddyfile` on a small machine **inside Cambodia** that you or your partner control, with its own domain:
```bash
RELAY_DOMAIN=relay.yourdomain.com RELAY_KEY=$(openssl rand -hex 24) caddy run --config deploy/bakong-relay/Caddyfile
```
Run it as a service so it survives restarts, and keep the same `RELAY_KEY`. On the main server set `BAKONG_BASE_URL=https://relay.yourdomain.com` and `BAKONG_RELAY_KEY` to that key. The relay sees your Bakong token, so do not use a stranger's relay. This file has not been run yet.

## 8. Test with real money before announcing
Set the Classic price to 0.10, buy it with a second account and pay from a real bank app. Watch whether the page unlocks by itself. Test from two different banks, **including ACLEDA**: detection has never been tried against the real Bakong, and a payment that stays inside the receiving bank may not be visible to it. If it is not detected, ask your partner to open a Bakong wallet account and upload that KHQR instead, then test again. Publish, open the link on a phone, then set the price back.

## Daily routine
With automatic detection, nothing is needed for a normal sale. Check `/admin` (or the Telegram message) only for:
- **A screenshot sent as "paid but not detected"**, or any payment when detection is off. Your partner opens the **bank app** and finds the amount and order code. Never approve from the screenshot alone; screenshots are easy to fake. Then enter the bank's transaction number and confirm.
- **A mismatch note** (money arrived but the amount or account differs). Nothing unlocks by itself.
- Compare the bank statement with paid orders once a week.

The server keeps checking each code for 24 hours, even if the couple closes the page.

## Backups (set up on day one)
```bash
./deploy/backup.sh
crontab -e     # add:  15 2 * * * /opt/wedkhmer/deploy/backup.sh >> /var/log/wedkhmer-backup.log 2>&1
```
Copy `backups/` off the server regularly. To restore:
```bash
dc="docker compose -f docker-compose.prod.yml --env-file .env.production"
$dc exec -T db pg_restore -U wedkhmer -d wedkhmer --clean --if-exists < backups/db-DATE.dump
$dc exec -T backend tar -C /data/media -xzf - < backups/media-DATE.tar.gz
```

## Updating later
Run a backup, unzip the new version over `/opt/wedkhmer` (your `.env.production` stays), then repeat the `up -d --build` command. Database changes apply automatically.

## Being found
- Google Search Console: add the domain, put the verification code in `.env.production`, submit `https://YOURDOMAIN/sitemap.xml`.
- Khmer pages have their own address (`?lang=km`).
- Couples' invitations are deliberately hidden from search engines.
- Most couples will find you through Facebook, Telegram and TikTok rather than search: make a page, and share the sample invitation.

## Before charging real couples
- [ ] Native Khmer speaker reviews the wording, including terms, privacy and refunds
- [ ] A lawyer or accountant checks the legal pages, business registration and tax in Cambodia and India
- [ ] Partner confirms with the bank that the KHQR account may collect business income
- [ ] Replace the placeholder music and the sample hero photograph with licensed work
- [ ] Real small payments unlock automatically (section 8)
- [ ] Add contact details
- [ ] Password-reset emails are not built. Until an email provider is added, a locked-out user has to contact you
