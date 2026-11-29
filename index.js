const app = document.getElementById('app');
const search = document.getElementById('search');
let data = [];

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url);
  return res.json();
}

async function load() {
  try {
    const idx = await fetchJson('countries/index.json');
    data = await Promise.all(idx.map(async c => {
      const country = await fetchJson('countries/' + c.code + '.json');
      let teamData = { leagues: [] };
      try { teamData = await fetchJson('countries/' + c.code + '-teams.json'); } catch (e) {}
      const teamMap = {};
      for (const l of teamData.leagues || []) teamMap[l.name] = l.teams || [];
      country.leagues = country.leagues.map(l => ({ ...l, teamList: teamMap[l.name] || [] }));
      return country;
    }));
    render('');
  } catch (e) {
    app.innerHTML = '<div class="err">データの読み込みに失敗しました。ローカルでは CORS 制限のため表示できない場合があります。GitHub Pages など HTTP サーバー上で開いてください。</div>';
  }
}

function render(q) {
  q = q.trim().toLowerCase();
  app.innerHTML = '';
  for (const c of data) {
    const leagues = c.leagues.filter(l =>
      !q || c.country.toLowerCase().includes(q) || l.name.toLowerCase().includes(q) ||
      l.teamList.some(t => t.toLowerCase().includes(q)));
    if (q && leagues.length === 0) continue;
    const div = document.createElement('div');
    div.className = 'country' + (q ? ' open' : '');
    div.innerHTML = '<div class="country-head"><span class="flag">' + c.flag + '</span><h2>' + c.country +
      '</h2><span class="count">' + c.leagues.length + ' リーグ</span><span class="chev">▶</span></div><div class="leagues"></div>';
    const box = div.querySelector('.leagues');
    for (const l of leagues) {
      const el = document.createElement('div');
      el.className = 'league';
      const chips = l.teamList.map(t => '<span class="chip">' + t + '</span>').join('');
      el.innerHTML = '<div class="league-top"><span class="tier-badge">Tier ' + l.tier + '</span><span class="league-name">' +
        l.name + '</span><span class="league-teams">' + l.teams + ' チーム</span></div>' +
        (chips ? '<div class="teams">' + chips + '</div>' : '');
      box.appendChild(el);
    }
    div.querySelector('.country-head').addEventListener('click', () => div.classList.toggle('open'));
    app.appendChild(div);
  }
  if (!app.children.length) app.innerHTML = '<div class="empty">該当する国・リーグ・チームが見つかりません</div>';
}

search.addEventListener('input', e => render(e.target.value));
load();