// modules/transactionHighlighter.js

let txHighlightInterval = null;
let txHighlightListenerActive = false;

function stopTransactionHighlighter() {
    if (txHighlightInterval) {
        clearInterval(txHighlightInterval);
        txHighlightInterval = null;
    }
}

// Tags scholarship rows on the Transactions page with a CSS class so content.css can style them.
// Returns true if rows were processed, false if table isn't ready yet.
function highlightScholarshipRows() {
    if (!location.href.includes('/finances/overview/transactions')) {
        return true;
    }

    const rows = document.querySelectorAll('neptun-previous-transactions tbody tr.table-row');
    if (rows.length === 0) {
        return false;
    }

    rows.forEach((row) => {
        if (row.classList.contains('neptun-tweaks-scholarship-row')) return;
        const firstCell = row.querySelector('td:first-child');
        if (!firstCell) return;

        const text = firstCell.textContent.trim().toLowerCase();
        if (text.includes('ösztöndíj') || text.includes('scholarship')) {
            row.classList.add('neptun-tweaks-scholarship-row');
        }
    });

    return true;
}

function pollTransactionHighlighter() {
    stopTransactionHighlighter();
    if (!location.href.includes('/finances/overview/transactions')) return;

    let attempts = 0;
    let prevRowCount = -1;
    let stableTicks = 0;

    highlightScholarshipRows();

    txHighlightInterval = setInterval(() => {
        attempts++;
        if (!location.href.includes('/finances/overview/transactions')) {
            stopTransactionHighlighter();
            return;
        }

        highlightScholarshipRows();
        const rowCount = document.querySelectorAll('neptun-previous-transactions tbody tr.table-row').length;

        if (rowCount > 0 && rowCount === prevRowCount) {
            stableTicks++;
        } else {
            prevRowCount = rowCount;
            stableTicks = 0;
        }

        if (stableTicks >= 6 || attempts >= 24) {
            stopTransactionHighlighter();
        }
    }, 500);
}

function attachTransactionListener() {
    if (txHighlightListenerActive) return;
    txHighlightListenerActive = true;

    document.addEventListener('click', (event) => {
        if (!location.href.includes('/finances/overview/transactions')) return;
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;

        const btn = target.closest('button');
        const btnText = btn ? btn.textContent.trim().toLowerCase() : '';
        if (
            target.closest('mat-option') ||
            target.closest('#filter-table') ||
            (btn && (btnText.includes('továbbiak betöltése') || btnText.includes('load more') || btnText.includes('szűrés')))
        ) {
            setTimeout(pollTransactionHighlighter, 400);
        }
    });
}

function startTransactionHighlighter() {
    attachTransactionListener();
    pollTransactionHighlighter();
}
