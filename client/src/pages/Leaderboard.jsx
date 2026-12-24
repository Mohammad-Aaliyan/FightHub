
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Trophy,
  Medal,
  Crown,
  Users,
  RefreshCw
} from "lucide-react";
import api from "../services/api";

function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [competition, setCompetition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadLeaderboard = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const activeResponse = await api.get("/crossword/active");
      const activeData = activeResponse.data;

      const competitionData = activeData?.competition;
      const competitionId =
        competitionData?._id || competitionData?.id;

      setCompetition(competitionData || null);

      if (!competitionId) {
        setLeaderboard([]);
        return;
      }

      const response = await api.get("/crossword/leaderboard", {
        params: { competitionId }
      });

      const data = response.data;

      setLeaderboard(
        Array.isArray(data)
          ? data
          : data?.leaderboard || []
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        "Unable to load the leaderboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const getPlayerName = (player) =>
    player.username ||
    player.discordUsername ||
    player.name ||
    "Player";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090909] text-neutral-400">
        <RefreshCw size={18} className="mr-3 animate-spin" />
        Loading leaderboard...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-7 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-white"
            >
              <ArrowLeft size={15} />
              Back to dashboard
            </Link>

            <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
              FightHub Christmas Competition
            </p>

            <h1 className="mt-2 text-3xl font-semibold">
              Leaderboard
            </h1>

            <p className="mt-2 text-sm text-neutral-400">
              Follow the teams competing for the top position.
            </p>
          </div>

          <button
            onClick={() => loadLeaderboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-neutral-300 hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <section className="mb-6 rounded-2xl border border-white/10 bg-[#111] p-6">
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Current competition
          </p>
          <h2 className="mt-2 text-xl font-semibold">
            {competition?.title || "Christmas Crossword"}
          </h2>
          <p className="mt-2 text-sm text-neutral-400">
            {competition?.description || "Team competition standings"}
          </p>
        </section>

        {leaderboard.length > 0 && (
          <section className="mb-6 grid gap-4 md:grid-cols-3">
            {leaderboard.slice(0, 3).map((team, index) => (
              <div
                key={String(team.teamId || team._id || index)}
                className={`rounded-2xl border bg-[#111] p-6 ${
                  index === 0
                    ? "border-white/25"
                    : "border-white/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-widest text-neutral-500">
                    Position #{team.rank || index + 1}
                  </span>
                  {index === 0 ? (
                    <Crown size={20} className="text-neutral-300" />
                  ) : (
                    <Medal size={20} className="text-neutral-500" />
                  )}
                </div>

                <h3 className="mt-5 truncate text-xl font-semibold">
                  {team.name || team.team?.name || "Team"}
                </h3>

                <p className="mt-3 text-3xl font-semibold tabular-nums">
                  {Number(team.score || 0)}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Total points
                </p>
              </div>
            ))}
          </section>
        )}

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
          <div className="flex items-center gap-3 border-b border-white/10 p-5">
            <Trophy size={19} className="text-neutral-400" />
            <h2 className="font-semibold">Team standings</h2>
          </div>

          {leaderboard.length === 0 ? (
            <div className="py-16 text-center">
              <Trophy size={30} className="mx-auto mb-4 text-neutral-600" />
              <h3 className="font-medium">No standings available</h3>
              <p className="mt-2 text-sm text-neutral-500">
                Competition scores will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {leaderboard.map((team, index) => (
                <div
                  key={String(team.teamId || team._id || index)}
                  className="p-5"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-sm font-semibold">
                      {team.rank || index + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold">
                        {team.name || team.team?.name || "Team"}
                      </h3>
                      <p className="mt-1 flex items-center gap-2 text-xs text-neutral-500">
                        <Users size={13} />
                        {team.playerCount || team.players?.length || 0} players
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-semibold tabular-nums">
                        {Number(team.score || 0)}
                      </p>
                      <p className="text-xs text-neutral-500">Points</p>
                    </div>
                  </div>

                  {team.players?.length > 0 && (
                    <div className="mt-4 border-t border-white/5 pt-4">
                      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-neutral-500">
                        Player contributions
                      </p>

                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {team.players.map((player, playerIndex) => (
                          <div
                            key={String(player.userId || playerIndex)}
                            className="flex items-center justify-between gap-3 rounded-lg bg-[#171717] px-3 py-2.5"
                          >
                            <span className="truncate text-xs text-neutral-300">
                              {getPlayerName(player)}
                            </span>
                            <span className="shrink-0 text-xs font-semibold tabular-nums">
                              {Number(player.score || 0)} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default Leaderboard;
