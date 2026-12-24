
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Users,
  Trophy,
  CalendarDays,
  Plus,
  RefreshCw,
  Lock,
  Unlock,
  UserPlus,
  Crown,
  ArrowRight,
  Settings,
  Play,
  Square,
  RotateCcw,
  X,
  Save,
  ClipboardList,
  Medal,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import adminService from "../services/adminService";

const emptyCompetition = {
  title: "",
  description: "",
  puzzles: [],
  trickQuestionsPerPlayer: 3,
  timeLimitSeconds: 1800
};

const getId = (item) => String(item?._id || item?.id || "");

const getError = (error, fallback) =>
  error.response?.data?.message || fallback;

function Admin() {
  const [verified, setVerified] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [overview, setOverview] = useState({});
  const [competitions, setCompetitions] = useState([]);
  const [teams, setTeams] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [selectedCompetition, setSelectedCompetition] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [busy, setBusy] = useState(false);

  const [participantName, setParticipantName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamMembers, setTeamMembers] = useState("");
  const [captainUsername, setCaptainUsername] = useState("");

  const [competitionForm, setCompetitionForm] = useState(emptyCompetition);
  const [showCompetitionForm, setShowCompetitionForm] = useState(false);

  const [scoreForm, setScoreForm] = useState({
    teamId: "",
    points: "",
    reason: ""
  });

  const showNotice = (message, type = "success") => {
    setNotice(message);
    setNoticeType(type);
  };

  const loadData = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [overviewResponse, competitionResponse] =
        await Promise.all([
          adminService.getOverview(),
          adminService.getCompetitions()
        ]);

      const overviewData =
        overviewResponse.overview || overviewResponse;

      setOverview(overviewData);
      setTeams(
        overviewData.teams ||
        overviewResponse.teams ||
        []
      );
      setParticipants(
        overviewData.participants ||
        overviewData.users ||
        overviewResponse.participants ||
        []
      );
      setCompetitions(
        competitionResponse.competitions ||
        competitionResponse ||
        []
      );
    } catch (error) {
      showNotice(getError(error, "Unable to load admin information."), "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (verified) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [verified, loadData]);

  const handleVerify = async (event) => {
    event.preventDefault();

    if (!accessCode.trim()) {
      showNotice("Enter your admin access code.", "error");
      return;
    }

    setVerificationLoading(true);

    try {
      await adminService.verifyAccess(accessCode.trim());
      setVerified(true);
      setAccessCode("");
      showNotice("Admin access verified.");
    } catch (error) {
      showNotice(getError(error, "Invalid admin access code."), "error");
    } finally {
      setVerificationLoading(false);
    }
  };

  const handleAddParticipant = async (event) => {
    event.preventDefault();

    if (!participantName.trim()) return;

    setBusy(true);

    try {
      await adminService.addParticipant(participantName.trim());
      setParticipantName("");
      showNotice("Participant added.");
      await loadData(true);
    } catch (error) {
      showNotice(getError(error, "Unable to add participant."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTeam = async (event) => {
    event.preventDefault();

    const members = teamMembers
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (!teamName.trim() || !members.length || !captainUsername.trim()) {
      showNotice("Enter a team name, members, and captain.", "error");
      return;
    }

    setBusy(true);

    try {
      await adminService.createTeam(
        teamName.trim(),
        members,
        captainUsername.trim()
      );

      setTeamName("");
      setTeamMembers("");
      setCaptainUsername("");
      showNotice("Team created.");
      await loadData(true);
    } catch (error) {
      showNotice(getError(error, "Unable to create team."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleLockTeam = async (team) => {
    setBusy(true);

    try {
      await adminService.setTeamLock(
        getId(team),
        !team.isLocked
      );

      showNotice(
        team.isLocked ? "Team unlocked." : "Team locked."
      );

      await loadData(true);
    } catch (error) {
      showNotice(getError(error, "Unable to update team."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCaptainChange = async (team) => {
    const username = window.prompt(
      "Enter the new captain's Discord username:",
      team.captain?.discordUsername || ""
    );

    if (!username?.trim()) return;

    setBusy(true);

    try {
      await adminService.changeTeamCaptain(
        getId(team),
        username.trim()
      );

      showNotice("Team captain updated.");
      await loadData(true);
    } catch (error) {
      showNotice(getError(error, "Unable to update captain."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleParticipantTeam = async (participantId, teamId) => {
    setBusy(true);

    try {
      await adminService.updateParticipantTeam(
        participantId,
        teamId || null
      );

      showNotice("Participant team updated.");
      await loadData(true);
    } catch (error) {
      showNotice(getError(error, "Unable to update participant team."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCompetition = async (event) => {
    event.preventDefault();

    if (!competitionForm.title.trim()) {
      showNotice("Enter a competition title.", "error");
      return;
    }

    if (!competitionForm.puzzles.length) {
      showNotice("Select at least one crossword template.", "error");
      return;
    }

    setBusy(true);

    try {
      await adminService.createCompetition(competitionForm);

      setCompetitionForm(emptyCompetition);
      setShowCompetitionForm(false);
      showNotice("Competition created.");
      await loadData(true);
    } catch (error) {
      showNotice(getError(error, "Unable to create competition."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCompetitionAction = async (competition, action) => {
    const id = getId(competition);

    if (!id) return;

    const messages = {
      start: "Start this competition and assign puzzles to all eligible players?",
      close: "Close this competition?",
      reopen: "Reopen this competition?"
    };

    if (!window.confirm(messages[action])) return;

    setBusy(true);

    try {
      if (action === "start") {
        await adminService.startCompetition(id);
      } else if (action === "close") {
        await adminService.closeCompetition(id);
      } else {
        await adminService.reopenCompetition(id);
      }

      showNotice(`Competition ${action === "start" ? "started" : action === "close" ? "closed" : "reopened"}.`);
      await loadData(true);
    } catch (error) {
      showNotice(getError(error, "Unable to update competition."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleViewCompetition = async (competition) => {
    setBusy(true);

    try {
      const response = await adminService.getCompetition(getId(competition));
      setSelectedCompetition(
        response.competition || response
      );
      setActiveTab("competition-details");
    } catch (error) {
      showNotice(getError(error, "Unable to load competition details."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleScoreAdjustment = async (event) => {
    event.preventDefault();

    if (
      !selectedCompetition ||
      !scoreForm.teamId ||
      !scoreForm.reason.trim() ||
      scoreForm.points === ""
    ) {
      showNotice("Complete all score adjustment fields.", "error");
      return;
    }

    const points = Number(scoreForm.points);

    if (!Number.isFinite(points) || points === 0) {
      showNotice("Enter a valid non-zero point adjustment.", "error");
      return;
    }

    setBusy(true);

    try {
      await adminService.adjustTeamScore(
        getId(selectedCompetition),
        scoreForm.teamId,
        points,
        scoreForm.reason.trim()
      );

      setScoreForm({
        teamId: "",
        points: "",
        reason: ""
      });

      showNotice("Team score adjusted.");
      await handleViewCompetition(selectedCompetition);
    } catch (error) {
      showNotice(getError(error, "Unable to adjust score."), "error");
    } finally {
      setBusy(false);
    }
  };

  const statCards = [
    {
      label: "Participants",
      value: overview.totalParticipants ?? participants.length,
      icon: Users
    },
    {
      label: "Teams",
      value: overview.totalTeams ?? teams.length,
      icon: ShieldCheck
    },
    {
      label: "Competitions",
      value: overview.totalCompetitions ?? competitions.length,
      icon: CalendarDays
    },
    {
      label: "Active competitions",
      value:
        overview.activeCompetitions ??
        competitions.filter((item) => item.status === "live").length,
      icon: Trophy
    }
  ];

  const tabs = [
    ["overview", "Overview"],
    ["participants", "Participants"],
    ["teams", "Teams"],
    ["competitions", "Competitions"]
  ];

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#111] px-4 py-3 text-sm text-white outline-none focus:border-white/30 placeholder:text-neutral-600";

  if (!verified) {
    return (
      <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center px-5">
        <form
          onSubmit={handleVerify}
          className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101010] p-7"
        >
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-white/5">
            <ShieldCheck size={25} />
          </div>

          <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
            Restricted area
          </p>

          <h1 className="mt-2 text-2xl font-semibold">
            Admin verification
          </h1>

          <p className="mt-2 text-sm text-neutral-400">
            Enter your admin access code to manage the competition.
          </p>

          <input
            type="password"
            value={accessCode}
            onChange={(event) => setAccessCode(event.target.value)}
            placeholder="Admin access code"
            className={`${inputClass} mt-6`}
            autoComplete="current-password"
          />

          {notice && (
            <p className="mt-3 text-sm text-red-400">{notice}</p>
          )}

          <button
            type="submit"
            disabled={verificationLoading}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black disabled:opacity-50"
          >
            <ShieldCheck size={17} />
            {verificationLoading ? "Verifying..." : "Verify access"}
          </button>

          <Link
            to="/dashboard"
            className="mt-5 block text-center text-sm text-neutral-500 hover:text-white"
          >
            Return to dashboard
          </Link>
        </form>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090909] text-neutral-400 flex items-center justify-center">
        <RefreshCw className="mr-3 animate-spin" size={18} />
        Loading admin dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090909] text-white">
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-white"
            >
              <ArrowRight className="rotate-180" size={15} />
              Back to dashboard
            </Link>

            <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
              FightHub control centre
            </p>

            <h1 className="mt-2 text-3xl font-semibold">
              Administration
            </h1>

            <p className="mt-2 text-sm text-neutral-400">
              Manage players, teams, competitions and results.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/crossword"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111] px-4 py-3 text-sm hover:bg-white/5"
            >
              <Settings size={16} />
              Crossword manager
            </Link>

            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111] px-4 py-3 text-sm hover:bg-white/5"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </header>

        {notice && (
          <div className={`mb-6 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
            noticeType === "error"
              ? "border-red-500/20 bg-red-500/5 text-red-300"
              : "border-white/10 bg-white/[0.03] text-neutral-300"
          }`}>
            {noticeType === "error" ? (
              <AlertCircle size={17} />
            ) : (
              <CheckCircle2 size={17} />
            )}
            <span className="flex-1">{notice}</span>
            <button onClick={() => setNotice("")}>
              <X size={16} />
            </button>
          </div>
        )}

        <nav className="mb-7 flex gap-2 overflow-x-auto border-b border-white/10 pb-3">
          {tabs.map(([value, label]) => (
            <button
              key={value}
              onClick={() => setActiveTab(value)}
              className={`whitespace-nowrap rounded-lg px-4 py-2.5 text-sm ${
                activeTab === value
                  ? "bg-white text-black font-semibold"
                  : "text-neutral-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {activeTab === "overview" && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {statCards.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-[#101010] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-neutral-400">
                        {stat.label}
                      </span>
                      <Icon size={19} className="text-neutral-500" />
                    </div>
                    <p className="mt-5 text-3xl font-semibold tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-7 grid gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-white/10 bg-[#101010] p-5">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="font-semibold">Recent competitions</h2>
                  <button
                    onClick={() => setActiveTab("competitions")}
                    className="text-xs text-neutral-400 hover:text-white"
                  >
                    View all
                  </button>
                </div>

                {competitions.length === 0 ? (
                  <p className="text-sm text-neutral-500">
                    No competitions created yet.
                  </p>
                ) : (
                  competitions.slice(0, 5).map((competition) => (
                    <div
                      key={getId(competition)}
                      className="flex items-center justify-between gap-3 border-t border-white/5 py-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {competition.title}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          {competition.status}
                        </p>
                      </div>
                      <button
                        onClick={() => handleViewCompetition(competition)}
                        className="text-xs text-neutral-400 hover:text-white"
                      >
                        Details
                      </button>
                    </div>
                  ))
                )}
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#101010] p-5">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="font-semibold">Team standings</h2>
                  <button
                    onClick={() => setActiveTab("teams")}
                    className="text-xs text-neutral-400 hover:text-white"
                  >
                    Manage teams
                  </button>
                </div>

                {teams.length === 0 ? (
                  <p className="text-sm text-neutral-500">
                    No teams available.
                  </p>
                ) : (
                  [...teams]
                    .sort((a, b) => (b.score || 0) - (a.score || 0))
                    .slice(0, 5)
                    .map((team, index) => (
                      <div
                        key={getId(team)}
                        className="flex items-center gap-3 border-t border-white/5 py-4"
                      >
                        <span className="w-6 text-sm text-neutral-500">
                          #{index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {team.name}
                          </p>
                          <p className="text-xs text-neutral-500">
                            {team.members?.length || team.memberCount || 0} members
                          </p>
                        </div>
                        <strong className="text-sm tabular-nums">
                          {team.score || 0}
                        </strong>
                      </div>
                    ))
                )}
              </section>
            </div>
          </>
        )}

        {activeTab === "participants" && (
          <section className="rounded-2xl border border-white/10 bg-[#101010] p-5">
            <h2 className="mb-5 font-semibold">Participant management</h2>

            <form
              onSubmit={handleAddParticipant}
              className="mb-6 flex flex-col gap-3 sm:flex-row"
            >
              <input
                value={participantName}
                onChange={(event) => setParticipantName(event.target.value)}
                placeholder="Discord username"
                className={inputClass}
              />
              <button
                disabled={busy}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black disabled:opacity-50"
              >
                <UserPlus size={16} />
                Add participant
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="pb-3">Participant</th>
                    <th className="pb-3">Team</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Assign team</th>
                  </tr>
                </thead>
                <tbody>
                  {participants.map((participant) => (
                    <tr
                      key={getId(participant)}
                      className="border-t border-white/5"
                    >
                      <td className="py-4 font-medium">
                        {participant.discordUsername ||
                          participant.username ||
                          participant.name ||
                          "Unknown"}
                      </td>
                      <td className="py-4 text-neutral-400">
                        {participant.team?.name || "Unassigned"}
                      </td>
                      <td className="py-4 text-neutral-400">
                        {participant.role || "user"}
                      </td>
                      <td className="py-3">
                        <select
                          value={getId(participant.team) || ""}
                          onChange={(event) =>
                            handleParticipantTeam(
                              getId(participant),
                              event.target.value
                            )
                          }
                          className="max-w-48 rounded-lg border border-white/10 bg-[#171717] px-3 py-2 text-xs"
                        >
                          <option value="">No team</option>
                          {teams.map((team) => (
                            <option
                              key={getId(team)}
                              value={getId(team)}
                            >
                              {team.name}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {participants.length === 0 && (
                <p className="py-8 text-center text-sm text-neutral-500">
                  No participants found.
                </p>
              )}
            </div>
          </section>
        )}

        {activeTab === "teams" && (
          <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
            <form
              onSubmit={handleCreateTeam}
              className="h-fit rounded-2xl border border-white/10 bg-[#101010] p-5"
            >
              <h2 className="mb-5 font-semibold">Create team</h2>

              <label className="mb-2 block text-xs text-neutral-400">
                Team name
              </label>
              <input
                value={teamName}
                onChange={(event) => setTeamName(event.target.value)}
                placeholder="Enter team name"
                className={inputClass}
              />

              <label className="mb-2 mt-4 block text-xs text-neutral-400">
                Member usernames
              </label>
              <textarea
                value={teamMembers}
                onChange={(event) => setTeamMembers(event.target.value)}
                placeholder={"player_one\nplayer_two\nplayer_three"}
                rows={5}
                className={inputClass}
              />

              <label className="mb-2 mt-4 block text-xs text-neutral-400">
                Captain username
              </label>
              <input
                value={captainUsername}
                onChange={(event) => setCaptainUsername(event.target.value)}
                placeholder="Captain username"
                className={inputClass}
              />

              <button
                disabled={busy}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black disabled:opacity-50"
              >
                <Plus size={17} />
                Create team
              </button>
            </form>

            <section className="rounded-2xl border border-white/10 bg-[#101010] p-5">
              <h2 className="mb-5 font-semibold">Existing teams</h2>

              <div className="space-y-3">
                {teams.map((team) => (
                  <div
                    key={getId(team)}
                    className="rounded-xl border border-white/10 bg-[#141414] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-medium">{team.name}</h3>
                        <p className="mt-1 text-xs text-neutral-500">
                          {team.members?.length || team.memberCount || 0} members
                          {" · "}
                          Score: {team.score || 0}
                        </p>
                      </div>

                      <span className={`rounded-full border px-3 py-1 text-xs ${
                        team.isLocked
                          ? "border-red-500/20 text-red-300"
                          : "border-white/10 text-neutral-400"
                      }`}>
                        {team.isLocked ? "Locked" : "Unlocked"}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        disabled={busy}
                        onClick={() => handleLockTeam(team)}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-neutral-300 hover:bg-white/5"
                      >
                        {team.isLocked ? <Unlock size={14} /> : <Lock size={14} />}
                        {team.isLocked ? "Unlock" : "Lock"}
                      </button>

                      <button
                        disabled={busy}
                        onClick={() => handleCaptainChange(team)}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-neutral-300 hover:bg-white/5"
                      >
                        <Crown size={14} />
                        Change captain
                      </button>
                    </div>
                  </div>
                ))}

                {teams.length === 0 && (
                  <p className="py-8 text-center text-sm text-neutral-500">
                    No teams created yet.
                  </p>
                )}
              </div>
            </section>
          </div>
        )}

        {activeTab === "competitions" && (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Competitions</h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Create and control crossword competitions.
                </p>
              </div>

              <button
                onClick={() => setShowCompetitionForm((value) => !value)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black"
              >
                {showCompetitionForm ? <X size={16} /> : <Plus size={16} />}
                {showCompetitionForm ? "Cancel" : "New competition"}
              </button>
            </div>

            {showCompetitionForm && (
              <form
                onSubmit={handleCreateCompetition}
                className="mb-6 rounded-2xl border border-white/10 bg-[#101010] p-5"
              >
                <h3 className="mb-5 font-semibold">
                  Create competition
                </h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Competition title
                    </label>
                    <input
                      value={competitionForm.title}
                      onChange={(event) =>
                        setCompetitionForm({
                          ...competitionForm,
                          title: event.target.value
                        })
                      }
                      className={inputClass}
                      placeholder="Christmas Crossword Championship"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Time limit in minutes
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={competitionForm.timeLimitSeconds / 60}
                      onChange={(event) =>
                        setCompetitionForm({
                          ...competitionForm,
                          timeLimitSeconds:
                            Math.max(1, Number(event.target.value) || 1) * 60
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <label className="mb-2 mt-4 block text-xs text-neutral-400">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={competitionForm.description}
                  onChange={(event) =>
                    setCompetitionForm({
                      ...competitionForm,
                      description: event.target.value
                    })
                  }
                  className={inputClass}
                  placeholder="Competition description"
                />

                <label className="mb-2 mt-4 block text-xs text-neutral-400">
                  Trick questions per player
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={competitionForm.trickQuestionsPerPlayer}
                  onChange={(event) =>
                    setCompetitionForm({
                      ...competitionForm,
                      trickQuestionsPerPlayer: Number(event.target.value)
                    })
                  }
                  className={inputClass}
                />

                <div className="mt-5">
                  <p className="mb-3 text-xs text-neutral-400">
                    Select crossword templates
                  </p>

                  <Link
                    to="/admin/crossword"
                    className="inline-flex items-center gap-2 text-sm text-neutral-300 underline underline-offset-4 hover:text-white"
                  >
                    Manage crossword templates
                    <ArrowRight size={14} />
                  </Link>

                  <p className="mt-2 text-xs text-neutral-500">
                    Enter template IDs separated by commas.
                  </p>

                  <input
                    value={competitionForm.puzzles.join(", ")}
                    onChange={(event) =>
                      setCompetitionForm({
                        ...competitionForm,
                        puzzles: event.target.value
                          .split(",")
                          .map((value) => value.trim())
                          .filter(Boolean)
                      })
                    }
                    className={`${inputClass} mt-2`}
                    placeholder="Crossword template IDs"
                  />
                </div>

                <button
                  disabled={busy}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black disabled:opacity-50"
                >
                  <Save size={16} />
                  Save competition
                </button>
              </form>
            )}

            <div className="space-y-3">
              {competitions.map((competition) => (
                <div
                  key={getId(competition)}
                  className="rounded-2xl border border-white/10 bg-[#101010] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold">
                        {competition.title}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-500">
                        {competition.description || "No description"}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs text-neutral-500">
                        <span>{competition.puzzles?.length || 0} templates</span>
                        <span>·</span>
                        <span>{competition.timeLimitSeconds / 60 || 30} minutes</span>
                        <span>·</span>
                        <span>{competition.trickQuestionsPerPlayer ?? 3} trick questions/player</span>
                      </div>
                    </div>

                    <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-neutral-300">
                      {competition.status}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      disabled={busy}
                      onClick={() => handleViewCompetition(competition)}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/5"
                    >
                      <ClipboardList size={14} />
                      View results
                    </button>

                    {competition.status === "draft" && (
                      <button
                        disabled={busy}
                        onClick={() => handleCompetitionAction(competition, "start")}
                        className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black"
                      >
                        <Play size={14} />
                        Start competition
                      </button>
                    )}

                    {competition.status === "live" && (
                      <button
                        disabled={busy}
                        onClick={() => handleCompetitionAction(competition, "close")}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/5"
                      >
                        <Square size={14} />
                        Close
                      </button>
                    )}

                    {competition.status === "closed" && (
                      <button
                        disabled={busy}
                        onClick={() => handleCompetitionAction(competition, "reopen")}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/5"
                      >
                        <RotateCcw size={14} />
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {competitions.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-[#101010] py-12 text-center text-sm text-neutral-500">
                  No competitions have been created.
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "competition-details" && selectedCompetition && (
          <section>
            <button
              onClick={() => setActiveTab("competitions")}
              className="mb-5 text-sm text-neutral-400 hover:text-white"
            >
              ← Back to competitions
            </button>

            <div className="mb-6 rounded-2xl border border-white/10 bg-[#101010] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-widest text-neutral-500">
                    Competition results
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">
                    {selectedCompetition.title}
                  </h2>
                </div>
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs">
                  {selectedCompetition.status}
                </span>
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
              <div className="rounded-2xl border border-white/10 bg-[#101010] p-5">
                <h3 className="mb-4 flex items-center gap-2 font-semibold">
                  <Medal size={18} />
                  Team results
                </h3>

                {(selectedCompetition.teams ||
                  selectedCompetition.results ||
                  []).map((result, index) => (
                  <div
                    key={getId(result.team) || result.teamId || index}
                    className="border-t border-white/5 py-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">
                          #{result.rank || index + 1}{" "}
                          {result.name ||
                            result.team?.name ||
                            result.teamName ||
                            "Team"}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          Earned {result.pointsEarned || 0}
                          {" · "}
                          Penalties {result.penalties || 0}
                          {" · "}
                          Adjustments {result.adjustments || 0}
                        </p>
                      </div>
                      <strong className="text-lg tabular-nums">
                        {result.score || 0}
                      </strong>
                    </div>

                    {result.players?.length > 0 && (
                      <div className="mt-3 space-y-2 border-l border-white/10 pl-3">
                        {result.players.map((player) => (
                          <div
                            key={player.userId || player.username}
                            className="flex justify-between gap-3 text-xs text-neutral-400"
                          >
                            <span>{player.username}</span>
                            <span>{player.score || 0} pts</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {!selectedCompetition.teams?.length &&
                  !selectedCompetition.results?.length && (
                    <p className="py-6 text-sm text-neutral-500">
                      Team results are not available in this response.
                    </p>
                  )}
              </div>

              <form
                onSubmit={handleScoreAdjustment}
                className="h-fit rounded-2xl border border-white/10 bg-[#101010] p-5"
              >
                <h3 className="mb-4 font-semibold">
                  Manual score adjustment
                </h3>

                <label className="mb-2 block text-xs text-neutral-400">
                  Team
                </label>
                <select
                  value={scoreForm.teamId}
                  onChange={(event) =>
                    setScoreForm({
                      ...scoreForm,
                      teamId: event.target.value
                    })
                  }
                  className={inputClass}
                >
                  <option value="">Select team</option>
                  {teams.map((team) => (
                    <option key={getId(team)} value={getId(team)}>
                      {team.name}
                    </option>
                  ))}
                </select>

                <label className="mb-2 mt-4 block text-xs text-neutral-400">
                  Points (+ or -)
                </label>
                <input
                  type="number"
                  value={scoreForm.points}
                  onChange={(event) =>
                    setScoreForm({
                      ...scoreForm,
                      points: event.target.value
                    })
                  }
                  className={inputClass}
                  placeholder="Example: 10 or -10"
                />

                <label className="mb-2 mt-4 block text-xs text-neutral-400">
                  Reason
                </label>
                <textarea
                  rows={3}
                  value={scoreForm.reason}
                  onChange={(event) =>
                    setScoreForm({
                      ...scoreForm,
                      reason: event.target.value
                    })
                  }
                  className={inputClass}
                  placeholder="Explain the adjustment"
                />

                <button
                  disabled={busy}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black disabled:opacity-50"
                >
                  <Save size={16} />
                  Apply adjustment
                </button>
              </form>
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-[#101010] p-5">
              <h3 className="mb-4 font-semibold">
                Player assignments
              </h3>

              {(selectedCompetition.sessions || []).map((session) => (
                <div
                  key={getId(session)}
                  className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {session.user?.discordUsername ||
                        session.username ||
                        "Player"}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                      {session.team?.name || "Team"} ·{" "}
                      {session.crossword?.title || "Assigned crossword"}
                    </p>
                  </div>
                  <span className="text-xs text-neutral-400">
                    {session.status}
                  </span>
                </div>
              ))}

              {!selectedCompetition.sessions?.length && (
                <p className="text-sm text-neutral-500">
                  No player assignments are available.
                </p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default Admin;
