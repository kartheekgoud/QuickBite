# QuickBite – full-stack food delivery

React + Vite (client) · Node/Express + Socket.IO (server) · MongoDB · Firebase phone OTP · Razorpay · Leaflet/OpenStreetMap.
Three roles: **customer**, **restaurant owner**, **delivery partner** (assigned by phone number in `server/.env`).

## Step 1 – Create the accounts (all have free/test tiers)
1. **MongoDB Atlas** → create a free cluster → Database Access: add a user → Network Access: allow `0.0.0.0/0` → Connect → copy the connection string into `MONGODB_URI`.
2. **Firebase** (console.firebase.google.com) → create project →
   - *Authentication → Sign-in method → Phone → Enable*. For free testing add *test phone numbers* there; sending real SMS to any number requires upgrading to the Blaze (pay-as-you-go) plan.
   - *Project settings → General → Your apps → Web (`</>`)* → copy `apiKey`, `authDomain`, `projectId`, `appId` into `client/.env`.
   - *Project settings → Service accounts → Generate new private key* → copy `project_id`, `client_email`, `private_key` into `server/.env`.
   - *Authentication → Settings → Authorized domains* → add your deployed client domain later.
3. **Razorpay** (dashboard.razorpay.com) → Test mode → *Settings → API Keys* → copy Key ID/Secret. For live money, finish KYC and use Live keys.
   *Settings → Webhooks* → URL `https://<your-server>/api/webhooks/razorpay`, events `payment.captured` and `order.paid`, set a secret → `RAZORPAY_WEBHOOK_SECRET` (webhooks need a public server; skip locally).

## Step 2 – Run locally (Node 18+)
```bash
cd server
cp .env.example .env        # fill in every value; set OWNER_PHONES and PARTNER_PHONES to your phone numbers (+91...)
npm install
npm run seed                # sample restaurants; first OWNER phone owns "Napoli Pizza Co."
npm run dev                 # API on :5000

cd ../client
cp .env.example .env        # fill in Firebase values
npm install
npm run dev                 # app on http://localhost:5173
```

## Step 3 – Try the whole flow
1. **Customer** (any other number): log in with OTP → Profile → add address (📍 GPS) → open a restaurant → pay with Razorpay test card/UPI.
2. **Owner** (number in `OWNER_PHONES`): Orders → Confirm → Start preparing → assign a partner. *My restaurant* edits details and menu.
3. **Partner** (number in `PARTNER_PHONES`): Account → set name → toggle **On duty** → accept/see assigned orders → mark Picked up → On the way → Delivered. The browser shares live GPS while a delivery is active (use a phone, keep the tab open).
4. Customer → Orders → Track: live rider, route and ETA. After delivery, rate the meal. Before a partner is assigned, the customer can cancel for an automatic Razorpay refund.

## Step 4 – Deploy
- **Server** → Render/Railway: root dir `server`, build `npm install`, start `npm start`. Add all `server/.env` variables; set `CLIENT_URL` to your client's URL; paste the private key with `\n` for line breaks.
- **Client** → Vercel/Netlify: root dir `client`, build `npm run build`, output `dist`, add `VITE_*` variables (`VITE_API_URL` = server URL).
- Add the client domain to Firebase *Authorized domains*, then create the Razorpay webhook with the deployed server URL.
- HTTPS is mandatory for GPS in browsers (Vercel/Render provide it).

## Good to know
- Maps use OpenStreetMap tiles, Nominatim and the public OSRM demo server; these are free but rate-limited. Self-host or use a paid routing provider at scale.
- Images are URLs (e.g. Unsplash); there's no file-upload storage.
- A browser can't track GPS reliably in the background; a native partner app would be the next step for large-scale use.
- Menu items can be added/deleted but not edited in place; a cart holds one restaurant at a time.
