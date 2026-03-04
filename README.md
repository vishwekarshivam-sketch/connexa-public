# Connexa

Connexa is an IIT Bombay-only social discovery app built for the incoming fresher batch. Access is intentionally restricted to institute email identities (`25Bxxxx@iitb.ac.in`) so discovery stays campus-native, high-trust, and relevant to the people actually sharing the same academic and social environment.

## What Connexa Is

Connexa helps freshers meet the right people on campus through structured onboarding, intentional matching, and private conversation spaces.

- OTP-based institute login with Supabase Auth
- Guided onboarding across photos, profile details, campus context, and prompts
- Two matching systems:
  - **Pool A** for curated social discovery with drop-based matching
  - **Pool B** for faster study-partner and corridor-style matching
- Real-time chat, profile controls, and privacy settings

The product language and interface are built around astronomy metaphors like `orbit`, `pulse`, `signal`, and `corridor`, but the core job is practical: help students find meaningful, relevant campus connections faster.

## Why Connexa Exists

Starting at IIT Bombay is socially intense. Freshers are dropped into a new environment, meet hundreds of people at once, and often struggle to figure out who they actually resonate with beyond surface introductions. Existing social products are usually too broad, too noisy, or too low-context for that moment.

Connexa exists to make early campus discovery feel more intentional and safer:

- people are matched inside a trusted institute boundary
- profiles are richer than a username and one-line bio
- discovery is designed around compatibility, context, and timing instead of random reach
- chat begins after higher-signal matching rather than cold outreach into a crowd

The goal is not just meeting more people. It is helping freshers build the right friendships, study connections, and early social anchors inside the campus ecosystem.

## Supabase OTP Email (No Magic Link)

To send OTP codes instead of magic links:

1. Configure SMTP in Supabase Auth.
2. Set the **Magic Link template** body to use `{{ .Token }}` (not `{{ .ConfirmationURL }}`).
3. Keep login code verification using `verifyOtp(..., type: 'signup' | 'magiclink')`.

For local Supabase CLI setup, this repo is configured with:

- `supabase/config.toml` SMTP block (`[auth.email.smtp]`)
- `supabase/templates/magic_link.html` using `{{ .Token }}`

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

You can start editing the page by modifying `src/app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
