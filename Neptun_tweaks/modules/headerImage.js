// modules/headerImage.js

function isLightHexColor(hex) {
    if (!hex || typeof hex !== 'string') return false;
    const clean = hex.trim().replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(clean)) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6;
}

function setHeaderImage(bgType, imageUrl, bgPositionY, bgColor) {
    const bgWrapper = document.querySelector('div.primary-bg-wrapper');
    
    if (bgWrapper && !bgWrapper.hasAttribute('data-image-set')) {
        bgWrapper.setAttribute('data-image-set', 'true');
        bgWrapper.setAttribute('data-bg-type', bgType);
        
        if (bgType === 'color') {
            bgWrapper.style.backgroundImage = 'none';
            bgWrapper.style.backgroundColor = bgColor;
            document.body.classList.toggle('neptun-tweaks-light-bg', isLightHexColor(bgColor));
        } else {
            bgWrapper.style.backgroundImage = `url(${imageUrl})`;
            bgWrapper.style.backgroundSize = 'cover';    
            bgWrapper.style.backgroundPosition = `center ${bgPositionY}%`; 
            bgWrapper.style.backgroundRepeat = 'no-repeat';
            bgWrapper.style.backgroundColor = 'transparent';
            document.body.classList.remove('neptun-tweaks-light-bg');
        }
        
        // Toggle body class — CSS handles greeting text + version link colors
        document.body.classList.add('neptun-tweaks-custom-bg');
        
        return true; 
    }
    
    return bgWrapper && bgWrapper.hasAttribute('data-image-set'); 
}

let headerImageInterval = null;

function stopHeaderImageTweaks() {
    if (headerImageInterval) {
        clearInterval(headerImageInterval);
        headerImageInterval = null;
    }
}

function startHeaderImageTweaks(bgType, customImageUrl, bgPositionY, bgColor) {
    stopHeaderImageTweaks();
    if (bgType === 'image' && !customImageUrl) return;

    let attempts = 0;
    let stableTicks = 0;

    if (setHeaderImage(bgType, customImageUrl, bgPositionY, bgColor)) {
        stableTicks = 1;
    }

    headerImageInterval = setInterval(() => {
        attempts++;
        if (!location.href.includes('/dashboard')) {
            stopHeaderImageTweaks();
            return;
        }

        if (setHeaderImage(bgType, customImageUrl, bgPositionY, bgColor)) {
            stableTicks++;
        } else {
            stableTicks = 0;
        }

        // Wait for 4 consecutive stable ticks (2s) so Angular DOM swaps don't drop the background,
        // or stop after 24 attempts (12s) max.
        if (stableTicks >= 4 || attempts >= 24) {
            stopHeaderImageTweaks();
        }
    }, 500);
}

// Live Update Function
window.updateLiveBackground = function(isEnabled, bgType, imageUrl, bgPositionY, bgColor) {
    const bgWrapper = document.querySelector('div.primary-bg-wrapper');

    if (!bgWrapper) return;

    if (isEnabled) {
        // Force the setter to run again by removing the attribute
        bgWrapper.removeAttribute('data-image-set');
        setHeaderImage(bgType, imageUrl, bgPositionY, bgColor);
    } else {
        // Strip custom styles away
        bgWrapper.removeAttribute('data-image-set');
        bgWrapper.removeAttribute('data-bg-type');
        bgWrapper.style.backgroundImage = '';
        bgWrapper.style.backgroundColor = ''; 
        
        // Remove body classes — CSS reverts greeting text + version link colors
        document.body.classList.remove('neptun-tweaks-custom-bg');
        document.body.classList.remove('neptun-tweaks-light-bg');
    }
}