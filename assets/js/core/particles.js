/**
 * Obsidian Studio Atmospheric Micro-Motes
 * Subtle theme-aware dust motes with silky mouse drift.
 */

const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');

let particlesArray = [];
let animationId;

const mouse = {
    x: null,
    y: null,
    radius: 140
};

// Drop legacy purple/blue cache from older theme revisions
try {
    sessionStorage.removeItem('particlesData');
} catch (_) {}

window.addEventListener('mousemove', (event) => {
    mouse.x = event.x;
    mouse.y = event.y;
}, { passive: true });

window.addEventListener('click', (event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const scrollY = window.scrollY;
    const particleY = event.y + scrollY * 0.08;
    for (let i = 0; i < 4; i++) {
        particlesArray.push(new Particle(event.x, particleY, true));
    }
    if (particlesArray.length > 64) {
        particlesArray.splice(0, particlesArray.length - 64);
    }
});

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

window.addEventListener('resize', () => {
    resizeCanvas();
    init();
});

class Particle {
    constructor(x, y, fromClick = false) {
        this.x = x != null ? x : Math.random() * canvas.width;
        this.y = y != null ? y : Math.random() * canvas.height;
        this.baseSize = Math.random() * 1.0 + 0.55;
        this.size = this.baseSize;
        this.speedX = fromClick ? (Math.random() * 1.4 - 0.7) : (Math.random() * 0.26 - 0.13);
        this.speedY = fromClick ? (Math.random() * 1.4 - 0.7) : (Math.random() * 0.26 - 0.13);
        this.tone = Math.random() < 0.25 ? 'emerald' : 'ivory';
        this.opacity = Math.random() * 0.22 + 0.06;
        this.fadeSpeed = Math.random() * 0.0014 + 0.0006;
        this.fadingIn = Math.random() < 0.5;
        this.density = (Math.random() * 18) + 2;
    }

    update(scrollY) {
        this.x += this.speedX;
        this.y += this.speedY;

        if (this.x < 0) this.x = canvas.width;
        if (this.x > canvas.width) this.x = 0;
        if (this.y < 0) this.y = canvas.height;
        if (this.y > canvas.height) this.y = 0;

        if (this.fadingIn) {
            this.opacity += this.fadeSpeed;
            if (this.opacity >= 0.30) this.fadingIn = false;
        } else {
            this.opacity -= this.fadeSpeed;
            if (this.opacity <= 0.06) this.fadingIn = true;
        }

        if (mouse.x != null && window.innerWidth >= 768) {
            let apparentY = (this.y - scrollY * 0.08) % canvas.height;
            if (apparentY < 0) apparentY += canvas.height;

            const dx = mouse.x - this.x;
            const dy = mouse.y - apparentY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance > 0 && distance < mouse.radius) {
                const force = (mouse.radius - distance) / mouse.radius;
                this.x -= (dx / distance) * force * (this.density * 0.45);
                this.y -= (dy / distance) * force * (this.density * 0.45);
                if (this.size < this.baseSize * 1.6) {
                    this.size += 0.12;
                }
            } else if (this.size > this.baseSize) {
                this.size -= 0.06;
            }
        }
    }

    draw(scrollY, isLight) {
        let rgb;
        let alpha = this.opacity;
        if (isLight) {
            rgb = this.tone === 'emerald' ? '71, 85, 105' : '15, 23, 42';
            alpha *= 0.55;
        } else {
            rgb = this.tone === 'emerald' ? '0, 255, 102' : '245, 245, 245';
        }

        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();

        let drawY = (this.y - scrollY * 0.08) % canvas.height;
        if (drawY < 0) drawY += canvas.height;

        ctx.arc(this.x, drawY, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function init() {
    particlesArray = [];
    const isMobile = window.innerWidth < 768;
    const divisor = isMobile ? 28000 : 38000;
    const rawCount = Math.floor((canvas.width * canvas.height) / divisor);
    const numberOfParticles = Math.max(isMobile ? 12 : 24, Math.min(isMobile ? 20 : 42, rawCount));

    for (let i = 0; i < numberOfParticles; i++) {
        particlesArray.push(new Particle());
    }
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scrollY = window.scrollY;
    const isLight = document.body.classList.contains('light-mode');

    for (let i = 0; i < particlesArray.length; i++) {
        particlesArray[i].update(scrollY);
        particlesArray[i].draw(scrollY, isLight);
    }

    animationId = requestAnimationFrame(animate);
}

resizeCanvas();
init();
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    animate();
} else {
    const scrollY = window.scrollY;
    const isLight = document.body.classList.contains('light-mode');
    for (let i = 0; i < particlesArray.length; i++) {
        particlesArray[i].draw(scrollY, isLight);
    }
}
