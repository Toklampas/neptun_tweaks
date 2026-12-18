// main.js

const DEFAULT_BACKGROUND_URL = 'https://www.knykk.hu/hirek/wp-content/uploads/2025/06/Magyarorszag-vezeto-muszaki-egyeteme-atveszi-a-teljesitmenyalapu-finanszirozasi-modellt.jpg';

// --- 1. Dashboard Tweaks ---
let dashboardCheckInterval = null;

function stopDashboardTweaks() {
    if (dashboardCheckInterval) {
        clearInterval(dashboardCheckInterval);
        dashboardCheckInterval = null;
    }
    if (typeof stopHeaderImageTweaks === 'function') {
        stopHeaderImageTweaks();
    }
}

function startDashboardTweaks(settings) {
    stopDashboardTweaks();

    let attempts = 0;
    let expandedAny = !settings.featureHomeExpand;
    let idleExpandTicks = 0;

    if (settings.featureBackground) {
        let urlToUse = settings.backgroundUrl.trim();
        if (urlToUse === '') {
            urlToUse = DEFAULT_BACKGROUND_URL;
        }
        startHeaderImageTweaks(settings.bgType, urlToUse, settings.bgPositionY, settings.bgColor);
    }

    dashboardCheckInterval = setInterval(() => {
        attempts++;
        if (!location.href.includes('/dashboard')) {
            stopDashboardTweaks();
            return;
        }

        let calendarDone = true;

        if (settings.featureHomeExpand) {
            if (expandMenus()) {
                expandedAny = true;
                idleExpandTicks = 0;
            } else if (expandedAny) {
                idleExpandTicks++;
            }
        }

        if (settings.featureCalendarButton) {
            calendarDone = injectCalendarButton();
        }

        // Wait until calendar is injected and panels have stayed settled for 4 ticks (2s)
        // after expanding, or stop after 24 attempts (12s) max.
        const menusSettled = !settings.featureHomeExpand || (expandedAny && idleExpandTicks >= 4);
        if ((menusSettled && calendarDone) || attempts >= 24) {
            clearInterval(dashboardCheckInterval);
            dashboardCheckInterval = null;
        }
    }, 500);
}

// --- 2. Startup & Watchdog Logic --- 
function determinePageAndRun() {
    chrome.storage.local.get(NEPTUN_TWEAKS_DEFAULTS, (settings) => {

        if (typeof startDarkMode === 'function') {
            startDarkMode(settings.featureDarkMode);
        }

        if (settings.featureListExpand) {
            startListExpander(settings.listExpandLimit);
        } else if (typeof stopListExpander === 'function') {
            stopListExpander();
        }
        startFooterVersionTweaks();

        if (settings.featureAutoFilter) {
            startQueryTweaks();
        }

        if (location.href.includes('/dashboard')) {
            if (settings.featureAutoSubjectRedirect && !sessionStorage.getItem('neptunTweaksAutoSubjectRedirected')) {
                sessionStorage.setItem('neptunTweaksAutoSubjectRedirected', 'true');
                console.log("Neptun Tweaks: Auto Subject Registration is ON. Redirecting to Tárgyfelvétel page in 1s...");
                setTimeout(() => {
                    window.location.href = location.href.replace('/dashboard', '/subjects/registration');
                }, 1000);
                return;
            }
            if (settings.featureAutoExam && !sessionStorage.getItem('neptunTweaksAutoExamRedirected')) {
                sessionStorage.setItem('neptunTweaksAutoExamRedirected', 'true');
                console.log("Neptun Tweaks: Auto Exam is ON. Redirecting to Exams page...");
                window.location.href = location.href.replace('/dashboard', '/exams/overview/registration');
                return;
            }
            startDashboardTweaks(settings);
        } else if (location.href.includes('/login')) {
            if (settings.featureServerInfo) {
                startServerInfoMirror();
            } else {
                removeServerInfoMirror();
            }
            if (typeof startLoginButtonTweaks === 'function') {
                startLoginButtonTweaks(settings);
            }
        } else if (location.href.includes('/exams')) {
            if (typeof startAutoExamRegistration === 'function') {
                startAutoExamRegistration(settings);
            }
        } else if (location.href.includes('/subjects/registration')) {
            if (settings.featureAutoSubject && typeof startAutoSubjectRegistration === 'function') {
                startAutoSubjectRegistration(settings);
            }
        } else if (location.href.includes('/informations/queries')) {
            if (typeof startImscSummary === 'function') {
                startImscSummary(settings.featureImscSummary);
            }
        } else if (location.href.includes('/finances/invoices')) {
            if (typeof startInvoiceSummary === 'function') {
                startInvoiceSummary(settings.featureInvoiceSummary);
            }
        } else if (location.href.includes('/finances/overview/transactions')) {
            if (typeof startTransactionHighlighter === 'function') {
                startTransactionHighlighter();
            }
        } else if (location.href.includes('/finances/overview/scholarships')) {
            if (typeof startScholarshipSummary === 'function') {
                startScholarshipSummary(settings.featureScholarshipSummary);
            }
        }
    });
}

