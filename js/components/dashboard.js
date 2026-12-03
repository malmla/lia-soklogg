import { ACTIVE_DIALOGUE_STATUSES, MILESTONES } from "../model/milestones.js";
import { daysBetween, todayIso } from "../utils/date.js";
import { isFilled } from "../utils/text.js";

const GRADE_LABELS = {
  below: "Pågår",
  pass: "Delmål nått",
  distinction: "Mål nått",
};

/** Counts applications that satisfy a supplied dashboard rule. */
const count = (apps, predicate) => apps.filter(predicate).length;

/** Packages a simple value and target into the shape used by dashboard cards. */
function single(value, target) {
  // A shared shape lets the dashboard render each simple metric the same way.
  return { value, target, grade: value >= target ? "distinction" : "below" };
}

/** The Min status figures plus progress against the milestones in the template's instructions. */
export function getDashboardMetrics(applications) {
  const companies = count(applications, (app) => isFilled(app.company) && isFilled(app.status) && app.status !== "Ej kontaktat",
  );

  return {
    companies: {
      value: companies,
      target: companies < 10 ? 10 : 20,
      grade: companies >= 20 ? "distinction" : companies >= 10 ? "pass" : "below",
    },
    followUps: single(count(applications, (app) => isFilled(app.followUpDate)), 3),
    dialogue: single(
      count(applications, (app) => app.interview === "Ja" || ACTIVE_DIALOGUE_STATUSES.includes(app.status)),
      1,
    ),
    interviews: single(count(applications, (app) => app.interview === "Ja"), 1),
    offers: single(count(applications, (app) => app.offered === "Ja"), 1),
  };
}

/** The first milestone that is today or later, with days left, or null when all have passed. */
export function nextMilestone(today = todayIso()) {
  // Sorting dates in YYYY-MM-DD format works chronologically as text.
  const upcoming = MILESTONES.filter((m) => m.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  return upcoming ? { ...upcoming, daysLeft: daysBetween(today, upcoming.date) } : null;
}

/** Converts the next milestone into a short sentence for the page. */
function describeNext(milestone) {
  if (!milestone) return "Alla deadlines är passerade.";
  const when =
    milestone.daysLeft === 0 ? "idag" : milestone.daysLeft === 1 ? "imorgon" : `om ${milestone.daysLeft} dagar`;
  return `Nästa deadline: ${milestone.name} (${milestone.date}), ${when}.`;
}

/** Connects dashboard placeholders in the HTML to metric updates from the app. */
export function createDashboard(root) {
  const nodes = new Map([...root.querySelectorAll("[data-stat]")].map((n) => [n.dataset.stat, n]));
  const cards = new Map([...root.querySelectorAll("[data-goal]")].map((n) => [n.dataset.goal, n]));
  const nextDeadline = root.querySelector("[data-next-deadline]");

  return {
    /** Recalculates metric text, goal states, and the next deadline in the page. */
    update(applications, today = todayIso()) {
      const metrics = getDashboardMetrics(applications);
      // data-stat and data-goal attributes connect each metric in the HTML to its value and status.
      for (const [key, metric] of Object.entries(metrics)) {
        nodes.get(key).textContent = `${metric.value} av ${metric.target}`;
        cards.get(key).dataset.status = metric.grade;
        nodes.get(`${key}Grade`).textContent = GRADE_LABELS[metric.grade];
      }
      nextDeadline.textContent = describeNext(nextMilestone(today));
    },
  };
}
