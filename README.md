# Godown 255 stock register

Inventory app for Godown no. 255, Kasai Mohallah (Delux Enterprise).

- **Stock**: what is in the godown now, in cases × pcs per case, with total weight
- **In / Out**: record every entry and exit
- **Sheet**: opening, in, out and closing stock for any day or month, with Excel download and print
- **Items**: each product with pieces per case and weight per piece

Stock is never typed over. It is always worked out from the entries, and a wrong
entry is cancelled (crossed out), not erased.

## Work on it

```
npm install
npm run dev      # open the app
npm test         # stock calculations
npm run lint
npm run build    # output in dist/, served by Cloudflare
```

Same flow as the company website: a branch, a pull request, merge to `master`,
then Cloudflare builds and publishes it.

`VITE_DEMO=1 npm run dev` opens a practice copy with sample stock.

## Cloudflare (once)

In the Cloudflare dashboard: Workers & Pages > Create > import this repository.

- Project name: `godown-255` (same as `name` in `wrangler.jsonc`)
- Production branch: `master`
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

## Shared storage (once)

Until this is done, entries are saved only on the device they were typed on, and
they are not copied to the cloud later. Connect before starting real records.

1. At https://console.firebase.google.com create a project (free Spark plan).
2. **Authentication** > Sign-in method: turn on **Email/Password**. Under
   **Users**, add one login for each person and copy each **User UID**.
3. **Firestore Database**: create it in `asia-south1` (Mumbai), production mode.
   Under **Rules**, paste `firestore.rules` from this repository and publish.
4. In Firestore, start a collection called `members`. For each person add a
   document whose ID is their User UID, with a field `name`.
   Only people in this list can open the stock.
5. **Project settings** > Your apps > Web: register an app and paste its
   `firebaseConfig` values into `src/data/firebaseConfig.js`. They are not secret.

To remove someone, delete their document from `members`.
