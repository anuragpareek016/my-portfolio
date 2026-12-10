/* ==========================================================================
   "GRILL MY AI TWIN" BOT
   Floating cyberpunk chat widget programmed with Anurag's engineering profile
   ========================================================================== */

function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function initAITwin() {
    if (document.getElementById('ai-twin-sidecar')) return;

    const sidecar = document.createElement('div');
    sidecar.id = 'ai-twin-sidecar';
    sidecar.className = 'ai-twin-sidecar';
    sidecar.innerHTML = `
        <div class="ai-twin-window" id="ai-twin-win">
            <div class="ai-win-header">
                <span><i class="fa-solid fa-robot"></i> Anurag's AI Twin [Online]</span>
                <i class="fa-solid fa-xmark" style="cursor:pointer;" id="ai-close-btn"></i>
            </div>
            <div class="ai-win-body" id="ai-twin-body">
                <div class="ai-msg bot">Hi! I'm Anurag's AI Twin. Ask me about OpenFrontier Labs, FastAPI/RAG pipelines, Fintura (400x PDF parsing), Power BI/SQL analytics, or booking an audit.</div>
            </div>
            <div class="ai-win-input">
                <input type="text" id="ai-input" class="ai-input-field" placeholder="Ask about OpenFrontier Labs, Fintura, SQL..." autocomplete="off">
                <button id="ai-send-btn" style="background:none;border:none;color:#00d2ff;cursor:pointer;" aria-label="Send message"><i class="fa-solid fa-paper-plane"></i></button>
            </div>
        </div>
        <div class="ai-twin-fab" id="ai-twin-fab" title="Ask Anurag's AI Twin">
            💬
        </div>
    `;
    document.body.appendChild(sidecar);

    const fab = document.getElementById('ai-twin-fab');
    const win = document.getElementById('ai-twin-win');
    const close = document.getElementById('ai-close-btn');
    const input = document.getElementById('ai-input');
    const send = document.getElementById('ai-send-btn');
    const body = document.getElementById('ai-twin-body');

    function toggleChat() {
        win.classList.toggle('open');
        if (win.classList.contains('open')) {
            setTimeout(() => input.focus(), 100);
            if (window.CyberSound) window.CyberSound.playBlip();
        }
    }

    fab.onclick = toggleChat;
    close.onclick = toggleChat;

    function addMsg(txt, type = 'bot') {
        const d = document.createElement('div');
        d.className = `ai-msg ${type}`;
        d.innerHTML = txt;
        body.appendChild(d);
        body.scrollTop = body.scrollHeight;
        if (window.CyberSound && type === 'bot') window.CyberSound.playHover();
    }

    const kb = [
        { q: ["openfrontier", "studio", "agency", "company", "services", "audit"], a: "Anurag builds systems at <b>OpenFrontier Labs</b> (<a href='https://openfrontierlabs.tech' style='color:#00ff66;'>openfrontierlabs.tech</a>), shipping FastAPI AI automations, financial PDF parsers, Power BI/SQL analytics, and offline Edge CV systems." },
        { q: ["fintura", "pdf", "rls", "fastapi"], a: "With <b>Fintura</b>, Anurag engineered vectorized Pandas PDF extraction across 5+ bank statement formats achieving 400x throughput and 45ms API latency secured by PostgreSQL Row-Level Security." },
        { q: ["rag", "gita", "ai", "llm", "bot", "telegram"], a: "He deployed <b>Gita AI API</b> on Docker + GCP Cloud Run (<300ms Cosine/KNN vector retrieval, 99.9% uptime) alongside async aiogram Telegram &amp; WhatsApp AI agents." },
        { q: ["sql", "database", "postgres", "power bi", "tableau", "vinayak", "analytics"], a: "At Vinayak Logistics (Jun–Aug 2025), Anurag modeled 50,000+ shipment records using Python &amp; SQL route optimization (+25% fleet accuracy, -15% projected fuel cost) plus Power BI DAX &amp; Tableau LOD suites." },
        { q: ["vision", "yolo", "flutter", "edge"], a: "He built <b>Logistics Vision AI</b> using Flutter DDD and quantized YOLOv8/ONNX inference for offline warehouse carton counting (-40% manual errors)." },
        { q: ["education", "college", "gla", "degree", "cert"], a: "B.Tech CSE at GLA University (2022–2026). Holds Harvard CS50 Python, Postman API Student Expert, and TCS Virtual Internship credentials." },
        { q: ["hire", "contact", "email", "whatsapp", "price", "rate"], a: "Reach Anurag at <b>anuragpareek@openfrontierlabs.tech</b>, book a technical audit at <a href='https://openfrontierlabs.tech/#contact' style='color:#00ff66;'>openfrontierlabs.tech</a>, or message via the Contact tab!" }
    ];

    function handleSend() {
        const val = input.value.trim();
        if (!val) return;
        input.value = '';

        addMsg(escapeHTML(val), 'user');

        setTimeout(() => {
            const lower = val.toLowerCase();
            let matched = "Anurag builds production AI automations, FastAPI/RAG pipelines, PostgreSQL/Power BI systems, and Edge CV apps via OpenFrontier Labs. Ask about Fintura, RAG, SQL, or type 'contact'!";

            for (const item of kb) {
                if (item.q.some(k => lower.includes(k))) {
                    matched = item.a;
                    break;
                }
            }
            addMsg(matched, 'bot');
        }, 350);
    }

    send.onclick = handleSend;
    input.onkeydown = (e) => { if (e.key === 'Enter') handleSend(); };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAITwin); else initAITwin();
