/**
 * Statistics derived from the recorded war history.
 * Player totals use only entries linked by player_id. Attendance uses the
 * player's most frequent recorded team as the denominator.
 */

const round = (value, digits = 1) => Number(value.toFixed(digits));

function getStreaks(results) {
  let bestWinStreak = 0;
  let bestLossStreak = 0;
  let currentWinStreak = 0;
  let currentLossStreak = 0;

  for (const result of results) {
    if (result === 'win') {
      currentWinStreak++;
      currentLossStreak = 0;
    } else if (result === 'loss') {
      currentLossStreak++;
      currentWinStreak = 0;
    } else {
      currentWinStreak = 0;
      currentLossStreak = 0;
    }
    bestWinStreak = Math.max(bestWinStreak, currentWinStreak);
    bestLossStreak = Math.max(bestLossStreak, currentLossStreak);
  }

  return { bestWinStreak, bestLossStreak };
}

function getBreakdownRows(groups) {
  return [...groups.values()]
    .map((group) => ({
      ...group,
      winRate: group.warsPlayed ? round((group.wins / group.warsPlayed) * 100) : 0,
      avgScore: group.warsPlayed ? round(group.totalScore / group.warsPlayed) : 0,
    }))
    .sort((a, b) => b.warsPlayed - a.warsPlayed || a.label.localeCompare(b.label));
}

