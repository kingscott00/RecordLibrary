// Vinyl Collection App
class VinylCollectionApp {
    constructor() {
        this.records = [];
        this.filteredRecords = [];
        this.selectedArtist = null;
        this.selectedAlbum = null;
        this.folders = new Set();
        this.currentFolder = this.recall('folder', 'all');
        this.view = this.recall('view', 'posters');
        this.albumCache = new Map(); // release id -> cover and links already looked up

        this.init();
    }

    async init() {
        Room.setup();
        this.renderAlbums([]);
        this.renderAlbumDetails(null);
        await this.loadData();
        this.setupEventListeners();
        this.populateFolderFilter();
        this.setView(this.view);
        this.filterByFolder();
    }

    // Small preferences that survive a reload.
    recall(key, fallback) {
        try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
    }

    remember(key, value) {
        try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
    }

    async loadData() {
        try {
            const response = await fetch('scottking11-collection-20251121-1936.csv');
            const csvText = await response.text();
            this.records = this.parseCSV(csvText);
            await this.addOriginalReleases();
            this.organise();
            this.filteredRecords = [...this.records];

            // Extract unique folders
            this.records.forEach(record => {
                if (record.CollectionFolder) {
                    this.folders.add(record.CollectionFolder);
                }
            });
        } catch (error) {
            console.error('Error loading data:', error);
            alert('Error loading vinyl collection data. Please check the console for details.');
        }
    }

    // Discogs exports the date of the pressing. When the album first came out
    // lives in its own file, so a new export never overwrites it.
    async addOriginalReleases() {
        const dates = new Map();
        try {
            const response = await fetch('original-release-dates.csv');
            if (response.ok) {
                this.parseCSV(await response.text()).forEach(row => dates.set(row.release_id, row['Original Release']));
            }
        } catch (error) {
            console.error('Error loading original release dates:', error);
        }
        this.records.forEach(record => {
            record.original = dates.get(record.release_id) || '';
            record.sortDate = record.original || (this.releaseYear(record) === 'Unknown' ? '9999' : record.Released);
            record.albumYear = record.original ? record.original.slice(0, 4) : this.releaseYear(record);
        });
    }

    // Put everything in shelf order and work out where each record lives:
    // the main A-Z run, the jazz pile, the modern pile, or with the classical.
    organise() {
        const byArtist = new Map();
        this.records.forEach(record => {
            if (!byArtist.has(record.Artist)) byArtist.set(record.Artist, []);
            byArtist.get(record.Artist).push(record);
        });

        byArtist.forEach((albums, artist) => {
            albums.sort((a, b) => a.sortDate.localeCompare(b.sortDate) || (a.Released || '').localeCompare(b.Released || '') || a.Title.localeCompare(b.Title));
            const jazz = albums.some(album => album.CollectionFolder === 'Jazz');
            const modern = albums[0].albumYear !== 'Unknown' && albums[0].sortDate >= '1990';
            albums.forEach((album, index) => {
                album.style = PosterArt.sleeve(album, index);
                album.spot = album.CollectionFolder === 'Classical' ? 'classical' : jazz ? 'jazz' : modern ? 'modern' : 'shelf';
            });
        });

        this.records = Array.from(byArtist.keys())
            .sort((a, b) => Room.filedAs(a).localeCompare(Room.filedAs(b)))
            .flatMap(artist => byArtist.get(artist));
    }

    parseCSV(csvText) {
        const lines = csvText.split('\n');
        const headers = this.parseCSVLine(lines[0]);
        const records = [];

        for (let i = 1; i < lines.length; i++) {
            if (lines[i].trim() === '') continue;

            const values = this.parseCSVLine(lines[i]);
            const record = {};

            headers.forEach((header, index) => {
                record[header] = values[index] || '';
            });

            records.push(record);
        }

        return records;
    }

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            const nextChar = line[i + 1];

            if (char === '"') {
                if (inQuotes && nextChar === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }

        result.push(current.trim());
        return result;
    }

