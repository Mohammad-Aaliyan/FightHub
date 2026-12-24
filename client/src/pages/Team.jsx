
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  Crown,
  Trophy,
  RefreshCw,
  UserRound,
  ShieldCheck,
  Medal
} from "lucide-react";
import teamService from "../services/teamService";
import api from "../services/api";

function Team() {
  const [team, setTeam] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadTeam = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await teamService.getMyTeam();
      const data = response?.team || response?.data?.team || response?.data || response;

      setTeam(data);

      const competitionId =
        data?.competition?._id ||
        data?.competition?.id ||
        data?.competitionId;

      if (competitionId) {
        try {
          const result = await api.get("/crossword/leaderboard", {
            params: { competitionId }
          });

          const rows = result.data?.leaderboard || result.data || [];
          setLeaderboard(Array.isArray(rows) ? rows : []);
        } catch {
          setLeaderboard([]);
        }
      } else {
        setLeaderboard([]);
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        "Unable to load your team information."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const idOf = (value) =>
    String(value?._id || value?.id || value || "");

  const members = Array.isArray(team?.members)
    ? team.members
    : [];

  const captainId = idOf(team?.captain);

  const captain =
    members.find((member) => idOf(member) === captainId) ||
    team?.captain;

  const leaderboardEntry = leaderboard.find(
    (entry) =>
      idOf(entry.teamId || entry.team) === idOf(team)
  );

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090909] text-neutral-400">
        <RefreshCw className="mr-3 animate-spin" size={18} />
        Loading your team...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-7 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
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
            <h1 className="mt-2 text-3xl font-semibold">Your team</h1>
            <p className="mt-2 text-sm text-neutral-400">
              Meet your teammates and follow your team's performance.
            </p>
          </div>

          <button
            onClick={() => loadTeam(true)}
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

        {!team || !idOf(team) ? (
          <section className="rounded-2xl border border-white/10 bg-[#111] px-6 py-16 text-center">
            <Users size={35} className="mx-auto mb-4 text-neutral-500" />
            <h2 className="text-xl font-semibold">No team assigned</h2>
            <p className="mt-2 text-sm text-neutral-500">
              You have not been assigned to a competition team yet.
            </p>
            <Link
              to="/dashboard"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black"
            >
              Return to dashboard
            </Link>
          </section>
        ) : (
          <>
            <section className="mb-6 rounded-2xl border border-white/10 bg-[#111] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div>
                  <div className="mb-4 inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-neutral-400">
                    <ShieldCheck size={14} />
                    Competition team
                  </div>

                  <h2 className="text-3xl font-semibold">
                    {team.name || "Unnamed team"}
                  </h2>

                  <p className="mt-2 text-sm text-neutral-500">
                    {members.length} registered team members
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#171717] px-5 py-4">
                  <p className="text-xs text-neutral-500">Team score</p>
                  <p className="mt-2 text-3xl font-semibold tabular-nums">
                    {Number(
                      leaderboardEntry?.score ??
                      team.score ??
                      0
                    )}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">points</p>
                </div>
              </div>

              <div className="mt-8 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-neutral-500">Team captain</p>
                  <p className="mt-2 flex items-center gap-2 text-sm font-medium">
                    <Crown size={15} className="text-neutral-400" />
                    {captain?.discordUsername ||
                      captain?.username ||
                      captain?.name ||
                      "Not assigned"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-neutral-500">Team status</p>
                  <p className="mt-2 text-sm font-medium capitalize">
                    {team.isLocked ? "Locked" : "Active"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-neutral-500">Leaderboard position</p>
                  <p className="mt-2 text-sm font-medium">
                    {leaderboardEntry?.rank
                      ? `#${leaderboardEntry.rank}`
                      : "Not ranked yet"}
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-6 rounded-2xl border border-white/10 bg-[#111] p-6">
              <div className="mb-6 flex items-center gap-3">
                <Users size={19} className="text-neutral-400" />
                <div>
                  <h2 className="text-lg font-semibold">Team members</h2>
                  <p className="mt-1 text-xs text-neutral-500">
                    Individual competition contributions
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {members.map((member, index) => {
                  const memberId = idOf(member);
                  const isCaptain = memberId === captainId;

                  const contribution = leaderboardEntry?.players?.find(
                    (player) =>
                      idOf(player.userId || player.user) === memberId
                  );

                  return (
                    <div
                      key={memberId || index}
                      className="flex flex-wrap items-center gap-4 rounded-xl border border-white/5 bg-[#151515] p-4"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5">
                        {isCaptain ? (
                          <Crown size={18} className="text-neutral-300" />
                        ) : (
                          <UserRound size={18} className="text-neutral-500" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {member.discordUsername ||
                            member.username ||
                            member.name ||
                            "Team member"}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          {isCaptain ? "Team captain" : "Team member"}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-semibold tabular-nums">
                          {Number(contribution?.score || 0)} pts
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          Personal contribution
                        </p>
                      </div>
                    </div>
                  );
                })}

                {members.length === 0 && (
                  <p className="py-8 text-center text-sm text-neutral-500">
                    No team members found.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#111] p-6">
              <div className="mb-5 flex items-center gap-3">
                <Trophy size={19} className="text-neutral-400" />
                <h2 className="text-lg font-semibold">
                  Team competition performance
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-[#171717] p-4">
                  <p className="text-xs text-neutral-500">Points earned</p>
                  <p className="mt-3 text-2xl font-semibold">
                    {Number(leaderboardEntry?.pointsEarned || 0)}
                  </p>
                </div>

                <div className="rounded-xl bg-[#171717] p-4">
                  <p className="text-xs text-neutral-500">Penalties</p>
                  <p className="mt-3 text-2xl font-semibold">
                    {Number(leaderboardEntry?.penalties || 0)}
                  </p>
                </div>

                <div className="rounded-xl bg-[#171717] p-4">
                  <p className="text-xs text-neutral-500">Score adjustments</p>
                  <p className="mt-3 text-2xl font-semibold">
                    {Number(leaderboardEntry?.adjustments || 0)}
                  </p>
                </div>
              </div>

              <Link
                to="/dashboard"
                className="mt-6 inline-flex items-center gap-2 text-sm text-neutral-300 hover:text-white"
              >
                <Medal size={15} />
                Return to competition dashboard
              </Link>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default Team;
