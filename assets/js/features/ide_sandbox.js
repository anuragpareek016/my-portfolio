/* ==========================================================================
   LIVE VS CODE HERO SANDBOX
   Visitors can edit Anurag's profile object and execute to update hero UI
   ========================================================================== */

function initIDESandbox() {
    const heroContent = document.querySelector('.hero-content');
    const ctaBtns = document.querySelector('.hero-content .cta-buttons');
    if (!heroContent || document.getElementById('ide-hero-sandbox')) return;

    const ideCard = document.createElement('div');
    ideCard.id = 'ide-hero-sandbox';
    ideCard.className = 'ide-hero-card fade-in-up delay-300';
    ideCard.style.margin = "20px 0 25px 0";
    ideCard.style.maxWidth = "540px";
    ideCard.innerHTML = `
        <div class="ide-topbar">
            <div class="ide-tabs">
                <span class="ide-tab"><i class="fa-brands fa-js" style="color: #f1c40f;"></i> profile.js</span>
            </div>
            <button id="ide-run-btn" class="ide-run-btn" title="Execute script to update homepage DOM">
                <i class="fa-solid fa-play"></i> Run Code
            </button>
        </div>
        <div class="ide-code-area">
            <div style="color: #6c5ce7; margin-bottom: 6px;">// Edit properties below &amp; click Run Code!</div>
            <textarea id="ide-code-editor" class="ide-textarea" spellcheck="false">const Anurag = {
    role: "AI &amp; Data Systems Engineer",
    studio: "OpenFrontier Labs",
    stack: "FastAPI · Postgres RLS · Power BI"
};</textarea>
            <div id="ide-status-msg" style="font-size: 0.78rem; color: #8c7ae6; margin-top: 6px; min-height: 16px;">▶ Console ready. Edit &amp; click Run Code to update hero UI.</div>
        </div>
    `;

    if (ctaBtns) {
        heroContent.insertBefore(ideCard, ctaBtns);
    } else {
        heroContent.appendChild(ideCard);
    }

    const runBtn = document.getElementById('ide-run-btn');
    const editor = document.getElementById('ide-code-editor');
    const statusMsg = document.getElementById('ide-status-msg');
    const subtitle = document.querySelector('.hero-content .subtitle');

    runBtn.onclick = () => {
        const code = editor.value;
        try {
            const roleMatch = code.match(/role:\s*["']([^"']+)["']/);
            const stackMatch = code.match(/stack:\s*["']([^"']+)["']/);

            const newRole = roleMatch ? roleMatch[1] : "AI & Data Systems Engineer";
            const newStack = stackMatch ? stackMatch[1] : "FastAPI · Postgres RLS";

            if (subtitle) {
                const highlightSpan = document.createElement('span');
                highlightSpan.className = 'highlight';
                highlightSpan.style.color = '#00ff66';
                highlightSpan.textContent = newRole;

                subtitle.innerHTML = '';
                subtitle.appendChild(highlightSpan);
                subtitle.appendChild(document.createTextNode(` (${newStack})`));
            }

            statusMsg.innerHTML = `<span style="color:#2ed573;">✓ Executed safely! Hero role updated.</span>`;
            if (window.CyberSound) window.CyberSound.playSuccess();
        } catch (e) {
            statusMsg.innerHTML = `<span style="color:#e74c3c;">SyntaxError: check string quotes</span>`;
        }
    };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initIDESandbox); else initIDESandbox();
