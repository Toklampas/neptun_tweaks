// modules/imscSummary.js

let imscSummaryInterval = null;
let imscSummaryListenerActive = false;
let imscSummaryEnabled = false;
let lastImscSignature = '';

function removeImscSummary() {
    const existing = document.getElementById('neptun-tweaks-imsc-summary');
    if (existing) {
        existing.remove();
    }
    lastImscSignature = '';
}

function stopImscSummaryPolling() {
    if (imscSummaryInterval) {
        clearInterval(imscSummaryInterval);
        imscSummaryInterval = null;
    }
}

function findImscColumns(table) {
    const headerCells = Array.from(table.querySelectorAll('thead th, mat-header-cell, th[role="columnheader"]'));
    let semesterIdx = -1;
    let pointsIdx = -1;

    headerCells.forEach((cell, index) => {
        const text = cell.textContent.trim().toLowerCase();
        if (semesterIdx === -1 && (text.includes('félév') || text.includes('semester') || text.includes('term'))) {
            semesterIdx = index;
        }
        if (pointsIdx === -1 && text.includes('imsc')) {
            pointsIdx = index;
        }
    });

    if (semesterIdx === -1 || pointsIdx === -1) {
        return null;
    }
    return { semesterIdx, pointsIdx };
}

function hasMoreQueryRows() {
    const knownBtn = document.querySelector('neptun-queries button#next-visible-button, neptun-queries button#user-list-load-more, neptun-queries button.load-more');
    if (knownBtn && knownBtn.offsetParent !== null) {
        return true;
    }

    const buttons = document.querySelectorAll('neptun-queries button');
    for (const btn of buttons) {
        if (btn.offsetParent === null) continue;
        const text = btn.textContent.trim().toLowerCase();
        if (text.includes('továbbiak betöltése') || text.includes('load more')) {
            return true;
        }
    }
    return false;
}

function formatImscPoints(value) {
    const rounded = Math.round(value * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, '');
}

// Core function — calculates and renders per-semester IMSc point totals.
// Returns true when rendered or confirmed not an IMSc table, false if table isn't ready yet.
function renderImscSummary() {
    if (!imscSummaryEnabled || !location.href.includes('/informations/queries')) {
        removeImscSummary();
        return true;
    }

    const table = document.querySelector('neptun-queries table, neptun-queries mat-table, neptun-queries .mat-mdc-table');
    if (!table) {
        return false;
    }

    const cols = findImscColumns(table);
    if (!cols) {
        // Another query is currently shown — remove our summary if present
        removeImscSummary();
        return true;
    }

    const rows = Array.from(table.querySelectorAll('tbody tr, mat-row'));
    if (rows.length === 0) {
        return false;
    }

    const semesterTotals = {};
    let grandTotal = 0;

    rows.forEach((row) => {
        const cells = row.querySelectorAll('td, mat-cell');
        if (cells.length <= Math.max(cols.semesterIdx, cols.pointsIdx)) return;

        const semester = cells[cols.semesterIdx].textContent.trim();
        const rawPoints = cells[cols.pointsIdx].textContent.trim().replace(',', '.');
        const points = parseFloat(rawPoints);

        if (!semester || isNaN(points)) return;

        if (!Object.prototype.hasOwnProperty.call(semesterTotals, semester)) {
            semesterTotals[semester] = 0;
        }
        semesterTotals[semester] += points;
        grandTotal += points;
    });

    const semesters = Object.keys(semesterTotals).sort();
    if (semesters.length === 0) {
        removeImscSummary();
        return true;
    }

    const isIncomplete = hasMoreQueryRows();
    const signature = semesters.map(s => `${s}:${formatImscPoints(semesterTotals[s])}`).join('|')
        + `|total:${formatImscPoints(grandTotal)}|incomplete:${isIncomplete}`;
    const existingBox = document.getElementById('neptun-tweaks-imsc-summary');
    if (existingBox && signature === lastImscSignature) {
        return true;
    }

    lastImscSignature = signature;

    const dataTable = table.closest('neptun-data-table') || table;
    const parent = dataTable.parentElement;
    if (!parent) return false;

    const box = existingBox || document.createElement('div');
    box.id = 'neptun-tweaks-imsc-summary';
    box.textContent = '';

    const header = document.createElement('div');
    header.className = 'neptun-tweaks-imsc-header';

    const title = document.createElement('span');
    title.className = 'neptun-tweaks-imsc-title';
    title.textContent = 'IMSc pontok félévenként';

    const totalBadge = document.createElement('span');
    totalBadge.className = 'neptun-tweaks-imsc-total';
    totalBadge.textContent = `Összesen: ${formatImscPoints(grandTotal)} pont`;

    header.append(title, totalBadge);

    const list = document.createElement('div');
    list.className = 'neptun-tweaks-imsc-list';

    semesters.forEach((semester) => {
        const item = document.createElement('div');
        item.className = 'neptun-tweaks-imsc-item';

        const semLabel = document.createElement('span');
        semLabel.className = 'neptun-tweaks-imsc-semester';
        semLabel.textContent = semester;

        const ptsLabel = document.createElement('span');
        ptsLabel.className = 'neptun-tweaks-imsc-points';
        ptsLabel.textContent = `${formatImscPoints(semesterTotals[semester])} pont`;

        item.append(semLabel, ptsLabel);
        list.append(item);
    });

    box.append(header, list);

    if (isIncomplete) {
        const warning = document.createElement('div');
        warning.className = 'neptun-tweaks-imsc-warning';
        warning.textContent = '⚠ Nem teljes az adatsor — kattints a „Továbbiak betöltése” gombra a maradék sorok betöltéséhez!';
        box.append(warning);
    }

    if (!existingBox) {
        parent.insertBefore(box, dataTable);
        console.log('Neptun Tweaks: IMSc summary rendered.');
    }

    return true;
}

