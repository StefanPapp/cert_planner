import type { Role } from "../types";

export const ROLES: Role[] = [
  { slug: "fundamentals", name: "Data & AI Fundamentals", color: "#94a3b8", sortOrder: 1 },
  { slug: "data-analytics", name: "Data Analytics", color: "#22d3ee", sortOrder: 2 },
  { slug: "data-engineering", name: "Data Engineering", color: "#3b82f6", sortOrder: 3 },
  { slug: "data-architecture", name: "Data Architecture", color: "#8b5cf6", sortOrder: 4 },
  { slug: "database-administration", name: "Database Administration", color: "#10b981", sortOrder: 5 },
  { slug: "data-science", name: "Data Science", color: "#eab308", sortOrder: 6 },
  { slug: "ml-engineering", name: "ML Engineering", color: "#f97316", sortOrder: 7 },
  { slug: "ai-engineering", name: "AI / GenAI Engineering", color: "#ec4899", sortOrder: 8 },
];
