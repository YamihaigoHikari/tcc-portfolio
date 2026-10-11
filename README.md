# The Creative Corridor Production

A responsive company portfolio restored from the surviving site and desktop/mobile video references. Plain HTML, CSS, and JavaScript; no dependencies or build step.

## Project files

```text
tcc-portfolio/
├── index.html       # Page content, ten service panels, and contact details
├── styles.css       # Responsive layouts, glass, glow, and motion
├── script.js        # Service tabs, menu, project previews, and email drafts
├── assets/
│   ├── logo.svg
│   ├── favicon.svg
│   ├── hero.jpg
│   ├── editorial.jpg
│   ├── product.jpg
│   └── event.jpg
├── preview.mjs      # Optional local preview server
├── README.md
└── .gitignore
```

The project root is the only website source. There are no duplicate source or build directories. Edit these files directly.

## Preview locally

With Node.js installed, run from this folder:

```sh
node preview.mjs
```

Open `http://127.0.0.1:4173`. Stop the server with Ctrl+C. You can also open `index.html` directly for a quick preview.

## GitHub

GitHub repository: https://github.com/YamihaigoHikari/tcc-portfolio

GitHub Pages publishes the `main` branch from its root folder. A build or package installation is not required; `.nojekyll` serves the files directly. The site uses relative paths, so it runs under the repository subpath. The preview server is only for local development. Local publishing records and temporary files in `.openai/` and `.qa/` are excluded from Git.

## Features and editing

- All ten services have independent panels and shareable links such as `#service-photography` and `#service-equipment-rental`.
- Desktop uses a vertical service list. Phones use a swipeable list and previous/next controls. Tabs support arrow keys, Home, and End.
- The floating navigation, gold ambient lighting, glass panels, and blur reveals preserve the recorded design. Reduced-motion settings are respected; phones use static ambient lighting.
- Gallery cards open keyboard-accessible previews. Escape closes previews and the mobile menu.
- Service enquiries preselect the corresponding service in the contact form.
- The contact form validates the details and prepares an email draft. The visitor opens the draft in their email app and sends it themselves. It does not automatically send or store messages.

Company details are in `index.html`. Replace the gallery images, labels, and matching `projects` data in `script.js` together when adding actual work. Shared color and typography variables are at the start of `styles.css`; recovery refinements are grouped at the end.

## Content still awaiting company material

The gallery and service photographs are labeled visual references, not completed TCC work. Testimonials are labeled sample copy, not actual client reviews. Replace them with authorized company work and reviews before using them as endorsements. Facebook, TikTok, and Messenger destinations have not been supplied; no accounts were guessed.

Barlow Condensed and DM Sans load from Google Fonts with local fallbacks. Photos and logos are stored locally. The site remains readable without JavaScript, including all service panels.

## Recovery backup

The previous `dist/` and `tcc-website/` copies, old ZIPs, obsolete migration script, Sites configuration, and verification artifacts are preserved outside this repository in the local `tcc-recovery-backup-2026-10-11` folder supplied with the recovery. They are not needed to run the website.

Browser verification covered eight widths from 320px to 1920px, all ten service tabs, keyboard navigation, direct service links, browser history, gallery dialogs, email-draft validation, reduced motion, and the no-JavaScript fallback. No missing assets or JavaScript errors were detected. This verifies simulated desktop and phone layouts, not testing on physical devices.

## Reference photo credits

These existing Pexels photographs illustrate the creative direction:

- Caleb Oquendo — https://www.pexels.com/photo/video-camera-on-tripod-in-studio-7709678/
- Felix Young — https://www.pexels.com/photo/close-up-portrait-of-a-woman-in-a-black-dress-25016221/
- Baron Z — https://www.pexels.com/photo/close-up-of-a-bottle-of-perfume-14402561/
- Daniel Marín — https://www.pexels.com/photo/lights-behind-crowd-on-concert-18384921/
