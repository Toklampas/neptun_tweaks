// modules/scholarshipSummary.js

let scholarshipSummaryInterval = null;
let scholarshipSummaryListenerActive = false;
let scholarshipSummaryEnabled = false;
let lastScholarshipSignature = '';

function removeScholarshipSummary() {
    const existing = document.getElementById('neptun-tweaks-scholarship-summary');
    if (existing) {
        existing.remove();
    }
    lastScholarshipSignature = '';
}

function stopScholarshipSummaryPolling() {
    if (scholarshipSummaryInterval) {
        clearInterval(scholarshipSummaryInterval);
        scholarshipSummaryInterval = null;
    }
}

function findScholarshipColumns(table) {
    const headerCells = Array.from(table.querySelectorAll('thead th, mat-header-cell, th[role="columnheader"]'));
    let amountIdx = -1;
    let semesterIdx = -1;

    headerCells.forEach((cell, index) => {
        const text = cell.textContent.trim().toLowerCase();
        if (amountIdx === -1 && (text.includes('összeg') || text.includes('amount') || text.includes('sum'))) {
            amountIdx = index;
        }
        if (semesterIdx === -1 && (text.includes('félév') || text.includes('semester') || text.includes('term'))) {
            semesterIdx = index;
        }
    });

    if (amountIdx === -1) return null;
    return { amountIdx, semesterIdx };
}

function hasMoreScholarshipRows() {
    const knownBtn = document.querySelector('neptun-scholarships button#next-visible-button, neptun-scholarships button#user-list-load-more, neptun-scholarships button.load-more');
    if (knownBtn && knownBtn.offsetParent !== null) {
        return true;
    }

    const buttons = document.querySelectorAll('neptun-scholarships button');
    for (const btn of buttons) {
        if (btn.offsetParent === null) continue;
        const text = btn.textContent.trim().toLowerCase();
        if (text.includes('továbbiak betöltése') || text.includes('load more')) {
            return true;
        }
    }
    return false;
}

function parseScholarshipAmount(rawText) {
    const cleaned = rawText.replace(/\u00a0/g, ' ').trim();
    const match = cleaned.match(/(-?[\d\s.,]+)\s*([A-Za-z€$£]+)?/);
    if (!match) return null;

    let numStr = match[1].replace(/\s+/g, '');
    if (numStr.includes(',') && !numStr.includes('.')) {
        numStr = numStr.replace(',', '.');
    } else if (numStr.includes(',') && numStr.includes('.')) {
        numStr = numStr.replace(/,/g, '');
    }

    const value = parseFloat(numStr);
    if (isNaN(value)) return null;

    const currency = (match[2] || 'HUF').toUpperCase();
    return { value, currency };
}

function formatScholarshipCurrency(value, currency) {
    const rounded = Math.round(value * 100) / 100;
    const isInt = Number.isInteger(rounded);
    const formatted = rounded.toLocaleString('hu-HU', {
        minimumFractionDigits: isInt ? 0 : 2,
        maximumFractionDigits: isInt ? 0 : 2
    });
    return `${formatted} ${currency}`;
}