    setupEventListeners() {
        // Folder filter
        document.getElementById('folderFilter').addEventListener('change', (e) => {
            this.currentFolder = e.target.value;
            this.remember('folder', this.currentFolder);
            this.filterByFolder();
            Room.lookUp();
        });

        // Artist search
        document.getElementById('artistSearch').addEventListener('input', (e) => {
            this.filterArtists(e.target.value);
            Room.lookUp();
        });

        ['posters', 'shelf'].forEach(view => {
            document.getElementById(view === 'shelf' ? 'viewShelf' : 'viewPosters').addEventListener('click', () => {
                this.setView(view);
                Room.lookUp();
            });
        });

        // Mobile navigation - Back buttons
        document.getElementById('backToAlbums').addEventListener('click', () => {
            this.navigateToPane('artists');
        });

        document.getElementById('backToDetails').addEventListener('click', () => {
            this.navigateToPane('albums');
        });
    }

    // On phones the room is shown one spot at a time: wall, carpet, turntable.
    navigateToPane(pane) {
        const changed = document.body.dataset.pane !== pane;
        document.body.dataset.pane = pane;
        if (changed && this.isPhone()) {
            window.scrollTo(0, 0);
            if (pane === 'artists') Room.returnToWall();
        }
    }

    isPhone() {
        return window.matchMedia('(max-width: 768px)').matches;
    }

    // On bigger screens, bring the carpet into view but keep some wall visible.
    showFloor() {
        if (this.isPhone()) return;
        const floor = document.getElementById('floor').getBoundingClientRect();
        const receiver = document.querySelector('.receiver').offsetHeight;
        const wanted = Math.min(floor.bottom - window.innerHeight, floor.top - receiver - 40);
        if (wanted > 0) {
            const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollBy({ top: wanted, behavior: calm ? 'auto' : 'smooth' });
        }
    }

    populateFolderFilter() {
        const select = document.getElementById('folderFilter');
        const sortedFolders = Array.from(this.folders).sort();

        sortedFolders.forEach(folder => {
            const option = document.createElement('option');
            option.value = folder;
            option.textContent = folder;
            select.appendChild(option);
        });

        // A remembered folder may be gone from a newer export.
        select.value = this.currentFolder;
        if (select.selectedIndex < 0) select.value = this.currentFolder = 'all';
    }

    setView(view) {
        this.view = view === 'shelf' ? 'shelf' : 'posters';
        this.remember('view', this.view);
        const shelf = this.view === 'shelf';
        document.getElementById('viewShelf').setAttribute('aria-pressed', String(shelf));
        document.getElementById('viewPosters').setAttribute('aria-pressed', String(!shelf));
        document.getElementById('artistSearch').placeholder = shelf ? 'Search records...' : 'Search artists...';
        document.getElementById('artistsHeading').textContent = shelf ? 'Shelf' : 'Artists';
        document.getElementById('backToAlbums').textContent = shelf ? '← Back to the Shelf' : '← Back to Artists';
        Room.setView(this.view);
    }

    filterByFolder() {
        if (this.currentFolder === 'all') {
            this.filteredRecords = [...this.records];
        } else if (this.currentFolder === 'not-classical') {
            this.filteredRecords = this.records.filter(record => record.CollectionFolder !== 'Classical');
        } else {
            this.filteredRecords = this.records.filter(
                record => record.CollectionFolder === this.currentFolder
            );
        }

        this.selectedArtist = null;
        this.selectedAlbum = null;
        this.renderArtists();
        this.renderAlbums([]);
        this.renderAlbumDetails(null);
        this.updateRecordCount();

        // Mobile: Reset to artists view
        this.navigateToPane('artists');
    }

    filterArtists(searchTerm) {
        const term = searchTerm.toLowerCase();
        let matches = 0;

        document.querySelectorAll('#artistList .artist-item, #shelf .spine').forEach(item => {
            item.hidden = !item.dataset.search.includes(term);
            if (!item.hidden) matches++;
        });

        this.showNoArtists(matches === 0);
        Room.scroller.scrollLeft = 0;
        Room.arrange();
    }

    showNoArtists(show) {
        document.querySelectorAll('.no-artists').forEach(note => note.remove());
        if (show) document.getElementById('artistList').insertAdjacentHTML('beforeend', '<li class="no-artists">No artists found</li>');
        if (show) document.getElementById('shelf').insertAdjacentHTML('beforeend', '<li class="no-artists">No records found</li>');
    }

