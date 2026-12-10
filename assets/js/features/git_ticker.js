/* ==========================================================================
   LIVE GIT COMMIT TICKER HUD
   Live scrolling tape under navbar showing Anurag's daily code activity
   ========================================================================== */

async function initGitTicker() {
    const navbar = document.querySelector('.navbar');
    if (!navbar || document.getElementById('git-ticker-hud')) return;

    const ticker = document.createElement('div');
    ticker.id = 'git-ticker-hud';
    ticker.className = 'git-ticker-hud';

    // Default fallback commits in case GitHub API rate limits
    let items = [
        `<span class="git-badge">fintura</span> pipeline: "400x vectorized financial PDF extraction + Postgres RLS"`,
        `<span class="git-badge">gita-ai-api</span> deploy: "Semantic vector search RAG API (<300ms on Cloud Run)"`,
        `<span class="git-badge">Logistics-Vision-AI</span> edge: "Offline YOLOv8 carton inspection (-40% audit errors)"`,
        `<span class="git-badge">openfrontierlabs</span> release: "Launch dedicated AI & data systems studio"`
    ];

    try {
        const res = await fetch('https://api.github.com/users/anuragpareek016/events/public?per_page=5');
        if (res.ok) {
            const data = await res.json();
            const pushEvents = data.filter(e => e.type === 'PushEvent');
            if (pushEvents.length > 0) {
                items = pushEvents.map(ev => {
                    const repoName = ev.repo?.name ? ev.repo.name.split('/')[1] : "repo";
                    const msg = ev.payload?.commits?.[0]?.message || "update repository";
                    return `<span class="git-badge">${escapeHTML(repoName)}</span> commit: "${escapeHTML(msg.slice(0, 50))}"`;
                });
            }
        }
    } catch (e) {}

    const fullHTML = items.map(t => `<span class="git-ticker-item">${t}</span>`).join('');

    ticker.innerHTML = `
        <div class="git-ticker-content">
            ${fullHTML}
            ${fullHTML}
        </div>
    `;

    navbar.parentNode.insertBefore(ticker, navbar.nextSibling);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initGitTicker); else initGitTicker();
