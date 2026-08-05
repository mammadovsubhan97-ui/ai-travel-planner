import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-black text-white">
      <h1 className="text-5xl font-bold">
        ✈️ AI Travel Planner
      </h1>

      <p className="mt-4 text-xl text-gray-400">
        Plan your perfect trip with AI.
      </p>

      <Link
        href="/plan"
        className="mt-8 rounded-xl bg-blue-600 px-6 py-3 text-lg font-semibold hover:bg-blue-700"
      >
        Start Planning
      </Link>
    </main>
  );
}