    getArtists() {
        const artistMap = new Map();

        this.filteredRecords.forEach(record => {
            const artist = record.Artist;
            if (!artistMap.has(artist)) {
                artistMap.set(artist, []);
            }
            artistMap.get(artist).push(record);
        });

        return Array.from(artistMap.entries())
            .map(([artist, albums]) => ({ artist, albums }))
            .sort((a, b) => Room.filedAs(a.artist).localeCompare(Room.filedAs(b.artist)));
    }

    renderArtists() {
        const artistList = document.getElementById('artistList');
        artistList.innerHTML = '';

        this.getArtists().forEach(({ artist, albums }) => {
            const li = Room.makePoster({ artist, albums });
            li.querySelector('button').addEventListener('click', () => this.selectArtist(artist, albums, li));
            artistList.appendChild(li);
        });

        Room.fillShelf(this.filteredRecords, album => this.pullFromShelf(album));

        // Keeps the current search applied and hangs the posters.
        this.filterArtists(document.getElementById('artistSearch').value);
    }

    selectArtist(artist, albums, item) {
        this.selectedArtist = artist;
        this.selectedAlbum = null;

        document.querySelectorAll('.artist-item').forEach(el => {
            const active = el === item;
            el.classList.toggle('active', active);
            el.querySelector('button').setAttribute('aria-pressed', String(active));
        });

        this.renderAlbums(albums);
        this.renderAlbumDetails(null);

        this.navigateToPane('albums');
        this.showFloor();
    }

    // Taking a record off the shelf puts it straight on the turntable, with the
    // rest of that artist's albums on the carpet.
    pullFromShelf(album) {
        const albums = this.filteredRecords.filter(record => record.Artist === album.Artist);
        this.selectedArtist = album.Artist;
        document.querySelectorAll('.artist-item').forEach(el => {
            const active = el.dataset.search === album.Artist.toLowerCase();
            el.classList.toggle('active', active);
            el.querySelector('button').setAttribute('aria-pressed', String(active));
        });
        this.renderAlbums(albums);
        this.selectAlbum(album, document.getElementById('albumList').children[albums.indexOf(album)]);
    }

    // A real photo of the band, taped above their records.
    renderBandPhoto(artist) {
        const figure = document.getElementById('bandPhoto');
        const photo = BandPhotos[artist];
        figure.hidden = !photo;
        figure.innerHTML = '';
        if (!photo) return;

        const license = photo.licenseUrl
            ? `<a href="${this.escapeHtml(photo.licenseUrl)}" target="_blank" rel="noopener">${this.escapeHtml(photo.license)}</a>`
            : this.escapeHtml(photo.license);
        figure.innerHTML = `
            <img src="photos/${photo.file}.webp" width="${photo.width}" height="${photo.height}" alt="${this.escapeHtml(photo.caption)}">
            <figcaption>
                <span class="photo-caption">${this.escapeHtml(photo.caption)}</span>
                <span class="photo-credit">Photo: <a href="${this.escapeHtml(photo.source)}" target="_blank" rel="noopener">${this.escapeHtml(photo.by)}</a> · ${license}</span>
            </figcaption>`;
    }

