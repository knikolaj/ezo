// The demo page (scripts/site.js): the town without a server, with made-up friends.
{
window.BASE = ''; // recordings lie next to the page
const TOWNS = [['alpine', 'Alpine town'], ['tbilisi', 'Old Tbilisi'], ['castle', 'Winter castle']], known = t => TOWNS.some(([v]) => v === t);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let town = new URLSearchParams(location.search).get('town');
if (!known(town)) try { town = localStorage.getItem('town-scene'); } catch { /* private mode */ }
if (!known(town)) town = 'alpine';
const place = el('select', { id: 'scene' }, ...TOWNS.map(([value, textContent]) => el('option', { value, textContent })));
document.body.dataset.town = place.value = town;
place.onchange = () => { window.leaveTown(); try { localStorage.setItem('town-scene', place.value); } catch { /* private mode */ } location.search = '?town=' + place.value; };
document.getElementById('moods').prepend(el('label', { className: 'row' }, el('span', { textContent: 'Town' }), place));
document.getElementById('bar').prepend(el('a', { id: 'own', href: 'https://github.com/knikolaj/ezo#your-own-town', textContent: 'Make your own town', title: 'These friends are made up. Run Ezo yourself and invite real ones' }));
document.body.append(el('script', { src: `scenes/${town}.js` }));
}
