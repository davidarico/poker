This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel (with game state persistence)

1. Deploy the app to [Vercel](https://vercel.com/new) as usual.
2. In the Vercel project, open **Storage** and create a **Blob** store (or attach an existing one). This sets `BLOB_READ_WRITE_TOKEN` for the project.
3. Redeploy so the app runs with the token. Game state is then stored in Vercel Blob and shared across all users; clients poll every few seconds so everyone stays in sync.

Without a Blob store, the app still runs but state is in-memory only (not shared across serverless invocations), so use Blob when hosting on Vercel for multi-user games.

Check out [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
