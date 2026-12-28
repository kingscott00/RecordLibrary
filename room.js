// The room around the records: paneling, carpet, lights, wall decorations, and hanging
// the artist posters into a collage that can be scrolled, dragged or tuned.
const Room = (() => {
    const $ = id => document.getElementById(id);
    const root = document.documentElement;
    const scroller = $('wallScroller');
    const list = $('artistList');
    const tuner = $('tuner');
    const shelf = $('shelf');
    let view = 'posters';

    // --- Shag carpet, one yarn at a time -----------------------------------
    const carpets = {};
    const carpetYarn = {
        day: { base: '#8a3a12', yarn: ['#c65a17', '#e07a22', '#a8460f', '#f09a3a', '#7a2f0d', '#d2691e', '#5e240a'] },
        night: { base: '#1d0838', yarn: ['#4a1180', '#6d1fb0', '#2b0b52', '#8c2bd6', '#3a0f6b', '#b13cf0', '#16052c'] }
    };

    function weaveCarpet(mode) {
        if (!carpets[mode]) {
            const size = 420;
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = size;
            const ctx = canvas.getContext('2d');
            const r = PosterArt.random('shag');
            const { base, yarn } = carpetYarn[mode];
            ctx.fillStyle = base;
            ctx.fillRect(0, 0, size, size);
            ctx.lineCap = 'round';
            for (let i = 0; i < 6500; i++) {
                const x = r.range(0, size), y = r.range(0, size);
                const angle = r.range(0.2, 2.6), length = r.range(10, 24), bend = r.range(-9, 9);
                ctx.strokeStyle = yarn[Math.min(yarn.length - 1, Math.floor(r() * yarn.length))];
                ctx.lineWidth = r.range(1.4, 3.4);
                // Repeat strands that cross an edge so the tile is seamless.
                for (const dx of x > size - 34 ? [0, -size] : x < 34 ? [0, size] : [0]) {
                    for (const dy of y > size - 34 ? [0, -size] : y < 34 ? [0, size] : [0]) {
                        ctx.beginPath();
                        ctx.moveTo(x + dx, y + dy);
                        ctx.quadraticCurveTo(x + dx + bend, y + dy + length / 2, x + dx + Math.cos(angle) * length, y + dy + Math.sin(angle) * length);
                        ctx.stroke();
                    }
                }
            }
            carpets[mode] = `url(${canvas.toDataURL('image/jpeg', 0.85)})`;
        }
        root.style.setProperty('--shag', carpets[mode]);
    }

    // --- Wood paneling, painted once so the wall scrolls smoothly -----------
    const panels = {};
    const wood = {
        day: { planks: ['#8a4d22', '#6f3a17', '#7d441d', '#925527', '#744019'], groove: '#2c1204', dark: '40,16,3', light: '214,142,78' },
        night: { planks: ['#2a1152', '#1f0b40', '#250e49', '#30145c', '#210c44'], groove: '#07010f', dark: '6,0,18', light: '122,70,200' }
    };

    function panelWall(mode) {
        if (!panels[mode]) {
            const width = 480, height = 640;
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            const r = PosterArt.random('paneling');
            const { planks, groove, dark, light } = wood[mode];
            let x = 0;
            [78, 54, 104, 62, 96, 86].forEach((w, i) => {
                ctx.save();
                ctx.beginPath();
                ctx.rect(x, 0, w, height);
                ctx.clip();
                ctx.fillStyle = planks[i % planks.length];
                ctx.fillRect(x, 0, w, height);
                for (let g = 0; g < w * 1.5; g++) {
                    const gx = x + r.range(-4, w + 4), sway = r.range(-5, 5);
                    const from = r.range(-300, height), to = from + r.range(140, 760);
                    ctx.strokeStyle = r() < 0.68 ? `rgba(${dark},${r.range(0.08, 0.4)})` : `rgba(${light},${r.range(0.05, 0.22)})`;
                    ctx.lineWidth = r.range(0.6, 3.4);
                    ctx.beginPath();
                    ctx.moveTo(gx, from);
                    ctx.bezierCurveTo(gx + sway, from + (to - from) * 0.3, gx - sway, from + (to - from) * 0.7, gx, to);
                    ctx.stroke();
                }
                if (i % 2) { // a knot
                    const ky = r.range(80, height - 80), kx = x + w * r.range(0.35, 0.65);
                    for (let k = 6; k > 0; k--) {
                        ctx.strokeStyle = `rgba(${dark},.4)`;
                        ctx.lineWidth = 1.6;
                        ctx.beginPath();
                        ctx.ellipse(kx, ky, k * 2.2, k * 5, 0, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                }
                ctx.fillStyle = groove;
                ctx.fillRect(x, 0, 3, height);
                ctx.fillStyle = `rgba(${light},.3)`;
                ctx.fillRect(x + 3, 0, 1.5, height);
                ctx.restore();
                x += w;
            });
            // Shade the top and bottom here: a separate CSS layer makes scrolling slow.
            const shade = ctx.createLinearGradient(0, 0, 0, height);
            shade.addColorStop(0, 'rgba(0,0,0,.36)');
            shade.addColorStop(0.22, 'rgba(0,0,0,0)');
            shade.addColorStop(0.74, 'rgba(0,0,0,0)');
            shade.addColorStop(1, 'rgba(0,0,0,.42)');
            ctx.fillStyle = shade;
            ctx.fillRect(0, 0, width, height);
            panels[mode] = `url(${canvas.toDataURL('image/jpeg', 0.88)})`;
        }
        root.style.setProperty('--panels', panels[mode]);
    }

    // --- Lights --------------------------------------------------------------
    function setBlacklight(on) {
        root.classList.toggle('blacklight', on);
        $('lightSwitch').setAttribute('aria-pressed', String(on));
        weaveCarpet(on ? 'night' : 'day');
        panelWall(on ? 'night' : 'day');
        try { localStorage.setItem('blacklight', on ? 'on' : 'off'); } catch (e) { /* private mode */ }
    }

    function hangLights() {
        const swag = 260;
        const colours = ['#ff4d3d', '#ffb01f', '#3ddc84', '#38b6ff', '#ff5fc4'];
        let html = '';
        for (let s = 0; s < Math.ceil(window.innerWidth / swag); s++) {
            for (let i = 0; i < 6; i++) {
                const t = (i + 0.5) / 6;
                const x = s * swag + t * swag;
                const y = 4 + 4 * 26 * t * (1 - t);
                html += `<i style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--bulb:${colours[(s * 6 + i) % 5]};animation-delay:${-((i * 7 + s * 3) % 10) * 0.31}s"></i>`;
            }
        }
        $('stringLights').innerHTML = html;
    }

    // --- Things on the wall between the posters -------------------------------
    const decorations = [
        {
            width: 1.15, height: 1.5, name: 'window', html: `<svg viewBox="0 0 230 300">
                <rect x="24" y="22" width="182" height="236" fill="#5a2f14"/><rect x="34" y="32" width="162" height="216" class="sky"/>
                ${[[60, 60], [90, 110], [120, 52], [170, 150], [50, 160], [140, 190], [75, 215], [180, 70], [105, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join('')}
                <circle cx="150" cy="96" r="24" fill="#fff3c4"/><circle cx="143" cy="90" r="5" fill="#e6d49a"/><circle cx="158" cy="104" r="3.5" fill="#e6d49a"/>
                <path d="M34 248V206L52 178L66 206L84 168L104 212L122 188L140 216L160 182L178 210L196 194V248Z" fill="#0a0d1f"/>
                <path d="M115 32V248M34 140H196" stroke="#5a2f14" stroke-width="8"/>
                <path d="M4 14H226" stroke="#c99335" stroke-width="7" stroke-linecap="round"/><circle cx="5" cy="14" r="8" fill="#e7b64d"/><circle cx="225" cy="14" r="8" fill="#e7b64d"/>
                <path d="M12 16H88C84 90 62 150 26 176L34 292H8Z" class="curtain"/><path d="M218 16H142C146 90 168 150 204 176L196 292H222Z" class="curtain"/>
                <path d="M28 18C28 80 24 130 16 170M52 18C50 80 40 120 24 160M202 18C202 80 206 130 214 170M178 18C180 80 190 120 206 160" fill="none" stroke="#000" stroke-width="3" opacity=".18"/>
                <path d="M10 170Q26 184 42 164M220 170Q204 184 188 164" fill="none" stroke="#f3b32c" stroke-width="6" stroke-linecap="round"/></svg>`
        },
        {
            width: 0.72, height: 1.75, name: 'guitar', html: `<svg viewBox="-50 -132 100 186"><circle cy="-119" r="5" fill="#c99335"/><path d="M-8 -96Q0 -128 8 -96" fill="none" stroke="#c99335" stroke-width="3"/>${PosterArt.guitar('f1', 'f3', 'f0')}</svg>`
        },
        {
            width: 0.85, height: 1.8, name: 'plant', html: `<svg viewBox="0 0 160 330">
                <circle cx="80" cy="8" r="6" fill="#c99335"/><path d="M80 10L46 150M80 10L114 150M80 10V150" stroke="#e9d8b0" stroke-width="4"/>
                <path d="M46 150L80 214L114 150M80 214V300" stroke="#e9d8b0" stroke-width="4" fill="none"/><path d="M80 214L68 312M80 214L92 312M80 214L76 318M80 214L86 318" stroke="#e9d8b0" stroke-width="3"/>
                <path d="M36 146H124L112 200Q80 214 48 200Z" fill="#c9562a"/><path d="M36 146H124L121 160H39Z" fill="#8f3515"/>
                <g fill="none" stroke-width="5" stroke-linecap="round" class="leafy">
                <path d="M60 146C20 120 6 160 14 218M72 146C40 100 22 100 30 262M100 146C140 116 156 150 146 232M90 146C120 92 142 110 132 280M80 146C60 90 50 84 34 96M84 146C104 92 118 84 132 92"/></g>
                ${[[14, 218], [12, 186], [18, 156], [30, 262], [27, 226], [28, 190], [34, 96], [50, 100], [146, 232], [149, 196], [142, 156], [132, 280], [135, 244], [135, 206], [132, 92], [112, 98], [30, 140], [128, 136]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="7.5" class="leaf" transform="rotate(${i % 2 ? 38 : -38} ${x} ${y})"/>`).join('')}</svg>`
        },
        {
            width: 0.95, height: 0.95, name: 'clock', html: `<svg viewBox="-100 -100 200 200">
                ${Array.from({ length: 24 }, (_, i) => `<path d="M-4 -44L0 ${i % 2 ? -72 : -97}L4 -44Z" fill="${i % 2 ? '#c98a2b' : '#f2c14b'}" transform="rotate(${i * 15})"/>`).join('')}
                <circle r="48" fill="#5a2a10"/><circle r="42" fill="#f8e7bd"/>
                ${Array.from({ length: 12 }, (_, i) => `<path d="M0 -38V-32" stroke="#5a2a10" stroke-width="3" transform="rotate(${i * 30})"/>`).join('')}
                <path class="hour-hand" d="M0 5V-20" stroke="#3a1608" stroke-width="5" stroke-linecap="round"/><path class="minute-hand" d="M0 6V-31" stroke="#3a1608" stroke-width="3" stroke-linecap="round"/><circle r="4" fill="#d6451e"/></svg>`
        }
    ];

    // Stickers slapped into the gaps between posters.
    const stickerPrints = [
        '<circle r="46" fill="#ffd23b"/><circle cx="-15" cy="-12" r="5.5" fill="#2a1006"/><circle cx="15" cy="-12" r="5.5" fill="#2a1006"/><path d="M-26 8Q0 42 26 8" fill="none" stroke="#2a1006" stroke-width="6" stroke-linecap="round"/>',
        '<circle r="46" class="f1"/><g fill="none" class="s3" stroke-width="8"><circle r="34"/><path d="M0 -34V34M0 0L-24 24M0 0L24 24"/></g>',
        '<path d="M0 -48L14 -16L48 -14L22 8L31 42L0 23L-31 42L-22 8L-48 -14L-14 -16Z" class="f2 s3" stroke-width="5" stroke-linejoin="round"/>',
        '<path d="M8 -48L-30 8H-6L-14 48L30 -12H6L24 -48Z" class="f4 s3" stroke-width="5" stroke-linejoin="round"/>',
        '<path d="M-46 28A46 46 0 0 1 46 28H-46Z" class="f1"/><path d="M-34 28A34 34 0 0 1 34 28Z" class="f2"/><path d="M-22 28A22 22 0 0 1 22 28Z" class="f4"/><path d="M-10 28A10 10 0 0 1 10 28Z" class="f3"/>',
        '<ellipse rx="48" ry="32" class="f4"/><ellipse rx="42" ry="26" fill="none" class="s3" stroke-width="3"/><text y="10" text-anchor="middle" font-family="Shrikhand" font-size="30" class="f3">Prog</text>',
        '<rect x="-46" y="-28" width="92" height="56" rx="8" class="f2"/><text y="-2" text-anchor="middle" font-family="Righteous" font-size="25" class="f0">7/8</text><text y="19" text-anchor="middle" font-family="Righteous" font-size="17" class="f0">TIME</text>',
        '<circle r="46" fill="#151210"/><circle r="38" fill="none" stroke="#3a3430" stroke-width="2"/><circle r="29" fill="none" stroke="#3a3430" stroke-width="2"/><circle r="19" class="f1"/><circle r="4" class="f3"/>',
        '<path d="M-44 6Q-42 -44 0 -46Q42 -44 44 6Q0 -10 -44 6Z" class="f1"/><path d="M-12 0L-9 44H11L12 0Q0 -5 -12 0Z" class="f3"/><circle cx="-20" cy="-16" r="7" class="f3"/><circle cx="6" cy="-30" r="8" class="f3"/><circle cx="24" cy="-10" r="6" class="f3"/>',
        '<path d="M0 42C-60 2 -40 -46 -12 -36Q-3 -32 0 -22Q3 -32 12 -36C40 -46 60 2 0 42Z" class="f4 s3" stroke-width="5"/>'
    ];

    function addSticker(x, y, size, seed) {
        const r = PosterArt.random('sticker' + seed);
        const el = document.createElement('li');
        el.className = `decor wall-sticker pal-${r.int(0, 9)}`;
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = `<svg viewBox="-52 -52 104 104">${stickerPrints[seed % stickerPrints.length]}</svg>`;
        el.style.cssText = `width:${size.toFixed(0)}px;height:${size.toFixed(0)}px;transform:translate(${x.toFixed(0)}px,${y.toFixed(0)}px) rotate(${r.int(-24, 24)}deg)`;
        list.appendChild(el);
    }

    function setClock() {
        const now = new Date();
        const minutes = now.getMinutes();
        const hours = now.getHours() % 12 + minutes / 60;
        document.querySelectorAll('.hour-hand').forEach(el => el.setAttribute('transform', `rotate(${hours * 30})`));
        document.querySelectorAll('.minute-hand').forEach(el => el.setAttribute('transform', `rotate(${minutes * 6})`));
    }

    // --- Lettering that fits its poster ----------------------------------------
    const ruler = document.createElement('canvas').getContext('2d');

    function wrap(words, font, size, maxWidth) {
        ruler.font = `${size}px "${font}"`;
        const space = ruler.measureText(' ').width;
        let lines = 1, x = 0;
        for (const word of words) {
            const w = ruler.measureText(word).width;
            if (w > maxWidth) return Infinity;
            if (x && x + space + w > maxWidth) { lines++; x = w; } else { x += (x ? space : 0) + w; }
        }
        return lines;
    }

    function fitText(text, font, width, height, max, min = 9) {
        const words = text.split(/\s+/);
        for (let size = Math.floor(max); size > min; size--) {
            if (wrap(words, font, size, width) * size * 1.04 <= height) return size;
        }
        return min;
    }

    // --- Making one poster -------------------------------------------------------
    // Discogs adds numbers like "(2)" to tell same-named artists apart, and
    // classical entries list everyone who played. Tidy that up for the poster;
    // the album notes still show the full original credit.
    function posterWords(artist, folder) {
        const clean = artist.replace(/\s\(\d+\)/g, '').replace(/\s+/g, ' ');
        if (folder === 'Classical' || clean.length > 40) {
            const split = clean.match(/^(.{4,}?)(?:\s*[,/:]\s+|\s+[-–−/]\s+|\s+(?=With The |And His |And Ferrante))(.+)$/);
            if (split) return { headline: split[1], support: split[2] };
        }
        return { headline: clean, support: '' };
    }

    // A photo printed in the poster's own inks: two stencils over a pale ground,
    // so it changes colour with the blacklight like everything else.
    function photoPrint({ file, focus = '50% 30%' }) {
        const ink = layer => `<i class="ink-${layer}" style="-webkit-mask-image:url('photos/${file}-${layer}.webp');mask-image:url('photos/${file}-${layer}.webp');-webkit-mask-position:${focus};mask-position:${focus}"></i>`;
        return `<span class="art photo-print" aria-hidden="true">${ink('mid')}${ink('dark')}</span>`;
    }

    function makePoster({ artist, albums }) {
        const count = albums.length;
        const folder = albums[0].CollectionFolder;
        const style = PosterArt.pickStyle(artist, folder);
        const words = posterWords(artist, folder);
        const r = style.r;

        const photo = BandPhotos[artist];
        let form = 'poster';
        if (count === 1 && !photo) {
            const roll = r();
            if (words.support) form = roll < 0.6 ? 'ticket' : 'poster';
            else if (roll < 0.3) form = 'ticket';
            else if (roll < 0.52 && words.headline.length < 15) form = 'patch';
        }
        const size = count >= 5 ? 'headliner' : count >= 3 ? 'large' : 'regular';

        const li = document.createElement('li');
        li.className = `artist-item form-${form} size-${size} pal-${style.palette}`;
        li.dataset.search = artist.toLowerCase();
        const tack = r.pick(['tape', 'tape', 'corners', 'tack']);
        const layout = r() < 0.72 ? 'name-top' : 'name-bottom';
        const frame = r() < 0.45 ? 'bordered' : '';
        const records = count === 1 ? '1 record' : `${count} records`;

        li.innerHTML = `
            <button type="button" class="poster ${layout} ${frame} ${tack}">
                <span class="paper">
                    <span class="name-block">
                        <span class="artist-name"></span>
                        ${words.support ? '<span class="artist-support"></span>' : ''}
                    </span>
                    ${photo ? photoPrint(photo) : PosterArt.draw(style.scene, artist, layout === 'name-top' ? 'xMidYMax' : 'xMidYMid')}
                </span>
                <span class="artist-count"><b>${count}</b><span class="visually-hidden"> ${count === 1 ? 'record' : 'records'}</span></span>
            </button>`;
        const button = li.firstElementChild;
        button.title = artist;
        button.setAttribute('aria-label', `${artist}, ${records}`);
        const name = li.querySelector('.artist-name');
        name.textContent = words.headline;
        name.style.fontFamily = `"${style.font}", "Righteous", sans-serif`;
        if (words.support) li.querySelector('.artist-support').textContent = words.support;

        li.poster = {
            artist, form, size, font: style.font, words,
            tilt: r.range(-4.2, 4.2), jitter: r(), layer: r.int(1, 6), wide: r.range(0.7, 0.8)
        };
        return li;
    }

    // --- Hanging everything --------------------------------------------------------
    const heights = { headliner: 1.98, large: 1.28, regular: 1 };

    function measurePoster(p, unit) {
        if (p.form === 'ticket') return { w: unit * (p.words.support ? 1.42 : 1.24), h: unit * 0.66 };
        if (p.form === 'patch') return { w: unit * 0.86, h: unit * 0.86 };
        const h = unit * heights[p.size];
        return { w: h * p.wide, h };
    }

    let hung = [];

    function letterPoster(li, w, h) {
        const p = li.poster;
        const name = li.querySelector('.artist-name');
        const support = li.querySelector('.artist-support');
        const edge = li.querySelector('.bordered') && p.form === 'poster' ? 16 : 2;
        let boxW = (w - edge) * 0.88, boxH = h * 0.3, max = h * 0.24;
        if (p.form === 'ticket') { boxW = w * 0.6; boxH = h * (support ? 0.46 : 0.68); max = h * 0.42; }
        if (p.form === 'patch') { boxW = w * 0.68; boxH = h * 0.34; max = h * 0.26; }
        if (p.form === 'poster' && p.size === 'headliner') { boxH = h * 0.27; max = h * 0.22; }
        name.style.fontSize = fitText(p.words.headline, p.font, boxW, boxH, max) + 'px';
        if (support) support.style.fontSize = Math.max(9.5, h * (p.form === 'ticket' ? 0.085 : 0.058)) + 'px';
    }

    function hang() {
        const items = Array.from(list.querySelectorAll('.artist-item'));
        const room = scroller.clientHeight;
        if (!room) return; // the wall is hidden on phones while browsing albums
        list.querySelectorAll('.decor').forEach(el => el.remove());

        const top = 46, usable = room - top - 26;
        const rows = Math.max(2, Math.round(usable / 178));
        const unit = usable / rows;
        const showing = items.filter(li => !li.hidden);

        // Pack posters into rough columns, alphabetical order preserved.
        const columns = [];
        let column = null;
        showing.forEach(li => {
            const size = measurePoster(li.poster, unit);
            if (!column || column.h + size.h > usable * 1.03) columns.push(column = { h: 0, w: 0, items: [] });
            column.items.push({ li, ...size });
            column.h += size.h;
            column.w = Math.max(column.w, size.w);
        });

        const phone = window.innerWidth <= 768;
        let x = phone ? 26 : 150;
        let decorIndex = 0;
        let stickerIndex = 0;
        hung = [];
        const hangDecoration = () => {
            const d = decorations[decorIndex++ % decorations.length];
            const h = unit * d.height, w = unit * d.width;
            const el = document.createElement('li');
            el.className = `decor decor-${d.name} pal-${decorIndex % 10}`;
            el.setAttribute('aria-hidden', 'true');
            el.innerHTML = d.html;
            el.style.cssText = `width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;transform:translate(${(x + 8).toFixed(0)}px,${(top + (usable - h) * (d.name === 'plant' ? 0 : 0.4)).toFixed(0)}px)`;
            list.appendChild(el);
            x += w + 18;
        };
        columns.forEach((col, c) => {
            const gap = (usable - col.h) / (col.items.length + (col.items.length > 1 ? -1 : 1));
            let y = top + (col.items.length > 1 ? 0 : gap);
            col.items.forEach(({ li, w, h }) => {
                const p = li.poster;
                // Narrow posters lean to one side; the space left over gets a sticker.
                const spare = col.w - w;
                const left = p.jitter < 0.5;
                const px = x + spare * (left ? 0.04 : 0.96);
                if (spare > 40) {
                    const size = Math.min(spare * 1.12, unit * 0.42);
                    const sx = left ? px + w + (spare - size) / 2 : x + (spare - size) / 2;
                    const spots = h > size * 2.3 ? 2 : 1;
                    for (let i = 0; i < spots; i++) addSticker(sx, y + h * ((i + 0.5) / spots) - size / 2 + (p.jitter - 0.5) * 20, size, stickerIndex++);
                }
                li.style.width = w.toFixed(1) + 'px';
                li.style.height = h.toFixed(1) + 'px';
                li.style.zIndex = p.layer;
                li.style.transform = `translate(${px.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(p.size === 'headliner' ? p.tilt * 0.45 : p.tilt).toFixed(2)}deg)`;
                letterPoster(li, w, h);
                hung.push({ mark: initial(p.artist), label: p.words.headline, x: px + w / 2 });
                y += h + gap;
            });
            x += col.w + 1;

            if (showing.length > 14 && c % 5 === 3 && c < columns.length - 1) hangDecoration();
        });
        // A short list leaves bare wall, so hang something there too
        // (without making the wall any longer).
        const end = x;
        while (!phone && x < scroller.clientWidth - 260) hangDecoration();

        list.style.width = Math.max(scroller.clientWidth, end + (phone ? 20 : 170)) + 'px';
        setClock();
        printDial();
        followScroll();
    }

    // --- The shelf ---------------------------------------------------------------
    // Same scroller, same tuner, but every record is a spine: A to Z by artist,
    // then by when the album first came out. Jazz and modern records lie in
    // piles, because that's how they're kept.
    const PILE_HEIGHT = 11;
    const spots = {
        shelf: { name: 'A to Z', mark: '' },
        jazz: { name: 'Jazz Pile', mark: 'Jazz', pile: true },
        modern: { name: 'Modern Pile', mark: '90s+', pile: true },
        classical: { name: 'Classical', mark: 'Classical' }
    };

    function makeSpine(album, pull) {
        const button = document.createElement('button');
        const discs = Math.min(4, Number((album.Format.match(/^(\d+)x/) || [0, 1])[1]) || 1);
        const { font } = PosterArt.pickStyle(album.Artist, album.CollectionFolder);
        button.type = 'button';
        button.className = `spine pal-${album.style.palette} print-${PosterArt.hash(album.Title) % 4}`;
        button.style.setProperty('--discs', discs);
        button.dataset.search = `${album.Artist} ${album.Title}`.toLowerCase();
        button.dataset.mark = album.spot === 'shelf' ? initial(album.Artist) : spots[album.spot].mark;
        button.title = `${album.Artist} – ${album.Title} (${album.albumYear})`;
        button.setAttribute('aria-label', `${album.Artist}, ${album.Title}, ${album.albumYear}`);
        button.innerHTML = '<span class="spine-artist"></span><span class="spine-title"></span><span class="spine-year"></span>';
        const [artist, title, year] = button.children;
        artist.textContent = posterWords(album.Artist, album.CollectionFolder).headline;
        artist.style.fontFamily = `"${font}", "Righteous", sans-serif`;
        title.textContent = album.Title;
        if (artist.textContent.length > 17) artist.classList.add('long');
        if (album.Title.length > 21) title.classList.add('long');
        year.textContent = album.albumYear === 'Unknown' ? '?' : album.albumYear;
        button.addEventListener('click', () => pull(album));
        button.album = album;
        return button;
    }

    function fillShelf(records, pull) {
        shelf.innerHTML = '';
        Object.entries(spots).forEach(([spot, { name, pile }]) => {
            const albums = records.filter(album => album.spot === spot);
            if (!albums.length) return;
            const section = document.createElement('li');
            section.className = `shelf-section ${pile ? 'is-pile' : 'is-row'} spot-${spot}`;
            section.innerHTML = `<h3 class="shelf-label">${name}</h3>`;
            if (pile) {
                // Read each pile from the top down.
                for (let i = 0; i < albums.length; i += PILE_HEIGHT) {
                    const stack = document.createElement('div');
                    stack.className = 'stack';
                    albums.slice(i, i + PILE_HEIGHT).forEach(album => {
                        const spine = makeSpine(album, pull);
                        const r = PosterArt.random(album.Title);
                        spine.style.setProperty('--nudge', `${r.int(-9, 9)}px`);
                        stack.appendChild(spine);
                    });
                    section.appendChild(stack);
                }
            } else {
                let previous = '';
                albums.forEach(album => {
                    const letter = initial(album.Artist);
                    if (letter !== previous) {
                        const divider = document.createElement('span');
                        divider.className = 'divider';
                        divider.setAttribute('aria-hidden', 'true');
                        divider.innerHTML = `<b>${letter}</b>`;
                        section.appendChild(divider);
                        previous = letter;
                    }
                    section.appendChild(makeSpine(album, pull));
                });
            }
            shelf.appendChild(section);
        });
    }

    // After a search, put away empty stacks, sections and letter tabs.
    function tidyShelf() {
        shelf.querySelectorAll('.stack, .shelf-section').forEach(el => { el.hidden = !el.querySelector('.spine:not([hidden])'); });
        shelf.querySelectorAll('.divider').forEach(divider => {
            let el = divider.nextElementSibling;
            while (el && el.matches('.spine[hidden]')) el = el.nextElementSibling;
            divider.hidden = !el || !el.matches('.spine');
        });
        const origin = shelf.getBoundingClientRect().left;
        hung = Array.from(shelf.querySelectorAll('.spine:not([hidden])')).map(spine => {
            const box = spine.getBoundingClientRect();
            const { album } = spine;
            return { mark: spine.dataset.mark, label: `${album.albumYear} ${album.Title}`, x: box.left - origin + box.width / 2 };
        });
        printDial();
        followScroll();
    }

    function markSpine(album) {
        shelf.querySelectorAll('.spine').forEach(spine => {
            const active = spine.album === album;
            spine.classList.toggle('active', active);
            spine.setAttribute('aria-pressed', String(active));
        });
    }

    function setView(next) {
        view = next;
        list.hidden = view === 'shelf';
        shelf.hidden = view !== 'shelf';
        scroller.scrollLeft = 0;
        arrange();
    }

    function arrange() {
        if (!scroller.clientHeight) return;
        if (view === 'shelf') tidyShelf(); else hang();
    }

    // --- The tuner is the wall's scrollbar --------------------------------------
    // The Beatles are filed under B.
    const filedAs = artist => artist.replace(/^the\s+/i, '');
    const initial = artist => (/^[a-z]/i.test(filedAs(artist)) ? filedAs(artist)[0].toUpperCase() : '#');
    const travel = () => scroller.scrollWidth - scroller.clientWidth;

    // The needle reads the wall from edge to edge, so both ends can be reached.
    const underNeedle = at => scroller.scrollLeft + scroller.clientWidth * (0.12 + at * 0.76);

    function printDial() {
        const holder = $('tunerLetters');
        const width = holder.clientWidth || 1;
        const max = travel();
        const view = scroller.clientWidth;

        // Letters mark where they start; whole piles are marked in the middle.
        const places = new Map();
        hung.forEach(({ mark, x }) => places.set(mark, (places.get(mark) || []).concat(x)));
        const marks = Array.from(places, ([mark, xs]) => {
            const x = mark.length > 1 ? (xs[0] + xs[xs.length - 1]) / 2 : xs[0];
            const at = Math.min(1, Math.max(0, (x - view * 0.12) / (max + view * 0.76)));
            const half = mark.length > 1 ? 1 + mark.length * 4 : 7.4;
            return { mark, at, half, px: Math.min(width - half + 6, at * width) };
        });

        // Print the words first, then whichever letters still fit.
        const printed = [];
        marks.sort((a, b) => b.mark.length - a.mark.length || a.px - b.px).forEach(m => {
            if (printed.every(p => Math.abs(p.px - m.px) >= p.half + m.half - 2)) printed.push(m);
        });
        holder.innerHTML = max > 0 ? printed.map(m => `<span style="left:${(m.px / width * 100).toFixed(2)}%">${m.mark}</span>`).join('') : '';
        tuner.disabled = max <= 0;
    }

    let framePending = false;
    let standingAt = 0;
    function followScroll() {
        framePending = false;
        if (!scroller.clientHeight) return;
        standingAt = scroller.scrollLeft;
        const max = travel();
        const at = max > 0 ? Math.min(1, scroller.scrollLeft / max) : 0;
        tuner.value = Math.round(at * 1000);
        root.style.setProperty('--tune', at.toFixed(4));
        const eye = underNeedle(at);
        let nearest = null;
        hung.forEach(p => { if (!nearest || Math.abs(p.x - eye) < Math.abs(nearest.x - eye)) nearest = p; });
        $('tunerStation').textContent = nearest ? nearest.label : 'No signal';
        if (nearest) tuner.setAttribute('aria-valuetext', nearest.label);
    }

    // Hiding the wall on phones can lose its scroll position; put it back.
    function returnToWall() {
        scroller.scrollLeft = standingAt;
    }

    // Searching from down on the carpet? Look back up at the wall.
    function lookUp() {
        if (window.innerWidth <= 768 || window.scrollY < 40) return;
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    }

    function setupWall() {
        scroller.addEventListener('scroll', () => {
            if (!framePending) { framePending = true; requestAnimationFrame(followScroll); }
        }, { passive: true });

        tuner.addEventListener('input', () => { scroller.scrollLeft = (tuner.value / 1000) * travel(); });
        tuner.addEventListener('change', lookUp);

        // A mouse wheel walks along the wall, and lets go at either end.
        scroller.addEventListener('wheel', e => {
            if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
            const delta = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
            const max = travel();
            if ((delta < 0 && scroller.scrollLeft <= 0) || (delta > 0 && scroller.scrollLeft >= max - 1)) return;
            e.preventDefault();
            scroller.scrollLeft += delta;
        }, { passive: false });

        // Drag the wall with a mouse. Touch already scrolls natively.
        let drag = null;
        scroller.addEventListener('pointerdown', e => {
            if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, left: scroller.scrollLeft, moved: false };
        });
        window.addEventListener('pointermove', e => {
            if (!drag) return;
            if (Math.abs(e.clientX - drag.x) > 5) { drag.moved = true; scroller.classList.add('dragging'); }
            if (drag.moved) scroller.scrollLeft = drag.left - (e.clientX - drag.x);
        });
        window.addEventListener('pointerup', () => {
            if (!drag) return;
            const moved = drag.moved;
            drag = null;
            scroller.classList.remove('dragging');
            if (moved) {
                // Swallow only the click produced by this drag.
                const swallow = e => { e.stopPropagation(); e.preventDefault(); };
                window.addEventListener('click', swallow, { capture: true, once: true });
                setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
            }
        });
        scroller.addEventListener('dragstart', e => e.preventDefault());

        let resizeTimer, lastSize = '';
        new ResizeObserver(() => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                const size = `${scroller.clientWidth}x${scroller.clientHeight}`;
                if (size === lastSize || !scroller.clientHeight) return;
                lastSize = size;
                const at = travel() > 0 ? scroller.scrollLeft / travel() : 0;
                arrange();
                hangLights();
                scroller.scrollLeft = at * travel();
            }, 80);
        }).observe(scroller);
    }

    function setupToys() {
        $('lightSwitch').addEventListener('click', () => setBlacklight(!root.classList.contains('blacklight')));

        let lava = 0;
        $('lavaLamp').addEventListener('click', () => {
            lava = (lava + 1) % 4;
            $('lavaLamp').dataset.lava = lava;
        });

        let purrTimer;
        $('cat').addEventListener('click', () => {
            $('cat').classList.add('happy');
            clearTimeout(purrTimer);
            purrTimer = setTimeout(() => $('cat').classList.remove('happy'), 2200);
        });
        setInterval(setClock, 20000);
    }

    function setup() {
        setBlacklight(root.classList.contains('blacklight'));
        hangLights();
        setupWall();
        setupToys();
        // Lettering is measured, so hang again once the real fonts arrive.
        const fonts = ['Shrikhand', 'Righteous', 'Caprasimo', 'Spicy Rice', 'Fascinate', 'Ribeye', 'New Rocker', 'Rye', 'Limelight', 'Cinzel Decorative', 'Berkshire Swash'];
        if (document.fonts) Promise.allSettled(fonts.map(f => document.fonts.load(`20px "${f}"`))).then(arrange);
    }

    return { setup, makePoster, arrange, filedAs, setView, fillShelf, markSpine, returnToWall, lookUp, scroller };
})();
