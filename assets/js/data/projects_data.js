const projectsData = [
    {
        kind: "Studio Product",
        title: "Fintura — Financial PDF & RLS Platform",
        desc: "Vectorized Python/FastAPI bank statement extraction into QBO, CSV & JSON achieving 400x speedup vs. Pandas .iterrows() (~45ms local API, Aug 2025 benchmark), Debits == Credits reconciliation, and PostgreSQL FORCE RLS.",
        stack: ["Python", "FastAPI", "Pandas", "Postgres RLS", "Pytest"],
        repo: "https://github.com/anuragpareek016/fintura",
        proofNote: "Verified benchmark in repo"
    },
    {
        kind: "Studio Product",
        title: "Logistics Vision AI — Offline Edge CV",
        desc: "Local-first Flutter DDD + quantized YOLOv8/ONNX carton counter calibrated at IoU 0.70 / Conf 0.27, measuring -40% counting variance vs. manual lab tallies (Jan 2026 prototype) without loading-bay Wi-Fi dependency.",
        stack: ["Flutter DDD", "YOLOv8", "ONNX Runtime", "FastAPI"],
        repo: "https://github.com/anuragpareek016/Logistics-Vision-AI",
        proofNote: "Offline mobile prototype"
    },
    {
        kind: "Personal R&D Prototype",
        title: "Gita AI API — Semantic RAG Engine",
        desc: "Containerized FastAPI + NumPy vector search microservice on Google Cloud Run replacing keyword matching with Cosine/KNN ranking (<30ms local index lookup; 500–1200ms E2E with external embed API, Mar 2025 suite).",
        stack: ["Python", "FastAPI", "Cosine / KNN", "Docker", "Cloud Run"],
        repo: "https://github.com/anuragpareek016/gita-ai-api",
        proofNote: "Containerized RAG API"
    },
    {
        kind: "Internship Work",
        title: "Vinayak Logistics — 50K+ Forecasting & BI",
        desc: "Chronological Statsmodels ARIMA demand forecasting and indexed SQL route star schemas over 50,000+ historical freight rows (+25% allocation match on backtest, -15% projected fuel cost, Aug 2025 internship).",
        stack: ["PostgreSQL CTEs", "ARIMA", "Power BI DAX", "Python"],
        proofHref: "#experience",
        proofNote: "Internship case study (NDA data)"
    },
    {
        kind: "Studio Product",
        title: "FlipBook Reader — Native 3D PDF Engine",
        desc: "Desktop PDF reader with GPU-accelerated spring-damped page-curl shaders, dynamic fold lighting, and clean page caching built at OpenFrontier Labs.",
        stack: ["macOS", "Windows", "GPU Curl", "PDF Engine"],
        repo: "https://github.com/anuragpareek016/flipbook-reader",
        proofNote: "Desktop build"
    },
    {
        kind: "Personal Build",
        title: "Mac-SOC — Endpoint Telemetry Utility",
        desc: "Electron + Node.js desktop security utility inspecting macOS TCC permissions, Gatekeeper Quarantine events, LaunchAgents, and pf stealth firewall controls.",
        stack: ["Electron", "Node.js", "C / EndpointSec", "pf Firewall"],
        repo: "https://github.com/anuragpareek016/Mac-SOC",
        proofNote: "Open-source repo"
    },
    {
        kind: "Personal Build",
        title: "Telegram AI Bot — Async Task Assistant",
        desc: "Asynchronous Telegram workflow bot built with aiogram v3, Google Gemini API, and SQLite3 persistent state tracking.",
        stack: ["Python", "aiogram", "Gemini", "SQLite3"],
        repo: "https://github.com/anuragpareek016/telegram-ai-bot",
        proofNote: "Open-source repo"
    }
];