    renderAlbums(albums) {
        const albumList = document.getElementById('albumList');
        const heading = document.getElementById('albumsHeading');

        this.renderBandPhoto(albums.length ? albums[0].Artist : null);

        if (albums.length === 0) {
            heading.textContent = 'Albums';
            const spines = PosterArt.random('crate');
            albumList.className = 'album-list is-empty';
            albumList.innerHTML = `
                <div class="crate" aria-hidden="true">
                    <div class="spines">${Array.from({ length: 34 }, () => `<i class="pal-${spines.int(0, 9)}" style="height:${spines.int(78, 100)}%;flex-grow:${spines.int(2, 5)}"></i>`).join('')}</div>
                </div>
                <p class="empty-note">Select an artist to view their albums</p>`;
            return;
        }

        heading.textContent = albums[0].Artist;
        albumList.className = albums.length < 3 ? 'album-list few' : 'album-list';
        albumList.innerHTML = '';

        albums.forEach((album, index) => {
            const card = document.createElement('button');
            const style = album.style;
            const cached = this.albumCache.get(album.release_id);
            const r = PosterArt.random(album.Title);
            card.type = 'button';
            card.className = `album-card pal-${style.palette}`;
            card.style.setProperty('--tilt', `${r.range(-6, 6).toFixed(1)}deg`);
            card.style.setProperty('--drop', `${r.range(-7, 9).toFixed(0)}px`);
            card.style.setProperty('--deal', `${index * 45}ms`);

            const year = album.albumYear;

            card.innerHTML = `
                <span class="vinyl" aria-hidden="true"></span>
                <span class="sleeve">
                    ${PosterArt.draw(style.scene, album.Title, 'xMidYMin')}
                    <span class="sleeve-print">
                        <span class="album-title">${this.escapeHtml(album.Title)}</span>
                        <span class="album-meta"><span class="album-year">${this.escapeHtml(year)}</span> • ${this.escapeHtml(album.Label)}</span>
                    </span>
                </span>
            `;
            card.title = album.Title;
            if (cached && cached.imageUrl) this.showCoverOnSleeve(card, cached.imageUrl);

            card.addEventListener('click', () => {
                this.selectAlbum(album, card);
            });

            albumList.appendChild(card);
        });
        if (albums.length < 5) albumList.insertAdjacentHTML('beforeend', this.clutter());
    }

    // Once we've looked an album up, its sleeve on the carpet shows the real cover.
    showCoverOnSleeve(card, imageUrl) {
        const img = new Image();
        img.className = 'sleeve-cover';
        img.alt = '';
        img.onload = () => {
            card.querySelectorAll('.sleeve-cover').forEach(el => el.remove());
            card.querySelector('.art').after(img);
        };
        img.src = imageUrl;
    }

    selectAlbum(album, cardElement) {
        this.selectedAlbum = album;

        document.querySelectorAll('.album-card').forEach(card => {
            const active = card === cardElement;
            card.classList.toggle('active', active);
            card.setAttribute('aria-pressed', String(active));
        });

        Room.markSpine(album);
        this.renderAlbumDetails(album, cardElement);

        this.navigateToPane('details');
        this.showFloor();
    }

    turntable(discClass, disc) {
        return `
            <div class="deck" aria-hidden="true"><div class="turntable">
                <div class="platter"><div class="disc ${discClass}">${disc}</div><i class="shine"></i><i class="spindle"></i></div>
                <svg class="tonearm" viewBox="0 0 120 300"><defs><linearGradient id="chrome"><stop stop-color="#7d5a22"/><stop offset=".35" stop-color="#ffe9a8"/><stop offset=".6" stop-color="#b58232"/><stop offset="1" stop-color="#f1cb74"/></linearGradient></defs>
                    <circle cx="84" cy="42" r="30" fill="#1f1b18"/><circle cx="84" cy="42" r="22" fill="url(#chrome)"/>
                    <g class="arm"><rect x="74" y="2" width="20" height="24" rx="4" fill="#2b2622"/>
                    <path d="M84 20V170Q84 190 70 208L52 232" fill="none" stroke="#8b8b8b" stroke-width="8" stroke-linecap="round"/>
                    <path d="M83 20V170Q83 190 69 208L51 232" fill="none" stroke="#f4f4f4" stroke-width="3.4" stroke-linecap="round"/>
                    <path d="M60 222L40 250L30 243L50 215Z" fill="#17130f"/></g>
                    <circle cx="84" cy="42" r="9" fill="#e9e4da"/>
                </svg>
                <span class="pitch"></span><span class="power"></span>
                <span class="sticker sticker-prog">Prog<br>Rock!</span>
                <span class="sticker sticker-peace"><svg viewBox="-12 -12 24 24"><circle r="9.5"/><path d="M0 -9.5V9.5M0 0L-6.7 6.7M0 0L6.7 6.7"/></svg></span>
            </div>${this.clutter()}</div>`;
    }

