import { createElement, type FC } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as LucideIcons from "lucide-react";
import type { LucideProps } from "lucide-react";
import categoriesDataRaw from "./lucide-categories-data.json";

const categoriesData = categoriesDataRaw as Record<string, string[]>;

// Convert PascalCase to kebab-case (e.g. "ShoppingBag" -> "shopping-bag", "ArrowDownAZ" -> "arrow-down-az")
export function pascalToKebab(str: string): string {
  if (!str) return "";
  return str
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

// Convert kebab-case or snake_case to PascalCase (e.g. "shopping-bag" -> "ShoppingBag")
export function toPascalCase(str: string): string {
  if (!str) return "Sparkles";
  return str
    .replace(/[-_]([a-z0-9])/gi, (_, char) => char.toUpperCase())
    .replace(/^[a-z]/, (char) => char.toUpperCase());
}

const EXCLUDED_EXPORTS = new Set([
  "createLucideIcon",
  "Icon",
  "LucideIcon",
  "default",
  "icons",
  "createElement",
]);

export type LucideIconItem = {
  name: string; // "sparkles"
  pascalName: string; // "Sparkles"
  categories: string[]; // ["design", "shapes"]
};

export type LucideCategoryInfo = {
  id: string;
  label: string;
  count: number;
};

// Build list of unique canonical Lucide icons
function buildCanonicalLucideIcons(): LucideIconItem[] {
  const seen = new Set<string>();
  const items: LucideIconItem[] = [];

  for (const key of Object.keys(LucideIcons)) {
    if (EXCLUDED_EXPORTS.has(key)) continue;
    if (key.endsWith("Icon")) continue;
    if (key.startsWith("Lucide") && key !== "Lucide") continue;
    if (!/^[A-Z]/.test(key)) continue;

    const val = (LucideIcons as Record<string, unknown>)[key];
    if (
      typeof val !== "function" &&
      (typeof val !== "object" || val === null)
    ) {
      continue;
    }

    const kebab = pascalToKebab(key);
    if (seen.has(kebab)) continue;
    seen.add(kebab);

    const cats = categoriesData[kebab] || [];
    items.push({
      name: kebab,
      pascalName: key,
      categories: cats,
    });
  }

  return items.sort((a, b) => a.name.localeCompare(b.name));
}

export const ALL_LUCIDE_ICONS: LucideIconItem[] = buildCanonicalLucideIcons();

export const CATEGORY_DISPLAY_NAMES: Record<string, string> = {
  accessibility: "Accessibility",
  account: "Accounts & access",
  animals: "Animals",
  arrows: "Arrows",
  buildings: "Buildings",
  charts: "Charts",
  communication: "Communication",
  connectivity: "Connectivity",
  cursors: "Cursors",
  design: "Design",
  development: "Coding & development",
  devices: "Devices",
  emoji: "Emoji",
  files: "File icons",
  finance: "Finance",
  "food-beverage": "Food & beverage",
  gaming: "Gaming",
  home: "Home",
  layout: "Layout",
  mail: "Mail",
  math: "Maths",
  medical: "Medical",
  multimedia: "Media & Audio",
  nature: "Nature",
  navigation: "Navigation",
  notifications: "Notifications",
  people: "People",
  photography: "Photography",
  science: "Science",
  seasons: "Seasons",
  security: "Security",
  shapes: "Shapes",
  shopping: "Shopping & E-Commerce",
  social: "Social",
  sports: "Sports",
  sustainability: "Sustainability",
  text: "Text & formatting",
  time: "Time",
  tools: "Tools",
  transportation: "Transportation",
  travel: "Travel",
  weather: "Weather",
};

export function getOfficialCategories(): LucideCategoryInfo[] {
  const counts: Record<string, number> = {};

  for (const icon of ALL_LUCIDE_ICONS) {
    for (const cat of icon.categories) {
      counts[cat] = (counts[cat] || 0) + 1;
    }
  }

  const list: LucideCategoryInfo[] = Object.keys(counts).map((id) => ({
    id,
    label: CATEGORY_DISPLAY_NAMES[id] || id,
    count: counts[id] || 0,
  }));

  return list.sort((a, b) => a.label.localeCompare(b.label));
}

export const OFFICIAL_CATEGORIES: LucideCategoryInfo[] = getOfficialCategories();

export const LUCIDE_ICON_METAS = ALL_LUCIDE_ICONS;

// Get the React component directly from lucide-react
export function getLucideComponent(name: string): FC<LucideProps> {
  const clean = String(name || "Sparkles").trim();
  const pascal = toPascalCase(clean);
  const iconsRecord = LucideIcons as unknown as Record<string, FC<LucideProps>>;
  return iconsRecord[pascal] || iconsRecord[clean] || LucideIcons.Sparkles;
}

export type LucideSvgOptions = {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  className?: string;
  style?: string;
};

// Render SVG string from official lucide-react for GrapesJS canvas & HTML
export function getLucideSvg(
  name: string,
  options: LucideSvgOptions = {}
): string {
  const Component = getLucideComponent(name);
  const size = options.size ? Number(options.size) : 24;
  const color = options.color || "currentColor";
  const strokeWidth = options.strokeWidth ? Number(options.strokeWidth) : 2;

  try {
    return renderToStaticMarkup(
      createElement(Component, {
        size,
        color,
        strokeWidth,
        className: options.className,
      })
    );
  } catch {
    return renderToStaticMarkup(
      createElement(LucideIcons.Sparkles, {
        size,
        color,
        strokeWidth,
      })
    );
  }
}
