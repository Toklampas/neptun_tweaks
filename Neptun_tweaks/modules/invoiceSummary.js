// modules/invoiceSummary.js

let invoiceSummaryInterval = null;
let invoiceSummaryListenerActive = false;
let invoiceSummaryEnabled = false;
let lastInvoiceSignature = '';

function removeInvoiceSummary() {
    const existing = document.getElementById('neptun-tweaks-invoice-summary');
    if (existing) {
        existing.remove();
    }
    lastInvoiceSignature = '';
}

function stopInvoiceSummaryPolling() {
    if (invoiceSummaryInterval) {
        clearInterval(invoiceSummaryInterval);
        invoiceSummaryInterval = null;
    }
}

function findInvoiceAmountColumn(table) {
    const headerCells = Array.from(table.querySelectorAll('thead th, mat-header-cell, th[role="columnheader"]'));
    for (let i = 0; i < headerCells.length; i++) {
        const text = headerCells[i].textContent.trim().toLowerCase();
        if (text.includes('összeg') || text.includes('amount') || text.includes('sum')) {
            return i;
        }
    }
    return -1;
}

function hasMoreInvoiceRows() {
    const knownBtn = document.querySelector('neptun-invoices button#next-visible-button, neptun-invoices button#user-list-load-more, neptun-invoices button.load-more');
    if (knownBtn && knownBtn.offsetParent !== null) {
        return true;
    }

    const buttons = document.querySelectorAll('neptun-invoices button');
    for (const btn of buttons) {
        if (btn.offsetParent === null) continue;
        const text = btn.textContent.trim().toLowerCase();
        if (text.includes('továbbiak betöltése') || text.includes('load more')) {
            return true;
        }
    }
    return false;
}

