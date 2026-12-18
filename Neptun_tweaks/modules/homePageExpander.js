// modules/homePageExpander.js

// Function that finds and clicks collapsed menus that haven't been auto-expanded yet
function expandMenus() {
    const collapsedHeaders = document.querySelectorAll('mat-expansion-panel-header[aria-expanded="false"]:not([data-neptun-tweaks-expanded])');

    if (collapsedHeaders.length > 0) {
        collapsedHeaders.forEach(header => {
            header.setAttribute('data-neptun-tweaks-expanded', 'true');
            header.click();
        });
        return true;
    }
    return false;
}