/* Style checker: tests every creature against the rules in style-rules.js and
   makes "lineup" pictures so you can SEE whether a set looks right together.
   Run from the repo folder:   node sprites/check-style.js [outDir]
   Prints a report, and saves <outDir>/lineup-cute.png and <outDir>/lineup-realistic.png
   (all creatures standing side by side, same scale).
   Exit code 1 = at least one rule is broken. */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const outDir = path.resolve(process.argv[2] || path.join(root, 'sprites', 'preview'));
fs.mkdirSync(outDir, { recursive: true });

const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.end(fs.readFileSync(file));
}).listen(0);

(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1800, height: 900 } });
    await page.goto(`http://localhost:${server.address().port}/sprites/maker.html?only=none`);
    await page.addScriptTag({ path: path.join(__dirname, 'style-rules.js') });
    await page.waitForFunction(() => window.ready);

    const report = await page.evaluate(() => {
        const NS = 'http://www.w3.org/2000/svg';
        const results = [];
        const measure = (key, dir) => {
            const s = document.createElementNS(NS, 'svg');
            s.setAttribute('viewBox', '-16 -22 96 94');
            s.style.cssText = 'position:absolute;left:0;top:0;width:200px;height:200px';
            s.innerHTML = drawFrame(key, 'Idle', 0, dir);
            document.body.appendChild(s);
            const g = s.querySelector(':scope > g');           // the creature (the shadow is an ellipse, effects come after)
            const b = g.getBBox();
            s.remove();
            return { height: +b.height.toFixed(1), width: +b.width.toFixed(1), bottom: +(b.y + b.height).toFixed(1) };
        };
        Object.keys(RIGS).forEach(key => {
            const rig = RIGS[key];
            const style = key.endsWith('-real') ? 'realistic' : 'cute';
            const rules = STYLE_RULES[style];
            const errors = [], warnings = [];
            const line = rig.outline || '#2b2140', width = rig.stroke || 2.5;
            if (!rules.outlines.includes(line)) errors.push(`outline ${line} is not a ${style} outline color`);
            if (width < rules.stroke[0] || width > rules.stroke[1]) errors.push(`outline width ${width} should be ${rules.stroke.join('-')}`);
            const twin = style === 'cute' ? key + '-real' : key.replace(/-real$/, '');
            if (!RIGS[twin]) warnings.push(`has no ${style === 'cute' ? 'realistic' : 'cute'} twin (${twin})`);
            const sizes = {};
            STYLE_RULES.views.forEach(v => {
                const view = rig.views && rig.views[v];
                if (!view) { errors.push(`missing ${v} view`); return; }
                [...STYLE_RULES.moves, rig.special].forEach(m => {
                    const frames = view.poses[m];
                    if (!frames) errors.push(`${v}: missing move ${m}`);
                    else if (frames.length !== STYLE_RULES.framesPerMove) errors.push(`${v} ${m}: has ${frames.length} frames, needs ${STYLE_RULES.framesPerMove}`);
                });
                // colors: the wrong style's gradients make a creature look out of place
                const markup = view.parts.map(p => [p.svg, p.under, p.over, p.shine].join('')).join('');
                const fills = markup.match(/url\(#[a-z]-/g) || [];
                const wrong = fills.filter(f => f !== rules.fillPrefix);
                if (wrong.length) warnings.push(`${v}: ${wrong.length} of ${fills.length} shaded colors come from the other style (${[...new Set(wrong)].join(', ')}...)`);
                const dir = { front: 'Down', side: 'Left', back: 'Up' }[v];
                const m = measure(key, dir);
                sizes[v] = m;
                // size = the longer side, so wide-and-low creatures (beetles) are measured fairly against tall ones
                const size = Math.max(m.height, m.width);
                if (size < rules.height[0] || size > rules.height[1]) warnings.push(`${v}: ${size} units at its longest side, the set uses ${rules.height.join('-')}`);
                if (m.bottom < rules.feetY[0] || m.bottom > rules.feetY[1]) warnings.push(`${v}: feet at y ${m.bottom}, the set uses ${rules.feetY.join('-')}`);
            });
            results.push({ key, style, errors, warnings, sizes });
        });
        return results;
    });

    // lineups: every creature of one style standing in a row, Idle, facing down and left
    for (const style of ['cute', 'realistic']) {
        const keys = report.filter(r => r.style === style).map(r => r.key);
        await page.evaluate(({ keys, style }) => {
            document.querySelectorAll('#lineup').forEach(e => e.remove());
            const box = document.createElement('div');
            box.id = 'lineup';
            box.style.cssText = 'position:absolute;left:0;top:0;padding:16px;background:#fbf6ec;font-family:Fredoka,sans-serif;display:flex;gap:10px;align-items:flex-end';
            box.innerHTML = `<div style="writing-mode:vertical-rl;transform:rotate(180deg);font-size:20px;color:#1f4d33">${style === 'cute' ? 'Cute' : 'Realistic'} set</div>` +
                keys.map(k => `<div style="text-align:center;background:#fff;border-radius:12px;padding:6px 4px">
                    <svg viewBox="-16 -22 96 94" width="120" height="118">${drawFrame(k, 'Idle', 0, 'Down')}</svg>
                    <svg viewBox="-16 -22 96 94" width="120" height="118">${drawFrame(k, 'Idle', 0, 'Left')}</svg>
                    <div style="font-size:15px">${RIGS[k].name}</div></div>`).join('');
            document.body.appendChild(box);
        }, { keys, style });
        await page.locator('#lineup').screenshot({ path: path.join(outDir, `lineup-${style}.png`) });
    }
    await browser.close();
    server.close();

    let bad = 0;
    for (const r of report) {
        const mark = r.errors.length ? '✗' : r.warnings.length ? '!' : '✓';
        console.log(`${mark} ${r.key} (${r.style})  sizes: ${Object.entries(r.sizes).map(([v, s]) => `${v} ${s.height}h/feet ${s.bottom}`).join(', ')}`);
        r.errors.forEach(e => console.log('    ERROR  ' + e));
        r.warnings.forEach(w => console.log('    check  ' + w));
        bad += r.errors.length;
    }
    console.log(`\nLineups saved in ${outDir}`);
    process.exit(bad ? 1 : 0);
})();
