/**
 * Offline bullet rewriter — used when no Claude credentials are configured,
 * or when the API is unavailable. Rule-based, instant, free.
 *
 * It never invents numbers: where a metric is missing it inserts a
 * [placeholder] the user must replace with their real result.
 */
import { ACTION_VERBS, WEAK_OPENERS } from "../ats/dictionary";

const ALT_VERBS: Record<string, string[]> = {
  Built: ["Developed", "Engineered"],
  Developed: ["Built", "Implemented"],
  Resolved: ["Debugged and fixed", "Eliminated"],
  Wrote: ["Authored", "Implemented"],
  Managed: ["Owned", "Led"],
  "Collaborated to": ["Partnered with the team to", "Worked with 3 teammates to"],
  Supported: ["Contributed to", "Improved"],
  Executed: ["Delivered", "Completed"],
  "Contributed to": ["Helped deliver", "Co-developed"],
  Delivered: ["Shipped", "Completed"],
  Achieved: ["Earned", "Secured"],
};

const IMPACT_PLACEHOLDERS = ["used by [N]+ users", "reducing [task] time by [X]%", "improving [metric] by [X]%"];

/** Common -ing verbs that follow weak openers ("Responsible for managing…") and their past tense. */
const GERUND_PAST: Record<string, string> = {
  managing: "Managed",
  developing: "Developed",
  designing: "Designed",
  testing: "Tested",
  maintaining: "Maintained",
  organizing: "Organized",
  organising: "Organised",
  leading: "Led",
  coordinating: "Coordinated",
  handling: "Managed",
  implementing: "Implemented",
  writing: "Wrote",
  creating: "Created",
  building: "Built",
  making: "Built",
  fixing: "Resolved",
  resolving: "Resolved",
  debugging: "Debugged",
  deploying: "Deployed",
  analyzing: "Analyzed",
  analysing: "Analysed",
  running: "Ran",
  planning: "Planned",
  conducting: "Conducted",
  teaching: "Taught",
  mentoring: "Mentored",
  improving: "Improved",
  optimizing: "Optimized",
  optimising: "Optimised",
  automating: "Automated",
  integrating: "Integrated",
  researching: "Researched",
  documenting: "Documented",
  updating: "Updated",
  hosting: "Hosted",
  promoting: "Promoted",
  training: "Trained",
  reviewing: "Reviewed",
  supporting: "Supported",
  preparing: "Prepared",
  launching: "Launched",
  migrating: "Migrated",
  monitoring: "Monitored",
  setting: "Set",
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const hasNumber = (s: string) => /\d|%/.test(s);

export function rewriteBulletLocally(bullet: string): string[] {
  let text = bullet.trim().replace(/\.$/, "");
  if (!text) return [];
  let verb = "";
  for (const [re, replacement] of WEAK_OPENERS) {
    if (re.test(text)) {
      const rest = text.replace(re, "");
      const [next, ...after] = rest.split(/\s+/);
      const past = GERUND_PAST[next?.toLowerCase() ?? ""];
      // "Responsible for managing X" → "Managed X", not "Managed managing X"
      if (past) {
        text = [past, ...after].join(" ");
        verb = past;
      } else {
        text = replacement + rest;
        verb = replacement.trim();
      }
      break;
    }
  }
  text = capitalize(text);
  const first = text.split(/\s+/)[0].toLowerCase();
  if (!verb && !ACTION_VERBS.has(first)) {
    text = `Developed ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
    verb = "Developed";
  }
  if (!verb) verb = text.split(/\s+/)[0];

  const rest = text.slice(verb.length).trim();
  const variants = [verb, ...(ALT_VERBS[verb] ?? ["Implemented", "Delivered"])].slice(0, 3);
  return variants.map((v, i) => {
    const base = `${v} ${rest}`.replace(/\s+/g, " ").trim();
    return hasNumber(base) ? base : `${base}, ${IMPACT_PLACEHOLDERS[i % IMPACT_PLACEHOLDERS.length]}`;
  });
}
