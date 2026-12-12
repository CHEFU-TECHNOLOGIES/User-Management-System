// Representative rendered text checks, not a complete accessibility certification.
module.exports = async function checkContrast(page) {
    return page.evaluate(() => {
        const selectors = ".metric-label,.metric-note,.user-name-link,.person-copy span,.status-pill,.role-badge,.page-subtitle,.nav-label,.nav-item,.button,.detail-muted,.user-profile-fields dt,.field-label small,.table-help";
        const rgb = (value) => (value.match(/[\d.]+/g) || []).map(Number);
        const luminance = (color) => color.slice(0, 3).map((value) => {
            value /= 255;
            return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
        }).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
        const failures = [];
        let checked = 0;
        for (const node of document.querySelectorAll(selectors)) {
            if (!node.getClientRects().length || node.closest('[aria-hidden="true"],[inert],:disabled')) continue;
            if (!node.textContent.trim()) continue;
            const style = getComputedStyle(node);
            if (style.visibility === "hidden") continue;
            let parent = node, background = [255, 255, 255];
            while (parent) {
                const color = rgb(getComputedStyle(parent).backgroundColor);
                if (color.length === 3 || color[3] === 1) { background = color; break; }
                parent = parent.parentElement;
            }
            const text = rgb(style.color), a = luminance(text), b = luminance(background);
            const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
            const threshold = parseFloat(style.fontSize) >= 24 || parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700 ? 3 : 4.5;
            checked++;
            if (ratio + .01 < threshold) failures.push({ text: node.textContent.trim().slice(0, 50), ratio: +ratio.toFixed(2), threshold });
        }
        return { checked, failures };
    });
};
