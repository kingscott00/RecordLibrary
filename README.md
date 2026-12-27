# Scott's Vinyl Collection

A 1977 bedroom for browsing a vinyl collection exported from Discogs: wood paneling, shag carpet, a lava lamp, and a wall full of prog rock posters.

## Features

- **The Wall**: Every artist is a one-of-a-kind poster, ticket stub or patch. More records means a bigger poster. Drag, swipe or use the mouse wheel to walk along it.
- **The Receiver**: The tuner dial is the wall's scrollbar, next to the folder filter and artist search
- **The Carpet**: The selected artist's albums, dealt out as record sleeves
- **The Turntable and Notebook**: The selected album spins as a picture disc, with its details in a spiral notebook
- **Blacklight Mode**: Flip the light switch and everything glows
- **Cover Art and Links**: Covers from Discogs or Wikipedia, with links to both
- **Works Everywhere**: Desktop, iPad, and phone (one spot in the room at a time)
- **Static Site**: No server required - host on GitHub Pages

## Usage

### Viewing Locally

1. Open `index.html` in a modern web browser
2. The collection will load automatically

### Hosting on GitHub Pages

1. Push the repository to GitHub
2. Go to Settings > Pages
3. Select the branch to deploy (e.g., `main` or `claude/vinyl-collection-webapp-01YMurNXrg7cME6ED5k3LDS5`)
4. Your site will be available at `https://kingscott00.github.io/RecordLibrary/`

## Navigation

1. **Pick a folder** on the receiver to filter by genre
2. **Browse the wall**, or turn the tuner to jump to a letter
3. **Click a poster** to put that artist's albums on the carpet
4. **Click a sleeve** to play it and read its details

## Files

- `app.js`: loads the collection and handles filtering, selection, and cover lookups
- `art.js`: draws the posters and sleeves, seeded by name so each one stays the same
- `room.js`: hangs the wall and runs the tuner, lights, lava lamp, and cat
- `fonts/`: open-licensed fonts (see `fonts/LICENSES.txt`)

## Data Source

The collection data is loaded from `scottking11-collection-20251121-1936.csv`, exported from Discogs.

## Technologies

- Pure HTML, CSS, and JavaScript (no frameworks required)
- Discogs and Wikipedia APIs for album artwork
- Generated SVG posters and a canvas-drawn carpet
- Modern ES6+ JavaScript

## Browser Compatibility

Works best in modern browsers with JavaScript enabled:
- Chrome/Edge (recommended)
- Safari
- Firefox

## Collection Stats

Your current collection includes:
- 280 vinyl records
- 9 different folders/genres
- Rock (173), Classical (56), Folk/Country (11), and more

Enjoy browsing your collection!
