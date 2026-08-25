import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { allocate, formatBudget } from "./plan.ts";
import { parsePlan } from "./parse.ts";

function usage(): string {
  return "usage: budget <plan.ini> [--window N] [--json]";
}

export function run(argv: string[]): number {
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    console.log(usage());
    return argv.length === 0 ? 2 : 0;
  }

  const path = argv[0];
  let windowOverride: number | undefined;
  let json = false;

  for (let i = 1; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") {
      json = true;
    } else if (arg === "--window") {
      const value = argv[i + 1];
      if (!value || !/^\d+$/.test(value)) {
        console.error("--window requires a positive integer");
        return 2;
      }
      windowOverride = Number(value);
      i += 1;
    } else {
      console.error(`unknown option: ${arg}`);
      return 2;
    }
  }

  try {
    const plan = parsePlan(readFileSync(path, "utf8"));
    const budget = allocate(plan, windowOverride);
    if (json) {
      console.log(JSON.stringify(budget, null, 2));
    } else {
      console.log(formatBudget(budget));
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    return 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = run(process.argv.slice(2));
}
