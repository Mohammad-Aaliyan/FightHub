
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Trophy,
  Send,
  RefreshCw,
  AlertTriangle,
  Lock
} from "lucide-react";
import crosswordService from "../services/crosswordService";

const getId = (item) => String(item?._id || item?.id || "");

const normalizeAnswer = (answer) =>
  String(answer || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

const formatTime = (seconds) => {
  const minutes = Math.floor(Math.max(0, seconds) / 60);
  const remaining = Math.max(0, seconds) % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
};

function Crossword() {
  const [data, setData] = useState(null);
  const [puzzle, setPuzzle] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [selectedEntryId, setSelectedEntryId] = useState("");
  const [answer, setAnswer] = useState("");
  const [drafts, setDrafts] = useState({});
  const [cursorIndex, setCursorIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [error, setError] = useState("");
  const [team, setTeam] = useState(null);
  const [personal, setPersonal] = useState(null);
  const [isLocked, setIsLocked] = useState(false);

  const timerRef = useRef(null);
  const gridRef = useRef(null);

  const competitionId = getId(data?.competition);

  const selectedEntry = useMemo(
    () =>
      puzzle?.entries?.find(
        (entry) => getId(entry) === selectedEntryId
      ) || null,
    [puzzle, selectedEntryId]
  );

  const loadLeaderboard = useCallback(async (id) => {
    if (!id) {
      setLeaderboard([]);
      return;
    }

    try {
      const response = await crosswordService.getLeaderboard(id);
      setLeaderboard(response.leaderboard || []);
    } catch {
      setLeaderboard([]);
    }
  }, []);

  const loadPuzzle = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await crosswordService.getActive();

      setData(response);
      setPuzzle(response.puzzle || null);
      setRemaining(response.remainingSeconds || 0);
      setTeam(response.team || null);
      setPersonal(response.personal || null);
      setDrafts({});
      setAnswer("");
      setCursorIndex(0);

      const activeEntries = response.puzzle?.entries || [];
      const firstUnsolved = activeEntries.find(
        (entry) => !entry.isSolved
      );

      const firstEntry = firstUnsolved || activeEntries[0];

      setSelectedEntryId(getId(firstEntry));

      setIsLocked(
        response.session?.status !== "active" ||
        response.canSubmit === false ||
        response.remainingSeconds <= 0
      );

      const competition = response.competition;

      if (competition?.id || competition?._id) {
        await loadLeaderboard(
          String(competition.id || competition._id)
        );
      } else {
        setLeaderboard([]);
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        "Unable to load your crossword. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadLeaderboard]);

  useEffect(() => {
    loadPuzzle();
  }, [loadPuzzle]);

  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    if (remaining <= 0 || isLocked) return;

    timerRef.current = setInterval(() => {
      setRemaining((current) => {
        if (current <= 1) {
          clearInterval(timerRef.current);
          setIsLocked(true);
          setMessage("Your crossword time has expired.");
          setMessageType("error");
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [remaining > 0, isLocked]);

  const grid = useMemo(() => {
    const cells = new Map();

    if (!puzzle?.entries) return cells;

    puzzle.entries.forEach((entry) => {
      const entryId = getId(entry);
      const length = Number(entry.length) || 0;
      const solution = entry.isSolved
        ? normalizeAnswer(entry.solution)
        : "";

      for (let index = 0; index < length; index++) {
        const row =
          entry.row + (entry.direction === "down" ? index : 0);

        const col =
          entry.col + (entry.direction === "across" ? index : 0);

        const key = `${row}-${col}`;
        const existing = cells.get(key) || {
          row,
          col,
          entries: [],
          number: null,
          letter: ""
        };

        existing.entries.push({
          id: entryId,
          direction: entry.direction
        });

        if (index === 0) {
          existing.number = entry.number;
        }

        if (solution[index]) {
          existing.letter = solution[index];
        }

        cells.set(key, existing);
      }
    });

    return cells;
  }, [puzzle]);

  const entriesAcross = useMemo(
    () =>
      puzzle?.entries?.filter(
        (entry) => entry.direction === "across"
      ) || [],
    [puzzle]
  );

  const entriesDown = useMemo(
    () =>
      puzzle?.entries?.filter(
        (entry) => entry.direction === "down"
      ) || [],
    [puzzle]
  );

  const updateAnswer = (value, nextCursor = null) => {
    const clean = normalizeAnswer(value).slice(
      0,
      Number(selectedEntry?.length) || 100
    );

    setAnswer(clean);

    if (selectedEntryId) {
      setDrafts((current) => ({
        ...current,
        [selectedEntryId]: clean
      }));
    }

    setCursorIndex(
      nextCursor === null
        ? Math.min(clean.length, Number(selectedEntry?.length) || 100)
        : Math.max(
            0,
            Math.min(nextCursor, selectedEntry?.length || 0)
          )
    );
  };

  const selectEntry = (entry, focusGrid = false, index = 0) => {
    if (!entry) return;

    const id = getId(entry);
    const savedAnswer = entry.isSolved
      ? normalizeAnswer(entry.solution)
      : drafts[id] || "";

    setSelectedEntryId(id);
    setAnswer(savedAnswer);
    setCursorIndex(
      Math.max(0, Math.min(index, entry.length - 1))
    );
    setMessage("");
    setMessageType("");

    if (focusGrid) {
      requestAnimationFrame(() => gridRef.current?.focus());
    }
  };

  const selectCell = (cell) => {
    if (!cell) return;

    const currentDirection = selectedEntry?.direction;

    const matchingEntry =
      cell.entries.find(
        (item) => item.direction === currentDirection
      ) || cell.entries[0];

    if (!matchingEntry) return;

    const entry = puzzle.entries.find(
      (item) => getId(item) === matchingEntry.id
    );

    if (!entry) return;

    const index =
      entry.direction === "down"
        ? cell.row - entry.row
        : cell.col - entry.col;

    selectEntry(entry, true, index);
  };

  const isCellActive = (cell) =>
    Boolean(
      selectedEntry &&
      cell.entries.some((entry) => entry.id === selectedEntryId)
    );

  const getCellLetter = (cell) => {
    if (!cell) return "";

    if (cell.letter) return cell.letter;

    const selectedPosition = cell.entries.find(
      (entry) => entry.id === selectedEntryId
    );

    if (!selectedPosition || !selectedEntry) return "";

    const index =
      selectedEntry.direction === "down"
        ? cell.row - selectedEntry.row
        : cell.col - selectedEntry.col;

    return answer[index] || "";
  };

  const getCursorCell = () => {
    if (!selectedEntry) return "";

    const row =
      selectedEntry.row +
      (selectedEntry.direction === "down" ? cursorIndex : 0);

    const col =
      selectedEntry.col +
      (selectedEntry.direction === "across" ? cursorIndex : 0);

    return `${row}-${col}`;
  };

  const handleGridKeyDown = (event) => {
    if (!selectedEntry || isLocked || submitting) return;

    if (
      event.target instanceof HTMLElement &&
      ["INPUT", "TEXTAREA"].includes(event.target.tagName)
    ) {
      return;
    }

    const length = Number(selectedEntry.length) || 0;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      setCursorIndex((current) =>
        Math.min(length - 1, current + 1)
      );
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      setCursorIndex((current) => Math.max(0, current - 1));
      return;
    }

    if (event.key === "Backspace") {
      event.preventDefault();

      const nextIndex = Math.max(0, cursorIndex - 1);
      const updated = answer.split("");
      updated[nextIndex] = "";

      updateAnswer(updated.join(""), nextIndex);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      handleSubmit();
      return;
    }

    if (/^[a-zA-Z0-9]$/.test(event.key)) {
      event.preventDefault();

      const updated = answer.split("");

      while (updated.length < length) {
        updated.push("");
      }

      updated[cursorIndex] = event.key.toUpperCase();

      const nextIndex = Math.min(length - 1, cursorIndex + 1);
      updateAnswer(updated.join(""), nextIndex);
    }
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();

    if (!selectedEntry || !answer.trim() || submitting || isLocked) {
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const response = await crosswordService.submitAnswer(
        selectedEntryId,
        answer
      );

      if (!response.correct) {
        setMessage(response.message || "Incorrect answer. Try again.");
        setMessageType("error");
        return;
      }

      const solution =
        response.solvedEntry?.solution ||
        normalizeAnswer(answer);

      setPuzzle((current) => ({
        ...current,
        entries: current.entries.map((entry) =>
          getId(entry) === selectedEntryId
            ? {
                ...entry,
                isSolved: true,
                solution
              }
            : entry
        )
      }));

      setDrafts((current) => ({
        ...current,
        [selectedEntryId]: solution
      }));

      setPersonal((current) =>
        current
          ? {
              ...current,
              solvedCount:
                response.solvedCount ?? current.solvedCount + 1,
              pointsEarned:
                current.pointsEarned + (response.pointsAwarded || 0),
              score:
                current.score + (response.pointsAwarded || 0)
            }
          : current
      );

      if (response.team) {
        setTeam(response.team);
      }

      setAnswer(solution);
      setMessage(
        response.message ||
        `Correct! You earned ${response.pointsAwarded || 0} points.`
      );
      setMessageType("success");

      if (response.completed) {
        setIsLocked(true);
        setMessage("Congratulations! You completed your crossword.");
      } else {
        const nextEntry = puzzle.entries.find(
          (entry) =>
            !entry.isSolved && getId(entry) !== selectedEntryId
        );

        if (nextEntry) {
          setTimeout(() => selectEntry(nextEntry), 700);
        }
      }

      await loadLeaderboard(competitionId);
    } catch (requestError) {
      setMessage(
        requestError.response?.data?.message ||
        "Unable to submit your answer."
      );
      setMessageType("error");
    } finally {
      setSubmitting(false);
    }
  };

  const solvedCount =
    personal?.solvedCount ??
    puzzle?.entries?.filter((entry) => entry.isSolved).length ??
    0;

  const totalEntries =
    personal?.totalEntries || puzzle?.entries?.length || 0;

  const cellGap = 3;
  const cellSize = puzzle
    ? Math.max(
        26,
        Math.min(
          34,
          680 / Math.max(puzzle.cols, 1)
        )
      )
    : 34;

  if (loading) {
    return (
      <div className="crossword-page min-h-screen flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-3 text-neutral-400" />
          <p className="text-neutral-400">Loading your crossword...</p>
        </div>
      </div>
    );
  }

  if (!puzzle) {
    return (
      <div className="crossword-page min-h-screen">
        <div className="crossword-container">
          <Link to="/dashboard" className="crossword-back">
            <ArrowLeft size={17} />
            Back to dashboard
          </Link>

          <div className="crossword-empty">
            <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-5">
              {data?.session?.status === "expired" ? (
                <Clock3 size={26} />
              ) : (
                <Lock size={26} />
              )}
            </div>

            <h2>
              {data?.session?.status === "expired"
                ? "Your crossword has expired"
                : "No active crossword"}
            </h2>

            <p>
              {data?.message ||
                "Your crossword assignment will appear here when the competition starts."}
            </p>

            <button
              onClick={() => loadPuzzle(true)}
              className="crossword-refresh-action"
              disabled={refreshing}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {error && (
            <p className="text-red-400 text-center mt-4">{error}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="crossword-page min-h-screen">
      <div className="crossword-container">
        <div className="crossword-topbar">
          <Link to="/dashboard" className="crossword-back">
            <ArrowLeft size={17} />
            Back to dashboard
          </Link>

          <span>FIGHTHUB CHRISTMAS EVENT</span>
        </div>

        <div className="crossword-heading">
          <p className="crossword-eyebrow">
            ACTIVITY 01 · TEAM CHALLENGE
          </p>

          <h1>{puzzle.title}</h1>

          <p className="crossword-description">
            {puzzle.description ||
              "Work together with your teammates to solve these Christmas-themed clues. Every correct answer earns your team points!"}
          </p>
        </div>

        <div className="crossword-stats">
          <div className="crossword-stat">
            <span className="crossword-stat-label">
              <Clock3 size={14} />
              Time remaining
            </span>
            <strong className="crossword-stat-value">
              {formatTime(remaining)}
            </strong>
          </div>

          <div className="crossword-stat">
            <span className="crossword-stat-label">Clues solved</span>
            <strong className="crossword-stat-value">
              {solvedCount}/{totalEntries}
            </strong>
          </div>

          <div className="crossword-stat">
            <span className="crossword-stat-label">
              <Trophy size={14} />
              Team score
            </span>
            <strong className="crossword-stat-value">
              {team?.score || 0}
            </strong>
          </div>
        </div>

        {isLocked && (
          <div className="crossword-notice expired">
            <Lock size={18} />
            <span>
              {data?.session?.status === "completed"
                ? "Your crossword is completed. You can still review your results."
                : "Your crossword session is no longer active."}
            </span>
          </div>
        )}

        {error && (
          <div className="crossword-notice error">
            <AlertTriangle size={18} />
            {error}
          </div>
        )}

        <div className="crossword-layout">
          <div className="crossword-main-column">
            <section className="crossword-board-panel">
              <div className="crossword-board-header">
                <h2>Crossword puzzle</h2>

                <button
                  onClick={() => loadPuzzle(true)}
                  disabled={refreshing}
                  className="crossword-refresh"
                  title="Refresh crossword"
                >
                  <RefreshCw
                    size={15}
                    className={refreshing ? "animate-spin" : ""}
                  />
                </button>
              </div>

              <div className="crossword-grid-scroll">
                <div
                  className="crossword-grid-keyboard"
                  onKeyDown={handleGridKeyDown}
                  ref={gridRef}
                  tabIndex={0}
                  aria-label="Crossword grid. Select a square and type letters."
                >
                  <div
                    className="crossword-grid"
                    style={{
                      gridTemplateColumns: `repeat(${puzzle.cols}, ${cellSize}px)`,
                      gridAutoRows: `${cellSize}px`,
                      "--cell-size": `${cellSize}px`,
                      "--cell-gap": `${cellGap}px`
                    }}
                  >
                    {Array.from(
                      { length: puzzle.rows * puzzle.cols },
                      (_, index) => {
                        const row = Math.floor(index / puzzle.cols);
                        const col = index % puzzle.cols;
                        const cell = grid.get(`${row}-${col}`);

                        if (!cell) {
                          return (
                            <div
                              key={`${row}-${col}`}
                              className="crossword-cell blocked"
                            />
                          );
                        }

                        const active = isCellActive(cell);
                        const cellKey = `${row}-${col}`;
                        const cursorCell = getCursorCell();
                        const letter = getCellLetter(cell);

                        return (
                          <button
                            key={cellKey}
                            type="button"
                            disabled={isLocked}
                            onClick={() => selectCell(cell)}
                            tabIndex={-1}
                            className={[
                              "crossword-cell",
                              active ? "active-word" : "",
                              cellKey === cursorCell ? "cursor-cell" : "",
                              active ? "selected-cell" : "",
                              letter ? "has-letter" : ""
                            ].join(" ")}
                          >
                            {cell.number && (
                              <span className="crossword-cell-number">
                                {cell.number}
                              </span>
                            )}

                            <span className="crossword-cell-letter">
                              {letter}
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>

              <div className="crossword-board-footer">
                <span>
                  Select a square, then type. Use arrow keys to move.
                </span>

                <div className="crossword-legend">
                  <span className="crossword-legend-item">
                    <span className="crossword-legend-box selected" />
                    Selected
                  </span>

                  <span className="crossword-legend-item">
                    <span className="crossword-legend-box blocked" />
                    Blocked
                  </span>
                </div>
              </div>

              <div className="crossword-answer-panel">
                <div className="crossword-answer-top">
                  <div>
                    <span className="crossword-answer-direction">
                      {selectedEntry
                        ? `${selectedEntry.direction} · clue ${selectedEntry.number}`
                        : "Select a clue"}
                    </span>

                    <h2 className="crossword-answer-clue">
                      {selectedEntry?.clue ||
                        "Choose a clue to begin solving."}
                    </h2>
                  </div>

                  {selectedEntry && (
                    <span className="crossword-answer-points">
                      {selectedEntry.length} letters · {selectedEntry.points} pts
                    </span>
                  )}
                </div>

                {selectedEntry?.isSolved ? (
                  <div className="crossword-feedback success">
                    <CheckCircle2 size={17} />
                    Solved: {selectedEntry.solution || "Correct"}
                  </div>
                ) : (
                  <>
                    <form
                      onSubmit={handleSubmit}
                      className="crossword-answer-form"
                    >
                      <input
                        className="crossword-answer-input"
                        value={answer}
                        onChange={(event) =>
                          updateAnswer(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "ArrowLeft") {
                            event.preventDefault();
                            setCursorIndex((current) =>
                              Math.max(0, current - 1)
                            );
                          }

                          if (event.key === "ArrowRight") {
                            event.preventDefault();
                            setCursorIndex((current) =>
                              Math.min(
                                selectedEntry.length - 1,
                                current + 1
                              )
                            );
                          }
                        }}
                        placeholder="Type the answer here or use the grid"
                        autoComplete="off"
                        disabled={
                          isLocked ||
                          !selectedEntry ||
                          submitting
                        }
                      />

                      <button
                        type="submit"
                        className="crossword-submit"
                        disabled={
                          isLocked ||
                          !selectedEntry ||
                          !answer.trim() ||
                          submitting
                        }
                      >
                        <Send size={16} />
                        {submitting ? "Checking..." : "Submit answer"}
                      </button>
                    </form>

                    <p className="crossword-answer-help">
                      Type in the box or select the grid and use your keyboard.
                    </p>

                    {message && (
                      <div
                        className={`crossword-feedback ${
                          messageType === "success"
                            ? "success"
                            : "error"
                        }`}
                      >
                        {messageType === "success" ? (
                          <CheckCircle2 size={17} />
                        ) : (
                          <AlertTriangle size={17} />
                        )}
                        {message}
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
          </div>

          <div className="crossword-side-column">
            <section className="crossword-clues-panel">
              <div className="crossword-clue-section">
                <h3 className="crossword-clue-heading">Across</h3>

                <div className="crossword-clue-list">
                  {entriesAcross.map((entry) => (
                    <button
                      type="button"
                      key={getId(entry)}
                      onClick={() => selectEntry(entry)}
                      disabled={isLocked}
                      className={[
                        "crossword-clue",
                        selectedEntryId === getId(entry) ? "active" : "",
                        entry.isSolved ? "solved" : ""
                      ].join(" ")}
                    >
                      <span className="crossword-clue-number">
                        {entry.number}
                      </span>

                      <span className="crossword-clue-text">
                        {entry.clue}
                      </span>

                      {entry.isSolved && (
                        <CheckCircle2
                          size={15}
                          className="crossword-clue-check"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="crossword-clue-section">
                <h3 className="crossword-clue-heading">Down</h3>

                <div className="crossword-clue-list">
                  {entriesDown.map((entry) => (
                    <button
                      type="button"
                      key={getId(entry)}
                      onClick={() => selectEntry(entry)}
                      disabled={isLocked}
                      className={[
                        "crossword-clue",
                        selectedEntryId === getId(entry) ? "active" : "",
                        entry.isSolved ? "solved" : ""
                      ].join(" ")}
                    >
                      <span className="crossword-clue-number">
                        {entry.number}
                      </span>

                      <span className="crossword-clue-text">
                        {entry.clue}
                      </span>

                      {entry.isSolved && (
                        <CheckCircle2
                          size={15}
                          className="crossword-clue-check"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="crossword-leaderboard">
              <div className="crossword-leaderboard-heading">
                <h2>
                  <Trophy size={18} />
                  Team leaderboard
                </h2>

                <button
                  onClick={() => loadLeaderboard(competitionId)}
                  className="crossword-refresh"
                  title="Update leaderboard"
                >
                  <RefreshCw size={14} />
                </button>
              </div>

              {leaderboard.length === 0 ? (
                <p className="text-neutral-500 text-sm">
                  No leaderboard results are available yet.
                </p>
              ) : (
                leaderboard.map((item) => (
                  <div
                    key={item.teamId || item._id}
                    className="crossword-leaderboard-row"
                  >
                    <span className="crossword-leaderboard-rank">
                      {item.rank}.
                    </span>

                    <div className="crossword-leaderboard-name">
                      <strong>{item.name || item.teamName}</strong>
                    </div>

                    <strong className="crossword-leaderboard-score">
                      {item.score || 0}
                    </strong>
                  </div>
                ))
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Crossword;
