const ODDS_API_KEY = "e6500ae871ced567b16b2520baebb0a5";
const GROQ_API_KEY = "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";

let analyzedGames = [];

async function analyze() {
  const sport = document.getElementById("sport").value;
  const btn = document.querySelector("button");
  const status = document.getElementById("status");
  const error = document.getElementById("error");
  const result = document.getElementById("result");

  btn.disabled = true;
  btn.textContent = "Fetching live odds...";
  status.textContent = "Connecting to sportsbooks...";
  status.classList.remove("hidden");
  error.classList.add("hidden");
  result.innerHTML = "";

  try {
    const oddsRes = await fetch(
      `https://api.the-odds-api.com/v4/sports/${sport}/odds/?apiKey=${ODDS_API_KEY}&regions=us,uk&markets=h2h&oddsFormat=decimal`
    );
    if (!oddsRes.ok) throw new Error("Failed to fetch odds. Check your API key.");
    const games = await oddsRes.json();

    if (!games.length) {
      result.innerHTML = `<div class="error" style="display:block">No upcoming games found for this sport right now. Try another sport.</div>`;
      return;
    }

    status.textContent = "Analyzing odds for anomalies...";

    analyzedGames = games.slice(0, 8).map(game => {
      const bookmakers = game.bookmakers || [];
      if (!bookmakers.length) return { ...game, anomaly: false, variance: 0, bestOdds: {} };

      const homeOdds = bookmakers
        .map(b => b.markets?.[0]?.outcomes?.find(o => o.name === game.home_team)?.price)
        .filter(Boolean);

      const awayOdds = bookmakers
        .map(b => b.markets?.[0]?.outcomes?.find(o => o.name === game.away_team)?.price)
        .filter(Boolean);

      if (!homeOdds.length) return { ...game, anomaly: false, variance: 0, bestOdds: {} };

      const maxHome = Math.max(...homeOdds);
      const minHome = Math.min(...homeOdds);
      const maxAway = Math.max(...awayOdds);
      const variance = ((maxHome - minHome) / minHome * 100).toFixed(1);
      const anomaly = variance > 8;

      const bestOdds = {
        home: maxHome,
        away: maxAway,
        homeBook: bookmakers.find(b =>
          b.markets?.[0]?.outcomes?.find(o => o.name === game.home_team && o.price === maxHome)
        )?.title || "",
        awayBook: bookmakers.find(b =>
          b.markets?.[0]?.outcomes?.find(o => o.name === game.away_team && o.price === maxAway)
        )?.title || ""
      };

      return { ...game, anomaly, variance: parseFloat(variance), bestOdds, homeOdds, awayOdds };
    });

    const anomalies = analyzedGames.filter(g => g.anomaly);

    status.textContent = "Running AI analysis...";

    const anomalySummary = anomalies.slice(0, 3).map(g =>
      `${g.home_team} vs ${g.away_team}: ${g.variance}% variance in home odds. Best home: ${g.bestOdds.home} at ${g.bestOdds.homeBook}.`
    ).join("\n");

    let aiInsight = "No significant anomalies detected in this batch.";

    if (anomalies.length > 0) {
      const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          max_tokens: 300,
          messages: [
            { role: "system", content: "You are a sharp sports trading analyst. Be concise. 2-3 sentences total." },
            { role: "user", content: `These games show significant odds variance across bookmakers. Explain what this signals from a trading perspective:\n\n${anomalySummary}` }
          ]
        })
      });
      const groqData = await groqRes.json();
      aiInsight = groqData.choices?.[0]?.message?.content || aiInsight;
    }

    renderResults(analyzedGames, anomalies.length, aiInsight);

  } catch (err) {
    error.textContent = "⚠ " + (err.message || "Something went wrong. Try again.");
    error.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "Detect Anomalies →";
    status.classList.add("hidden");
  }
}

