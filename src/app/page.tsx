import Link from "next/link";

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-white">
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/walpaper.png')",
        }}
      />

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/55" />

      {/* Soft gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-black/20" />

      {/* Content */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Navbar */}
        <header className="flex items-center justify-between px-6 py-6 sm:px-10 lg:px-16">
          <div className="text-xl font-bold tracking-wide">
            ✈️ AI Travel Planner
          </div>

          <nav className="hidden items-center gap-8 text-sm text-white/80 md:flex">
            <a href="#features" className="transition hover:text-white">
              Features
            </a>

            <a href="#how-it-works" className="transition hover:text-white">
              How It Works
            </a>

            <Link
              href="/plan"
              className="rounded-full border border-white/20 bg-white/10 px-5 py-2 font-semibold backdrop-blur-md transition hover:bg-white/20"
            >
              Start Planning
            </Link>
          </nav>
        </header>

        {/* Hero */}
        <section className="flex flex-1 items-center px-6 sm:px-10 lg:px-16">
          <div className="max-w-4xl py-16">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.35em] text-blue-300">
              Travel smarter with AI
            </p>

            <h1 className="max-w-4xl text-5xl font-bold leading-tight sm:text-6xl lg:text-7xl">
              Your next adventure,
              <span className="block text-blue-300">
                planned in seconds.
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/75 sm:text-xl">
              Build personalized itineraries based on your budget,
              interests, travel style, and destination.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/plan"
                className="rounded-full bg-blue-600 px-8 py-4 text-center text-lg font-bold shadow-xl shadow-blue-950/40 transition hover:scale-[1.02] hover:bg-blue-500"
              >
                ✨ Plan My Trip
              </Link>

              <a
                href="#features"
                className="rounded-full border border-white/20 bg-white/10 px-8 py-4 text-center text-lg font-semibold backdrop-blur-md transition hover:bg-white/20"
              >
                Explore Features ↓
              </a>
            </div>

            {/* Small trust/features row */}
            <div className="mt-12 flex flex-wrap gap-3 text-sm text-white/70">
              <span className="rounded-full border border-white/10 bg-black/30 px-4 py-2 backdrop-blur-md">
                🧠 AI Itineraries
              </span>

              <span className="rounded-full border border-white/10 bg-black/30 px-4 py-2 backdrop-blur-md">
                🗺️ Google Maps
              </span>

              <span className="rounded-full border border-white/10 bg-black/30 px-4 py-2 backdrop-blur-md">
                🌤️ Live Weather
              </span>

              <span className="rounded-full border border-white/10 bg-black/30 px-4 py-2 backdrop-blur-md">
                💰 Budget Planning
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Features */}
      <section
        id="features"
        className="relative z-10 bg-black px-6 py-24 sm:px-10 lg:px-16"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
              Built for smarter travel
            </p>

            <h2 className="mt-4 text-4xl font-bold sm:text-5xl">
              Everything you need to plan a better trip
            </h2>

            <p className="mt-4 text-lg leading-8 text-zinc-400">
              Instead of spending hours researching, let the planner
              organize your trip around what matters to you.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon="🧠"
              title="AI Itineraries"
              text="Get a detailed day-by-day plan built around your travel preferences."
            />

            <FeatureCard
              icon="🗺️"
              title="Interactive Maps"
              text="See real locations and open activities directly in Google Maps."
            />

            <FeatureCard
              icon="🌤️"
              title="Live Weather"
              text="Check current weather information while preparing for your trip."
            />

            <FeatureCard
              icon="💰"
              title="Budget Planning"
              text="Build your itinerary around the budget you choose."
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="relative z-10 border-t border-white/10 bg-zinc-950 px-6 py-24 sm:px-10 lg:px-16"
      >
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
              Simple planning
            </p>

            <h2 className="mt-4 text-4xl font-bold sm:text-5xl">
              How it works
            </h2>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            <StepCard
              number="01"
              title="Tell us about your trip"
              text="Choose your destination, budget, dates, interests, and travel style."
            />

            <StepCard
              number="02"
              title="AI builds your itinerary"
              text="Your personalized daily plan is generated with activities, meals, and transportation."
            />

            <StepCard
              number="03"
              title="Explore your trip"
              text="View maps, weather, costs, restaurants, and practical travel advice."
            />
          </div>

          <div className="mt-16 text-center">
            <Link
              href="/plan"
              className="inline-block rounded-full bg-blue-600 px-9 py-4 text-lg font-bold transition hover:bg-blue-500"
            >
              Start Planning Your Trip →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

type FeatureCardProps = {
  icon: string;
  title: string;
  text: string;
};

function FeatureCard({
  icon,
  title,
  text,
}: FeatureCardProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-7 transition hover:-translate-y-1 hover:border-blue-500/40">
      <div className="text-4xl">{icon}</div>

      <h3 className="mt-5 text-xl font-bold">
        {title}
      </h3>

      <p className="mt-3 leading-7 text-zinc-400">
        {text}
      </p>
    </div>
  );
}

type StepCardProps = {
  number: string;
  title: string;
  text: string;
};

function StepCard({
  number,
  title,
  text,
}: StepCardProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-black p-8">
      <p className="text-sm font-bold tracking-[0.25em] text-blue-400">
        {number}
      </p>

      <h3 className="mt-5 text-2xl font-bold">
        {title}
      </h3>

      <p className="mt-4 leading-7 text-zinc-400">
        {text}
      </p>
    </div>
  );
}