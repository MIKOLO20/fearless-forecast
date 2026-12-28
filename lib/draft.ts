export type Team = "Blue" | "Red";
export type Step = { team: Team; type: "ban" | "pick" };

const make = (type: Step["type"], order: string): Step[] =>
  order.split("").map((c) => ({ team: c === "B" ? "Blue" : "Red", type }));

export const STEPS: Step[] = [
  ...make("ban", "BRBRBR"),
  ...make("pick", "BRRBBR"),
  ...make("ban", "RBRB"),
  ...make("pick", "RBBR"),
];

export const CHAMPIONS = [
  "Aatrox", "Ahri", "Akali", "Alistar", "Ashe", "Azir", "Braum", "Caitlyn",
  "Camille", "Corki", "Darius", "Ezreal", "Gnar", "Gragas", "Jax", "Jayce",
  "Jhin", "Jinx", "Kai'Sa", "Kalista", "Karma", "Leblanc", "Lee Sin", "Leona",
  "Lucian", "Lulu", "Maokai", "Nautilus", "Orianna", "Ornn", "Rakan", "Rell",
  "Renekton", "Rumble", "Sejuani", "Sylas", "Syndra", "Taliyah", "Thresh",
  "Varus", "Vi", "Viego", "Viktor", "Wukong", "Xayah", "Xin Zhao", "Yone", "Zeri",
];