export async function syncGitHub() {
  try {
    const res = await fetch('https://api.github.com/users/BeiWuCN/repos?per_page=30');
    if (!res.ok) return;
    const repos = await res.json();
    repos.forEach((repo) => {
      const metaEl = document.querySelector(`[data-repo-meta="${repo.name}"]`);
      if (metaEl) {
        const date = repo.updated_at?.slice(0,10) ?? '2026';
        metaEl.textContent = `${repo.language || 'C#'} · ★${repo.stargazers_count} · ${date}`;
      }
      const starEl = document.querySelector(`[data-repo-stars="${repo.name}"]`);
      if (starEl) {
        starEl.textContent = `★ ${repo.stargazers_count} · ${(repo.language || 'JAVA').toUpperCase()}`;
      }
    });
  } catch { /* silent */ }
}
