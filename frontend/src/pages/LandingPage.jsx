import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Code2,
  GitPullRequest,
  Hash,
  Layers,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PIN_CATEGORIES = ['All Pins', 'Channels', 'Code Reviews', 'Tasks', 'Team Pulse'];

const SHOWCASE_PINS = [
  {
    id: 1,
    category: 'Channels',
    tag: '# checkout-redesign',
    headerBg: 'bg-[#E60023] text-white',
    title: 'One dedicated channel per project',
    body: 'Keep specs, task owners, pull requests, and review conversations together instead of buried across chat threads and spreadsheets.',
    meta: '6 teammates · 14 active tasks',
    author: 'Maya Lin',
    role: 'Engineering Lead',
  },
  {
    id: 2,
    category: 'Code Reviews',
    tag: 'PULL REQUEST #42',
    headerBg: 'bg-[#111827] text-white',
    title: 'Retry logic for payment webhooks',
    body: 'Submitted for review with test notes attached. Reviewer left 2 inline replies and approved the second revision cleanly.',
    meta: 'Approved · Ready to ship',
    author: 'Devon Brooks',
    role: 'Backend Engineer',
  },
  {
    id: 3,
    category: 'Team Pulse',
    tag: 'SPRINT SNAPSHOT',
    headerBg: 'bg-[#047857] text-white',
    title: 'See what is moving and what is blocked',
    body: 'Spot overdue tasks, pending approvals, and completed milestones at a glance without scheduling another status meeting.',
    meta: '84% sprint completion',
    author: 'Team Workspace',
    role: 'Live Progress',
  },
  {
    id: 4,
    category: 'Tasks',
    tag: 'HIGH PRIORITY',
    headerBg: 'bg-[#D97706] text-white',
    title: 'Upgrade OAuth callback error handling',
    body: 'Clear owner, due date, and designated reviewer assigned from day one so nothing slips through the cracks.',
    meta: 'Due Thursday · In Progress',
    author: 'Maya Lin',
    role: 'Engineering Lead',
  },
  {
    id: 5,
    category: 'Code Reviews',
    tag: 'CODE SNIPPET v2',
    headerBg: 'bg-[#1D4ED8] text-white',
    title: 'Idempotent cache key helper',
    body: 'Share focused snippets directly inside the task thread when you want quick peer feedback before opening a full PR.',
    meta: 'Revision 2 · Feedback resolved',
    author: 'Priya Nair',
    role: 'Staff Reviewer',
  },
  {
    id: 6,
    category: 'Team Pulse',
    tag: 'PEER REVIEW',
    headerBg: 'bg-[#6D28D9] text-white',
    title: 'Built-in peer sign-off & privacy',
    body: 'Private project workspaces stay visible only to invited teammates, and every review goes through an independent reviewer.',
    meta: 'Trusted team workflow',
    author: 'DevConnect',
    role: 'Workspace Policy',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('All Pins');

  const visiblePins =
    selectedCategory === 'All Pins'
      ? SHOWCASE_PINS
      : SHOWCASE_PINS.filter((pin) => pin.category === selectedCategory);

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-stone-900">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E60023] text-white">
              <Code2 className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-stone-900">DevConnect</span>
          </Link>

          <nav className="hidden items-center gap-2 text-sm font-semibold text-stone-600 md:flex">
            <a href="#pinboard" className="rounded-full px-3.5 py-1.5 transition hover:bg-stone-100 hover:text-stone-900">
              Explore
            </a>
            <a href="#workflow" className="rounded-full px-3.5 py-1.5 transition hover:bg-stone-100 hover:text-stone-900">
              How It Works
            </a>
            <a href="#benefits" className="rounded-full px-3.5 py-1.5 transition hover:bg-stone-100 hover:text-stone-900">
              Why DevConnect
            </a>
            <a href="#roles" className="rounded-full px-3.5 py-1.5 transition hover:bg-stone-100 hover:text-stone-900">
              For Teams
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E60023] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#AD081B]"
              >
                Open Workspace <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full bg-[#EFECE8] px-4 py-2 text-sm font-bold text-stone-900 transition hover:bg-stone-200"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#E60023] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#AD081B]"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Product Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-10 pt-14 text-center sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FFE4E6] px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-[#AD081B]">
            <Hash className="h-3.5 w-3.5" /> Project Channels · Task Boards · Code Reviews
          </span>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-stone-900 sm:text-6xl">
            Where dev teams organize work,{' '}
            <span className="text-[#E60023]">review code,</span> and ship faster.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-stone-600 sm:text-lg">
            Stop losing pull requests in chat and tracking tasks in scattered spreadsheets.
            DevConnect brings project channels, clear task ownership, and structured code reviews
            into one calm, visual workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 rounded-full bg-[#E60023] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[#AD081B]"
            >
              {isAuthenticated ? 'Go to Workspace' : 'Get Started Free'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-[#111827] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-stone-800"
            >
              Log in to Workspace
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Product Pinboard */}
      <section id="pinboard" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-center gap-2">
          {PIN_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
                selectedCategory === cat
                  ? 'bg-[#111827] text-white'
                  : 'bg-[#EFECE8] text-stone-700 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
          {visiblePins.map((pin) => (
            <article
              key={pin.id}
              className="break-inside-avoid overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className={`px-5 py-3.5 ${pin.headerBg}`}>
                <span className="text-[11px] font-extrabold uppercase tracking-wider opacity-90">
                  {pin.category}
                </span>
                <p className="mt-0.5 font-mono text-xs font-bold">{pin.tag}</p>
              </div>
              <div className="p-5">
                <h2 className="text-base font-extrabold text-stone-900">{pin.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{pin.body}</p>
                <p className="mt-3 inline-block rounded-full bg-[#FAF9F7] px-3 py-1 text-xs font-semibold text-stone-600">
                  {pin.meta}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                  <div>
                    <p className="text-xs font-bold text-stone-900">{pin.author}</p>
                    <p className="text-[11px] text-stone-500">{pin.role}</p>
                  </div>
                  <Link
                    to={isAuthenticated ? '/dashboard' : '/register'}
                    className="rounded-full bg-[#EFECE8] px-3 py-1 text-xs font-bold text-stone-800 transition hover:bg-[#E60023] hover:text-white"
                  >
                    Try it
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* How It Works (User Journey) */}
      <section id="workflow" className="border-t border-stone-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-black tracking-tight text-stone-900 sm:text-4xl">
              From task assignment to approved code in four steps
            </h2>
            <p className="mt-3 text-sm text-stone-600 sm:text-base">
              A focused workflow designed around how software teams actually ship.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                bg: 'bg-[#E60023] text-white',
                title: 'Open a #channel',
                desc: 'Create a project workspace and invite teammates with clear roles.',
              },
              {
                step: '02',
                bg: 'bg-[#1D4ED8] text-white',
                title: 'Assign tasks',
                desc: 'Set priorities, due dates, owners, and designated reviewers in seconds.',
              },
              {
                step: '03',
                bg: 'bg-[#D97706] text-white',
                title: 'Submit PR or snippet',
                desc: 'Attach a GitHub pull request or code snippet right on the task.',
              },
              {
                step: '04',
                bg: 'bg-[#047857] text-white',
                title: 'Review & ship',
                desc: 'Discuss changes in threads, submit updated versions, and approve cleanly.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-3xl border border-stone-200 bg-[#FAF9F7] p-6">
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-black ${item.bg}`}>
                  Step {item.step}
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-stone-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="border-t border-stone-200 bg-[#FAF9F7] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-black tracking-tight text-stone-900 sm:text-4xl">
              Built for clarity, speed, and team trust
            </h2>
            <p className="mt-3 text-sm text-stone-600 sm:text-base">
              Everything your group needs to collaborate smoothly without tool sprawl.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            <SolidFeatureCard
              icon={Hash}
              bg="bg-[#E60023] text-white"
              title="Organized #Channels"
              desc="Every project keeps its tasks, submissions, team directory, and activity stream in one dedicated hub."
            />
            <SolidFeatureCard
              icon={GitPullRequest}
              bg="bg-[#111827] text-white"
              title="Complete Review History"
              desc="Resubmitting after feedback creates a fresh revision while keeping earlier comments and decisions easy to trace."
            />
            <SolidFeatureCard
              icon={Zap}
              bg="bg-[#1D4ED8] text-white"
              title="Keyboard-First Navigation"
              desc="Use Ctrl+K anywhere inside the workspace to jump straight to channels, tasks, or your review queue."
            />
            <SolidFeatureCard
              icon={Layers}
              bg="bg-[#047857] text-white"
              title="Boards & Filterable Lists"
              desc="Switch between Kanban columns and sortable task tables filtered by priority, owner, status, or due date."
            />
            <SolidFeatureCard
              icon={Bell}
              bg="bg-[#D97706] text-white"
              title="Timely Alerts"
              desc="Instant in-app notifications when you are assigned a task, asked to review code, or receive feedback."
            />
            <SolidFeatureCard
              icon={ShieldCheck}
              bg="bg-[#6D28D9] text-white"
              title="Peer Sign-Off by Default"
              desc="Projects stay private to their members and require an independent reviewer sign-off before completion."
            />
          </div>
        </div>
      </section>

      {/* Roles & CTA */}
      <section id="roles" className="border-t border-stone-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-black text-stone-900">Tailored for every role on the team</h2>
            <p className="mt-2 text-sm text-stone-600">
              Give each teammate the exact workspace they need without clutter.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { role: 'Team Leader', bg: 'bg-[#E60023]', desc: 'Launch project channels, invite members, assign tasks & reviewers, and track sprint progress.' },
              { role: 'Developer', bg: 'bg-[#1D4ED8]', desc: 'Focus on assigned work, update task status, submit PRs or snippets, and iterate on feedback.' },
              { role: 'Reviewer', bg: 'bg-[#047857]', desc: 'Work from a dedicated review queue, discuss changes in threads, and approve clean code.' },
              { role: 'Admin', bg: 'bg-[#111827]', desc: 'Manage workspace members, configure roles, and oversee activity across projects.' },
            ].map((card) => (
              <div key={card.role} className="overflow-hidden rounded-3xl border border-stone-200 bg-[#FAF9F7]">
                <div className={`px-5 py-3 text-sm font-extrabold text-white ${card.bg}`}>{card.role}</div>
                <p className="p-5 text-sm leading-relaxed text-stone-700">{card.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 rounded-3xl bg-[#111827] p-8 text-center text-white sm:p-10">
            <h3 className="text-2xl font-black sm:text-3xl">Bring your next project into DevConnect</h3>
            <p className="mt-2 text-sm text-stone-300">
              Create your free workspace account in seconds and invite your team.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full bg-[#E60023] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#AD081B]"
              >
                <CheckCircle2 className="h-4 w-4" /> Create Free Account
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-stone-900 transition hover:bg-stone-100"
              >
                <Users className="h-4 w-4" /> Log in
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-200 bg-[#FAF9F7] py-8 text-center text-xs font-medium text-stone-500">
        DevConnect · Developer Collaboration &amp; Code Review Platform
      </footer>
    </div>
  );
}

function SolidFeatureCard({ icon: Icon, bg, title, desc }) {
  return (
    <div className="rounded-3xl border border-stone-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-sm">
      <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl ${bg}`}>
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-base font-extrabold text-stone-900">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-stone-600">{desc}</p>
    </div>
  );
}
