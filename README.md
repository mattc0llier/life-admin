# Life Admin

Life Admin is an open-source prototype for reviewing and completing personal documents in Codex. This repository contains a browser prototype, a one-page Next.js website and earlier layout studies. The native Codex integration is still in design.

## Try the document flow

From the repository root with Node.js 24 and the pinned pnpm version installed, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm --filter desk dev
```

Open the local URL printed by Vite. Choose **Try a sample document** to check Alex’s monthly pay against a fictional letter, review a notice clause and place a signature. **Finish** creates a separate PDF. Go to **Home** to find it under **Signed**.

The prototype also accepts PDFs, JPGs, PNGs and direct HTTPS links when the source permits browser access. Use test documents and fictional signatures. All editing runs in your browser. Source suggestions and explanations are specific to the built-in example. Device history is opt-in and visible to anyone using the same browser profile. The prototype places visible signatures and does not issue certificates or submit forms.

See [the design notes](design.md) and [four screens for phones](apps/desk/public/Life-Admin-Journey-iPhone.pdf). Run `pnpm --filter desk check-types` and `pnpm --filter desk build` to verify the workspace. Serve `apps/desk/dist` over HTTP to try the built version.

## Earlier rental application study

See [the original guidelines](docs/journey/first-study.md). Open [the interactive journey](docs/journey/index.html) in a browser after cloning the repo, or see the [journey map](docs/journey/map.png). Follow Alex from choosing records to checking income, reading a clause and revisiting a saved copy. This standalone study uses fictional records and holds edits in memory until reset or reload.

## Compare the home purchase layouts

Open [the standalone HTML file](apps/web/public/flow/index.html) in a browser after cloning the repo. No setup or network access is needed for this file. Choose an answer about the £10,000 transfer and switch views to see it carried through to the draft. Reset the demo to compare a different answer. Everything stays in memory.

| View         | Starting point                                          |
| ------------ | ------------------------------------------------------- |
| The desk     | Compare a bank statement and the question side by side. |
| Checklist    | Work through the deposit in order.                      |
| Reading room | Inspect highlighted language from the conveyancer.      |
| Casebook     | Resume the case from its history.                       |

The example uses made-up data and sample timings. There is no upload, storage, external API call or real submission.

## Run the site

Use Node.js 24 and the pnpm version pinned in package.json. From the repository root run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The sample review lives at [/flow/index.html](http://localhost:3000/flow/index.html). No environment variables are needed.

```sh
pnpm lint
pnpm check-types
pnpm build
pnpm --filter web start
```

## Workspaces and deployment

- `apps/desk` contains the standalone React prototype, with PDF.js for viewing and pdf-lib for writing copies.
- `apps/web` contains the Next.js App Router site, local fonts and the standalone prototype under `public/flow`.
- `packages/ui` contains the shared React components. The other packages share ESLint and TypeScript configuration.
- On Vercel select the Next.js preset and Node.js 24, set the root directory to `apps/web`, and include files outside the root directory to resolve workspace dependencies. Use the default framework build settings.

## Credits and licence

Based on the [official Vercel Turborepo basic starter](https://github.com/vercel/turborepo/tree/5398129dc4d246e3bcadab0a606509a68a35e168/examples/basic). The code is [MIT licensed](LICENSE). Inter, Instrument Serif and Source Serif 4 are distributed under the SIL Open Font License. The [font notices](apps/web/public/fonts) also apply to the Latin subsets embedded in the prototype.
