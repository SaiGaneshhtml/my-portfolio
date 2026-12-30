/**
 * sync-projects.js
 *
 * Fetches all public repos for SaiGaneshhtml, reads the README of each,
 * and builds projects.json from repos whose README contains:
 *   <!-- portfolio-status: done -->
 *
 * Repos with "started" or "in-progress" are ignored.
 *
 * Optional README comments fill in the rest of the portfolio card:
 *   <!-- portfolio-problem: One sentence on the problem -->
 *   <!-- portfolio-why: One sentence on why it was worth fixing -->
 *   <!-- portfolio-solution: One or two sentences on how it was solved -->
 *   <!-- portfolio-thumbnail: docs/screenshot.png -->
 *
 * Each project entry includes:
 *   - name, description, homepage (live URL), html_url (GitHub link)
 *   - topics (used as skill tags on the portfolio card)
 *   - language (primary language)
 *   - status indicator read from README
 */

const https = require('https');

const GITHUB_USER = 'SaiGaneshhtml';
const OUTPUT_FILE = 'projects.json';
const STATUS_REGEX = /<!--\s*portfolio-status:\s*(started|in-progress|done)\s*-->/i;

function readmeField(readme, field) {
  const match = readme.match(new RegExp(`<!--\\s*portfolio-${field}:\\s*([\\s\\S]*?)\\s*-->`, 'i'));
  return match ? match[1].replace(/\s+/g, ' ') : '';
}

function thumbnailUrl(repo, readme) {
  const path = readmeField(readme, 'thumbnail');
  if (!path || /^https:\/\//i.test(path)) return path;
  return `https://raw.githubusercontent.com/${GITHUB_USER}/${repo.name}/${repo.default_branch}/${path.replace(/^\.?\//, '')}`;
}

function fetch(url) {
  return new Promise((resolve, reject) => {
    const headers = {
      'User-Agent': 'portfolio-sync',
      'Accept': 'application/vnd.github.v3+json',
    };
    const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    https.get(url, { headers }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 400) {
          reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 200)}`));
        } else {
          resolve(JSON.parse(data));
        }
      });
    }).on('error', reject);
  });
}

function fetchRaw(url) {
  return new Promise((resolve, reject) => {
    const headers = {
      'User-Agent': 'portfolio-sync',
      'Accept': 'application/vnd.github.v3.raw',
    };
    const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    https.get(url, { headers }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 400) {
          resolve(null); // No README or error — skip
        } else {
          resolve(data);
        }
      });
    }).on('error', () => resolve(null));
  });
}

async function main() {
  console.log(`Fetching repos for ${GITHUB_USER}...`);

  // Fetch all public repos (paginate if needed)
  let allRepos = [];
  let page = 1;
  while (true) {
    const repos = await fetch(
      `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&page=${page}&sort=updated`
    );
    if (!repos.length) break;
    allRepos = allRepos.concat(repos);
    if (repos.length < 100) break;
    page++;
  }

  console.log(`Found ${allRepos.length} repos. Checking README status...`);

  const doneProjects = [];

  for (const repo of allRepos) {
    // Skip forks and the portfolio repo itself
    if (repo.fork) continue;
    if (repo.name === 'my-portfolio') continue;
    if (repo.name === GITHUB_USER) continue; // profile README repo

    // Fetch README content
    const readmeUrl = `https://api.github.com/repos/${GITHUB_USER}/${repo.name}/readme`;
    const readme = await fetchRaw(readmeUrl);

    if (!readme) {
      console.log(`  ${repo.name}: no README — skipped`);
      continue;
    }

    const match = readme.match(STATUS_REGEX);
    if (!match) {
      console.log(`  ${repo.name}: no status indicator — skipped`);
      continue;
    }

    const status = match[1].toLowerCase();
    console.log(`  ${repo.name}: status = ${status}`);

    if (status !== 'done') {
      console.log(`    → not done, skipping`);
      continue;
    }

    // Extract display name from README heading or repo name
    const headingMatch = readme.match(/^#\s+(.+)$/m);
    const displayName = headingMatch
      ? headingMatch[1].replace(/\s*[—–-]\s*.+$/, '').trim()  // "5G Decoded — subtitle" → "5G Decoded"
      : repo.name
          .replace(/-/g, ' ')
          .replace(/\b\w/g, c => c.toUpperCase());

    // Extract project info
    doneProjects.push({
      name: repo.name,
      display_name: displayName,
      description: repo.description || '',
      problem: readmeField(readme, 'problem'),
      why: readmeField(readme, 'why'),
      solution: readmeField(readme, 'solution'),
      thumbnail: thumbnailUrl(repo, readme),
      homepage: repo.homepage || '',
      github_url: repo.html_url,
      language: repo.language || '',
      topics: repo.topics || [],
      stars: repo.stargazers_count,
      updated_at: repo.updated_at,
    });
  }

  console.log(`\n${doneProjects.length} project(s) marked as "done".`);

  // Sort by most recently updated
  doneProjects.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

  // Write output
  const fs = require('fs');
  if (fs.existsSync(OUTPUT_FILE) && JSON.stringify(JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8')).projects) === JSON.stringify(doneProjects)) return console.log('No project changes.');
  const output = {
    last_synced: new Date().toISOString(),
    projects: doneProjects,
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
  console.log(`Written to ${OUTPUT_FILE}`);
}

main().catch(err => {
  console.error('Sync failed:', err);
  process.exit(1);
});
