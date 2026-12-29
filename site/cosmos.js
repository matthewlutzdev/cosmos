const $ = s => document.querySelector(s);

// How far light has gone since the page opened.
const KM_PER_SECOND = 299792.458;
const PLACES = [['the Moon', 1.28], ['the Sun’s distance', 499], ['Jupiter’s orbit', 2595], ['Saturn’s orbit', 4760], ['Pluto’s orbit', 19700]];
const clock = $('#clock'), gone = clock.querySelector('b'), next = clock.querySelector('i');
const opened = performance.now();
const mmss = s => {
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = String(Math.floor(s % 60)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};
function tick() {
  const s = (performance.now() - opened) / 1000;
  gone.textContent = Math.round(s * KM_PER_SECOND).toLocaleString('en-US') + ' km';
  const to = PLACES.find(p => p[1] > s);
  next.textContent = to ? `Reaches ${to[0]} in ${mmss(to[1] - s)}` : 'It has left the planets behind';
}
clock.hidden = false;
tick();
setInterval(tick, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1000 : 80);

// Stars by distance in light-years, rounded.
const STARS = [
  ['Alpha Centauri', 4.3, 'Centaurus'], ['Sirius', 8.6, 'Canis Major'], ['Epsilon Eridani', 10.5, 'Eridanus'], ['Procyon', 11.5, 'Canis Minor'],
  ['Altair', 16.7, 'Aquila'], ['Eta Cassiopeiae', 19.4, 'Cassiopeia'], ['Vega', 25, 'Lyra'], ['Chara', 27.5, 'Canes Venatici'],
  ['Pollux', 33.8, 'Gemini'], ['Denebola', 36, 'Leo'], ['Arcturus', 36.7, 'Boötes'], ['Capella', 43, 'Auriga'], ['Errai', 45, 'Cepheus'],
  ['Rasalhague', 48.6, 'Ophiuchus'], ['Castor', 51, 'Gemini'], ['Caph', 54.7, 'Cassiopeia'], ['Aldebaran', 66, 'Taurus'],
  ['Alphecca', 75, 'Corona Borealis'], ['Regulus', 79, 'Leo'], ['Alioth', 82.6, 'Ursa Major'], ['Gacrux', 88.6, 'Crux'], ['Algol', 93, 'Perseus'],
  ['Diphda', 96, 'Cetus'], ['Alhena', 109, 'Gemini'], ['Achernar', 139, 'Eridanus'],
];
const thisYear = new Date().getFullYear();
$('#year').max = thisYear;
$('#age').addEventListener('submit', e => {
  e.preventDefault();
  const year = +$('#year').value, age = thisYear - year;
  const [name, ly, where] = STARS.reduce((a, b) => Math.abs(b[1] - age) < Math.abs(a[1] - age) ? b : a);
  const left = Math.round(thisYear - ly), gap = Math.abs(left - year);
  const big = document.createElement('strong'), p = document.createElement('p');
  big.textContent = name;
  p.textContent = `It’s in the constellation ${where}, about ${ly} light-years away. The light you’d see tonight left around ${left}, ` +
    (gap === 0 ? 'the year you were born.' : `${gap} ${gap === 1 ? 'year' : 'years'} ${left < year ? 'before' : 'after'} you were born. It’s the closest match on my list.`);
  $('#star').replaceChildren(big, p);
});

// NASA's picture library. It needs no key.
const grid = $('#grid'), msg = $('#msg'), more = $('#more'), big = $('#big');
let words = '', page = 1, run = 0;
const https = u => u.replace(/^http:/, 'https:');
function pick(links, width) {
  const jpg = links.filter(l => l.render === 'image' && !/~orig\./.test(l.href));
  const fit = jpg.filter(l => (l.width || 0) <= width).sort((a, b) => (b.width || 0) - (a.width || 0))[0];
  return fit || jpg[0] || links[0];
}
function show(d, links) {
  const img = big.querySelector('img');
  img.src = https(pick(links, 1920).href);
  img.alt = d.title;
  $('#bt').textContent = d.title;
  big.querySelector('.by').textContent = [d.photographer || d.secondary_creator || 'NASA', new Date(d.date_created).getUTCFullYear() || ''].filter(Boolean).join(', ');
  big.querySelector('.txt').textContent = new DOMParser().parseFromString(d.description || '', 'text/html').body.textContent;
  big.querySelector('a').href = 'https://images.nasa.gov/details/' + encodeURIComponent(d.nasa_id);
  big.showModal();
  big.scrollTop = 0;
}
async function load(fresh) {
  const mine = ++run;
  if (fresh) { page = 1; grid.replaceChildren(); }
  more.hidden = true;
  msg.textContent = 'Searching NASA’s library';
  try {
    const r = await fetch('https://images-api.nasa.gov/search?' + new URLSearchParams({ q: words, media_type: 'image', page_size: 24, page }));
    if (!r.ok) throw new Error(r.status);
    const { items, metadata } = (await r.json()).collection;
    if (mine !== run) return;
    for (const { data: [d], links = [] } of items) {
      if (!links.length) continue;
      const small = pick(links, 640), b = document.createElement('button'), img = new Image();
      if (small.width && small.height) { img.width = small.width; img.height = small.height; }
      img.loading = 'lazy';
      img.alt = d.title;
      img.src = https(small.href);
      img.onerror = () => b.remove();
      b.append(img);
      b.onclick = () => show(d, links);
      grid.append(b);
    }
    const n = metadata.total_hits;
    msg.textContent = n ? `${n.toLocaleString('en-US')} ${n === 1 ? 'picture' : 'pictures'} for “${words}”` : `Nothing for “${words}”. Try a shorter or more general word.`;
    more.hidden = page * 24 >= n;
  } catch {
    if (mine !== run) return;
    msg.textContent = 'NASA’s library didn’t answer. Check your connection and search again.';
    if (!fresh) { page--; more.hidden = false; }
  }
}
const search = q => { if (q = q.trim()) { words = q; load(true); } };
$('#find').addEventListener('submit', e => { e.preventDefault(); search($('#q').value); });
$('.tags').addEventListener('click', e => { if (e.target.matches('button')) search($('#q').value = e.target.textContent); });
more.onclick = () => { page++; load(false); };
big.querySelector('.shut').onclick = () => big.close();
big.addEventListener('click', e => { if (e.target === big) big.close(); });
big.addEventListener('close', () => big.querySelector('img').removeAttribute('src'));

// The first search waits until you get near it.
new IntersectionObserver((seen, o) => {
  if (seen.some(s => s.isIntersecting)) { o.disconnect(); if (!words) search('Nebula'); }
}, { rootMargin: '600px' }).observe($('#look'));
