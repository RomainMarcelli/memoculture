import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const categories = [
  { name: "Histoire", icon: "ScrollText", color: "#f97316" },
  { name: "Géographie", icon: "Globe", color: "#38bdf8" },
  { name: "Sport", icon: "Trophy", color: "#f59e0b" },
  { name: "Sciences", icon: "FlaskConical", color: "#22c55e" },
  { name: "Politique", icon: "Landmark", color: "#ef4444" },
  { name: "Économie", icon: "ChartNoAxesCombined", color: "#14b8a6" },
  { name: "Philosophie", icon: "Brain", color: "#a78bfa" },
  { name: "Littérature", icon: "BookOpenText", color: "#f43f5e" },
  { name: "Arts", icon: "Palette", color: "#ec4899" },
  { name: "Cinéma", icon: "Film", color: "#6366f1" },
  { name: "Musique", icon: "Music", color: "#10b981" },
  { name: "Technologies", icon: "Cpu", color: "#3b82f6" },
  { name: "Mythologie", icon: "Sparkles", color: "#f59e0b" },
  { name: "Religion", icon: "Church", color: "#84cc16" },
  { name: "Culture Pop", icon: "Gamepad2", color: "#d946ef" },
  { name: "Astronomie", icon: "Orbit", color: "#06b6d4" },
  { name: "Médecine", icon: "HeartPulse", color: "#fb7185" },
  { name: "Droit", icon: "Scale", color: "#94a3b8" },
  { name: "Langues", icon: "Languages", color: "#34d399" },
  { name: "Architecture", icon: "Building2", color: "#eab308" }
] as const;

const badges = [
  { code: "FIRST_REVIEW", name: "Premier pas", description: "Première révision validée." },
  { code: "STREAK_7", name: "Semaine parfaite", description: "7 jours de streak." },
  { code: "STREAK_30", name: "Marathon", description: "30 jours de streak." },
  { code: "KNOWLEDGE_100", name: "Archiviste", description: "100 connaissances ajoutées." }
] as const;

async function main() {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: category,
      create: category
    });
  }

  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { code: badge.code },
      update: badge,
      create: badge
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