function pollImscSummary() {
    stopImscSummaryPolling();
    if (!imscSummaryEnabled || !location.href.includes('/informations/queries')) {
        removeImscSummary();
        return;
    }

    let attempts = 0;
    let stableTicks = 0;
    let prevSig = '';

    renderImscSummary();

    imscSummaryInterval = setInterval(() => {
        attempts++;
        if (!imscSummaryEnabled || !location.href.includes('/informations/queries')) {
            stopImscSummaryPolling();
            removeImscSummary();
            return;
        }

        const done = renderImscSummary();
        if (done && lastImscSignature === prevSig && lastImscSignature !== '') {
            stableTicks++;
        } else {
            prevSig = lastImscSignature;
            stableTicks = 0;
        }

        // Stop after 6 stable ticks (3s) so late-loaded rows from "Load more" are included,
        // or after 24 attempts (12s) max.
        if (stableTicks >= 6 || attempts >= 24) {
            stopImscSummaryPolling();
        }
    }, 500);
}

function attachImscInteractionListener() {
    if (imscSummaryListenerActive) return;
    imscSummaryListenerActive = true;

    document.addEventListener('click', (event) => {
        if (!imscSummaryEnabled || !location.href.includes('/informations/queries')) return;

        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;

        const isOption = target.closest('mat-option');
        const isFilterBtn = target.closest('#filter-table');
        const btn = target.closest('button');
        const btnText = btn ? btn.textContent.trim().toLowerCase() : '';
        const isLoadMore = btn && (btnText.includes('továbbiak betöltése') || btnText.includes('load more') || btnText.includes('szűrés'));

        if (isOption || isFilterBtn || isLoadMore) {
            setTimeout(pollImscSummary, 400);
        }
    });
}

function startImscSummary(isEnabled) {
    imscSummaryEnabled = Boolean(isEnabled);

    if (!imscSummaryEnabled) {
        stopImscSummaryPolling();
        removeImscSummary();
        return;
    }

    attachImscInteractionListener();
    pollImscSummary();
}
