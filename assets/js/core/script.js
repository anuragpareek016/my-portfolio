function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(registration => {
            console.log('ServiceWorker registration successful with scope: ', registration.scope);
            
            // Auto-reload when a new ServiceWorker is installed and waiting
            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                if (newWorker) {
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            console.log('New ServiceWorker version found. Activating...');
                            if (registration.waiting) {
                                registration.waiting.postMessage({ action: 'skipWaiting' });
                            }
                        }
                    });
                }
            });
        }, err => {
            console.log('ServiceWorker registration failed: ', err);
        });

        // Refresh only when an existing ServiceWorker is replaced by a newer version
        const hadController = !!navigator.serviceWorker.controller;
        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (hadController && !refreshing) {
                refreshing = true;
                console.log('ServiceWorker controller changed. Reloading page...');
                window.location.reload();
            }
        });
    });
}


document.addEventListener('DOMContentLoaded', () => {
    // Typing Animation
    const text = "Anurag Pareek";
    const typingElement = document.getElementById('typing-text');
    let index = 0;

    function typeWriter() {
        if (index < text.length) {
            typingElement.innerHTML = text.substring(0, index + 1) + '<span class="typing-cursor"></span>';
            index++;
            setTimeout(typeWriter, 100); // Speed: 100ms
        } else {
            // Keep cursor blinking after typing finishes
            typingElement.innerHTML = text + '<span class="typing-cursor"></span>';
        }
    }

    // Start typing after a small delay
    if (typingElement) {
        setTimeout(typeWriter, 500);
    }

    // Navigation and other scripts
    // Scroll Reveal Animation
    const observerOptions = {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target); // Only animate once
            }
        });
    }, observerOptions);

    document.querySelectorAll('.scroll-reveal').forEach(el => {
        observer.observe(el);
    });

    // Mobile Menu Toggle logic moved to end of DOMContentLoaded to ensure elements exist

    // Smooth Scroll for Anchor Links
    document.querySelectorAll('a[href^="#"]:not([download]):not([href="#"])').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });



    // Navbar Scroll Effect
    const navbar = document.querySelector('.navbar');
    let lastScrollY = window.scrollY;

    if (navbar) {
        console.log('Navbar found, initializing scroll effect');
        window.addEventListener('scroll', () => {
            const currentScrollY = window.scrollY;
            // console.log('Scroll Y:', currentScrollY); // Commented out to reduce noise

            if (currentScrollY > lastScrollY && currentScrollY > 0) {
                // Scrolling DOWN and not at top -> Hide
                if (!navbar.classList.contains('hidden')) {
                    console.log('Hiding navbar');
                    navbar.classList.add('hidden');
                }
            } else {
                // Scrolling UP or at top -> Show
                if (navbar.classList.contains('hidden')) {
                    console.log('Showing navbar');
                    navbar.classList.remove('hidden');
                }
            }

            lastScrollY = currentScrollY;
        });

        // Reader-mode navbar hide/show on scroll
        const postReader = document.getElementById('post-reader');
        let lastReaderScrollY = 0;
        if (postReader) {
            postReader.addEventListener('scroll', () => {
                const currentScrollY = postReader.scrollTop;
                if (currentScrollY > lastReaderScrollY && currentScrollY > 0) {
                    if (!navbar.classList.contains('hidden')) {
                        navbar.classList.add('hidden');
                    }
                } else {
                    if (navbar.classList.contains('hidden')) {
                        navbar.classList.remove('hidden');
                    }
                }
                lastReaderScrollY = currentScrollY;
            });
        }
    } else {
        console.error('Navbar not found!');
    }

    // Idea Bubbles Click Logic (HUD Audio)
    const bubbles = document.querySelectorAll('.idea-bubble');
    bubbles.forEach((bubble, index) => {
        bubble.style.cursor = 'pointer'; // Change from grab to pointer
        
        const playSound = (e) => {
            if (window.CyberSound && window.CyberSound.isEnabled()) {
                window.CyberSound.playSymbolSound(index);
            }
            
            // Add a quick pulse effect for visual feedback on the icon
            const icon = bubble.querySelector('i');
            if (icon) {
                const currentTransform = icon.style.transform;
                icon.style.transition = 'transform 0.1s';
                icon.style.transform = 'scale(0.8)';
                setTimeout(() => {
                    icon.style.transform = currentTransform || '';
                }, 100);
            }
        };

        bubble.addEventListener('mousedown', playSound);
        bubble.addEventListener('touchstart', (e) => {
            // Prevent default to avoid double-firing with mousedown on touch devices
            // But only if we actually handled it
            if (e.cancelable) e.preventDefault();
            playSound();
        }, { passive: false });
    });
    // WhatsApp + Email Form Dispatch with Honest Confirmation
    const whatsappForm = document.getElementById('whatsapp-form');
    const sendEmailBtn = document.getElementById('portfolio-send-email');
    const confirmBox = document.getElementById('portfolio-contact-confirm');

    function showContactConfirmation(channel, name, message) {
        if (!confirmBox) return;
        const ref = 'AP-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.floor(100 + Math.random() * 900);
        confirmBox.hidden = false;
        confirmBox.innerHTML = `
            <strong>Brief Prepared · Ref ${escapeHTML(ref)} (${escapeHTML(channel)})</strong>
            <p>Draft opened for ${escapeHTML(name || 'you')} to <code>anuragpareek@openfrontierlabs.tech</code>. Direct reply within 24 hours (4+ hrs Eastern Time overlap).</p>
        `;
    }

    if (sendEmailBtn && whatsappForm) {
        sendEmailBtn.addEventListener('click', () => {
            if (!whatsappForm.reportValidity()) return;
            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            const message = document.getElementById('message').value.trim();
            const targetEmail = atob('YW51cmFncGFyZWVrQG9wZW5mcm9udGllcmxhYnMudGVjaA==');
            const subject = encodeURIComponent(`[Portfolio Inquiry] From ${name}`);
            const body = encodeURIComponent(`Hi Anurag,\n\nName: ${name}\nEmail: ${email}\n\n${message}`);
            window.location.href = `mailto:${targetEmail}?subject=${subject}&body=${body}`;
            showContactConfirmation('Email Client', name, message);
        });
    }

    if (whatsappForm) {
        whatsappForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            const message = document.getElementById('message').value.trim();
            const formattedMessage = `Hello Anurag, I would like to get in touch.%0A%0A*Name:* ${encodeURIComponent(name)}%0A*Email:* ${encodeURIComponent(email)}%0A*Message:* ${encodeURIComponent(message)}`;
            const phoneNumber = '916900438634';
            const whatsappURL = `https://wa.me/${phoneNumber}?text=${formattedMessage}`;
            window.open(whatsappURL, '_blank', 'noopener,noreferrer');
            showContactConfirmation('WhatsApp', name, message);
        });
    }

    // Render Skills (Grouped by Production Depth with Direct Proof Links)
    const skillsContainer = document.getElementById('skills-container');
    if (skillsContainer && typeof skillsData !== 'undefined') {
        skillsContainer.innerHTML = '';
        if (skillsData.length && skillsData[0].tier) {
            skillsContainer.classList.add('skills-wrapper--grouped');
            skillsData.forEach(group => {
                const section = document.createElement('div');
                section.className = 'portfolio-skill-group';

                const header = document.createElement('div');
                header.className = 'portfolio-skill-group-header';
                header.innerHTML = `<span class="portfolio-skill-tier">${escapeHTML(group.tier)}</span><span class="portfolio-skill-sub">${escapeHTML(group.subtitle || '')}</span>`;
                section.appendChild(header);

                const tagsWrap = document.createElement('div');
                tagsWrap.className = 'portfolio-skill-tags';
                (group.items || []).forEach(skill => {
                    const el = document.createElement(skill.url ? 'a' : 'span');
                    el.className = 'skill-tag';
                    el.textContent = skill.name;
                    el.setAttribute('data-desc', skill.desc);
                    if (skill.url) {
                        el.href = skill.url;
                        if (skill.url.startsWith('http')) {
                            el.target = '_blank';
                            el.rel = 'noopener noreferrer';
                        }
                        if (skill.proof) {
                            const badge = document.createElement('span');
                            badge.className = 'portfolio-skill-proof';
                            badge.textContent = ` · ${skill.proof}`;
                            el.appendChild(badge);
                        }
                    }
                    tagsWrap.appendChild(el);
                });
                section.appendChild(tagsWrap);
                skillsContainer.appendChild(section);
            });
        } else {
            skillsData.forEach(skill => {
                const span = document.createElement('span');
                span.className = 'skill-tag';
                span.textContent = skill.name;
                span.setAttribute('data-desc', skill.desc);
                skillsContainer.appendChild(span);
            });
        }
    }

    // Render Experience
    const experienceContainer = document.getElementById('experience-container');
    if (experienceContainer && typeof experienceData !== 'undefined') {
        experienceContainer.innerHTML = '';
        experienceData.forEach((exp, index) => {
            const item = document.createElement('div');
            item.className = `timeline-item scroll-reveal delay-${index * 100}`;
             item.innerHTML = `
                <div class="timeline-dot-connector"></div>
                <div class="timeline-content exec-card glass">
                    <div class="neon-trace"></div>
                    <div class="exec-card-header">
                        <div class="exec-role-group">
                            <div class="exec-icon"><i class="${exp.icon || 'fa-solid fa-briefcase'}"></i></div>
                            <div>
                                <span class="exec-badge">${escapeHTML(exp.role)}</span>
                                <h3 class="exec-company">${escapeHTML(exp.company)}</h3>
                            </div>
                        </div>
                        <span class="exec-year"><i class="fa-regular fa-calendar"></i> ${escapeHTML(exp.year)}</span>
                    </div>
                    <p class="exec-desc">${escapeHTML(exp.desc)}</p>
                    <div class="exec-tags">
                        ${(exp.tags || []).map(t => `<span class="exec-tag">#${escapeHTML(t)}</span>`).join('')}
                    </div>
                </div>
            `;
            experienceContainer.appendChild(item);
        });
    }

    // Render Projects with Explicit Provenance Label (no fake login-walled Live links)
    const projectsContainer = document.getElementById('projects-container');
    if (projectsContainer && typeof projectsData !== 'undefined') {
        projectsContainer.innerHTML = '';
        projectsData.forEach((project, index) => {
            const card = document.createElement('div');
            card.className = `about-card glass scroll-reveal delay-${(index % 3) * 100}`;
            const cornerLink = project.repo
                ? `<a href="${escapeHTML(project.repo)}" target="_blank" rel="noopener noreferrer" class="project-corner-repo" aria-label="${escapeHTML(project.title)} GitHub repository" title="View Source on GitHub"><i class="fa-brands fa-github"></i></a>`
                : (project.proofHref ? `<a href="${escapeHTML(project.proofHref)}" class="project-corner-repo" aria-label="${escapeHTML(project.title)} case study" title="View Internship Context"><i class="fa-solid fa-arrow-right"></i></a>` : '');
            const kindPill = project.kind ? `<span class="portfolio-kind-pill">${escapeHTML(project.kind)}</span>` : '';
            const proofNote = project.proofNote ? `<span class="portfolio-proof-note">${escapeHTML(project.proofNote)}</span>` : '';
            const stackTags = (project.stack || [])
                .map(tag => `<span class="exec-tag">#${escapeHTML(tag)}</span>`)
                .join('');

            card.innerHTML = `
                ${cornerLink}
                <div class="project-card-top">
                    ${kindPill}
                    <h3>${escapeHTML(project.title)}</h3>
                    <p>${escapeHTML(project.desc)}</p>
                    ${proofNote}
                </div>
                ${stackTags ? `<div class="project-card-bottom"><div class="exec-tags">${stackTags}</div></div>` : ''}
            `;
            projectsContainer.appendChild(card);
        });
    }

    // Re-trigger scroll reveal observer for new elements
    if (typeof observer !== 'undefined') {
        document.querySelectorAll('.scroll-reveal').forEach(el => {
            observer.observe(el);
        });
    }

    // Mobile Menu Toggle
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            hamburger.classList.toggle('active');
        });

        // Close menu when a link is clicked
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                hamburger.classList.remove('active');
            });
        });
    }

    // 3D Parallax Effect
    const heroSection = document.querySelector('.hero');
    const profileContainer = document.querySelector('.profile-image-container');

    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (heroSection && profileContainer && !prefersReducedMotion) {
        heroSection.addEventListener('mousemove', (e) => {
            const { offsetWidth: width, offsetHeight: height } = heroSection;
            const { clientX: x, clientY: y } = e;

            // Calculate center of the section
            const centerX = width / 2;
            const centerY = height / 2;

            // Calculate distance from center (normalized -1 to 1)
            // We want the movement to be relative to the center of the screen/section
            // But specifically around the profile image would be better, 
            // however, tilting the whole section based on mouse position in section is standard.

            // Let's use the mouse position relative to the center of the window for a more natural feel
            // or relative to the hero section.

            const xPos = (x - width / 2) / width;
            const yPos = (y - height / 2) / height;

            // Limit tilt to stronger degrees (approx 12-15 deg)
            const tiltX = yPos * 25; // Increased from 14
            const tiltY = xPos * -25; // Increased from -14

            // Apply transform
            // We use requestAnimationFrame for smoother performance if needed, 
            // but CSS transition handles the smoothing here.
            profileContainer.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
        });

        heroSection.addEventListener('mouseleave', () => {
            profileContainer.style.transform = `rotateX(0deg) rotateY(0deg)`;
        });
    }
});