// Core function — calculates and renders total and per-semester scholarship amounts.
// Returns true when rendered or confirmed empty, false if table isn't ready yet.
function renderScholarshipSummary() {
    if (!scholarshipSummaryEnabled || !location.href.includes('/finances/overview/scholarships')) {
        removeScholarshipSummary();
        return true;
    }

    const table = document.querySelector('neptun-scholarships table, neptun-scholarships mat-table, neptun-scholarships .mat-mdc-table');
    if (!table) {
        return false;
    }

    const cols = findScholarshipColumns(table);
    if (!cols) {
        return false;
    }

    const rows = Array.from(table.querySelectorAll('tbody tr, mat-row'));
    if (rows.length === 0) {
        return false;
    }

    const totalsByCurrency = {};
    const semesterTotals = {}; // { semester: { currency: sum } }
    let parsedCount = 0;

    rows.forEach((row) => {
        const cells = row.querySelectorAll('td, mat-cell');
        if (cells.length <= cols.amountIdx) return;

        const parsed = parseScholarshipAmount(cells[cols.amountIdx].textContent);
        if (!parsed) return;

        if (!Object.prototype.hasOwnProperty.call(totalsByCurrency, parsed.currency)) {
            totalsByCurrency[parsed.currency] = 0;
        }
        totalsByCurrency[parsed.currency] += parsed.value;
        parsedCount++;

        if (cols.semesterIdx !== -1 && cells.length > cols.semesterIdx) {
            const sem = cells[cols.semesterIdx].textContent.trim();
            if (sem) {
                if (!Object.prototype.hasOwnProperty.call(semesterTotals, sem)) {
                    semesterTotals[sem] = {};
                }
                if (!Object.prototype.hasOwnProperty.call(semesterTotals[sem], parsed.currency)) {
                    semesterTotals[sem][parsed.currency] = 0;
                }
                semesterTotals[sem][parsed.currency] += parsed.value;
            }
        }
    });

    const currencies = Object.keys(totalsByCurrency).sort();
    if (currencies.length === 0) {
        removeScholarshipSummary();
        return true;
    }

    const semesters = Object.keys(semesterTotals).sort();
    const isIncomplete = hasMoreScholarshipRows();
    const signature = currencies.map(c => `${c}:${Math.round(totalsByCurrency[c] * 100)}`).join('|')
        + `|sem:${semesters.map(s => s + '=' + Object.keys(semesterTotals[s]).sort().map(c => c + Math.round(semesterTotals[s][c] * 100)).join(',')).join(';')}`
        + `|count:${parsedCount}|incomplete:${isIncomplete}`;

    const existingBox = document.getElementById('neptun-tweaks-scholarship-summary');
    if (existingBox && signature === lastScholarshipSignature) {
        return true;
    }

    lastScholarshipSignature = signature;

    const dataTable = table.closest('neptun-data-table') || table;
    const parent = dataTable.parentElement;
    if (!parent) return false;

    const box = existingBox || document.createElement('div');
    box.id = 'neptun-tweaks-scholarship-summary';
    box.textContent = '';

    const header = document.createElement('div');
    header.className = 'neptun-tweaks-scholarship-header';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'neptun-tweaks-scholarship-title-group';

    const title = document.createElement('span');
    title.className = 'neptun-tweaks-scholarship-title';
    title.textContent = 'Ösztöndíjak összesítése';

    const countBadge = document.createElement('span');
    countBadge.className = 'neptun-tweaks-scholarship-count';
    countBadge.textContent = `${parsedCount} db tétel`;

    titleGroup.append(title, countBadge);

    const totalsGroup = document.createElement('div');
    totalsGroup.className = 'neptun-tweaks-scholarship-totals';

    currencies.forEach((currency) => {
        const badge = document.createElement('span');
        badge.className = 'neptun-tweaks-scholarship-total';
        badge.textContent = `Összesen: ${formatScholarshipCurrency(totalsByCurrency[currency], currency)}`;
        totalsGroup.append(badge);
    });

    header.append(titleGroup, totalsGroup);
    box.append(header);

    if (semesters.length > 0) {
        const list = document.createElement('div');
        list.className = 'neptun-tweaks-scholarship-list';

        semesters.forEach((semester) => {
            const item = document.createElement('div');
            item.className = 'neptun-tweaks-scholarship-item';

            const semLabel = document.createElement('span');
            semLabel.className = 'neptun-tweaks-scholarship-semester';
            semLabel.textContent = semester;

            item.append(semLabel);

            const semCurrencies = Object.keys(semesterTotals[semester]).sort();
            semCurrencies.forEach((currency) => {
                const amtLabel = document.createElement('span');
                amtLabel.className = 'neptun-tweaks-scholarship-amount';
                amtLabel.textContent = formatScholarshipCurrency(semesterTotals[semester][currency], currency);
                item.append(amtLabel);
            });

            list.append(item);
        });

        box.append(list);
    }

    if (isIncomplete) {
        const warning = document.createElement('div');
        warning.className = 'neptun-tweaks-scholarship-warning';
        warning.textContent = '⚠ Nem teljes az adatsor — kattints a „Továbbiak betöltése” gombra a maradék tételek betöltéséhez!';
        box.append(warning);
    }

    if (!existingBox) {
        parent.insertBefore(box, dataTable);
        console.log('Neptun Tweaks: Scholarship summary rendered.');
    }

    return true;
}

function pollScholarshipSummary() {
    stopScholarshipSummaryPolling();
    if (!scholarshipSummaryEnabled || !location.href.includes('/finances/overview/scholarships')) {
        removeScholarshipSummary();
        return;
    }

    let attempts = 0;
    let stableTicks = 0;
    let prevSig = '';

    renderScholarshipSummary();

    scholarshipSummaryInterval = setInterval(() => {
        attempts++;
        if (!scholarshipSummaryEnabled || !location.href.includes('/finances/overview/scholarships')) {
            stopScholarshipSummaryPolling();
            removeScholarshipSummary();
            return;
        }

        const done = renderScholarshipSummary();
        if (done && lastScholarshipSignature === prevSig && lastScholarshipSignature !== '') {
            stableTicks++;
        } else {
            prevSig = lastScholarshipSignature;
            stableTicks = 0;
        }

        if (stableTicks >= 6 || attempts >= 24) {
            stopScholarshipSummaryPolling();
        }
    }, 500);
}

function attachScholarshipInteractionListener() {
    if (scholarshipSummaryListenerActive) return;
    scholarshipSummaryListenerActive = true;

    document.addEventListener('click', (event) => {
        if (!scholarshipSummaryEnabled || !location.href.includes('/finances/overview/scholarships')) return;

        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;

        const btn = target.closest('button');
        const btnText = btn ? btn.textContent.trim().toLowerCase() : '';
        if (
            target.closest('mat-option') ||
            target.closest('#filter-table') ||
            (btn && (btnText.includes('továbbiak betöltése') || btnText.includes('load more') || btnText.includes('szűrés') || btnText.includes('filter')))
        ) {
            setTimeout(pollScholarshipSummary, 400);
        }
    });
}

function startScholarshipSummary(isEnabled) {
    scholarshipSummaryEnabled = Boolean(isEnabled);

    if (!scholarshipSummaryEnabled) {
        stopScholarshipSummaryPolling();
        removeScholarshipSummary();
        return;
    }

    attachScholarshipInteractionListener();
    pollScholarshipSummary();
}
