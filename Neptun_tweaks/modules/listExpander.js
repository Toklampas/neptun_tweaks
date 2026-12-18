// modules/listExpander.js

let expanderInterval = null;
let expanderRestartTimeout = null;
let clickCount = 0;
let MAX_CLICKS = 50; // 50 clicks * 10 items = 500 items
let listExpanderEnabled = false;
let listExpandLimitValue = 100;

const LOAD_MORE_SELECTOR = 'button#next-visible-button, button#user-list-load-more, button.load-more';

function stopListExpander() {
    listExpanderEnabled = false;
    if (expanderInterval) {
        clearInterval(expanderInterval);
        expanderInterval = null;
    }
    if (expanderRestartTimeout) {
        clearTimeout(expanderRestartTimeout);
        expanderRestartTimeout = null;
    }
}

function scheduleListExpanderRestart(delayMs) {
    if (!listExpanderEnabled) return;
    if (expanderRestartTimeout) {
        clearTimeout(expanderRestartTimeout);
    }
    expanderRestartTimeout = setTimeout(() => {
        expanderRestartTimeout = null;
        if (listExpanderEnabled) {
            startListExpander(listExpandLimitValue);
        }
    }, delayMs);
}

// Listen for manual load-more clicks AND in-page list/filter/tab changes
document.addEventListener('click', (event) => {
    if (!listExpanderEnabled) return;

    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;

    // 1. Manual click on a "Load More" button resets the counter and continues up to the limit
    const clickedButton = target.closest(LOAD_MORE_SELECTOR);
    if (clickedButton && event.isTrusted) {
        console.log('Neptun Tweaks: Manual click detected! Loading up to the limit again...');
        clickCount = 0;
        if (!expanderInterval) {
            startListExpander(listExpandLimitValue);
        }
        return;
    }

    // 2. Switching queries, applying filters, or changing tabs reloads a list without changing URL
    const isOption = target.closest('mat-option');
    const isFilterBtn = target.closest('#filter-table');
    const isTab = target.closest('[role="tab"], .tab-button, .mat-mdc-tab');
    const btn = target.closest('button');
    const btnText = btn ? btn.textContent.trim().toLowerCase() : '';
    const isQueryAction = btn && !clickedButton && (
        btn.type === 'submit' ||
        btnText.includes('lista szűrése') ||
        btnText.includes('szűrés') ||
        btnText.includes('keresés') ||
        btnText.includes('alkalmaz') ||
        btnText.includes('filter') ||
        btnText.includes('apply')
    );

    if (isOption || isFilterBtn || isTab || isQueryAction) {
        scheduleListExpanderRestart(250);
    }
});

function startListExpander(limit = 500) {
    listExpanderEnabled = true;
    listExpandLimitValue = limit;

    // Clear any existing timers first
    if (expanderInterval) {
        clearInterval(expanderInterval);
        expanderInterval = null;
    }

    MAX_CLICKS = Math.ceil(limit / 10) - 1; // -1 because the first 10 items are already loaded

    // Reset the counter every time a page or filtered list loads
    clickCount = 0;
    let idleTicks = 0; // counts ticks where the button isn't found
    console.log(`Neptun Tweaks: Auto-expander active. Limit set to ${limit} items (${MAX_CLICKS} clicks).`);

    // Run the check 10 times a second
    expanderInterval = setInterval(() => {
        if (!listExpanderEnabled) {
            clearInterval(expanderInterval);
            expanderInterval = null;
            return;
        }

        const loadMoreBtn = document.querySelector(LOAD_MORE_SELECTOR);

        if (!loadMoreBtn) {
            idleTicks++;
            // Stop polling if the button hasn't appeared for 8 seconds
            if (idleTicks >= 80) {
                clearInterval(expanderInterval);
                expanderInterval = null;
            }
            return;
        }

        idleTicks = 0; // button is present, reset idle counter

        // If the button exists, isn't disabled, AND we haven't hit our limit...
        if (!loadMoreBtn.disabled && clickCount < MAX_CLICKS) {
            loadMoreBtn.click();
            clickCount++;
        }

        // Stop polling once we've hit the limit
        if (clickCount >= MAX_CLICKS) {
            console.log(`Neptun Tweaks: Reached limit of ${limit} items. Stopping auto-expander.`);
            clearInterval(expanderInterval);
            expanderInterval = null;
        }

    }, 100);
}