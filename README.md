# FoE Rechner – browser extension

A small calculator for Forge of Empires Great Buildings (Legendäre Gebäude). Open it from the browser toolbar, pick a building and a level, and you get the FP cost for every patron place, your own share and the lock-in value. The Snipe-Check tab tells you whether a place is still worth taking.

The interface is in German, since that's who I built it for.

![Rechner](screenshots/rechner.png)

## Install

- Chrome / Brave: [Chrome Web Store](https://chromewebstore.google.com/detail/cndijoffdmfhedadcjeaeoohfmjeaimb)
- Edge: [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/hgnipempncblfjfndpjimihfkcejcadc)
- Firefox: [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/foe-rechner/)
- Opera: in review

Or load it unpacked: clone this repo, open `chrome://extensions`, turn on developer mode and choose "Load unpacked".

## What's inside

- `data.js` – cost tables for all 49 Great Buildings (gold up to level 500, copper up to 200)
- `calc.js` – patron rewards, factor (1.85–2.00), Arc bonus and snipe math
- `popup.*` – the UI

No permissions, no network requests, no tracking. Everything runs locally.

## More

The same numbers, plus tables and guides, are on [foepro.de](https://foepro.de/), the site this extension comes from.

Unofficial fan tool, not affiliated with InnoGames. Forge of Empires is a trademark of InnoGames GmbH.
