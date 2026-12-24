
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Puzzle,
  Users,
  Trophy,
  Clock3,
  ShieldCheck,
  Sparkles
} from "lucide-react";

function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#090909] text-white">
      <nav className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="text-xl font-bold tracking-tight">
            FIGHT<span className="text-neutral-500">HUB</span>
          </Link>

          <Link
            to="/enter"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-neutral-200"
          >
            Enter competition
            <ArrowRight size={15} />
          </Link>
        </div>
      </nav>

      <section className="relative px-5 pb-24 pt-24 sm:px-8 sm:pb-32 sm:pt-32">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-neutral-400">
              <Sparkles size={14} />
              The FightHub Christmas Competition
            </div>

            <h1 className="text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Think fast.
              <br />
              Solve together.
              <br />
              <span className="text-neutral-500">
                Win as a team.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-neutral-400 sm:text-lg">
              Take on the Christmas crossword challenge, solve your
              individually assigned puzzles, earn points and help your
              team climb the leaderboard.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                to="/enter"
                className="inline-flex items-center gap-3 rounded-xl bg-white px-6 py-4 text-sm font-semibold text-black transition hover:bg-neutral-200"
              >
                Enter the competition
                <ArrowRight size={17} />
              </Link>

              <a
                href="#how-it-works"
                className="rounded-xl border border-white/15 px-6 py-4 text-sm font-medium text-neutral-300 transition hover:bg-white/5"
              >
                How it works
              </a>
            </div>
          </div>

          <div className="mt-20 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
              <Puzzle size={23} className="text-neutral-400" />
              <h3 className="mt-5 font-semibold">Unique puzzles</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-500">
                Each player receives their own assigned crossword challenge.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
              <Users size={23} className="text-neutral-400" />
              <h3 className="mt-5 font-semibold">Team competition</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-500">
                Individual contributions combine to build your team's score.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
              <Trophy size={23} className="text-neutral-400" />
              <h3 className="mt-5 font-semibold">Live standings</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-500">
                Follow team rankings and see how everyone contributes.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-t border-white/10 bg-[#0d0d0d] px-5 py-20 sm:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
              Getting started
            </p>
            <h2 className="mt-3 text-3xl font-semibold">
              How the competition works
            </h2>
            <p className="mt-3 text-sm leading-7 text-neutral-400">
              Join the competition and work through your assigned puzzle
              while contributing to your team's overall performance.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
              <span className="text-sm text-neutral-500">01</span>
              <ShieldCheck size={22} className="mt-5 text-neutral-400" />
              <h3 className="mt-4 font-semibold">Join</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-500">
                Enter your Discord username to access your competition account.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
              <span className="text-sm text-neutral-500">02</span>
              <Clock3 size={22} className="mt-5 text-neutral-400" />
              <h3 className="mt-4 font-semibold">Solve</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-500">
                Complete your crossword before your individual timer runs out.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
              <span className="text-sm text-neutral-500">03</span>
              <Trophy size={22} className="mt-5 text-neutral-400" />
              <h3 className="mt-4 font-semibold">Compete</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-500">
                Earn points and help your team reach the top of the leaderboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-5xl rounded-2xl border border-white/10 bg-[#111] px-6 py-14 text-center sm:px-12">
          <Trophy size={30} className="mx-auto text-neutral-400" />
          <h2 className="mt-5 text-3xl font-semibold">
            Ready to take the challenge?
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-neutral-400">
            Join your team, solve your puzzle and make every point count.
          </p>
          <Link
            to="/enter"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-black hover:bg-neutral-200"
          >
            Enter now
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-7 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs text-neutral-500">
          <span>FIGHTHUB CHRISTMAS COMPETITION</span>
          <span>Think fast. Solve together.</span>
        </div>
      </footer>
    </main>
  );
}

export default Home;
