/**
 * Particle Canvas Steward
 * Kept quiet so the editorial diffused gradient + film-grain canvas
 * renders cleanly without competing bokeh dots.
 */
(() => {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function clearCanvas() {
        canvas.width = window.innerWidth || 1;
        canvas.height = window.innerHeight || 1;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    try {
        sessionStorage.removeItem('particlesData');
    } catch (_) {
        // Ignore restricted storage contexts
    }

    window.addEventListener('resize', clearCanvas, { passive: true });
    clearCanvas();
})();
