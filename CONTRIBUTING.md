# Contributing

We use a **pull-request-based workflow**. `main` is the protected, deployable branch — all changes land via PR and must pass CI.

## Workflow

1. Create a branch off `main`:
   ```bash
   git checkout main && git pull
   git checkout -b feat/short-description
   ```
2. Make your changes. Keep PRs focused and reasonably small.
3. Run the checks locally before pushing:
   ```bash
   npm run lint
   npm run typecheck
   npm run build
   ```
4. Push and open a PR against `main`. Fill in the PR template.
5. CI (`.github/workflows/ci.yml`) runs **lint → typecheck → build** on every PR. All checks must be green before merge.
6. Squash-merge into `main`. Vercel deploys `main` automatically.

## Branch naming

- `feat/…` — new functionality
- `fix/…` — bug fixes
- `chore/…` / `refactor/…` / `docs/…` — everything else

## Recommended: protect `main`

In **GitHub → Settings → Branches**, add a rule for `main`:
- Require a pull request before merging
- Require status checks to pass (`Lint · Typecheck · Build`)

## Secrets

Never commit secrets. Local config goes in `.env.local` (git-ignored); deployment config goes in Vercel environment variables. See `.env.example` for the full list.