export function getPlayerStats(playerId, wars) {
  const chronologicalWars = [...wars].sort((a, b) => a.played_at.localeCompare(b.played_at));
  const appearances = [];
  const teamAppearances = new Map();

  for (const war of chronologicalWars) {
    const playerTeam = war.teams.find((team) =>
      (team.players || []).some((player) => player.player_id === playerId)
    );
    if (playerTeam) {
      teamAppearances.set(playerTeam.team_id, (teamAppearances.get(playerTeam.team_id) || 0) + 1);
      appearances.push({ war, playerTeam, player: playerTeam.players.find((entry) => entry.player_id === playerId) });
    }
  }

  const primaryTeamId = [...teamAppearances.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const primaryTeamName = appearances.find(({ playerTeam }) => playerTeam.team_id === primaryTeamId)?.playerTeam.team_name_at_time || null;
  const primaryTeamWars = primaryTeamId
    ? chronologicalWars.filter((war) => war.teams.some((team) => team.team_id === primaryTeamId))
    : [];

  let totalScore = 0;
  let wins = 0;
  let losses = 0;
  let draws = 0;
  let mvps = 0;
  let topThreeFinishes = 0;
  let rankTotal = 0;
  let teamPoints = 0;
  let primaryTeamPlayerPoints = 0;
  let pointsPerRaceTotal = 0;
  let pointsPerRaceCount = 0;
  const scores = [];
  const results = [];
  const monthly = new Map();
  const opponents = new Map();
  const formats = new Map();
  const sides = new Map();

  for (const war of primaryTeamWars) {
    const monthKey = war.played_at.slice(0, 7);
    if (!monthly.has(monthKey)) {
      monthly.set(monthKey, {
        month: monthKey,
        warsHeld: 0,
        warsPlayed: 0,
        totalScore: 0,
        wins: 0,
        losses: 0,
        draws: 0,
      });
    }
    monthly.get(monthKey).warsHeld++;
  }

  for (const { war, playerTeam, player } of appearances) {
    const score = Number(player.score) || 0;
    const opponent = war.teams.find((team) => team.side !== playerTeam.side);
    if (!opponent) continue;

    totalScore += score;
    scores.push(score);
    const result = playerTeam.score > opponent.score ? 'win' : playerTeam.score < opponent.score ? 'loss' : 'draw';
    results.push(result);
    if (result === 'win') wins++;
    else if (result === 'loss') losses++;
    else draws++;

    const allParticipants = war.teams.flatMap((team) => team.players || []);
    const highestScore = Math.max(0, ...allParticipants.map((entry) => Number(entry.score) || 0));
    if (score > 0 && score === highestScore) mvps++;

    const rank = 1 + allParticipants.filter((entry) => (Number(entry.score) || 0) > score).length;
    rankTotal += rank;
    if (rank <= 3) topThreeFinishes++;

    // team.score includes the penalty; remove it to compare individual points
    // with the points scored by the roster before penalties were applied.
    if (playerTeam.team_id === primaryTeamId) {
      primaryTeamPlayerPoints += score;
      teamPoints += Math.max(0, Number(playerTeam.score) - (Number(playerTeam.penalty) || 0));
    }
    const raceCount = Number(war.game?.races) || 0;
    if (raceCount > 0) {
      pointsPerRaceTotal += score / raceCount;
      pointsPerRaceCount++;
    }

    const month = monthly.get(war.played_at.slice(0, 7));
    if (month && playerTeam.team_id === primaryTeamId) {
      month.warsPlayed++;
      month.totalScore += score;
      if (result === 'win') month.wins++;
      else if (result === 'loss') month.losses++;
      else month.draws++;
    }

    const opponentGroup = opponents.get(opponent.team_id) || {
      key: opponent.team_id,
      label: opponent.team_name_at_time,
      warsPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      totalScore: 0,
    };
    opponentGroup.warsPlayed++;
    opponentGroup.totalScore += score;
    if (result === 'win') opponentGroup.wins++;
    else if (result === 'loss') opponentGroup.losses++;
    else opponentGroup.draws++;
    opponents.set(opponent.team_id, opponentGroup);

    const formatLabel = `${playerTeam.players.length}v${opponent.players.length}`;
    const formatGroup = formats.get(formatLabel) || {
      key: formatLabel,
      label: formatLabel,
      warsPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      totalScore: 0,
    };
    formatGroup.warsPlayed++;
    formatGroup.totalScore += score;
    if (result === 'win') formatGroup.wins++;
    else if (result === 'loss') formatGroup.losses++;
    else formatGroup.draws++;
    formats.set(formatLabel, formatGroup);

    const sideGroup = sides.get(playerTeam.side) || {
      key: playerTeam.side,
      label: playerTeam.side === 'host' ? 'Local' : 'Visitante',
      warsPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      totalScore: 0,
    };
    sideGroup.warsPlayed++;
    sideGroup.totalScore += score;
    if (result === 'win') sideGroup.wins++;
    else if (result === 'loss') sideGroup.losses++;
    else sideGroup.draws++;
    sides.set(playerTeam.side, sideGroup);
  }

  const warsPlayed = appearances.length;
  const sortedScores = [...scores].sort((a, b) => a - b);
  const medianScore = sortedScores.length
    ? sortedScores.length % 2
      ? sortedScores[(sortedScores.length - 1) / 2]
      : (sortedScores[sortedScores.length / 2 - 1] + sortedScores[sortedScores.length / 2]) / 2
    : 0;
  const averageScore = warsPlayed ? totalScore / warsPlayed : 0;
  const variance = warsPlayed
    ? scores.reduce((sum, score) => sum + (score - averageScore) ** 2, 0) / warsPlayed
    : 0;
  const monthlyTrend = [...monthly.values()].map((month) => ({
    ...month,
    avgScore: month.warsPlayed ? round(month.totalScore / month.warsPlayed) : 0,
    attendanceRate: month.warsHeld ? round((month.warsPlayed / month.warsHeld) * 100) : 0,
    winRate: month.warsPlayed ? round((month.wins / month.warsPlayed) * 100) : 0,
  }));
  const winLossRatio = losses === 0 ? (wins > 0 ? `${wins}.0` : '0.0') : (wins / losses).toFixed(2);
  const streaks = getStreaks(results);

  return {
    warsPlayed,
    avgScore: round(averageScore).toFixed(1),
    winLossRatio,
    mvps,
    wins,
    losses,
    draws,
    totalScore,
    averageScore: round(averageScore),
    medianScore: round(medianScore),
    bestScore: scores.length ? Math.max(...scores) : 0,
    worstScore: scores.length ? Math.min(...scores) : 0,
    scoreStdDev: round(Math.sqrt(variance)),
    winRate: warsPlayed ? round((wins / warsPlayed) * 100) : 0,
    mvpRate: warsPlayed ? round((mvps / warsPlayed) * 100) : 0,
    topThreeFinishes,
    topThreeRate: warsPlayed ? round((topThreeFinishes / warsPlayed) * 100) : 0,
    averageRank: warsPlayed ? round(rankTotal / warsPlayed, 2) : 0,
    attendance: {
      teamId: primaryTeamId,
      teamName: primaryTeamName,
      warsPlayed: primaryTeamId ? appearances.filter(({ playerTeam }) => playerTeam.team_id === primaryTeamId).length : 0,
      warsHeld: primaryTeamWars.length,
      rate: primaryTeamWars.length
        ? round((appearances.filter(({ playerTeam }) => playerTeam.team_id === primaryTeamId).length / primaryTeamWars.length) * 100)
        : 0,
    },
    pointContribution: teamPoints ? round((primaryTeamPlayerPoints / teamPoints) * 100, 2) : 0,
    avgPointsPerRace: pointsPerRaceCount ? round(pointsPerRaceTotal / pointsPerRaceCount, 2) : 0,
    monthlyTrend,
    opponentBreakdown: getBreakdownRows(opponents),
    formatBreakdown: getBreakdownRows(formats),
    sideBreakdown: getBreakdownRows(sides),
    streaks,
  };
}

export function getPlayerWars(playerId, wars) {
  return wars.filter((war) =>
    war.teams.some((team) =>
      Array.isArray(team.players) && team.players.some((player) => player.player_id === playerId)
    )
  );
}

export function getTeamStats(teamId, wars) {
  const teamWars = wars
    .map((war) => ({ war, team: war.teams.find((entry) => entry.team_id === teamId) }))
    .filter(({ war, team }) => team && war.teams.some((entry) => entry.side !== team.side))
    .sort((a, b) => a.war.played_at.localeCompare(b.war.played_at));

  let wins = 0;
  let losses = 0;
  let draws = 0;
  let pointsFor = 0;
  let pointsAgainst = 0;
  let penalties = 0;
  let penaltyWars = 0;
  let bestWin = null;
  let worstLoss = null;
  const results = [];
  const months = new Map();
  const opponents = new Map();
  const formats = new Map();
  const sides = new Map();
  const playersByKey = new Map();

  for (const { war, team } of teamWars) {
    const opponent = war.teams.find((entry) => entry.side !== team.side);
    const result = team.score > opponent.score ? 'win' : team.score < opponent.score ? 'loss' : 'draw';
    results.push(result);
    if (result === 'win') wins++;
    else if (result === 'loss') losses++;
    else draws++;

    pointsFor += Number(team.score) || 0;
    pointsAgainst += Number(opponent.score) || 0;
    const pointDifference = (Number(team.score) || 0) - (Number(opponent.score) || 0);
    if (result === 'win' && (!bestWin || pointDifference > bestWin.pointDifference)) {
      bestWin = { opponent: opponent.team_name_at_time, date: war.played_at, pointDifference };
    }
    if (result === 'loss' && (!worstLoss || pointDifference < worstLoss.pointDifference)) {
      worstLoss = { opponent: opponent.team_name_at_time, date: war.played_at, pointDifference };
    }
    const penalty = Number(team.penalty) || 0;
    penalties += penalty;
    if (penalty !== 0) penaltyWars++;

    const monthKey = war.played_at.slice(0, 7);
    const month = months.get(monthKey) || {
      month: monthKey,
      warsPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      pointsFor: 0,
      pointsAgainst: 0,
    };
    month.warsPlayed++;
    month.pointsFor += Number(team.score) || 0;
    month.pointsAgainst += Number(opponent.score) || 0;
    if (result === 'win') month.wins++;
    else if (result === 'loss') month.losses++;
    else month.draws++;
    months.set(monthKey, month);

    const opponentKey = opponent.team_id || opponent.team_name_at_time.toLowerCase();
    const rival = opponents.get(opponentKey) || {
      key: opponentKey,
      label: opponent.team_name_at_time,
      warsPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      pointsFor: 0,
      pointsAgainst: 0,
    };
    rival.warsPlayed++;
    rival.pointsFor += Number(team.score) || 0;
    rival.pointsAgainst += Number(opponent.score) || 0;
    if (result === 'win') rival.wins++;
    else if (result === 'loss') rival.losses++;
    else rival.draws++;
    opponents.set(opponentKey, rival);

    const formatLabel = `${team.players.length}v${opponent.players.length}`;
    const format = formats.get(formatLabel) || {
      key: formatLabel,
      label: formatLabel,
      warsPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
    };
    format.warsPlayed++;
    if (result === 'win') format.wins++;
    else if (result === 'loss') format.losses++;
    else format.draws++;
    formats.set(formatLabel, format);

    const sideLabel = team.side === 'host' ? 'Local' : 'Visitante';
    const side = sides.get(sideLabel) || {
      key: sideLabel,
      label: sideLabel,
      warsPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
    };
    side.warsPlayed++;
    if (result === 'win') side.wins++;
    else if (result === 'loss') side.losses++;
    else side.draws++;
    sides.set(sideLabel, side);

    const participants = war.teams.flatMap((entry) => entry.players || []);
    const highestScore = Math.max(0, ...participants.map((player) => Number(player.score) || 0));
    for (const player of team.players || []) {
      const key = player.player_id || `name:${player.display_name.toLowerCase()}`;
      const rosterPlayer = playersByKey.get(key) || {
        key,
        name: player.display_name,
        warsPlayed: 0,
        totalScore: 0,
        mvps: 0,
      };
      rosterPlayer.warsPlayed++;
      rosterPlayer.totalScore += Number(player.score) || 0;
      if (Number(player.score) > 0 && Number(player.score) === highestScore) rosterPlayer.mvps++;
      playersByKey.set(key, rosterPlayer);
    }
  }

  const warsPlayed = teamWars.length;
  const streaks = getStreaks(results);
  const monthlyTrend = [...months.values()].map((month) => ({
    ...month,
    avgPointsFor: month.warsPlayed ? round(month.pointsFor / month.warsPlayed) : 0,
    avgPointsAgainst: month.warsPlayed ? round(month.pointsAgainst / month.warsPlayed) : 0,
    winRate: month.warsPlayed ? round((month.wins / month.warsPlayed) * 100) : 0,
  }));
  const opponentBreakdown = [...opponents.values()].map((rival) => ({
    ...rival,
    winRate: rival.warsPlayed ? round((rival.wins / rival.warsPlayed) * 100) : 0,
    lossRate: rival.warsPlayed ? round((rival.losses / rival.warsPlayed) * 100) : 0,
    pointDifference: rival.pointsFor - rival.pointsAgainst,
  }));
  const mostWonAgainst = [...opponentBreakdown]
    .filter((rival) => rival.wins > 0)
    .sort((a, b) => b.wins - a.wins || a.losses - b.losses || b.warsPlayed - a.warsPlayed)
    .slice(0, 5);
  const mostLostAgainst = [...opponentBreakdown]
    .filter((rival) => rival.losses > 0)
    .sort((a, b) => b.losses - a.losses || a.wins - b.wins || b.warsPlayed - a.warsPlayed)
    .slice(0, 5);
  const topScorers = [...playersByKey.values()]
    .map((player) => ({ ...player, avgScore: player.warsPlayed ? round(player.totalScore / player.warsPlayed) : 0 }))
    .sort((a, b) => b.totalScore - a.totalScore || b.warsPlayed - a.warsPlayed)
    .slice(0, 5);
  const mostAppearances = [...playersByKey.values()]
    .map((player) => ({ ...player, avgScore: player.warsPlayed ? round(player.totalScore / player.warsPlayed) : 0 }))
    .sort((a, b) => b.warsPlayed - a.warsPlayed || b.totalScore - a.totalScore)
    .slice(0, 5);
  const totalMVPs = [...playersByKey.values()].reduce((sum, player) => sum + player.mvps, 0);

  return {
    warsPlayed,
    wins,
    losses,
    draws,
    winRate: warsPlayed ? round((wins / warsPlayed) * 100) : 0,
    totalPointsFor: pointsFor,
    totalPointsAgainst: pointsAgainst,
    avgPointsFor: warsPlayed ? round(pointsFor / warsPlayed) : 0,
    avgPointsAgainst: warsPlayed ? round(pointsAgainst / warsPlayed) : 0,
    pointDifference: pointsFor - pointsAgainst,
    avgPointDifference: warsPlayed ? round((pointsFor - pointsAgainst) / warsPlayed) : 0,
    penalties,
    penaltyWars,
    totalPlayers: playersByKey.size,
    totalMVPs,
    bestWin,
    worstLoss,
    dateFrom: teamWars[0]?.war.played_at || null,
    dateTo: teamWars.at(-1)?.war.played_at || null,
    streaks,
    recentForm: teamWars.slice(-5).reverse().map(({ war, team }) => {
      const opponent = war.teams.find((entry) => entry.side !== team.side);
      return {
        date: war.played_at,
        opponent: opponent.team_name_at_time,
        result: team.score > opponent.score ? 'V' : team.score < opponent.score ? 'D' : 'E',
        pointsFor: team.score,
        pointsAgainst: opponent.score,
      };
    }),
    monthlyTrend,
    rivals: opponentBreakdown.sort((a, b) => b.warsPlayed - a.warsPlayed || a.label.localeCompare(b.label)),
    mostWonAgainst,
    mostLostAgainst,
    formatBreakdown: [...formats.values()].map((entry) => ({
      ...entry,
      winRate: entry.warsPlayed ? round((entry.wins / entry.warsPlayed) * 100) : 0,
    })).sort((a, b) => b.warsPlayed - a.warsPlayed),
    sideBreakdown: [...sides.values()].map((entry) => ({
      ...entry,
      winRate: entry.warsPlayed ? round((entry.wins / entry.warsPlayed) * 100) : 0,
    })).sort((a, b) => b.warsPlayed - a.warsPlayed),
    topScorers,
    mostAppearances,
  };
}
