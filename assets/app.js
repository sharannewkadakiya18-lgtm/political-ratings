let DATA = [];
let CHART;

const els = {
  lastUpdated: document.getElementById('lastUpdated'),
  search: document.getElementById('search'),
  party: document.getElementById('partyFilter'),
  sortBy: document.getElementById('sortBy'),
  rows: document.getElementById('rows'),
  noResults: document.getElementById('noResults'),
  chart: document.getElementById('topChart'),
};

init();

async function init() {
  const res = await fetch('data/politicians.json', { cache: 'no-store' });
  const json = await res.json();
  DATA = json.items || [];
  els.lastUpdated.textContent = json.last_updated || 'Unknown';
  populatePartyFilter(DATA);
  render();
  bind();
}

function bind() {
  els.search.addEventListener('input', render);
  els.party.addEventListener('change', render);
  els.sortBy.addEventListener('change', render);
}

function populatePartyFilter(items) {
  const set = new Set(items.map(x => x.party).filter(Boolean));
  [...set].sort().forEach(p => {
    const o = document.createElement('option');
    o.value = p; o.textContent = p;
    els.party.appendChild(o);
  });
}

function render() {
  const q = els.search.value.trim().toLowerCase();
  const party = els.party.value;

  let rows = DATA.filter(x => {
    const hay = `${x.name} ${x.party} ${x.state} ${x.role}`.toLowerCase();
    const partyOk = !party || x.party === party;
    return (!q || hay.includes(q)) && partyOk;
  });

  rows = sortRows(rows, els.sortBy.value);

  drawTable(rows);
  drawChart(rows);
}

function sortRows(rows, mode) {
  const by = {
    ratingDesc: (a,b)=> (b.rating??0)-(a.rating??0),
    ratingAsc:  (a,b)=> (a.rating??0)-(b.rating??0),
    nameAsc:    (a,b)=> a.name.localeCompare(b.name),
    stateAsc:   (a,b)=> (a.state||'').localeCompare(b.state||''),
  };
  return rows.slice().sort(by[mode] || by.ratingDesc);
}

function drawTable(rows) {
  els.rows.innerHTML = '';
  if (!rows.length) { els.noResults.classList.remove('hidden'); return; }
  els.noResults.classList.add('hidden');

  for (const x of rows) {
    const tr = document.createElement('tr');

    tr.innerHTML = `
      <td class="td font-semibold">${escapeHTML(x.name)}</td>
      <td class="td"><span class="badge">${escapeHTML(x.party || '—')}</span></td>
      <td class="td">${escapeHTML(x.state || '—')}</td>
      <td class="td">${escapeHTML(x.role || '—')}</td>
      <td class="td">
        <div class="flex items-center gap-2">
          <div class="w-12 text-right tabular-nums">${fmtRating(x.rating)}</div>
          <div class="ratingBar w-40"><span style="width:${clamp(x.rating,0,100)}%"></span></div>
        </div>
      </td>
      <td class="td">${escapeHTML(x.method || '—')}</td>
      <td class="td">${x.sample ? Number(x.sample).toLocaleString() : '—'}</td>
      <td class="td">${escapeHTML(x.date || '—')}</td>
      <td class="td">${x.source_url ? `<a class="link" href="${escapeAttr(x.source_url)}" target="_blank" rel="noopener">source</a>` : '—'}</td>
    `;
    els.rows.appendChild(tr);
  }
}

function drawChart(rows) {
  const top = rows.slice().sort((a,b)=> (b.rating??0)-(a.rating??0)).slice(0,10);
  const labels = top.map(x => x.name);
  const ratings = top.map(x => x.rating ?? 0);

  const data = {
    labels,
    datasets: [{
      label: 'Rating',
      data: ratings,
      borderWidth: 1,
    }]
  };

  if (CHART) CHART.destroy();
  CHART = new Chart(els.chart, {
    type: 'bar',
    data,
    options: {
      animation: false,
      responsive: true,
      scales: {
        y: { beginAtZero: true, max: 100, ticks: { stepSize: 20 } }
      },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => `${ctx.parsed.y}%` } }
      }
    }
  });
}

// utils
function clamp(v, min, max){ return Math.max(min, Math.min(max, Number(v||0))); }
function fmtRating(v){ return v==null ? '—' : `${clamp(v,0,100).toFixed(0)}%`; }
function escapeHTML(s){ return (s??'').toString().replace(/[&<>"']/g,m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }
function escapeAttr(s){ return escapeHTML(s).replace(/"/g,'&quot;'); }
