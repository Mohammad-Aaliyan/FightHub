
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  Edit3,
  RefreshCw,
  BookOpen,
  CheckCircle2,
  X,
  AlertCircle,
  Play,
  Square,
  RotateCcw,
  CalendarDays,
  Clock,
  Trophy,
  Settings
} from "lucide-react";
import api from "../services/api";

const emptyEntry = {
  number: "",
  direction: "across",
  row: 0,
  col: 0,
  clue: "",
  answer: "",
  points: 10
};

const emptyCrossword = {
  title: "",
  description: "",
  rows: 15,
  cols: 15,
  entries: []
};

const emptyQuestion = {
  entry: "",
  question: ""
};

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

const unwrapList = (response, keys = []) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
};

const normalizeEntry = (entry = {}) => ({
  _id: entry._id || "",
  number: entry.number ?? "",
  direction: entry.direction || "across",
  row: entry.row ?? 0,
  col: entry.col ?? 0,
  clue: entry.clue || "",
  answer: entry.answer || "",
  points: entry.points ?? 10
});

function AdminCrossword() {
  const [crosswords, setCrosswords] = useState([]);
  const [competitions, setCompetitions] = useState([]);

  const [form, setForm] = useState(emptyCrossword);
  const [entryForm, setEntryForm] = useState(emptyEntry);
  const [editingId, setEditingId] = useState("");
  const [editingEntry, setEditingEntry] = useState(-1);

  const [trickQuestions, setTrickQuestions] = useState([]);
  const [questionForm, setQuestionForm] = useState(emptyQuestion);
  const [editingQuestion, setEditingQuestion] = useState("");

  const [competitionForm, setCompetitionForm] = useState(emptyCompetition);
  const [editingCompetitionId, setEditingCompetitionId] = useState("");
  const [competitionDetails, setCompetitionDetails] = useState(null);

  const [activeTab, setActiveTab] = useState("templates");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");

  const showNotice = (message, type = "success") => {
    setNotice(message);
    setNoticeType(type);
  };

  const loadCrosswords = useCallback(async () => {
    try {
      const response = await api.get("/admin/crossword");
      setCrosswords(
        unwrapList(response, ["crosswords", "templates", "data"])
      );
    } catch (error) {
      showNotice(
        getError(error, "Unable to load crossword templates."),
        "error"
      );
    }
  }, []);

  const loadCompetitions = useCallback(async () => {
    try {
      const response = await api.get("/admin/competitions");
      setCompetitions(
        unwrapList(response, ["competitions", "data"])
      );
    } catch (error) {
      showNotice(
        getError(error, "Unable to load competitions."),
        "error"
      );
    }
  }, []);

  const loadTrickQuestions = useCallback(async (crosswordId) => {
    if (!crosswordId) {
      setTrickQuestions([]);
      return;
    }

    try {
      const response = await api.get("/admin/trick-questions");

      const questions = unwrapList(response, [
        "trickQuestions",
        "questions",
        "data"
      ]);

      setTrickQuestions(
        questions.filter((question) => {
          const questionCrossword =
            question.crossword?._id ||
            question.crossword?.id ||
            question.crossword;

          return String(questionCrossword || "") === String(crosswordId);
        })
      );
    } catch (error) {
      showNotice(
        getError(error, "Unable to load trick questions."),
        "error"
      );
    }
  }, []);

  const refreshAll = async () => {
    setLoading(true);
    await Promise.all([loadCrosswords(), loadCompetitions()]);
    setLoading(false);
  };

  useEffect(() => {
    refreshAll();
  }, []);

  const entries = useMemo(
    () => (Array.isArray(form.entries) ? form.entries : []),
    [form.entries]
  );

  const resetForm = () => {
    setForm({ ...emptyCrossword, entries: [] });
    setEntryForm({ ...emptyEntry });
    setEditingId("");
    setEditingEntry(-1);
    setTrickQuestions([]);
    setQuestionForm({ ...emptyQuestion });
    setEditingQuestion("");
  };

  const resetCompetitionForm = () => {
    setCompetitionForm({ ...emptyCompetition, puzzles: [] });
    setEditingCompetitionId("");
    setCompetitionDetails(null);
  };

  const openCreate = () => {
    resetForm();
    setActiveTab("editor");
  };

  const openEdit = async (crossword) => {
    const id = getId(crossword);

    setEditingId(id);
    setForm({
      title: crossword.title || "",
      description: crossword.description || "",
      rows: crossword.rows ?? 15,
      cols: crossword.cols ?? 15,
      entries: (crossword.entries || []).map(normalizeEntry)
    });

    setEntryForm({ ...emptyEntry });
    setEditingEntry(-1);
    setQuestionForm({ ...emptyQuestion });
    setEditingQuestion("");
    setTrickQuestions([]);
    setActiveTab("editor");

    await loadTrickQuestions(id);
  };

  const handleSaveCrossword = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      showNotice("Enter a crossword title.", "error");
      return;
    }

    if (!entries.length) {
      showNotice("Add at least one crossword entry.", "error");
      return;
    }

    const rows = Number(form.rows);
    const cols = Number(form.cols);

    if (!rows || !cols || rows < 5 || cols < 5 || rows > 25 || cols > 25) {
      showNotice("Grid dimensions must be between 5 and 25.", "error");
      return;
    }

    for (const entry of entries) {
      const answer = String(entry.answer || "").trim();

      if (!answer || !String(entry.clue || "").trim()) {
        showNotice("Every entry must have a clue and an answer.", "error");
        return;
      }

      if (
        Number(entry.row) < 0 ||
        Number(entry.col) < 0 ||
        Number(entry.row) >= rows ||
        Number(entry.col) >= cols
      ) {
        showNotice(
          `Entry #${entry.number} starts outside the crossword grid.`,
          "error"
        );
        return;
      }

      const answerLength = answer.replace(/[^A-Z0-9]/gi, "").length;

      if (
        entry.direction === "across" &&
        Number(entry.col) + answerLength > cols
      ) {
        showNotice(
          `Entry #${entry.number} extends beyond the grid horizontally.`,
          "error"
        );
        return;
      }

      if (
        entry.direction === "down" &&
        Number(entry.row) + answerLength > rows
      ) {
        showNotice(
          `Entry #${entry.number} extends beyond the grid vertically.`,
          "error"
        );
        return;
      }
    }

    setBusy(true);

    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        rows,
        cols,
        entries: entries.map((entry) => ({
          ...(entry._id ? { _id: entry._id } : {}),
          number: Number(entry.number),
          direction: entry.direction,
          row: Number(entry.row),
          col: Number(entry.col),
          clue: String(entry.clue || "").trim(),
          answer: String(entry.answer || "").trim().toUpperCase(),
          points: Number(entry.points) || 10
        }))
      };

      if (editingId) {
        await api.patch(`/admin/crossword/${editingId}`, payload);
        showNotice("Crossword template updated.");
      } else {
        await api.post("/admin/crossword", payload);
        showNotice("Crossword template created.");
      }

      await loadCrosswords();
      resetForm();
      setActiveTab("templates");
    } catch (error) {
      showNotice(
        getError(error, "Unable to save crossword template."),
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEntrySubmit = () => {
    if (
      !String(entryForm.number).trim() ||
      !String(entryForm.clue || "").trim() ||
      !String(entryForm.answer || "").trim()
    ) {
      showNotice("Complete all crossword entry fields.", "error");
      return;
    }

    const newEntry = {
      ...normalizeEntry(entryForm),
      number: Number(entryForm.number),
      row: Number(entryForm.row),
      col: Number(entryForm.col),
      points: Number(entryForm.points) || 10,
      answer: String(entryForm.answer).trim().toUpperCase(),
      clue: String(entryForm.clue).trim()
    };

    const updatedEntries = [...entries];

    if (editingEntry >= 0) {
      updatedEntries[editingEntry] = newEntry;
    } else {
      updatedEntries.push(newEntry);
    }

    setForm((previous) => ({
      ...previous,
      entries: updatedEntries
    }));

    setEntryForm({ ...emptyEntry });
    setEditingEntry(-1);
  };

  const handleEditEntry = (index) => {
    setEntryForm(normalizeEntry(entries[index]));
    setEditingEntry(index);
  };

  const handleDeleteEntry = (index) => {
    if (!window.confirm("Delete this crossword entry?")) return;

    setForm((previous) => ({
      ...previous,
      entries: previous.entries.filter((_, entryIndex) => entryIndex !== index)
    }));

    if (editingEntry === index) {
      setEntryForm({ ...emptyEntry });
      setEditingEntry(-1);
    } else if (editingEntry > index) {
      setEditingEntry((previous) => previous - 1);
    }
  };

  const handleSaveQuestion = async () => {
    if (!editingId) {
      showNotice(
        "Save the crossword template before adding trick questions.",
        "error"
      );
      return;
    }

    if (!questionForm.entry || !questionForm.question.trim()) {
      showNotice("Select an entry and enter a trick question.", "error");
      return;
    }

    setBusy(true);

    try {
      const payload = {
        crossword: editingId,
        entry: questionForm.entry,
        question: questionForm.question.trim()
      };

      if (editingQuestion) {
        await api.patch(
          `/admin/trick-questions/${editingQuestion}`,
          payload
        );
        showNotice("Trick question updated.");
      } else {
        await api.post("/admin/trick-questions", payload);
        showNotice("Trick question created.");
      }

      setQuestionForm({ ...emptyQuestion });
      setEditingQuestion("");
      await loadTrickQuestions(editingId);
    } catch (error) {
      showNotice(
        getError(error, "Unable to save trick question."),
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEditQuestion = (question) => {
    setQuestionForm({
      entry: String(
        question.entry?._id ||
        question.entry?.id ||
        question.entry ||
        ""
      ),
      question: question.question || ""
    });

    setEditingQuestion(getId(question));
  };

  const handleDeleteQuestion = async (question) => {
    if (!window.confirm("Delete this trick question?")) return;

    setBusy(true);

    try {
      await api.delete(`/admin/trick-questions/${getId(question)}`);
      showNotice("Trick question deleted.");
      await loadTrickQuestions(editingId);
    } catch (error) {
      showNotice(
        getError(error, "Unable to delete trick question."),
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const openCompetition = async (competition) => {
    const id = getId(competition);

    setBusy(true);

    try {
      const response = await api.get(`/admin/competitions/${id}`);
      const data = response.data?.competition || response.data?.data || response.data;

      const puzzleIds = (data.puzzles || []).map((puzzle) =>
        String(puzzle?._id || puzzle?.id || puzzle)
      );

      setCompetitionForm({
        title: data.title || "",
        description: data.description || "",
        puzzles: puzzleIds,
        trickQuestionsPerPlayer: data.trickQuestionsPerPlayer ?? 3,
        timeLimitSeconds: data.timeLimitSeconds ?? 1800
      });

      setEditingCompetitionId(id);
      setCompetitionDetails(data);
      setActiveTab("hosting");
    } catch (error) {
      showNotice(
        getError(error, "Unable to load competition details."),
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCompetitionSubmit = async (event) => {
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
      const payload = {
        title: competitionForm.title.trim(),
        description: competitionForm.description.trim(),
        puzzles: competitionForm.puzzles,
        trickQuestionsPerPlayer: Number(
          competitionForm.trickQuestionsPerPlayer
        ),
        timeLimitSeconds: Number(competitionForm.timeLimitSeconds)
      };

      if (editingCompetitionId) {
        await api.patch(
          `/admin/competitions/${editingCompetitionId}`,
          payload
        );
        showNotice("Competition settings updated.");
      } else {
        await api.post("/admin/competitions", payload);
        showNotice("Competition created.");
      }

      resetCompetitionForm();
      await loadCompetitions();
    } catch (error) {
      showNotice(
        getError(error, "Unable to save competition."),
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCompetitionAction = async (competition, action) => {
    const id = getId(competition);

    const messages = {
      start: "Start this competition? Players will be able to participate.",
      close: "Close this competition? Players will no longer be able to submit answers.",
      reopen: "Reopen this competition?"
    };

    if (!window.confirm(messages[action])) return;

    setBusy(true);

    try {
      await api.patch(`/admin/competitions/${id}/${action}`);
      showNotice(
        action === "start"
          ? "Competition started."
          : action === "close"
            ? "Competition closed."
            : "Competition reopened."
      );

      await loadCompetitions();

      if (editingCompetitionId === id) {
        const response = await api.get(`/admin/competitions/${id}`);
        const data =
          response.data?.competition ||
          response.data?.data ||
          response.data;

        setCompetitionDetails(data);
      }
    } catch (error) {
      showNotice(
        getError(error, `Unable to ${action} competition.`),
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const toggleCompetitionPuzzle = (puzzleId) => {
    setCompetitionForm((previous) => ({
      ...previous,
      puzzles: previous.puzzles.includes(puzzleId)
        ? previous.puzzles.filter((id) => id !== puzzleId)
        : [...previous.puzzles, puzzleId]
    }));
  };

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#111] px-4 py-3 text-sm text-white outline-none focus:border-white/40 placeholder:text-neutral-600";

  const buttonClass =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-neutral-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40";

  const statusClass = (status) => {
    if (status === "live") {
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    }

    if (status === "closed") {
      return "border-neutral-500/30 bg-neutral-500/10 text-neutral-300";
    }

    return "border-white/10 bg-white/5 text-neutral-400";
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090909] text-neutral-400">
        <RefreshCw size={18} className="mr-3 animate-spin" />
        Loading crossword manager...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090909] px-4 py-7 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/admin"
              className="mb-4 inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-white"
            >
              <ArrowLeft size={15} />
              Back to administration
            </Link>

            <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
              FightHub management
            </p>

            <h1 className="mt-2 text-3xl font-semibold">
              Crossword manager
            </h1>

            <p className="mt-2 text-sm text-neutral-400">
              Create puzzles, manage trick questions and host competitions from one place.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshAll}
            disabled={busy}
            className={buttonClass}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </header>

        {notice && (
          <div
            className={`mb-6 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
              noticeType === "error"
                ? "border-red-500/20 bg-red-500/5 text-red-300"
                : "border-white/10 bg-white/[0.03] text-neutral-300"
            }`}
          >
            {noticeType === "error" ? (
              <AlertCircle size={17} />
            ) : (
              <CheckCircle2 size={17} />
            )}

            <span className="flex-1">{notice}</span>

            <button type="button" onClick={() => setNotice("")}>
              <X size={16} />
            </button>
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("templates")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm ${
              activeTab === "templates"
                ? "bg-white font-semibold text-black"
                : "text-neutral-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <BookOpen size={16} />
            Templates
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("hosting")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm ${
              activeTab === "hosting"
                ? "bg-white font-semibold text-black"
                : "text-neutral-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Trophy size={16} />
            Hosting
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("editor")}
            disabled={!editingId && !form.title}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm ${
              activeTab === "editor"
                ? "bg-white font-semibold text-black"
                : "text-neutral-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Edit3 size={16} />
            Editor
          </button>
        </div>

        {activeTab === "templates" && (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Crossword templates</h2>
                <p className="mt-1 text-sm text-neutral-500">
                  {crosswords.length} templates available
                </p>
              </div>

              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black hover:bg-neutral-200"
              >
                <Plus size={17} />
                Create crossword
              </button>
            </div>

            <div className="space-y-4">
              {crosswords.map((crossword) => (
                <div
                  key={getId(crossword)}
                  className="rounded-2xl border border-white/10 bg-[#101010] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold">
                        {crossword.title || "Untitled crossword"}
                      </h3>

                      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-400">
                        {crossword.description || "No description provided."}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2 text-xs text-neutral-500">
                        <span className="rounded-lg border border-white/10 px-3 py-1.5">
                          {crossword.rows} × {crossword.cols} grid
                        </span>

                        <span className="rounded-lg border border-white/10 px-3 py-1.5">
                          {crossword.entries?.length || 0} entries
                        </span>
                      </div>
                    </div>

                    <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-neutral-300">
                      Template
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-white/5 pt-4">
                    <button
                      type="button"
                      onClick={() => openEdit(crossword)}
                      disabled={busy}
                      className={buttonClass}
                    >
                      <Edit3 size={14} />
                      Edit template
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCompetitionForm((previous) => ({
                          ...previous,
                          puzzles: previous.puzzles.includes(getId(crossword))
                            ? previous.puzzles
                            : [...previous.puzzles, getId(crossword)]
                        }));
                        setActiveTab("hosting");
                      }}
                      className={buttonClass}
                    >
                      <Plus size={14} />
                      Add to competition
                    </button>
                  </div>
                </div>
              ))}

              {crosswords.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-[#101010] py-16 text-center">
                  <BookOpen
                    size={30}
                    className="mx-auto mb-4 text-neutral-600"
                  />
                  <h3 className="font-medium">No crossword templates</h3>
                  <p className="mt-2 text-sm text-neutral-500">
                    Create your first crossword template to get started.
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "hosting" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">Competition hosting</h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Configure, launch and control your crossword competitions here.
                </p>
              </div>

              <button
                type="button"
                onClick={resetCompetitionForm}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black"
              >
                <Plus size={16} />
                New competition
              </button>
            </div>

            <form
              onSubmit={handleCompetitionSubmit}
              className="rounded-2xl border border-white/10 bg-[#101010] p-5"
            >
              <div className="mb-5 flex items-center gap-3">
                <Settings size={18} className="text-neutral-400" />
                <div>
                  <h3 className="font-semibold">
                    {editingCompetitionId
                      ? "Edit competition"
                      : "Create competition"}
                  </h3>
                  <p className="mt-1 text-xs text-neutral-500">
                    Choose the crossword templates that players can receive.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs text-neutral-400">
                    Competition title
                  </label>
                  <input
                    value={competitionForm.title}
                    onChange={(event) =>
                      setCompetitionForm((previous) => ({
                        ...previous,
                        title: event.target.value
                      }))
                    }
                    className={inputClass}
                    placeholder="FightHub Christmas Crossword"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs text-neutral-400">
                    Time limit (minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={Math.floor(
                      competitionForm.timeLimitSeconds / 60
                    )}
                    onChange={(event) =>
                      setCompetitionForm((previous) => ({
                        ...previous,
                        timeLimitSeconds: Math.max(
                          60,
                          Number(event.target.value) * 60
                        )
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="mb-2 mt-4 block text-xs text-neutral-400">
                Description
              </label>
              <textarea
                rows={2}
                value={competitionForm.description}
                onChange={(event) =>
                  setCompetitionForm((previous) => ({
                    ...previous,
                    description: event.target.value
                  }))
                }
                className={inputClass}
                placeholder="Competition description..."
              />

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs text-neutral-400">
                    Trick questions per player
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={competitionForm.trickQuestionsPerPlayer}
                    onChange={(event) =>
                      setCompetitionForm((previous) => ({
                        ...previous,
                        trickQuestionsPerPlayer: Number(event.target.value)
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div className="flex items-end">
                  <p className="text-xs leading-5 text-neutral-500">
                    Each player receives an individual crossword session using one of the selected templates.
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium">Available templates</h4>
                    <p className="mt-1 text-xs text-neutral-500">
                      Select all templates that can be randomly assigned.
                    </p>
                  </div>
                  <span className="text-xs text-neutral-400">
                    {competitionForm.puzzles.length} selected
                  </span>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {crosswords.map((crossword) => {
                    const id = getId(crossword);
                    const checked = competitionForm.puzzles.includes(id);

                    return (
                      <label
                        key={id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                          checked
                            ? "border-white/30 bg-white/[0.06]"
                            : "border-white/10 bg-[#151515] hover:bg-white/[0.03]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCompetitionPuzzle(id)}
                          className="mt-1 accent-white"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">
                            {crossword.title}
                          </span>
                          <span className="mt-1 block text-xs text-neutral-500">
                            {crossword.entries?.length || 0} entries · {crossword.rows} × {crossword.cols}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>

                {crosswords.length === 0 && (
                  <p className="rounded-xl border border-white/10 p-5 text-center text-sm text-neutral-500">
                    Create crossword templates before setting up a competition.
                  </p>
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-5">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black disabled:opacity-50"
                >
                  <Save size={15} />
                  {busy
                    ? "Saving..."
                    : editingCompetitionId
                      ? "Save competition"
                      : "Create competition"}
                </button>

                {editingCompetitionId && (
                  <button
                    type="button"
                    onClick={resetCompetitionForm}
                    className={buttonClass}
                  >
                    Cancel editing
                  </button>
                )}
              </div>
            </form>

            <div>
              <div className="mb-4">
                <h3 className="text-lg font-semibold">Hosted competitions</h3>
                <p className="mt-1 text-sm text-neutral-500">
                  Start, close or reopen competitions without leaving this page.
                </p>
              </div>

              <div className="space-y-3">
                {competitions.map((competition) => {
                  const id = getId(competition);
                  const status = competition.status || "draft";
                  const puzzleList = competition.puzzles || [];

                  return (
                    <div
                      key={id}
                      className="rounded-2xl border border-white/10 bg-[#101010] p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h4 className="text-lg font-semibold">
                            {competition.title}
                          </h4>
                          <p className="mt-1 text-sm text-neutral-500">
                            {competition.description || "No description provided."}
                          </p>

                          <div className="mt-4 flex flex-wrap gap-2 text-xs text-neutral-400">
                            <span className="rounded-lg border border-white/10 px-3 py-1.5">
                              <Clock size={12} className="mr-1 inline" />
                              {Math.floor(
                                (competition.timeLimitSeconds || 1800) / 60
                              )} minutes
                            </span>
                            <span className="rounded-lg border border-white/10 px-3 py-1.5">
                              {puzzleList.length} templates
                            </span>
                            <span className="rounded-lg border border-white/10 px-3 py-1.5">
                              {competition.trickQuestionsPerPlayer ?? 3} trick questions/player
                            </span>
                          </div>
                        </div>

                        <span
                          className={`rounded-full border px-3 py-1 text-xs capitalize ${statusClass(status)}`}
                        >
                          {status}
                        </span>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2 border-t border-white/5 pt-4">
                        <button
                          type="button"
                          onClick={() => openCompetition(competition)}
                          disabled={busy || status === "live"}
                          className={buttonClass}
                        >
                          <Edit3 size={14} />
                          Edit settings
                        </button>

                        {status !== "live" && status !== "closed" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCompetitionAction(competition, "start")
                            }
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black disabled:opacity-50"
                          >
                            <Play size={14} />
                            Start competition
                          </button>
                        )}

                        {status === "live" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCompetitionAction(competition, "close")
                            }
                            disabled={busy}
                            className={buttonClass}
                          >
                            <Square size={14} />
                            Close competition
                          </button>
                        )}

                        {status === "closed" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCompetitionAction(competition, "reopen")
                            }
                            disabled={busy}
                            className={buttonClass}
                          >
                            <RotateCcw size={14} />
                            Reopen competition
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {competitions.length === 0 && (
                  <div className="rounded-2xl border border-white/10 bg-[#101010] py-14 text-center">
                    <CalendarDays
                      size={28}
                      className="mx-auto mb-4 text-neutral-600"
                    />
                    <h4 className="font-medium">No competitions yet</h4>
                    <p className="mt-2 text-sm text-neutral-500">
                      Create a competition above and select the crossword templates you want to host.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "editor" && (
          <form onSubmit={handleSaveCrossword}>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">
                  {editingId ? "Edit crossword" : "Create crossword"}
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Configure the grid and add the crossword entries.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setActiveTab("templates");
                }}
                className={buttonClass}
              >
                Cancel
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#101010] p-5">
              <h3 className="mb-5 font-semibold">Template information</h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs text-neutral-400">
                    Crossword title
                  </label>
                  <input
                    value={form.title}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        title: event.target.value
                      }))
                    }
                    className={inputClass}
                    placeholder="Christmas Crossword"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Rows
                    </label>
                    <input
                      type="number"
                      min="5"
                      max="25"
                      value={form.rows}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          rows: Number(event.target.value)
                        }))
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Columns
                    </label>
                    <input
                      type="number"
                      min="5"
                      max="25"
                      value={form.cols}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          cols: Number(event.target.value)
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <label className="mb-2 mt-4 block text-xs text-neutral-400">
                Description
              </label>

              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    description: event.target.value
                  }))
                }
                className={inputClass}
                placeholder="Describe this crossword..."
              />
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-[#101010] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Crossword entries</h3>
                  <p className="mt-1 text-xs text-neutral-500">
                    Add clues, answers and grid positions.
                  </p>
                </div>

                <span className="rounded-lg border border-white/10 px-3 py-2 text-xs text-neutral-400">
                  {entries.length} entries
                </span>
              </div>

              <div className="mb-6 rounded-xl border border-white/10 bg-[#151515] p-4">
                <h4 className="mb-4 text-sm font-medium">
                  {editingEntry >= 0 ? "Edit entry" : "Add entry"}
                </h4>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Entry number
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={entryForm.number}
                      onChange={(event) =>
                        setEntryForm((previous) => ({
                          ...previous,
                          number: event.target.value
                        }))
                      }
                      className={inputClass}
                      placeholder="1"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Direction
                    </label>
                    <select
                      value={entryForm.direction}
                      onChange={(event) =>
                        setEntryForm((previous) => ({
                          ...previous,
                          direction: event.target.value
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="across">Across</option>
                      <option value="down">Down</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Starting row
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={Math.max(0, Number(form.rows) - 1)}
                      value={entryForm.row}
                      onChange={(event) =>
                        setEntryForm((previous) => ({
                          ...previous,
                          row: event.target.value
                        }))
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Starting column
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={Math.max(0, Number(form.cols) - 1)}
                      value={entryForm.col}
                      onChange={(event) =>
                        setEntryForm((previous) => ({
                          ...previous,
                          col: event.target.value
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_150px]">
                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Answer
                    </label>
                    <input
                      value={entryForm.answer}
                      onChange={(event) =>
                        setEntryForm((previous) => ({
                          ...previous,
                          answer: event.target.value.toUpperCase()
                        }))
                      }
                      className={inputClass}
                      placeholder="CHRISTMAS"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-neutral-400">
                      Points
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={entryForm.points}
                      onChange={(event) =>
                        setEntryForm((previous) => ({
                          ...previous,
                          points: event.target.value
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <label className="mb-2 mt-3 block text-xs text-neutral-400">
                  Clue
                </label>

                <textarea
                  rows={2}
                  value={entryForm.clue}
                  onChange={(event) =>
                    setEntryForm((previous) => ({
                      ...previous,
                      clue: event.target.value
                    }))
                  }
                  className={inputClass}
                  placeholder="Enter the clue..."
                />

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleEntrySubmit}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black"
                  >
                    <Plus size={15} />
                    {editingEntry >= 0 ? "Update entry" : "Add entry"}
                  </button>

                  {editingEntry >= 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setEntryForm({ ...emptyEntry });
                        setEditingEntry(-1);
                      }}
                      className={buttonClass}
                    >
                      Cancel edit
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                {entries.map((entry, index) => (
                  <div
                    key={`${entry.number}-${entry.direction}-${index}`}
                    className="rounded-xl border border-white/10 bg-[#151515] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-white/10 px-2 py-1 text-xs text-neutral-300">
                            #{entry.number}
                          </span>
                          <span className="text-xs uppercase tracking-wider text-neutral-500">
                            {entry.direction}
                          </span>
                          <span className="text-xs text-neutral-500">
                            {entry.row}, {entry.col}
                          </span>
                        </div>

                        <p className="mt-3 text-sm text-neutral-300">
                          {entry.clue}
                        </p>
                        <p className="mt-2 text-xs font-semibold tracking-wider text-white">
                          {entry.answer}
                        </p>
                        <p className="mt-2 text-xs text-neutral-500">
                          {entry.points} points
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditEntry(index)}
                          className="rounded-lg border border-white/10 p-2 text-neutral-400 hover:bg-white/5 hover:text-white"
                          title="Edit entry"
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(index)}
                          className="rounded-lg border border-white/10 p-2 text-neutral-400 hover:border-red-500/30 hover:text-red-300"
                          title="Delete entry"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {entries.length === 0 && (
                  <p className="py-8 text-center text-sm text-neutral-500">
                    No entries added yet.
                  </p>
                )}
              </div>
            </div>

            {editingId && (
              <div className="mt-5 rounded-2xl border border-white/10 bg-[#101010] p-5">
                <div className="mb-5">
                  <h3 className="font-semibold">Trick questions</h3>
                  <p className="mt-1 text-xs leading-5 text-neutral-500">
                    Create alternative clues for selected crossword entries.
                  </p>
                </div>

                <label className="mb-2 block text-xs text-neutral-400">
                  Crossword entry
                </label>

                <select
                  value={questionForm.entry}
                  onChange={(event) =>
                    setQuestionForm((previous) => ({
                      ...previous,
                      entry: event.target.value
                    }))
                  }
                  className={inputClass}
                >
                  <option value="">Select an entry</option>
                  {entries.map((entry, index) => (
                    <option
                      key={`${entry.number}-${entry.direction}-${index}`}
                      value={getId(entry)}
                      disabled={!getId(entry)}
                    >
                      #{entry.number} · {entry.direction} · {entry.answer}
                    </option>
                  ))}
                </select>

                <label className="mb-2 mt-4 block text-xs text-neutral-400">
                  Alternative question
                </label>

                <textarea
                  rows={3}
                  value={questionForm.question}
                  onChange={(event) =>
                    setQuestionForm((previous) => ({
                      ...previous,
                      question: event.target.value
                    }))
                  }
                  className={inputClass}
                  placeholder="Write an alternative clue for this answer..."
                />

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSaveQuestion}
                    disabled={busy}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black disabled:opacity-50"
                  >
                    <Save size={15} />
                    {editingQuestion ? "Update question" : "Add trick question"}
                  </button>

                  {editingQuestion && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuestionForm({ ...emptyQuestion });
                        setEditingQuestion("");
                      }}
                      className={buttonClass}
                    >
                      Cancel edit
                    </button>
                  )}
                </div>

                <div className="mt-6 space-y-3">
                  {trickQuestions.map((question) => (
                    <div
                      key={getId(question)}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#151515] p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-neutral-200">
                          {question.question}
                        </p>
                        <p className="mt-2 text-xs text-neutral-500">
                          Entry:{" "}
                          {question.entry?.number ||
                            entries.find(
                              (entry) =>
                                getId(entry) ===
                                String(
                                  question.entry?._id ||
                                  question.entry?.id ||
                                  question.entry ||
                                  ""
                                )
                            )?.number ||
                            "Assigned entry"}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditQuestion(question)}
                          className="rounded-lg border border-white/10 p-2 text-neutral-400 hover:text-white"
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(question)}
                          disabled={busy}
                          className="rounded-lg border border-white/10 p-2 text-neutral-400 hover:text-red-300"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {trickQuestions.length === 0 && (
                    <p className="py-5 text-center text-sm text-neutral-500">
                      No trick questions created for this template.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("templates")}
                className={buttonClass}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black disabled:opacity-50"
              >
                <Save size={16} />
                {busy
                  ? "Saving..."
                  : editingId
                    ? "Save crossword changes"
                    : "Create crossword"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default AdminCrossword;