function parseInvoiceAmount(rawText) {
    const cleaned = rawText.replace(/\u00a0/g, ' ').trim();
    const match = cleaned.match(/(-?[\d\s.,]+)\s*([A-Za-z€$£]+)?/);
    if (!match) return null;

    let numStr = match[1].replace(/\s+/g, '');
    // Handle comma as decimal separator when it looks like decimal (e.g. 1234,50)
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

function formatCurrencyAmount(value, currency) {
    const rounded = Math.round(value * 100) / 100;
    const isInt = Number.isInteger(rounded);
    const formatted = rounded.toLocaleString('hu-HU', {
        minimumFractionDigits: isInt ? 0 : 2,
        maximumFractionDigits: isInt ? 0 : 2
    });
    return `${formatted} ${currency}`;
}

// Core function — calculates and renders total invoice amounts.
// Returns true when rendered or confirmed empty, false if table isn't ready yet.
function renderInvoiceSummary() {
    if (!invoiceSummaryEnabled || !location.href.includes('/finances/invoices')) {
        removeInvoiceSummary();
        return true;
    }

    const table = document.querySelector('neptun-invoices table, neptun-invoices mat-table, neptun-invoices .mat-mdc-table');
    if (!table) {
        return false;
    }

    const amountIdx = findInvoiceAmountColumn(table);
    if (amountIdx === -1) {
        return false;
    }

    const rows = Array.from(table.querySelectorAll('tbody tr, mat-row'));
    if (rows.length === 0) {
        return false;
    }

    const totalsByCurrency = {};
    let parsedCount = 0;

    rows.forEach((row) => {
        const cells = row.querySelectorAll('td, mat-cell');
        if (cells.length <= amountIdx) return;

        const parsed = parseInvoiceAmount(cells[amountIdx].textContent);
        if (!parsed) return;

        if (!Object.prototype.hasOwnProperty.call(totalsByCurrency, parsed.currency)) {
            totalsByCurrency[parsed.currency] = 0;
        }
        totalsByCurrency[parsed.currency] += parsed.value;
        parsedCount++;
    });

    const currencies = Object.keys(totalsByCurrency).sort();
    if (currencies.length === 0) {
        removeInvoiceSummary();
        return true;
    }

    const isIncomplete = hasMoreInvoiceRows();
    const signature = currencies.map(c => `${c}:${Math.round(totalsByCurrency[c] * 100)}`).join('|')
        + `|count:${parsedCount}|incomplete:${isIncomplete}`;

    const existingBox = document.getElementById('neptun-tweaks-invoice-summary');
    if (existingBox && signature === lastInvoiceSignature) {
        return true;
    }

    lastInvoiceSignature = signature;

    const dataTable = table.closest('neptun-data-table') || table;
    const parent = dataTable.parentElement;
    if (!parent) return false;

    const box = existingBox || document.createElement('div');
    box.id = 'neptun-tweaks-invoice-summary';
    box.textContent = '';

    const row = document.createElement('div');
    row.className = 'neptun-tweaks-invoice-row';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'neptun-tweaks-invoice-title-group';

    const title = document.createElement('span');
    title.className = 'neptun-tweaks-invoice-title';
    title.textContent = 'Számlák összesítése';

    const countBadge = document.createElement('span');
    countBadge.className = 'neptun-tweaks-invoice-count';
    countBadge.textContent = `${parsedCount} db számla`;

    titleGroup.append(title, countBadge);

    const totalsGroup = document.createElement('div');
    totalsGroup.className = 'neptun-tweaks-invoice-totals';

    currencies.forEach((currency) => {
        const badge = document.createElement('span');
        badge.className = 'neptun-tweaks-invoice-total';
        badge.textContent = formatCurrencyAmount(totalsByCurrency[currency], currency);
        totalsGroup.append(badge);
    });

    row.append(titleGroup, totalsGroup);
    box.append(row);

    if (isIncomplete) {
        const warning = document.createElement('div');
        warning.className = 'neptun-tweaks-invoice-warning';
        warning.textContent = '⚠ Nem teljes az adatsor — kattints a „Továbbiak betöltése” gombra a maradék számlák betöltéséhez!';
        box.append(warning);
    }

    if (!existingBox) {
        parent.insertBefore(box, dataTable);
        console.log('Neptun Tweaks: Invoice summary rendered.');
    }

    return true;
}

function pollInvoiceSummary() {
    stopInvoiceSummaryPolling();
    if (!invoiceSummaryEnabled || !location.href.includes('/finances/invoices')) {
        removeInvoiceSummary();
        return;
    }

    let attempts = 0;
    let stableTicks = 0;
    let prevSig = '';

    renderInvoiceSummary();

    invoiceSummaryInterval = setInterval(() => {
        attempts++;
        if (!invoiceSummaryEnabled || !location.href.includes('/finances/invoices')) {
            stopInvoiceSummaryPolling();
            removeInvoiceSummary();
            return;
        }

        const done = renderInvoiceSummary();
        if (done && lastInvoiceSignature === prevSig && lastInvoiceSignature !== '') {
            stableTicks++;
        } else {
            prevSig = lastInvoiceSignature;
            stableTicks = 0;
        }

        if (stableTicks >= 6 || attempts >= 24) {
            stopInvoiceSummaryPolling();
        }
    }, 500);
}

function attachInvoiceInteractionListener() {
    if (invoiceSummaryListenerActive) return;
    invoiceSummaryListenerActive = true;

    document.addEventListener('click', (event) => {
        if (!invoiceSummaryEnabled || !location.href.includes('/finances/invoices')) return;

        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;

        const isOption = target.closest('mat-option');
        const isFilterBtn = target.closest('#filter-table');
        const btn = target.closest('button');
        const btnText = btn ? btn.textContent.trim().toLowerCase() : '';
        const isLoadMoreOrFilter = btn && (
            btnText.includes('továbbiak betöltése') ||
            btnText.includes('load more') ||
            btnText.includes('szűrés') ||
            btnText.includes('filter')
        );

        if (isOption || isFilterBtn || isLoadMoreOrFilter) {
            setTimeout(pollInvoiceSummary, 400);
        }
    });
}

function startInvoiceSummary(isEnabled) {
    invoiceSummaryEnabled = Boolean(isEnabled);

    if (!invoiceSummaryEnabled) {
        stopInvoiceSummaryPolling();
        removeInvoiceSummary();
        return;
    }

    attachInvoiceInteractionListener();
    pollInvoiceSummary();
}