    // Stuff nobody picked up off the carpet.
    clutter() {
        const tape = (x, y, turn, colour, label) => `<g transform="translate(${x} ${y}) rotate(${turn})">
            <rect x="-62" y="-39" width="124" height="78" rx="7" fill="#1d1a18"/><rect x="-54" y="-32" width="108" height="48" rx="4" fill="${colour}"/>
            <rect x="-54" y="-32" width="108" height="17" fill="#fff6dd"/><text y="-19" text-anchor="middle" font-family="Permanent Marker" font-size="11.5" fill="#232a5c">${label}</text>
            <rect x="-32" y="-9" width="64" height="20" rx="10" fill="#1d1a18"/><circle cx="-20" cy="1" r="7" fill="#fff6dd"/><circle cx="20" cy="1" r="7" fill="#fff6dd"/><circle cx="-20" cy="1" r="3" fill="#1d1a18"/><circle cx="20" cy="1" r="3" fill="#1d1a18"/>
            <path d="M-34 39L-28 22H28L34 39Z" fill="#3a342f"/></g>`;
        const pick = (x, y, turn, colour) => `<path d="M-13 -11Q0 -17 13 -11Q14 4 0 17Q-14 4 -13 -11Z" fill="${colour}" transform="translate(${x} ${y}) rotate(${turn})"/>`;
        return `<svg class="clutter" viewBox="0 0 400 250" aria-hidden="true">
            <path d="M118 196C150 244 210 236 214 196S262 150 300 178S372 214 396 190" fill="none" stroke="#17120f" stroke-width="5" stroke-linecap="round"/>
            <path d="M34 150C14 42 164 20 172 126" fill="none" stroke="#17120f" stroke-width="17" stroke-linecap="round"/><path d="M36 138C24 50 156 32 168 118" fill="none" stroke="#8a4a20" stroke-width="6" stroke-linecap="round"/>
            <g transform="rotate(-10 42 166)"><rect x="14" y="128" width="50" height="78" rx="23" fill="#17120f"/><rect x="6" y="138" width="24" height="58" rx="11" fill="#d9481c"/></g>
            <g transform="rotate(8 168 160)"><rect x="140" y="120" width="50" height="78" rx="23" fill="#17120f"/><rect x="176" y="130" width="24" height="58" rx="11" fill="#d9481c"/></g>
            ${tape(292, 62, -11, '#ee8a22', 'Prog Mix #7')}${tape(312, 138, 9, '#1f7a78', 'Road Trip')}
            ${pick(226, 44, 20, '#f4c23a')}${pick(216, 118, -40, '#3ddc84')}${pick(102, 100, 65, '#ff5fc4')}${pick(376, 226, 12, '#f4c23a')}</svg>`;
    }

