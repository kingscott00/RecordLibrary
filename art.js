// Poster art for the bedroom wall.
// Every picture is drawn from scratch in SVG and seeded by name, so an artist
// always gets the same poster. Colours are classes (f0-f4 fill, s0-s4 stroke)
// that styles.css repaints when the blacklight is switched on.
const PosterArt = (() => {
    function hash(text) {
        let h = 2166136261;
        for (let i = 0; i < text.length; i++) {
            h ^= text.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function random(seedText) {
        let a = hash(seedText);
        const next = () => {
            a = (a + 0x6d2b79f5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        next.range = (min, max) => min + next() * (max - min);
        next.int = (min, max) => Math.floor(next.range(min, max + 1));
        next.pick = list => list[Math.floor(next() * list.length)];
        return next;
    }

    const n = value => Math.round(value * 10) / 10;
    const times = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
    const circle = (x, y, r, cls, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" class="${cls}" ${extra}/>`;
    const path = (d, cls, extra = '') => `<path d="${d}" class="${cls}" ${extra}/>`;
    const group = (x, y, scale, rotate, body) =>
        `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rotate)}) scale(${n(scale * 100) / 100})">${body}</g>`;

    const stars = (r, count, maxY = 200) => times(count, () =>
        circle(r.range(0, 200), r.range(0, maxY), r.range(0.5, 1.7), r.pick(['f3', 'f2'])));

    const rays = (x, y, count, cls, turn = 0) => times(count, i => {
        const a = turn + (i / count) * Math.PI * 2;
        const b = a + Math.PI / count;
        return path(`M${x} ${y}L${n(x + 320 * Math.cos(a))} ${n(y + 320 * Math.sin(a))}L${n(x + 320 * Math.cos(b))} ${n(y + 320 * Math.sin(b))}Z`, cls);
    });

    function hills(r, y, height, cls) {
        let d = `M-10 210L-10 ${n(y)}`;
        for (let x = -10; x < 210; x += 55) {
            d += `Q${n(x + 27)} ${n(y - r.range(height * 0.3, height))} ${x + 55} ${n(y + r.range(-6, 6))}`;
        }
        return path(d + 'L210 210Z', cls);
    }

    function peaks(r, y, height, cls) {
        let d = 'M-10 210';
        for (let x = -10; x <= 210; x += 22) d += `L${x} ${n(y - r.range(0, height))}`;
        return path(d + 'L210 210Z', cls);
    }

    const crescent = (x, y, s, cls) => group(x, y, s, -20, path('M8 -24A25 25 0 1 0 8 24A20 20 0 1 1 8 -24Z', cls));

    function planet(x, y, radius, r, ring = true) {
        const id = 'p' + hash(`${x}${y}${r()}`);
        return `<clipPath id="${id}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(radius)}"/></clipPath>` +
            circle(x, y, radius, 'f4') +
            `<g clip-path="url(#${id})">` + times(4, i =>
                path(`M${n(x - radius)} ${n(y - radius * 0.6 + i * radius * 0.42)}q${n(radius)} ${n(radius * 0.35)} ${n(radius * 2)} 0`, i % 2 ? 's1 nf' : 's2 nf', `stroke-width="${n(radius * 0.15)}"`)) + '</g>' +
            (ring ? group(x, y, radius / 30, -18,
                path('M-29 6C-62 18 -46 24 0 12C46 0 62 -16 29 -8', 's3 nf', 'stroke-width="4"') +
                path('M-32 11C-56 23 -34 25 2 16C42 5 58 -8 34 -9', 's2 nf', 'stroke-width="2"')) : '');
    }

    function mushroom(x, y, size, r) {
        const cap = r.pick(['f1', 'f2', 'f4']);
        const spot = cap === 'f2' ? 'f4' : 'f2';
        const lean = r.range(-9, 9);
        return group(x, y, size, 0,
            path(`M-7 40Q${n(lean)} 12 -5 -4L6 -4Q${n(lean + 11)} 14 9 40Z`, 'f3') +
            path('M-27 0Q0 13 27 0Q0 -5 -27 0Z', 'f0') +
            path('M-29 1Q-28 -34 0 -36Q28 -34 29 1Q0 -9 -29 1Z', cap) +
            circle(-13, -13, 4.5, spot) + circle(3, -24, 5.5, spot) + circle(16, -11, 3.6, spot) + circle(-2, -10, 2.4, spot));
    }

    function island(x, y, width, r) {
        let under = `M${-width} 0`;
        const steps = 7;
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            under += `L${n(-width + 2 * width * t)} ${n(Math.sin(t * Math.PI) * width * r.range(0.75, 1.3))}`;
        }
        under += `L${width} 0Z`;
        const tree = (tx, s) => path(`M${n(tx - s * 0.08)} 0Q${n(tx + s * 0.15)} ${n(-s * 0.5)} ${n(tx)} ${n(-s)}L${n(tx + s * 0.1)} ${n(-s)}Q${n(tx + s * 0.28)} ${n(-s * 0.5)} ${n(tx + s * 0.14)} 0Z`, 'f3') +
            `<ellipse cx="${n(tx)}" cy="${n(-s)}" rx="${n(s * 0.55)}" ry="${n(s * 0.2)}" class="f4"/><ellipse cx="${n(tx + s * 0.12)}" cy="${n(-s * 1.18)}" rx="${n(s * 0.34)}" ry="${n(s * 0.15)}" class="f2"/>`;
        return group(x, y, 1, 0, path(under, 'f1') +
            path(`M${n(-width * 0.5)} 3L${n(-width * 0.25)} ${n(width * 0.7)}M${n(width * 0.1)} 3L${n(width * 0.12)} ${n(width * 0.8)}M${n(width * 0.55)} 3L${n(width * 0.34)} ${n(width * 0.5)}`, 's0 nf', 'stroke-width="1.6"') +
            `<ellipse rx="${width}" ry="${n(width * 0.16)}" class="f4"/>` +
            path(`M${n(width * 0.7)} 1Q${n(width * 0.82)} ${n(width * 0.4)} ${n(width * 0.76)} ${n(width * 1.5)}`, 's3 nf', `stroke-width="${n(width * 0.09)}" stroke-linecap="round"`) +
            tree(-width * 0.35, width * r.range(0.7, 0.95)) + tree(width * 0.25, width * r.range(0.4, 0.6)));
    }

    // Our own offset double-cut shape, used on posters and hanging on the wall.
    const guitar = (body, trim, dark) =>
        path('M-3 -96L3 -96L4 -14L-4 -14Z', dark) +
        times(8, i => path(`M-3 ${-86 + i * 9}H3`, 's3 nf', 'stroke-width=".7"')) +
        path('M-5 -96L-7 -114Q0 -121 7 -113L5 -96Z', body) +
        times(3, i => circle(-8, -101 - i * 5, 1.5, trim) + circle(8, -101 - i * 5, 1.5, trim)) +
        path('M-5 -14C-7 -34 -26 -39 -24 -22C-23 -8 -17 -1 -23 10C-33 28 -27 47 0 48C27 47 34 27 24 9C18 -2 25 -10 25 -24C25 -36 9 -32 5 -14Z', body) +
        path('M-6 -10C-16 2 -14 20 -20 28C-8 36 4 28 8 12L6 -10Z', trim) +
        `<rect x="-7" y="1" width="14" height="4" class="${dark}"/><rect x="-7" y="13" width="14" height="4" class="${dark}"/><rect x="-8" y="26" width="16" height="4" class="f3"/>` +
        circle(15, 24, 2.6, dark) + circle(18, 32, 2.6, dark) +
        path('M-1.6 -110V27M0 -110V27M1.6 -110V27', 's3 nf', 'stroke-width=".4"');

    const bolt = (x, y, s, turn, cls) => group(x, y, s, turn, path('M4 -30L-13 4L-2 4L-7 31L14 -6L3 -6L12 -30Z', cls));

    const flower = (x, y, s, petals, a, b) => group(x, y, s, petals * 7,
        times(petals, i => `<ellipse cy="-15" rx="${petals > 6 ? 6.5 : 9}" ry="13" class="${a}" transform="rotate(${n(360 / petals * i)})"/>`) + circle(0, 0, 8, b));

    const scenes = {
        islands: r => circle(r.range(120, 160), 62, 42, 'f2') + circle(148, 56, 30, 'f4', 'opacity=".55"') + stars(r, 26, 120) +
            hills(r, 188, 26, 'f1') + island(62, 84, 46, r) + island(152, 134, 32, r) + island(38, 166, 18, r),

        mushrooms: r => crescent(158, 36, 1, 'f2') + stars(r, 32, 110) + hills(r, 142, 36, 'f1') + hills(r, 172, 18, 'f4') +
            mushroom(72, 124, 1.75, r) + mushroom(143, 144, 1.15, r) + mushroom(24, 164, 0.75, r) + mushroom(178, 172, 0.7, r) + mushroom(108, 178, 0.6, r),

        eye: r => rays(100, 104, r.int(12, 20), 'f1', r()) + path('M8 104Q100 18 192 104Q100 190 8 104Z', 'f3') + path('M8 104Q100 18 192 104Q100 190 8 104Z', 's0 nf', 'stroke-width="5"') +
            circle(100, 104, 41, 'f4') + circle(100, 104, 33, 'f2') + times(14, i => `<path d="M100 104V74" class="s1 nf" stroke-width="3" transform="rotate(${n(i * 25.7)} 100 104)"/>`) +
            circle(100, 104, 17, 'f0') + circle(107, 96, 5, 'f3') + path('M100 162q-12 20 0 26q12 -6 0 -26Z', 'f2'),

        rainbow: r => {
            const x = r.range(50, 150);
            return circle(200 - x, 48, 26, 'f2') + times(8, i => circle(x, 200, 150 - i * 17, ['f1', 'f2', 'f4', 'f3'][i % 4])) + circle(x, 200, 14, 'f0') +
                path(`M-10 176Q50 160 100 180T210 172V210H-10Z`, 'f0');
        },

        planet: r => stars(r, 60) + planet(r.range(84, 116), 82, r.range(38, 48), r) + circle(30, 40, 9, 'f2') +
            peaks(r, 180, 38, 'f1') + peaks(r, 198, 28, 'f4') +
            group(158, 142, 0.9, 38, path('M0 -26Q10 -8 7 14H-7Q-10 -8 0 -26Z', 'f3') + path('M-7 4L-15 18L-6 14ZM7 4L15 18L6 14Z', 'f1') + path('M-4 15L0 32L4 15Z', 'f2') + circle(0, -6, 3, 'f0')),

        tower: r => crescent(46, 42, 1.25, 'f2') + stars(r, 38, 130) + peaks(r, 168, 60, 'f1') +
            path('M92 200L98 78H138L146 200Z', 'f4') + path('M88 80L118 16L148 80Z', 'f2') + path('M118 16V4L134 9L118 13', 'f1') +
            path('M112 122V108Q118 98 124 108V122ZM108 158V146Q113 138 118 146V158Z', 'f3') + path('M142 200L144 132H168L172 200Z', 'f4') + path('M138 133L156 94L174 133Z', 'f1') +
            path('M151 160V150Q156 143 161 150V160Z', 'f3') + path('M-10 200Q20 164 60 178T104 192V210H-10Z', 'f0') + path('M20 210Q70 190 50 182T112 188', 's3 nf', 'stroke-width="4"'),

        guitar: r => rays(100, 118, 14, 'f1', r()) + circle(100, 118, 64, 'f0') + circle(100, 118, 57, 'f2') + bolt(36, 78, 1.5, 12, 'f3') + bolt(168, 90, 1.4, -16, 'f3') +
            group(92, 132, 1.12, r.range(22, 38), guitar('f4', 'f3', 'f0')),

        desert: r => {
            const id = 'd' + hash('' + r());
            const cactus = (x, y, s) => group(x, y, s, 0, path('M0 40V-28M0 14H-15V-6M0 4H14V-14', 's4 nf', 'stroke-width="9" stroke-linecap="round" stroke-linejoin="round"'));
            return `<clipPath id="${id}"><circle cx="100" cy="92" r="60"/></clipPath><g clip-path="url(#${id})"><rect width="200" height="200" class="f2"/>` +
                times(6, i => `<rect y="${84 + i * 12}" width="200" height="${2 + i * 1.5}" class="f0"/>`) + '</g>' +
                path('M-5 158L8 112H54L64 134H82L92 158ZM128 158L140 122H188L205 158Z', 'f1') + path('M-10 156Q80 142 210 158V210H-10Z', 'f3') + path('M-10 180Q90 164 210 186V210H-10Z', 'f1') +
                cactus(154, 146, 1.15) + cactus(38, 164, 0.72);
        },

        jazz: r => circle(62, 74, 50, 'f1') + circle(142, 120, 58, 'f4') + path('M0 200L88 0H128L48 200Z', 'f2') +
            group(100, 158, 1, -12, `<rect x="-130" y="-22" width="260" height="58" class="f3"/>` + times(15, i => path(`M${-120 + i * 18} -22V36`, 's0 nf', 'stroke-width="1.6"')) +
                times(14, i => i % 7 === 2 || i % 7 === 6 ? '' : `<rect x="${-107 + i * 18}" y="-22" width="10" height="34" class="f0"/>`)) +
            path('M150 22V74', 's3 nf', 'stroke-width="5"') + path('M150 22Q168 34 170 52', 's3 nf', 'stroke-width="6"') + `<ellipse cx="142" cy="76" rx="12" ry="8.5" class="f3" transform="rotate(-20 142 76)"/>` +
            times(4, i => circle(r.range(12, 190), r.range(10, 110), r.range(3, 7), r.pick(['f2', 'f3', 'f0']))),

        violin: r => circle(100, 100, 82, 'f1') + circle(100, 100, 72, 'f0') + circle(100, 100, 66, 'f4') +
            times(5, i => path(`M-10 ${60 + i * 11}Q50 ${20 + i * 11} 100 ${62 + i * 11}T210 ${54 + i * 11}`, 's3 nf', 'stroke-width="1.5"')) +
            group(100, 118, 1.12, r.range(-28, 28), path('M-3 -78H3L4 -16H-4Z', 'f0') + path('M-3 -78Q-9 -88 0 -92Q9 -88 3 -78Z', 'f2') +
                path('M0 -32C-17 -32 -25 -20 -21 -8C-18 0 -12 3 -13 9C-14 15 -28 18 -28 36C-28 52 -14 58 0 58C14 58 28 52 28 36C28 18 14 15 13 9C12 3 18 0 21 -8C25 -20 17 -32 0 -32Z', 'f2') +
                path('M-11 8q-5 6 0 14t-2 14M11 8q5 6 0 14t2 14', 's0 nf', 'stroke-width="2.4" stroke-linecap="round"') + path('M-4 -30H4L3 14H-3Z', 'f0') + path('M-8 26H8M-3 38H3L2 54H-2Z', 's0 f0', 'stroke-width="2.5"') +
                path('M-1.3 -78V40M1.3 -78V40', 's3 nf', 'stroke-width=".6"')) +
            times(4, i => { const x = 26 + i * 48; const y = r.range(30, 60); return `<ellipse cx="${x}" cy="${n(y)}" rx="6" ry="4.4" class="f3" transform="rotate(-20 ${x} ${n(y)})"/>` + path(`M${x + 5.4} ${n(y - 1)}v-22q9 4 8 13`, 's3 nf', 'stroke-width="2"'); }),

        skull: r => rays(100, 96, 18, 'f1', r()) + times(9, i => path(`M${i * 25 - 12} 205Q${i * 25 - 18} ${n(r.range(140, 164))} ${i * 25} ${n(r.range(104, 140))}Q${i * 25 + 22} 160 ${i * 25 + 16} 205Z`, i % 2 ? 'f2' : 'f4')) +
            path('M100 32C58 32 40 62 44 94C46 112 60 114 62 124L64 148H136L138 124C140 114 154 112 156 94C160 62 142 32 100 32Z', 'f3') +
            path('M58 92Q62 74 82 80Q94 86 88 102Q74 114 60 106ZM142 92Q138 74 118 80Q106 86 112 102Q126 114 140 106ZM100 106L90 124H110Z', 'f0') +
            path('M76 134V150M88 134V150M100 134V150M112 134V150M124 134V150', 's0 nf', 'stroke-width="3.4"') + circle(74, 95, 4.5, 'f1') + circle(126, 95, 4.5, 'f1') + bolt(100, 57, 0.6, 0, 'f1'),

        wave: r => circle(144, 56, 32, 'f2') + times(3, i => path(`M108 ${48 + i * 12}H180`, 's0 nf', 'stroke-width="2.4"')) +
            group(150, 116, 0.9, 8, path('M-26 6H28L18 20H-16Z', 'f1') + path('M0 4V-42M-2 -40Q-26 -22 -24 0H-2ZM3 -34Q24 -20 22 0H3Z', 's3 f3', 'stroke-width="2"')) +
            path('M-10 150Q50 116 100 148T210 134V210H-10Z', 'f4') +
            path('M-10 210V104C22 48 84 48 98 88C104 110 82 120 74 108C70 100 78 94 84 98C70 78 42 104 58 138C74 170 140 168 210 156V210Z', 'f1') +
            path('M-10 132C14 76 58 62 82 78M2 162C6 122 28 98 48 90M30 190C22 164 32 138 44 126', 's3 nf', 'stroke-width="3.4" stroke-linecap="round"') +
            times(8, i => circle(66 + i * 6 + r.range(-6, 6), 60 + r.range(-12, 10), r.range(1.6, 4), 'f3')) + path('M-10 190Q50 172 100 188T210 180V210H-10Z', 'f0'),

        checker: r => {
            let floor = '';
            for (let row = 0; row < 7; row++) {
                const y1 = 116 + 84 * Math.pow(row / 7, 1.8);
                const y2 = 116 + 84 * Math.pow((row + 1) / 7, 1.8);
                const x = (col, y) => 100 + (col - 7) * (5 + (y - 116) * 0.42);
                for (let col = row % 2; col < 14; col += 2) floor += path(`M${n(x(col, y1))} ${n(y1)}H${n(x(col + 1, y1))}L${n(x(col + 1, y2))} ${n(y2)}H${n(x(col, y2))}Z`, 'f0');
            }
            return stars(r, 22, 100) + circle(46, 40, 20, 'f2') + path('M66 116L118 40L176 116Z', 'f1') + path('M118 40L176 116H134Z', 'f4') + '<rect y="116" width="200" height="90" class="f3"/>' + floor +
                circle(64, 142, 27, 'f4') + circle(55, 132, 8, 'f3', 'opacity=".75"') + path('M42 158Q64 176 86 158Q80 170 64 169Q50 169 42 158Z', 'f0', 'opacity=".5"') +
                path('M134 176V130Q148 108 162 130V176Z', 'f2') + path('M139 176V133Q148 118 157 133V176Z', 'f0') + circle(148, 142, 5, 'f3');
        },

        swirl: r => {
            const lobes = r.int(4, 7);
            const turn = r.range(0, 6);
            return times(11, ring => {
                const radius = 158 - ring * 14;
                let d = '';
                for (let i = 0; i <= 48; i++) {
                    const a = (i / 48) * Math.PI * 2;
                    const rr = radius * (1 + 0.16 * Math.sin(a * lobes + turn + ring * 0.42));
                    d += `${i ? 'L' : 'M'}${n(100 + rr * Math.cos(a))} ${n(100 + rr * Math.sin(a))}`;
                }
                return path(d + 'Z', ['f1', 'f0', 'f2', 'f0', 'f4', 'f3'][ring % 6]);
            });
        },

        flowers: r => circle(100, 210, 120, 'f1') + circle(100, 210, 96, 'f2') + circle(100, 210, 72, 'f4') +
            flower(58, 78, 2.1, 8, 'f3', 'f2') + flower(148, 62, 1.4, 6, 'f4', 'f3') + flower(142, 146, 1.9, 7, 'f1', 'f2') + flower(34, 158, 1.25, 6, 'f3', 'f1') +
            flower(100, 24, 0.9, 6, 'f2', 'f4') + flower(90, 178, 1, 7, 'f2', 'f0') + flower(186, 100, 0.9, 6, 'f3', 'f1') + flower(12, 34, 0.95, 7, 'f1', 'f3'),

        balloon: r => circle(40, 46, 20, 'f2') + times(4, i => { const y = 40 + i * 34; const x = r.range(0, 170); return path(`M${n(x)} ${y}h34a8 8 0 0 0 -3 -14a12 12 0 0 0 -21 -4a9 9 0 0 0 -10 18Z`, 'f3', 'opacity=".85"'); }) +
            group(112, 74, 1.2, r.range(-7, 7), circle(0, 0, 50, 'f1') + path('M-50 0A50 50 0 0 1 50 0Q36 46 10 66H-10Q-36 46 -50 0Z', 'f1') +
                path('M0 -50Q-44 -14 -10 66H-3Q-24 -10 0 -50ZM0 -50Q44 -14 10 66H3Q24 -10 0 -50Z', 'f2') + path('M-49 -8Q0 16 49 -8L47 12Q0 36 -47 12Z', 'f4') + path('M-10 66L-8 80M10 66L8 80', 's3 nf', 'stroke-width="1.6"') + '<rect x="-10" y="79" width="20" height="14" rx="2" class="f2"/>') +
            hills(r, 188, 30, 'f4')
    };

    const byFolder = {
        Rock: ['islands', 'mushrooms', 'eye', 'rainbow', 'planet', 'tower', 'guitar', 'wave', 'checker', 'swirl', 'balloon'],
        Metal: ['skull', 'guitar', 'skull', 'eye', 'tower'],
        'Folk / Country': ['desert', 'flowers', 'desert', 'mushrooms'],
        Jazz: ['jazz', 'jazz', 'swirl', 'rainbow'],
        Classical: ['violin', 'tower', 'violin', 'wave', 'flowers', 'jazz']
    };
    const otherScenes = ['flowers', 'rainbow', 'swirl', 'checker', 'balloon', 'planet'];

    // Hand-picked scenes for the regulars.
    const favourites = {
        Yes: 'islands', Genesis: 'flowers', 'Jethro Tull': 'mushrooms', 'Pink Floyd': 'planet', 'Led Zeppelin': 'tower',
        'Emerson, Lake & Palmer': 'checker', 'Focus (2)': 'eye', 'The Beatles': 'swirl', 'The Jimi Hendrix Experience': 'guitar',
        'Cat Stevens': 'balloon', 'Garth Brooks': 'desert', 'Foo Fighters': 'rainbow', Rush: 'eye', 'Uriah Heep': 'tower',
        'King Crimson': 'swirl', 'Wishbone Ash': 'wave', 'Frank Zappa': 'swirl', 'The Beach Boys': 'wave', 'Rick Wakeman': 'tower'
    };

    const fontsByFolder = {
        Rock: ['Shrikhand', 'Righteous', 'Caprasimo', 'Spicy Rice', 'Fascinate', 'Ribeye'],
        Metal: ['New Rocker'],
        'Folk / Country': ['Rye', 'Caprasimo'],
        Jazz: ['Limelight', 'Righteous'],
        Classical: ['Cinzel Decorative', 'Berkshire Swash', 'Limelight']
    };

    const PALETTES = 10;

    function pickStyle(artist, folder) {
        const r = random(artist);
        return {
            scene: favourites[artist] || r.pick(byFolder[folder] || otherScenes),
            font: r.pick(fontsByFolder[folder] || ['Shrikhand', 'Righteous', 'Fascinate', 'Spicy Rice']),
            palette: r.int(0, PALETTES - 1),
            r
        };
    }

    function draw(scene, seedText, align = 'xMidYMax') {
        return `<svg class="art" viewBox="0 0 200 200" preserveAspectRatio="${align} slice" aria-hidden="true">${scenes[scene](random(seedText + scene))}</svg>`;
    }

    // Album sleeves borrow from the same print shop but never repeat side by side.
    function sleeve(album, index) {
        const pool = byFolder[album.CollectionFolder] || otherScenes;
        const start = hash(album.Artist) % pool.length;
        return {
            scene: pool[(start + index) % pool.length],
            palette: (hash(album.Artist) + index * 3) % PALETTES
        };
    }

    return { random, hash, draw, pickStyle, sleeve, guitar, scenes: Object.keys(scenes) };
})();
