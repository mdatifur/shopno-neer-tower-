# Shopno Neer Tower

A Next.js App Router and TypeScript project with a WebGL 2 tower built directly in Three.js. Run on Node 24 with npm. The default demo validates locally, discards personal data and disables indexing.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. See [setup](SETUP_GUIDE.md), [deployment](DEPLOYMENT_GUIDE.md), [asset inventory](ASSET_INVENTORY.md), [client checklist](CLIENT_CONTENT_CHECKLIST.md) and [test report](TEST_REPORT.md). Production preview uses `npm run build` followed by `npm start -- --hostname 127.0.0.1 --port 3100`.

See the [second-pass design review](DESIGN_REVIEW.md) and open [the visual comparison](qa/index.html) locally for paired captures.

The visitor can scroll through the tower or use Explore Residences, choose a floor and unit, open the plan, drag to orbit, enter numbered rooms, return to the tower and continue to the collection. The print command uses the source drawing for the chosen home. The full presentation is illustrative. No email, CRM, database or payment connection is active.