    async renderAlbumDetails(album, card) {
        const detailsPane = document.getElementById('albumDetails');

        if (!album) {
            Room.markSpine(null);
            detailsPane.className = 'album-details';
            detailsPane.innerHTML = this.turntable('no-disc', '') + `
                <div class="notebook"><div class="page"><p class="empty-state">Select an album to view details</p>
                    <svg class="doodle" viewBox="0 0 200 120" aria-hidden="true"><path d="M20 92Q50 40 84 66T150 40M150 40L140 34M150 40L142 50M34 30l5 11 12 1-9 8 3 12-11-7-10 7 3-12-9-8 12-1ZM170 80c-8-12-24 0-10 12l10 9 10-9c14-12-2-24-10-12ZM70 20a9 9 0 1 0 1 0M80 28V6l12 4"/></svg></div></div>`;
            return;
        }

        const condition = this.getConditionClass(album['Collection Media Condition']);
        const sleeveCondition = this.getConditionClass(album['Collection Sleeve Condition']);
        const row = (label, value) => `
            <div class="detail-row">
                <dt class="detail-label">${label}</dt>
                <dd class="detail-value">${value}</dd>
            </div>`;
        const style = album.style;
        const art = PosterArt.draw(style.scene, album.Title, 'xMidYMid');
        const discogsLink = album.release_id
            ? `<a href="https://www.discogs.com/release/${encodeURIComponent(album.release_id)}" target="_blank" rel="noopener" class="wikipedia-link">View on Discogs</a>` : '';

        detailsPane.className = 'album-details playing';
        detailsPane.innerHTML = this.turntable(`pal-${style.palette}`, art) + `
            <div class="notebook"><div class="page">
                <div class="details-header">
                    <div class="album-cover-section">
                        <span class="paperclip" aria-hidden="true"></span>
                        <div class="cover-frame pal-${style.palette}">${art}</div>
                        <p class="cover-status" role="status">Finding the cover...</p>
                    </div>
                    <div class="details-names">
                        <h2 class="details-title">${this.escapeHtml(album.Title)}</h2>
                        <p class="details-artist">by ${this.escapeHtml(album.Artist)}</p>
                        <div class="links"><span id="wikiLink"></span>${discogsLink}</div>
                    </div>
                </div>

                <h3>Album Information</h3>
                <dl>
                    ${row('Artist', this.escapeHtml(album.Artist))}
                    ${row('Title', this.escapeHtml(album.Title))}
                    ${row('Label', this.escapeHtml(album.Label))}
                    ${album.original ? row('First Released', this.escapeHtml(this.niceDate(album.original))) : ''}
                    ${row('This Pressing', this.escapeHtml(this.releaseYear(album)))}
                    ${row('Format', this.escapeHtml(album.Format))}
                    ${row('Catalog #', this.escapeHtml(album['Catalog#']))}
                    ${row('Folder', this.escapeHtml(album.CollectionFolder))}
                </dl>

                <h3>Collection Details</h3>
                <dl>
                    ${row('Media Condition', `<span class="condition-badge ${condition}">${this.escapeHtml(album['Collection Media Condition'] || 'Not specified')}</span>`)}
                    ${row('Sleeve Condition', `<span class="condition-badge ${sleeveCondition}">${this.escapeHtml(album['Collection Sleeve Condition'] || 'Not specified')}</span>`)}
                    ${row('Date Added', this.formatDate(album['Date Added']))}
                    ${album['Collection Notes'] ? row('Notes', this.escapeHtml(album['Collection Notes'])) : ''}
                </dl>
            </div></div>`;

        // The notes are up already; the cover and links arrive when they're found.
        let albumData = this.albumCache.get(album.release_id);
        if (!albumData) {
            albumData = await this.fetchAlbumData(album);
            if (albumData.imageUrl && album.release_id) this.albumCache.set(album.release_id, albumData);
        }
        if (this.selectedAlbum !== album) return; // another record went on in the meantime

        if (albumData.wikiPageUrl) {
            document.getElementById('wikiLink').outerHTML =
                `<a href="${this.escapeHtml(albumData.wikiPageUrl)}" target="_blank" rel="noopener" class="wikipedia-link">View on Wikipedia</a>`;
        }

        const status = detailsPane.querySelector('.cover-status');
        if (!albumData.imageUrl) {
            status.textContent = 'Album cover not available';
            return;
        }

        const cover = new Image();
        cover.className = 'album-cover';
        cover.alt = `${album.Title} cover`;
        cover.onload = () => {
            if (this.selectedAlbum !== album) return;
            const onDisc = cover.cloneNode();
            onDisc.alt = '';
            detailsPane.querySelector('.cover-frame').replaceChildren(cover);
            detailsPane.querySelector('.disc').replaceChildren(onDisc);
            status.remove();
            if (card) this.showCoverOnSleeve(card, albumData.imageUrl);
        };
        cover.onerror = () => { status.textContent = 'Album cover not available'; };
        cover.src = albumData.imageUrl;
    }

