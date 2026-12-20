/* Turns the sprite rigs into picture files.
   Run from the repo folder:   node sprites/export-sprites.js gnome,jackalope [outDir]
   Makes, for each creature:
     sprites/sheets/<key>.png         clean sheet for the game: 512 x 2048, 4 frames across x 16 rows (4 moves x 4 directions), 128 px each
     <outDir>/<key>-poster.png        a labeled poster like Trevor's reference
   and <outDir>/preview.gif (or the name you give 3rd)          a short animation of all the creatures you listed.
   Needs: Playwright (already on this computer) and ffmpeg (for the GIF). */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const keys = (process.argv[2] || 'gnome,jackalope').split(',');
const outDir = path.resolve(process.argv[3] || path.join(root, 'sprites', 'preview'));
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.join(root, 'sprites', 'sheets'), { recursive: true });

// A tiny web server, because the maker page reads index.html for the game's colors.
const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.end(fs.readFileSync(file));
}).listen(0);

(async () => {
    const base = `http://localhost:${server.address().port}/sprites/maker.html?only=${keys.join(',')}`;
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });

    // 1) posters + clean sheets
    await page.goto(base);
    await page.waitForFunction(() => window.ready);
    await page.evaluate(() => document.fonts.ready);
    for (const key of keys) {
        await page.locator('#poster-' + key).screenshot({ path: path.join(outDir, `${key}-poster.png`) });
        // the game sheet is taken at normal size (1x) on its own page, so it comes out exactly 512 x 512
        const p1 = await browser.newPage({ viewport: { width: 512, height: 2048 }, deviceScaleFactor: 1 });
        await p1.goto(base);
        await p1.waitForFunction(() => window.ready);
        await p1.evaluate((k) => {
            document.body.style.background = 'transparent';
            document.querySelectorAll('#posters, h1, p.note').forEach(el => el.remove());
            const d = document.createElement('div');
            d.id = 'sheet'; d.style.cssText = 'position:fixed;left:0;top:0;width:512px;height:2048px';
            d.innerHTML = window.sheetSVG(k);
            document.body.appendChild(d);
        }, key);
        await p1.locator('#sheet').screenshot({ path: path.join(root, 'sprites', 'sheets', `${key}.png`), omitBackground: true });
        await p1.close();
    }

    // 2) GIF: record 2 seconds at 24 frames per second, then let ffmpeg glue the pictures together
    const g = await browser.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 1 });
    await g.goto(base + '&gif');
    await g.waitForFunction(() => window.ready);
    await g.evaluate(() => document.fonts.ready);
    const tmp = fs.mkdtempSync('/tmp/gif-');
    const last = await g.locator('.poster').last().boundingBox();
    const clip = { x: 0, y: 0, width: Math.ceil(last.x + last.width + 14), height: Math.ceil(last.y + last.height + 14) };
    for (let t = 0; t < 48; t++) {
        await g.evaluate((tick) => window.showTick(tick), t);
        await g.screenshot({ path: path.join(tmp, `f${String(t).padStart(3, '0')}.png`), clip });
    }
    await browser.close();
    server.close();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '24', '-i', path.join(tmp, 'f%03d.png'),
        '-vf', 'split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none', '-loop', '0',
        path.join(outDir, process.argv[4] || 'preview.gif')]);
    console.log('done ->', outDir);
})();