// Progress Bar Logic
const progressBar = document.getElementById("myBar");

function updateProgressBar() {
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    if (progressBar) {
        progressBar.style.width = scrolled + "%";
    }
}

window.addEventListener('scroll', updateProgressBar);

// Programmatic Control
window.setLoadProgress = function (percent) {
    if (progressBar) {
        progressBar.style.width = percent + "%";
    }
};

// Floating Dock Navbar Active Link Detection
function assignDockActiveLink() {
    let currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (currentPage === '' || currentPage === '/') currentPage = 'index.html';
    document.querySelectorAll('.nav-links a').forEach(link => {
        const linkHref = link.getAttribute('href');
        if (linkHref && (linkHref === currentPage || linkHref.endsWith(currentPage))) {
            link.classList.add('active-dock-link');
        } else {
            link.classList.remove('active-dock-link');
        }
    });
}
assignDockActiveLink();
document.addEventListener('DOMContentLoaded', assignDockActiveLink);
window.addEventListener('load', assignDockActiveLink);



// ==========================================
// 🚀 THE INVISIBLE LAYER (INTENSE METADATA HACKS)
// ==========================================

// 1. The "Dev-to-Dev" Handshake (Console Easter Egg)
(function() {
    const asciiArt = `
    █████╗ ███╗   ██╗██╗   ██╗██████╗  █████╗  ██████╗
   ██╔══██╗████╗  ██║██║   ██║██╔══██╗██╔══██╗██╔════╝
   ███████║██╔██╗ ██║██║   ██║██████╔╝███████║██║  ███╗
   ██╔══██║██║╚██╗██║██║   ██║██╔══██╗██╔══██║██║   ██║
   ██║  ██║██║ ╚████║╚██████╔╝██║  ██║██║  ██║╚██████╔╝
   ╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝
    `;
    console.log(`%c${asciiArt}`, "color: #00d2ff; font-weight: bold; text-shadow: 0 0 10px #00d2ff;");
    console.log("%c>>> SYSTEM BREACH DETECTED... Just kidding.", "color: #ff0055; font-size: 14px; font-weight: bold;");
    console.log("%c>>> If you are inspecting this, you should probably hire me.", "color: #2ed573; font-size: 16px; font-weight: bold;");
    console.log("%c>>> Contact: anuragpareek@openfrontierlabs.tech | Studio: https://openfrontierlabs.tech", "color: #fff; font-size: 12px; background: #0f0c29; padding: 4px; border-radius: 4px;");
})();