// Start immediately
determinePageAndRun();

// Watchdog: detect SPA navigations
let lastUrl = location.href;
let urlChangeTimeout = null;
function onUrlChange() {
    const currentUrl = location.href;
    if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;
        if (!currentUrl.includes('/dashboard')) {
            stopDashboardTweaks();
            document.body.classList.remove('neptun-tweaks-custom-bg');
            document.body.classList.remove('neptun-tweaks-light-bg');
        }
        if (urlChangeTimeout) {
            clearTimeout(urlChangeTimeout);
        }
        urlChangeTimeout = setTimeout(determinePageAndRun, 50);
    }
}

// Instant detection for browser back/forward buttons
window.addEventListener('popstate', onUrlChange);
window.addEventListener('hashchange', onUrlChange);

// Fallback poll for Angular's internal pushState navigations (1s is plenty —
// the page itself takes longer to render than that)
setInterval(onUrlChange, 1000);

// --- 3. NEW: Live Settings Listener ---
// This listens for any changes made in the popup menu in real-time
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
        // Grab the freshest settings
        chrome.storage.local.get(NEPTUN_TWEAKS_DEFAULTS, (settings) => {

            // Instantly apply dark mode on any page
            if (typeof startDarkMode === 'function') {
                startDarkMode(settings.featureDarkMode);
            }

            // Live toggle for list expander
            if (changes.featureListExpand || changes.listExpandLimit) {
                if (settings.featureListExpand) {
                    startListExpander(settings.listExpandLimit);
                } else if (typeof stopListExpander === 'function') {
                    stopListExpander();
                }
            }

            // Dashboard-specific live updates
            if (location.href.includes('/dashboard')) {
                let urlToUse = settings.backgroundUrl.trim();
                if (urlToUse === '') {
                    urlToUse = DEFAULT_BACKGROUND_URL;
                }

                if (typeof window.updateLiveBackground === 'function') {
                    window.updateLiveBackground(settings.featureBackground, settings.bgType, urlToUse, settings.bgPositionY, settings.bgColor);
                }
            }
            // Login-specific live updates
            else if (location.href.includes('/login')) {
                if (settings.featureServerInfo) {
                    startServerInfoMirror();
                } else {
                    removeServerInfoMirror();
                }
                if (typeof updateLoginButtonText === 'function') {
                    updateLoginButtonText(settings);
                }
            }
            // Subject registration live updates
            else if (location.href.includes('/subjects/registration')) {
                if (settings.featureAutoSubject && typeof startAutoSubjectRegistration === 'function') {
                    startAutoSubjectRegistration(settings);
                }
            }
            // Queries page live updates (IMSc summary)
            else if (location.href.includes('/informations/queries')) {
                if (typeof startImscSummary === 'function') {
                    startImscSummary(settings.featureImscSummary);
                }
            }
            // Invoices page live updates
            else if (location.href.includes('/finances/invoices')) {
                if (typeof startInvoiceSummary === 'function') {
                    startInvoiceSummary(settings.featureInvoiceSummary);
                }
            }
            // Scholarships page live updates
            else if (location.href.includes('/finances/overview/scholarships')) {
                if (typeof startScholarshipSummary === 'function') {
                    startScholarshipSummary(settings.featureScholarshipSummary);
                }
            }
        });
    }
});