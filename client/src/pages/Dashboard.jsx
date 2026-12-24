
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Trophy,
  Users,
  Puzzle,
  Clock3,
  ArrowRight,
  RefreshCw,
  LogOut,
  Crown,
  Medal,
  Target,
  CheckCircle2
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const getId = (value) =>
  String(value?._id || value?.id || value || "");

const getError = (error) =>
  error.response?.data?.message || "Unable to load dashboard data.";

const formatTime = (seconds) => {
  const value = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(value / 60);
  const remaining = value % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
};

function Dashboard() {
  const { user, logout } = useAuth();

  const [game, setGame] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await api.get("/crossword/active");
      const data = response.data;

      setGame(data);

      const competitionId = getId(data?.competition);

      if (competitionId) {
        try {
          const leaderboardResponse = await api.get(
            "/crossword/leaderboard",
            {
              params: { competitionId }
            }
          );

          const leaderboardData = leaderboardResponse.data;

          setLeaderboard(
            Array.isArray(leaderboardData)
              ? leaderboardData
              : leaderboardData?.leaderboard || []
          );
        } catch {
          setLeaderboard([]);
        }
      } else {
        setLeaderboard([]);
      }
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const competition = game?.competition || {};
  const session = game?.session || {};
  const personal = game?.personal || {};
  const team = game?.team || session?.team || {};
  const puzzle = game?.puzzle || {};

  const playerName =
    user?.discordUsername ||
    user?.username ||
    user?.name ||
    "Player";

  const playerStats = {
    solved: Number(personal?.solvedCount ?? session?.solvedCount ?? 0),
    total: Number(personal?.totalEntries ?? puzzle?.entries?.length ?? 0),
    score: Number(personal?.pointsEarned ?? session?.pointsEarned ?? 0),
    penalties: Number(personal?.penalties ?? 0)
  };

  const teamScore = Number(
    team?.score ??
    team?.competitionScore ??
    0
  );

  const myTeamRank = leaderboard.findIndex(
    (item) => getId(item.teamId || item.team) === getId(team)
  );

  const isActive = session?.status === "active";
  const isCompleted = session?.status === "completed";
  const isExpired = session?.status === "expired";

  const statusLabel = isActive
    ? "In progress"
    : isCompleted
      ? "Completed"
      : isExpired
        ? "Expired"
        : competition?.status || "Waiting";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090909] text-neutral-400">
        <RefreshCw className="mr-3 animate-spin" size={18} />
        Loading your dashboard...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-neutral-500">
              FightHub Christmas Competition
            </p>
            <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">
              Welcome back, {playerName}
            </h1>
            <p className="mt-2 text-sm text-neutral-400">
              Your competition progress at a glance.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {user?.role === "admin" && (
              <Link
                to="/admin"
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-neutral-300 hover:bg-white/5"
              >
                Admin panel
              </Link>
            )}

            <button
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-neutral-300 hover:bg-white/5"
            >
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#111] p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-400">Personal points</span>
              <Target size={19} className="text-neutral-500" />
            </div>
            <p className="mt-4 text-3xl font-semibold tabular-nums">
              {playerStats.score}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111] p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-400">Solved entries</span>
              <CheckCircle2 size={19} className="text-neutral-500" />
            </div>
            <p className="mt-4 text-3xl font-semibold tabular-nums">
              {playerStats.solved}
              <span className="ml-2 text-base font-normal text-neutral-500">
                / {playerStats.total || "—"}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111] p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-400">Team score</span>
              <Users size={19} className="text-neutral-500" />
            </div>
            <p className="mt-4 text-3xl font-semibold tabular-nums">
              {teamScore}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111] p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-400">Penalties</span>
              <Clock3 size={19} className="text-neutral-500" />
            </div>
            <p className="mt-4 text-3xl font-semibold tabular-nums">
              {playerStats.penalties}
            </p>
          </div>
        </section>

        <section className="mb-8 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-neutral-500">
                  Current competition
                </p>
                <h2 className="mt-2 text-xl font-semibold">
                  {competition?.title || "Christmas Crossword"}
                </h2>
                <p className="mt-2 text-sm text-neutral-400">
                  {competition?.description ||
                    "Take on your assigned crossword and earn points for your team."}
                </p>
              </div>

              <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs capitalize text-neutral-300">
                {statusLabel}
              </span>
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-[#191919] p-4">
                <p className="text-xs text-neutral-500">Assigned puzzle</p>
                <p className="mt-2 font-medium">
                  {puzzle?.title || session?.crossword?.title || "Your crossword"}
                </p>
              </div>

              <div className="rounded-xl bg-[#191919] p-4">
                <p className="text-xs text-neutral-500">Remaining time</p>
                <p className="mt-2 font-semibold tabular-nums">
                  {formatTime(game?.remainingSeconds)}
                </p>
              </div>
            </div>

            <div className="mt-6">
              {isActive && (
                <Link
                  to="/crossword"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black hover:bg-neutral-200"
                >
                  Continue crossword
                  <ArrowRight size={16} />
                </Link>
              )}

              {!isActive && (
                <Link
                  to="/crossword"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-medium text-white hover:bg-white/5"
                >
                  <Puzzle size={16} />
                  View crossword
                </Link>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
            <div className="flex items-center gap-3">
              <Users size={20} className="text-neutral-400" />
              <h2 className="text-lg font-semibold">Your team</h2>
            </div>

            <h3 className="mt-6 text-xl font-semibold">
              {team?.name || "No team assigned"}
            </h3>

            <p className="mt-2 text-sm text-neutral-500">
              {team?.members?.length || team?.memberCount || 0} team members
            </p>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
              <span className="text-sm text-neutral-400">Leaderboard position</span>
              <span className="text-lg font-semibold">
                {myTeamRank >= 0 ? `#${myTeamRank + 1}` : "—"}
              </span>
            </div>

            <Link
              to="/team"
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-white hover:text-neutral-300"
            >
              View team details
              <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111] p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Trophy size={19} className="text-neutral-400" />
                <h2 className="text-lg font-semibold">Team leaderboard</h2>
              </div>
              <p className="mt-2 text-sm text-neutral-500">
                Competition standings and team scores.
              </p>
            </div>

            <button
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-neutral-300 hover:bg-white/5 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          <div className="space-y-3">
            {leaderboard.slice(0, 10).map((item, index) => {
              const isMyTeam =
                getId(item.teamId || item.team) === getId(team);

              return (
                <div
                  key={getId(item.teamId || item.team) || index}
                  className={`flex flex-wrap items-center gap-4 rounded-xl border p-4 ${
                    isMyTeam
                      ? "border-white/25 bg-white/[0.05]"
                      : "border-white/5 bg-[#151515]"
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-sm font-semibold text-neutral-300">
                    {index === 0 ? (
                      <Crown size={17} />
                    ) : index === 1 ? (
                      <Medal size={17} />
                    ) : (
                      index + 1
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {item.name || item.team?.name || "Team"}
                      {isMyTeam && (
                        <span className="ml-2 text-xs font-normal text-neutral-400">
                          Your team
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                      {item.playerCount || item.players?.length || 0} players
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums">
                      {Number(item.score || 0)}
                    </p>
                    <p className="text-xs text-neutral-500">points</p>
                  </div>
                </div>
              );
            })}

            {leaderboard.length === 0 && (
              <div className="py-10 text-center text-sm text-neutral-500">
                Leaderboard standings are not available yet.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

export default Dashboard;