// 2. Predictive Prefetching (Zero-latency Page Loads)
(function() {
    const prefetchedUrls = new Set();
    document.addEventListener('mouseover', (e) => {
        const link = e.target.closest('a');
        if (link && link.href && link.href.startsWith(window.location.origin)) {
            const url = link.href;
            if (!prefetchedUrls.has(url)) {
                // Add a tiny delay to ensure intentional hover (50ms)
                link.prefetchTimeout = setTimeout(() => {
                    const prefetchTag = document.createElement('link');
                    prefetchTag.rel = 'prefetch';
                    prefetchTag.href = url;
                    document.head.appendChild(prefetchTag);
                    prefetchedUrls.add(url);
                    // console.log('Predictively prefetched:', url);
                }, 50);
            }
        }
    });
    document.addEventListener('mouseout', (e) => {
        const link = e.target.closest('a');
        if (link && link.prefetchTimeout) {
            clearTimeout(link.prefetchTimeout);
        }
    });
})();

// 3. Reactive Theme Color (OS Meta Integration)
(function() {
    // Create theme-color meta if it doesn't exist
    let themeMeta = document.querySelector('meta[name="theme-color"]');
    if (!themeMeta) {
        themeMeta = document.createElement('meta');
        themeMeta.name = "theme-color";
        document.head.appendChild(themeMeta);
    }
    
    const updateThemeColor = () => {
        // Change color based on scroll depth or page type
        const scrollPercent = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) || 0;
        // Interpolate between a dark purple and an electric blue
        // Dark purple: #0f0c29 (15, 12, 41)
        // Electric blue: #00d2ff (0, 210, 255)
        
        // For portfolio, let's keep it mostly dark but shift slightly
        const r = Math.round(15 - (15 * scrollPercent));
        const g = Math.round(12 + (198 * scrollPercent));
        const b = Math.round(41 + (214 * scrollPercent));
        
        const hex = `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
        themeMeta.setAttribute('content', hex);
    };
    
    window.addEventListener('scroll', updateThemeColor, { passive: true });
    updateThemeColor();
})();

// 4. vCard Injection (Instant Phone Contact)
window.downloadVCard = function() {
    const vcard = `BEGIN:VCARD
VERSION:3.0
N:Pareek;Anurag;;;
FN:Anurag Pareek
TITLE:Founder & Lead Engineer, OpenFrontier Labs
EMAIL:anuragpareek@openfrontierlabs.tech
URL:https://anurag.openfrontierlabs.tech
NOTE:Founder & Lead Engineer, OpenFrontier Labs (Guwahati, Assam, India) - https://openfrontierlabs.tech
END:VCARD`;
    
    const blob = new Blob([vcard], { type: 'text/vcard' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = 'Anurag_Pareek.vcf';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
};

// 5. Dynamic JSON-LD Knowledge Graph (Injected on Load)
(function() {
    const schema = {
        "@context": "https://schema.org",
        "@type": "Person",
        "name": "Anurag Pareek",
        "jobTitle": "Founder & Lead Engineer",
        "worksFor": {
            "@type": "Organization",
            "name": "OpenFrontier Labs",
            "url": "https://openfrontierlabs.tech/"
        },
        "url": window.location.origin,
        "email": "anuragpareek@openfrontierlabs.tech",
        "sameAs": [
            "https://openfrontierlabs.tech/",
            "https://github.com/anuragpareek016",
            "https://www.linkedin.com/in/anuragpareek016",
            "https://www.linkedin.com/company/openfrontier-labs/"
        ],
        "knowsAbout": ["Python", "FastAPI", "PostgreSQL RLS", "Production RAG", "Power BI", "Tableau", "Edge Computer Vision"]
    };
    
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(schema);
    document.head.appendChild(script);
})();


// ==========================================
// 🛡️ INTENSE SECURITY HACKS
// ==========================================

// 1. Advanced Email Cryptography (Anti-Scraping)
document.addEventListener('DOMContentLoaded', () => {
    const secureLinks = document.querySelectorAll('.secure-contact');
    
    function unlockEmail(link) {
        if (link.getAttribute('href') === '#') {
            const decoded = atob(link.getAttribute('data-contact'));
            link.setAttribute('href', 'mailto:' + decoded);
            return decoded;
        }
        return null;
    }

    secureLinks.forEach(link => {
        // Pre-decode on hover for desktop
        link.addEventListener('mouseenter', function() {
            unlockEmail(this);
        });
        
        // Decode and trigger on click (fixes mobile and fast clicks)
        link.addEventListener('click', function(e) {
            if (this.getAttribute('href') === '#') {
                e.preventDefault(); // Stop smooth scroll script
                const decoded = unlockEmail(this);
                if (decoded) {
                    window.location.href = 'mailto:' + decoded;
                }
            }
        });
    });
});

// Immediate theme verification (runs synchronously when script loads to prevent flashing)
(function() {
    const savedTheme = localStorage.getItem('theme-preference') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
    } else {
        document.body.classList.remove('light-mode');
    }
})();

document.addEventListener('DOMContentLoaded', () => {
    const updateHeroImages = (isLight) => {
        const heroNormalImg = document.getElementById('hero-normal-img');
        const evervaultImg = document.querySelector('.evervault-img');
        if (heroNormalImg) heroNormalImg.src = isLight ? 'assets/images/profile-light.png' : 'assets/images/profile.webp';
        if (evervaultImg) evervaultImg.src = isLight ? 'assets/images/profile-light.png' : 'assets/images/profile.webp';
    };

    const savedTheme = localStorage.getItem('theme-preference') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
    }
    updateHeroImages(savedTheme === 'light');

    // Inject clean inline Theme Switch into Footer instead of fixed corner floating button
    const footerEl = document.querySelector('footer');
    let footerThemeBtn = document.querySelector('[data-portfolio-theme-toggle="1"]');
    if (footerEl && !footerThemeBtn) {
        footerThemeBtn = document.createElement('button');
        footerThemeBtn.type = 'button';
        footerThemeBtn.className = 'portfolio-footer-theme-btn';
        footerThemeBtn.setAttribute('data-portfolio-theme-toggle', '1');
        footerThemeBtn.setAttribute('aria-label', 'Toggle light or dark theme');
        footerEl.appendChild(footerThemeBtn);
    }

    const syncThemeLabel = () => {
        const isLight = document.body.classList.contains('light-mode');
        if (footerThemeBtn) {
            footerThemeBtn.innerHTML = isLight
                ? '<i class="fa-solid fa-moon" aria-hidden="true"></i> Switch to Dark Mode'
                : '<i class="fa-solid fa-sun" aria-hidden="true"></i> Switch to Light Mode';
        }
    };
    syncThemeLabel();

    if (footerThemeBtn) {
        footerThemeBtn.addEventListener('click', () => {
            const performSwap = () => {
                const isLight = document.body.classList.toggle('light-mode');
                localStorage.setItem('theme-preference', isLight ? 'light' : 'dark');
                updateHeroImages(isLight);
                syncThemeLabel();
                if (window.updateGridTheme) window.updateGridTheme();
            };
            const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (document.startViewTransition && !reduced) {
                document.startViewTransition(performSwap);
            } else {
                performSwap();
            }
        });
    }
});