    async fetchAlbumData(album) {
        let result = {
            imageUrl: null,
            wikiPageUrl: null
        };

        // First, try to get data from Discogs API using release_id
        if (album.release_id) {
            try {
                const discogsUrl = `https://api.discogs.com/releases/${album.release_id}`;
                const response = await fetch(discogsUrl, {
                    headers: {
                        'User-Agent': 'VinylCollectionApp/1.0'
                    }
                });

                if (response.ok) {
                    const data = await response.json();

                    // Get the primary image (cover)
                    if (data.images && data.images.length > 0) {
                        // Find primary image or use first one
                        const primaryImage = data.images.find(img => img.type === 'primary') || data.images[0];
                        result.imageUrl = primaryImage.uri;
                    }
                }
            } catch (error) {
                console.error('Error fetching Discogs data:', error);
            }
        }

        // If no image from Discogs, try Wikipedia as fallback
        if (!result.imageUrl) {
            try {
                const searchQuery = `${album.Artist} ${album.Title} album`;
                const searchUrl = `https://en.wikipedia.org/w/api.php?` +
                    `action=query&` +
                    `list=search&` +
                    `srsearch=${encodeURIComponent(searchQuery)}&` +
                    `format=json&` +
                    `origin=*`;

                const searchResponse = await fetch(searchUrl);
                const searchData = await searchResponse.json();

                if (searchData.query.search.length > 0) {
                    const pageTitle = searchData.query.search[0].title;
                    result.wikiPageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(pageTitle.replace(/ /g, '_'))}`;

                    // Get page images
                    const imageUrl = `https://en.wikipedia.org/w/api.php?` +
                        `action=query&` +
                        `titles=${encodeURIComponent(pageTitle)}&` +
                        `prop=pageimages&` +
                        `pithumbsize=500&` +
                        `format=json&` +
                        `origin=*`;

                    const imageResponse = await fetch(imageUrl);
                    const imageData = await imageResponse.json();

                    const pages = imageData.query.pages;
                    const pageId = Object.keys(pages)[0];
                    const thumbnail = pages[pageId].thumbnail;

                    if (thumbnail) {
                        result.imageUrl = thumbnail.source;
                    }
                }
            } catch (error) {
                console.error('Error fetching Wikipedia data:', error);
            }
        } else {
            // Still get Wikipedia link even if we have Discogs image
            try {
                const searchQuery = `${album.Artist} ${album.Title} album`;
                const searchUrl = `https://en.wikipedia.org/w/api.php?` +
                    `action=query&` +
                    `list=search&` +
                    `srsearch=${encodeURIComponent(searchQuery)}&` +
                    `format=json&` +
                    `origin=*`;

                const searchResponse = await fetch(searchUrl);
                const searchData = await searchResponse.json();

                if (searchData.query.search.length > 0) {
                    const pageTitle = searchData.query.search[0].title;
                    result.wikiPageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(pageTitle.replace(/ /g, '_'))}`;
                }
            } catch (error) {
                console.error('Error fetching Wikipedia link:', error);
            }
        }

        return result;
    }

    // Discogs exports a 0 when it doesn't know the year.
    releaseYear(album) {
        return album.Released && album.Released !== '0' ? album.Released : 'Unknown';
    }

    // "1976-02-13" -> "February 13, 1976", and "1976-02" or "1976" as far as they go.
    niceDate(date) {
        const [year, month, day] = date.split('-').map(Number);
        if (!month) return String(year);
        const options = day ? { year: 'numeric', month: 'long', day: 'numeric' } : { year: 'numeric', month: 'long' };
        return new Date(year, month - 1, day || 1).toLocaleDateString('en-US', options);
    }

    getConditionClass(condition) {
        if (!condition) return '';

        const conditionLower = condition.toLowerCase();
        if (conditionLower.includes('mint (m)')) return 'condition-mint';
        if (conditionLower.includes('near mint') || conditionLower.includes('nm')) return 'condition-nm';
        if (conditionLower.includes('very good plus') || conditionLower.includes('vg+')) return 'condition-vgp';
        if (conditionLower.includes('very good') && !conditionLower.includes('plus')) return 'condition-vg';
        if (conditionLower.includes('good plus') || conditionLower.includes('g+')) return 'condition-gp';
        if (conditionLower.includes('good (g)') || conditionLower === 'good') return 'condition-g';
        if (conditionLower.includes('fair') || conditionLower.includes('f')) return 'condition-f';

        return '';
    }

    formatDate(dateString) {
        if (!dateString) return 'Unknown';

        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch {
            return dateString;
        }
    }

    updateRecordCount() {
        const count = this.filteredRecords.length;
        const total = this.records.length;
        const countElement = document.getElementById('recordCount');

        if (this.currentFolder === 'all') {
            countElement.textContent = `${total} records`;
        } else {
            countElement.textContent = `${count} of ${total} records`;
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new VinylCollectionApp();
});
