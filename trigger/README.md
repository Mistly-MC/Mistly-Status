# Trigger

GitHub skips most scheduled runs, so a small [Cloudflare Worker](https://developers.cloudflare.com/workers/) starts `Uptime CI` every 5 minutes. It does not depend on the Mistly servers, and it fits in the free plan. GitHub's own schedule stays as a backup.

## 1. Create the GitHub token

[New fine-grained token](https://github.com/settings/personal-access-tokens/new):

- Resource owner: `Mistly-MC`
- Repository access: only `Mistly-Status`
- Repository permissions: **Actions: Read and write**, nothing else
- Expiration: note the date, the checks fall back to GitHub's schedule once it has passed

## 2. Create the Worker

In the [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages), **Workers & Pages**:

1. Create a Worker named `mistly-status-trigger`, and replace its code with [`worker.js`](worker.js).
2. **Settings > Variables and Secrets > Add**: type **Secret**, name `GITHUB_TOKEN`, value: the token. Deploy.
3. **Settings > Triggers > Cron Triggers**: add `*/5 * * * *`.
4. **Settings > Domains & Routes**: disable `workers.dev`, the Worker needs no public address.

Or, from this folder: `npx wrangler deploy`, then `npx wrangler secret put GITHUB_TOKEN`.

The token only goes in Cloudflare: never commit it.

## 3. Check it

New [`Uptime CI` runs](https://github.com/Mistly-MC/Mistly-Status/actions/workflows/uptime.yml) started by `workflow_dispatch` appear every 5 minutes. A new cron trigger can take several minutes to start. Failed runs show in the Worker's logs, with GitHub's answer: `401` means the token is wrong or expired, `403` or `404` that it lacks the permission.
