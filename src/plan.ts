import type { Plan } from "./parse.ts";

export type Allocation = {
  name: string;
  tokens: number;
  weight: number;
  min: number;
  max: number;
};

export type Budget = {
  window: number;
  reserve: number;
  available: number;
  allocated: number;
  unallocated: number;
  sections: Allocation[];
};

export function allocate(plan: Plan, windowOverride?: number): Budget {
  const window = windowOverride ?? plan.window;
  if (!Number.isInteger(window) || window <= 0) {
    throw new Error("window must be a positive integer");
  }
  if (!Number.isInteger(plan.reserve) || plan.reserve < 0 || plan.reserve > window) {
    throw new Error("reserve must fit inside the window");
  }

  const available = window - plan.reserve;
  const sections: Allocation[] = plan.sections.map((section) => ({
    name: section.name,
    tokens: section.min,
    weight: section.weight,
    min: section.min,
    max: section.max,
  }));

  const minimum = sections.reduce((sum, section) => sum + section.tokens, 0);
  if (minimum > available) {
    throw new Error(`minimums need ${minimum} tokens but only ${available} are available`);
  }

  let remaining = available - minimum;
  while (remaining > 0) {
    const active = sections.filter((section) => section.tokens < section.max && section.weight > 0);
    if (active.length === 0) break;

    const totalWeight = active.reduce((sum, section) => sum + section.weight, 0);
    let distributed = 0;

    for (const section of active) {
      const share = Math.floor((remaining * section.weight) / totalWeight);
      const room = section.max - section.tokens;
      const add = Math.min(share, room);
      if (add > 0) {
        section.tokens += add;
        distributed += add;
      }
    }

    if (distributed === 0) {
      const first = active.find((section) => section.tokens < section.max);
      if (!first) break;
      first.tokens += 1;
      distributed = 1;
    }
    remaining -= distributed;
  }

  const allocated = sections.reduce((sum, section) => sum + section.tokens, 0);
  return {
    window,
    reserve: plan.reserve,
    available,
    allocated,
    unallocated: available - allocated,
    sections,
  };
}

export function formatBudget(budget: Budget): string {
  const rows = budget.sections.map((section) => {
    const share = budget.available === 0 ? 0 : (section.tokens / budget.available) * 100;
    return `${section.name.padEnd(20)} ${String(section.tokens).padStart(7)} ${share.toFixed(1).padStart(6)}%`;
  });
  rows.push("");
  rows.push(`${"reserved".padEnd(20)} ${String(budget.reserve).padStart(7)}`);
  rows.push(`${"unallocated".padEnd(20)} ${String(budget.unallocated).padStart(7)}`);
  rows.push(`${"window".padEnd(20)} ${String(budget.window).padStart(7)}`);
  return rows.join("\n");
}
