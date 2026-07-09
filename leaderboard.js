const leaderboardList = document.getElementById("leaderboardList");

fetch('http://localhost:5000/api/leaderboard')
  .then(response => response.json())
  .then(data => {
    if (data.length === 0) {
      leaderboardList.innerHTML = '<p style="text-align:center; color:#888; margin-top:30px;">No scores yet. Be the first!</p>';
      return;
    }

    leaderboardList.innerHTML = "";

    data.forEach((entry, index) => {
      const rank = index + 1;
      let medalClass = "";
      if (rank === 1) medalClass = "gold";
      else if (rank === 2) medalClass = "silver";
      else if (rank === 3) medalClass = "bronze";

      const date = new Date(entry.created_at).toLocaleDateString();

      const item = document.createElement("div");
      item.className = `rank-item ${medalClass}`;
      item.innerHTML = `
        <div class="rank-number">${rank}</div>
        <div class="rank-info">
          <div class="rank-name">${entry.user_name}</div>
          <div class="rank-date">${date}</div>
        </div>
        <div class="rank-score">${entry.score}/${entry.total_questions}</div>
      `;

      leaderboardList.appendChild(item);
    });
  })
  .catch(error => {
    console.error('Error fetching leaderboard:', error);
    leaderboardList.innerHTML = '<p style="text-align:center; color:#E74C3C; margin-top:30px;">Failed to load leaderboard.</p>';
  });