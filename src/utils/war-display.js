/**
 * Converts the analytics-oriented war records into the shape used by WarTable.
 * Team presentation data comes from teams.json; match facts stay in wars.json.
 */
export function toWarTableItems(wars, teams) {
  const teamsById = new Map(teams.map((team) => [team.team_id, team]));

  return wars.map((war) => {
    const host = war.teams.find((team) => team.side === 'host');
    const guest = war.teams.find((team) => team.side === 'guest');
    const orderedTeams = [host, guest].filter(Boolean);
    const opponents = new Map([
      [host, guest],
      [guest, host],
    ]);

    return {
      war_id: war.war_id,
      played_at: war.played_at,
      game: war.game ? { name: war.game.name, mode: war.game.mode } : undefined,
      type: war.type || undefined,
      modality: `${host?.players?.length ?? 0}v${guest?.players?.length ?? 0}`,
      table_img: war.source_images?.[0],
      teams: orderedTeams.map((team) => {
        const metadata = team.team_id ? teamsById.get(team.team_id) : undefined;
        const opponent = opponents.get(team);

        return {
          name: team.team_name_at_time || metadata?.team_name || 'Unknown',
          tag: metadata?.team_tag || '?',
          logo: metadata?.team_logo || undefined,
          score: team.score,
          penality: team.penalty ?? 0,
          is_winner: team.score > (opponent?.score ?? team.score),
          players: (team.players || []).map((player) => ({
            player_id: player.player_id ?? undefined,
            player_name: player.display_name,
            score: player.score,
          })),
        };
      }),
    };
  });
}
