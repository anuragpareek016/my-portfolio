document.addEventListener('DOMContentLoaded', () => {
    const certificatesGrid = document.getElementById('certificates-grid');
    const certificatesPath = 'assets/docs/Certificates/';

    const modal = document.getElementById('pdf-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalDownload = document.getElementById('modal-download-btn');
    const pdfCanvas = document.getElementById('pdf-canvas');
    const closeModal = document.querySelector('.close-modal');
    let currentRenderTask = null;

    function openPdfPreview(titleText, fileName) {
        if (!modal || !pdfCanvas) return;
        modalTitle.textContent = titleText;
        const fileUrl = certificatesPath + fileName;
        modalDownload.href = fileUrl;
        modalDownload.setAttribute('download', fileName || 'Certificate.pdf');
        modalDownload.setAttribute('target', '_blank');

        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('show'), 10);

        (async () => {
            try {
                if (typeof pdfjsLib !== 'undefined') {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                    const loadingTask = pdfjsLib.getDocument(fileUrl);
                    const pdf = await loadingTask.promise;
                    const page = await pdf.getPage(1);
                    const viewport = page.getViewport({ scale: 2.5 });
                    pdfCanvas.width = viewport.width;
                    pdfCanvas.height = viewport.height;
                    currentRenderTask = page.render({
                        canvasContext: pdfCanvas.getContext('2d'),
                        viewport: viewport
                    });
                    await currentRenderTask.promise;
                }
            } catch (err) {
                if (err && err.name !== 'RenderingCancelledException') {
                    console.error('Error rendering PDF:', err);
                }
            }
        })();
    }

    function createCertificateCard(cert, index) {
        const card = document.createElement('div');
        card.className = 'certificate-card glass fade-in-up';
        card.style.animationDelay = `${(index % 4) * 0.08}s`;

        const iconContainer = document.createElement('div');
        iconContainer.className = 'cert-icon-container';
        const icon = document.createElement('i');
        icon.className = cert.icon;
        iconContainer.appendChild(icon);

        const info = document.createElement('div');
        info.className = 'cert-info';

        if (cert.issuer) {
            const issuerEl = document.createElement('span');
            issuerEl.className = 'portfolio-kind-pill';
            issuerEl.textContent = cert.issuer;
            info.appendChild(issuerEl);
        }

        const title = document.createElement('h3');
        title.textContent = cert.title;

        const desc = document.createElement('p');
        desc.textContent = cert.desc;

        const actionsRow = document.createElement('div');
        actionsRow.className = 'cert-actions-row';

        const link = document.createElement('a');
        link.href = certificatesPath + cert.file;
        link.className = 'cert-link';
        link.innerHTML = 'View PDF <i class="fa-solid fa-eye"></i>';
        link.addEventListener('click', (e) => {
            e.preventDefault();
            openPdfPreview(cert.title, cert.file);
        });
        actionsRow.appendChild(link);

        if (cert.verifyUrl) {
            const verify = document.createElement('a');
            verify.href = cert.verifyUrl;
            verify.target = '_blank';
            verify.rel = 'noopener noreferrer';
            verify.className = 'cert-verify-link';
            verify.innerHTML = 'Verify Credential ↗';
            actionsRow.appendChild(verify);
        }

        if (cert.secondaryFile) {
            const sec = document.createElement('a');
            sec.href = certificatesPath + cert.secondaryFile;
            sec.className = 'cert-verify-link';
            sec.textContent = cert.secondaryLabel || 'Badge PDF';
            sec.addEventListener('click', (e) => {
                e.preventDefault();
                openPdfPreview(`${cert.title} (Badge)`, cert.secondaryFile);
            });
            actionsRow.appendChild(sec);
        }

        info.appendChild(title);
        info.appendChild(desc);
        info.appendChild(actionsRow);

        card.appendChild(iconContainer);
        card.appendChild(info);
        return card;
    }

    function renderAllCertificates() {
        if (!certificatesGrid || typeof certificatesData === 'undefined') return;
        certificatesGrid.innerHTML = '';

        const credentials = certificatesData.filter(c => c.category !== 'internship');
        const internships = certificatesData.filter(c => c.category === 'internship');

        if (credentials.length) {
            const h = document.createElement('h3');
            h.className = 'portfolio-cert-section-title';
            h.textContent = '01 · Verified Certifications & Assessments';
            certificatesGrid.appendChild(h);

            const grid1 = document.createElement('div');
            grid1.className = 'portfolio-cert-grid';
            credentials.forEach((cert, i) => {
                const c = createCertificateCard(cert, i);
                c.classList.add('content-fade-in');
                grid1.appendChild(c);
            });
            certificatesGrid.appendChild(grid1);
        }

        if (internships.length) {
            const h2 = document.createElement('h3');
            h2.className = 'portfolio-cert-section-title';
            h2.textContent = '02 · Internship & Training Records';
            certificatesGrid.appendChild(h2);

            const grid2 = document.createElement('div');
            grid2.className = 'portfolio-cert-grid';
            internships.forEach((cert, i) => {
                const c = createCertificateCard(cert, i);
                c.classList.add('content-fade-in');
                grid2.appendChild(c);
            });
            certificatesGrid.appendChild(grid2);
        }
    }

    if (typeof certificatesData !== 'undefined') {
        const skeleton = document.getElementById('certificates-skeleton');
        if (skeleton) {
            skeleton.classList.add('skeleton-fade-out');
            setTimeout(renderAllCertificates, 200);
        } else {
            renderAllCertificates();
        }
    } else if (certificatesGrid) {
        certificatesGrid.innerHTML = '<div>Unable to load credentials catalog.</div>';
    }

    function hideModal() {
        if (!modal) return;
        modal.classList.remove('show');
        setTimeout(() => {
            modal.style.display = 'none';
            if (currentRenderTask) {
                currentRenderTask.cancel();
            }
            if (pdfCanvas) {
                const ctx = pdfCanvas.getContext('2d');
                ctx.clearRect(0, 0, pdfCanvas.width, pdfCanvas.height);
            }
        }, 300);
    }

    if (closeModal) {
        closeModal.addEventListener('click', hideModal);
    }
    window.addEventListener('click', (e) => {
        if (e.target === modal) hideModal();
    });
});