function renderResults(games, anomalyCount, aiInsight) {
  const result = document.getElementById("result");

  const totalBooks = games.reduce((a, g) => a + (g.bookmakers?.length || 0), 0);

  const gamesHtml = games.map((game, idx) => {
    const commenceTime = new Date(game.commence_time).toLocaleString();
    const isAnomaly = game.anomaly;

    return `
      <div class="game-card ${isAnomaly ? 'anomaly' : ''}" id="card-${idx}" onclick="toggleGame(${idx})">
        <div class="game-row">
          <div class="game-status-icon">${isAnomaly ? '⚡' : '●'}</div>
          <div class="game-info">
            <div class="game-teams">${game.home_team} vs ${game.away_team}</div>
            <div class="game-meta">${commenceTime} · ${game.bookmakers?.length || 0} bookmakers</div>
          </div>
          <div class="game-right">
            <span class="variance-badge ${isAnomaly ? 'high' : 'normal'}">
              ${isAnomaly ? `⚡ ${game.variance}% variance` : '✓ Normal'}
            </span>
            <span class="expand-hint">click to expand</span>
          </div>
        </div>
        <div class="expanded-panel" id="panel-${idx}">
          <div class="panel-title">Best Available Odds</div>
          <div class="best-odds-row">
            <div class="best-odds-card">
              <div class="best-odds-team">${game.home_team}</div>
              <div class="best-odds-value">${game.bestOdds?.home?.toFixed(2) || '-'}</div>
              <div class="best-odds-book">${game.bestOdds?.homeBook || ''}</div>
            </div>
            <div class="best-odds-card">
              <div class="best-odds-team">${game.away_team}</div>
              <div class="best-odds-value">${game.bestOdds?.away?.toFixed(2) || '-'}</div>
              <div class="best-odds-book">${game.bestOdds?.awayBook || ''}</div>
            </div>
          </div>

          <div class="panel-title">All Bookmakers</div>
          <div class="bookmakers-grid">
            ${(game.bookmakers || []).map(b => {
              const home = b.markets?.[0]?.outcomes?.find(o => o.name === game.home_team);
              const away = b.markets?.[0]?.outcomes?.find(o => o.name === game.away_team);
              const draw = b.markets?.[0]?.outcomes?.find(o => o.name === "Draw");
              return `
                <div class="bookmaker-card">
                  <div class="bookmaker-name">${b.title}</div>
                  <div class="odds-row">
                    <span class="odds-label">${game.home_team.split(" ").pop()}</span>
                    <span class="odds-value ${home?.price === game.bestOdds?.home ? 'best' : ''}">${home?.price?.toFixed(2) || '-'}</span>
                  </div>
                  ${draw ? `<div class="odds-row"><span class="odds-label">Draw</span><span class="odds-value">${draw.price?.toFixed(2)}</span></div>` : ''}
                  <div class="odds-row">
                    <span class="odds-label">${game.away_team.split(" ").pop()}</span>
                    <span class="odds-value ${away?.price === game.bestOdds?.away ? 'best' : ''}">${away?.price?.toFixed(2) || '-'}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="game-ai-box" id="ai-${idx}">
            <div class="game-ai-label">AI ANALYSIS</div>
            <div class="game-ai-text loading-text">Click to load AI analysis for this game...</div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  result.innerHTML = `
    <div class="summary-bar">
      <div class="summary-card">
        <div class="summary-number">${games.length}</div>
        <div class="summary-label">Games Analyzed</div>
      </div>
      <div class="summary-card">
        <div class="summary-number" style="color:#f59e0b">${anomalyCount}</div>
        <div class="summary-label">Anomalies Flagged</div>
      </div>
      <div class="summary-card">
        <div class="summary-number" style="color:#22c55e">${totalBooks}</div>
        <div class="summary-label">Bookmakers Scanned</div>
      </div>
    </div>

    ${anomalyCount > 0 ? `
      <div class="ai-box">
        <div class="ai-box-label">MARKET OVERVIEW · AI ANALYSIS</div>
        <div class="ai-box-text">${aiInsight}</div>
      </div>
    ` : ''}

    <div class="games-list">${gamesHtml}</div>

    <div class="footer">
      Built by Juan Carlos Garcia · Sports Odds Anomaly Detector · github.com/austrihub
    </div>
  `;
}

async function toggleGame(idx) {
  const panel = document.getElementById(`panel-${idx}`);
  const card = document.getElementById(`card-${idx}`);
  const aiBox = document.getElementById(`ai-${idx}`);
  const game = analyzedGames[idx];

  const isOpen = panel.classList.contains('open');

  // Close all panels first
  document.querySelectorAll('.expanded-panel').forEach(p => p.classList.remove('open'));
  document.querySelectorAll('.game-card').forEach(c => c.classList.remove('expanded'));

  if (!isOpen) {
    panel.classList.add('open');
    card.classList.add('expanded');

    // Load AI analysis for this specific game if not already loaded
    if (aiBox.querySelector('.loading-text')) {
      aiBox.querySelector('.game-ai-text').textContent = "Analyzing this game...";

      const bookmakers = (game.bookmakers || []).slice(0, 5);
      const oddsDesc = bookmakers.map(b => {
        const home = b.markets?.[0]?.outcomes?.find(o => o.name === game.home_team);
        const away = b.markets?.[0]?.outcomes?.find(o => o.name === game.away_team);
        return `${b.title}: ${game.home_team} ${home?.price?.toFixed(2)}, ${game.away_team} ${away?.price?.toFixed(2)}`;
      }).join(' | ');

      try {
        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${GROQ_API_KEY}`
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            max_tokens: 200,
            messages: [
              { role: "system", content: "You are a sharp sports trading analyst. 2-3 sentences, specific and actionable." },
              { role: "user", content: `Analyze this game from a trading perspective: ${game.home_team} vs ${game.away_team}. Odds variance: ${game.variance}%. Bookmaker odds: ${oddsDesc}. What does this tell a trader?` }
            ]
          })
        });
        const data = await groqRes.json();
        const text = data.choices?.[0]?.message?.content || "Analysis unavailable.";
        aiBox.querySelector('.game-ai-text').textContent = text;
        aiBox.querySelector('.game-ai-text').classList.remove('loading-text');
      } catch {
        aiBox.querySelector('.game-ai-text').textContent = "AI analysis unavailable right now.";
      }
    }
  }
}