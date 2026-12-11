document.addEventListener('DOMContentLoaded', () => {
    // Inject System Status (floating cursor coordinates & axis crosshairs removed for clean UI)
    const statusBox = document.createElement('div');
    statusBox.className = 'system-status';
    document.body.appendChild(statusBox);

    function updateStatus() {
        const d = new Date();
        const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const dayName = days[d.getDay()];
        const day = String(d.getDate()).padStart(2, '0');
        const monthName = months[d.getMonth()];
        const year = d.getFullYear();
        const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).toUpperCase();
        const time = `${dayName}, ${day} ${monthName} ${year} ${timeStr}`;
        const viewport = `${window.innerWidth}x${window.innerHeight}`;
        
        statusBox.innerHTML = `
            <span>CLIENT: PORTFOLIO_OS</span>
            <span>VIEWPORT: ${viewport}</span>
            <span>SYSTEM_TIME: ${time}</span>
            <span>SEC_LEVEL: ALPHA</span>
        `;
    }
    
    updateStatus();
    let statusInterval = setInterval(updateStatus, 1000);

    // Page Visibility API: pause clock tick when tab is hidden to save CPU & battery
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (statusInterval) clearInterval(statusInterval);
            statusInterval = null;
        } else if (!statusInterval) {
            updateStatus();
            statusInterval = setInterval(updateStatus, 1000);
        }
    });

    // Cleanup on navigation/unload to prevent memory leaks
    window.addEventListener('beforeunload', () => {
        if (statusInterval) clearInterval(statusInterval);
    });

});
