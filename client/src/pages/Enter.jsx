
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  UserRound,
  AlertCircle,
  LoaderCircle,
  Puzzle
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Enter() {
  const { user, loading, enter } = useAuth();

  const [discordUsername, setDiscordUsername] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    const username = discordUsername.trim().replace(/^@/, "");

    if (!username) {
      setError("Please enter your Discord username.");
      return;
    }

    if (username.length < 2) {
      setError("Your Discord username must contain at least 2 characters.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await enter(username);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        requestError.message ||
        "Unable to enter the competition. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090909] text-neutral-400">
        <LoaderCircle size={20} className="mr-3 animate-spin" />
        Checking your session...
      </main>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <main className="flex min-h-screen flex-col bg-[#090909] text-white">
      <nav className="border-b border-white/10 px-5 py-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link to="/" className="text-xl font-bold tracking-tight">
            FIGHT<span className="text-neutral-500">HUB</span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
          >
            <ArrowLeft size={15} />
            Home
          </Link>
        </div>
      </nav>

      <section className="flex flex-1 items-center justify-center px-5 py-14">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-[#151515]">
              <Puzzle size={25} className="text-neutral-300" />
            </div>

            <p className="mt-6 text-xs uppercase tracking-[0.22em] text-neutral-500">
              FightHub Christmas Competition
            </p>

            <h1 className="mt-3 text-3xl font-semibold">
              Enter the competition
            </h1>

            <p className="mt-3 text-sm leading-6 text-neutral-400">
              Enter your registered Discord username to access your
              competition account.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111] p-6 sm:p-8">
            <form onSubmit={handleSubmit}>
              <label
                htmlFor="discordUsername"
                className="mb-2 block text-sm font-medium text-neutral-300"
              >
                Discord username
              </label>

              <div className="relative">
                <UserRound
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500"
                />

                <input
                  id="discordUsername"
                  type="text"
                  value={discordUsername}
                  onChange={(event) => {
                    setDiscordUsername(event.target.value);
                    setError("");
                  }}
                  placeholder="Enter your Discord username"
                  autoComplete="username"
                  maxLength={50}
                  disabled={submitting}
                  className="w-full rounded-xl border border-white/10 bg-[#191919] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-neutral-600 focus:border-white/40 disabled:opacity-50"
                />
              </div>

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !discordUsername.trim()}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-semibold text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Entering...
                  </>
                ) : (
                  <>
                    Enter competition
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 flex items-start gap-3 border-t border-white/10 pt-5">
              <ShieldCheck
                size={18}
                className="mt-0.5 shrink-0 text-neutral-500"
              />
              <p className="text-xs leading-5 text-neutral-500">
                Only registered competition participants can access their
                accounts. Use the Discord username registered by the
                competition administrator.
              </p>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-neutral-600">
            Having trouble entering? Contact your competition administrator.
          </p>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-5 text-center text-xs text-neutral-600">
        FIGHTHUB CHRISTMAS COMPETITION
      </footer>
    </main>
  );
}

export default Enter;
