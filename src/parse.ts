export type Section = {
  name: string;
  weight: number;
  min: number;
  max: number;
};

export type Plan = {
  window: number;
  reserve: number;
  sections: Section[];
};

const DEFAULT_WINDOW = 8192;
const DEFAULT_MAX = 1_000_000;

function integer(raw: string, key: string, line: number): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${key} on line ${line} must be a non-negative integer`);
  }
  return value;
}

function positive(raw: string, key: string, line: number): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${key} on line ${line} must be positive`);
  }
  return value;
}

export function parsePlan(text: string): Plan {
  const globals = new Map<string, number>();
  const sections: Section[] = [];
  let current: Section | null = null;

  text.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1;
    const value = raw.trim();
    if (!value || value.startsWith("#") || value.startsWith(";")) return;

    if (value.startsWith("[") && value.endsWith("]")) {
      const name = value.slice(1, -1).trim();
      if (!name) throw new Error(`empty section name on line ${line}`);
      if (sections.some((section) => section.name === name)) {
        throw new Error(`duplicate section ${name}`);
      }
      current = { name, weight: 1, min: 0, max: DEFAULT_MAX };
      sections.push(current);
      return;
    }

    const split = value.indexOf("=");
    if (split < 1) throw new Error(`expected key=value on line ${line}`);
    const key = value.slice(0, split).trim().toLowerCase();
    const rawValue = value.slice(split + 1).trim();

    if (!current) {
      if (key === "window") globals.set("window", integer(rawValue, key, line));
      else if (key === "reserve") globals.set("reserve", integer(rawValue, key, line));
      else throw new Error(`unknown global key ${key} on line ${line}`);
      return;
    }

    if (key === "weight") current.weight = positive(rawValue, key, line);
    else if (key === "min") current.min = integer(rawValue, key, line);
    else if (key === "max") current.max = integer(rawValue, key, line);
    else throw new Error(`unknown section key ${key} on line ${line}`);
  });

  if (sections.length === 0) throw new Error("plan has no sections");
  for (const section of sections) {
    if (section.min > section.max) {
      throw new Error(`section ${section.name} has min above max`);
    }
  }

  return {
    window: globals.get("window") ?? DEFAULT_WINDOW,
    reserve: globals.get("reserve") ?? 0,
    sections,
  };
}
