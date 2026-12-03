/** Deadlines from the "Instruktioner" sheet of the LIA söklogg template. */
// Kept as data so dashboard logic can sort and display milestones without hard-coding each one.
export const MILESTONES = [
  { date: "2026-03-17", name: "LIA-avtal klart" },
  { date: "2026-12-31", name: "Minst 10 företag kontaktade" },
  { date: "2027-01-31", name: "Minst 20 företag kontaktade" },
  { date: "2027-02-05", name: "Minst 1 intervju eller aktiv dialog" },
  { date: "2027-03-05", name: "LIA-plats säkrad" },
  { date: "2027-04-12", name: "LIA 1 startar" },
  { date: "2027-11-15", name: "Förberedelser klara" },
];

export const ACTIVE_DIALOGUE_STATUSES = ["Kontakt etablerad", "Intervju bokad", "LIA-plats klar"];
