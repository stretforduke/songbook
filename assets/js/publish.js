// Starts a GitHub action from a leader screen and reports how it gets on.
import { githubToken } from './live-db.js';

const REPO = 'https://api.github.com/repos/stretforduke/songbook/actions';
const EVERY = 10000, GIVE_UP = 20 * 60 * 1000;
const wait = ms => new Promise(done => setTimeout(done, ms));

async function github(token, path, body) {
  const res = await fetch(REPO + path, {
    method: body ? 'POST' : 'GET', cache: 'no-store', body: body && JSON.stringify(body),
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
  });
  if (res.status === 401) throw new Error('GitHub did not accept the token. It may have expired.');
  if (res.status === 403 || res.status === 404) throw new Error('The token is not allowed to run actions on the songbook.');
  if (!res.ok) throw new Error(`GitHub answered with error ${res.status}.`);
  return res.status === 204 ? null : res.json().catch(() => null);
}

// say(text, url of the run if there is one, finished)
export default async function publish(workflow, inputs, say) {
  let url = null;
  try {
    say('Starting…');
    const token = await githubToken().catch(() => { throw new Error('Cannot read the token: check the database rules.'); });
    if (!token) throw new Error('No GitHub token has been set up yet.');
    const runs = async () => (await github(token, `/workflows/${workflow}/runs?event=workflow_dispatch&per_page=5`)).workflow_runs;
    // run numbers only go up, so ours is the first one newer than any there now (no reliance on this device's clock)
    const before = Math.max(0, ...(await runs()).map(r => r.id));
    await github(token, `/workflows/${workflow}/dispatches`, { ref: 'main', inputs });
    say('Started. Building takes a few minutes; it carries on if you leave this page.');
    for (const end = Date.now() + GIVE_UP; Date.now() < end;) {
      await wait(EVERY);
      let run;
      try { run = (await runs()).filter(r => r.id > before).pop(); }
      catch (e) { continue; }             // a dropped connection: ask again
      if (!run) continue;
      url = run.html_url;
      if (run.status !== 'completed') { say('Building…', url); continue; }
      if (run.conclusion === 'success') return say('Done. The Downloads page updates within 10 minutes.', url, true);
      if (run.conclusion === 'cancelled') return say('Cancelled, usually because a newer publish replaced it.', url, true);
      return say('Publishing failed.', url, true);
    }
    say('Still not finished. Check it on GitHub.', url, true);
  } catch (e) {
    say(e instanceof TypeError ? 'Cannot reach GitHub. Check your connection.' : e.message, url, true);
  }
}
