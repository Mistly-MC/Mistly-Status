// Starts "Uptime CI" every 5 minutes from Cloudflare, because GitHub skips most
// of its own scheduled runs. The checks themselves still run on GitHub.
// Setup: see README.md in this folder.
const WORKFLOW = "https://api.github.com/repos/Mistly-MC/Mistly-Status/actions/workflows/uptime.yml/dispatches";

export default {
  async scheduled(controller, env) {
    if (!env.GITHUB_TOKEN) throw new Error("The GITHUB_TOKEN secret is missing");

    const response = await fetch(WORKFLOW, {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        "Content-Type": "application/json",
        "User-Agent": "mistly-status-trigger",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({ ref: "main" }),
    });

    // A thrown error marks the run as failed in Cloudflare's cron events
    if (!response.ok) throw new Error(`GitHub answered ${response.status}: ${await response.text()}`);
    console.log("Uptime CI started");
  },
};
