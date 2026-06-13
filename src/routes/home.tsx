// src/routes/home.tsx

import { Link } from "react-router";
import { ROUTES } from "@/config/app.config";

export function meta() {
  return [
    { title: "React Starter Kit" },
    { name: "description", content: "Production-ready React Router starter kit" },
  ];
}

export default function HomePage() {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-semibold">React Starter Kit</h1>
      <p className="mt-2 text-muted-foreground">
        Feature-based architecture · transport-agnostic API · React Query · RHF +
        zod · zustand · TanStack Table · vitest + MSW.
      </p>
      <p className="mt-4">
        <Link to={ROUTES.users} className="underline">
          Go to the protected Users area →
        </Link>
      </p>
    </div>
  );
}
