import type { Resume } from "./schema";

/** Visible sections only (hidden sections don't count for the ATS). */
export function visible(resume: Resume) {
  const h = new Set(resume.hidden);
  return {
    summary: h.has("summary") ? "" : resume.basics.summary,
    experience: h.has("experience") ? [] : resume.experience,
    projects: h.has("projects") ? [] : resume.projects,
    education: h.has("education") ? [] : resume.education,
    skills: h.has("skills") ? [] : resume.skills,
    achievements: h.has("achievements") ? [] : resume.achievements,
    certifications: h.has("certifications") ? [] : resume.certifications,
  };
}

/** All bullet points in the resume (experience + projects). */
export function allBullets(resume: Resume): string[] {
  const v = visible(resume);
  return [...v.experience.flatMap((e) => e.bullets), ...v.projects.flatMap((p) => p.bullets)].filter((b) => b.trim());
}

/** The resume as plain text — roughly what an ATS "sees" after parsing the PDF. */
export function resumeToText(resume: Resume): string {
  const b = resume.basics;
  const v = visible(resume);
  const parts = [
    b.name,
    b.title,
    b.email,
    b.phone,
    b.location,
    ...b.links.map((l) => `${l.label} ${l.url}`),
    v.summary,
    ...v.experience.flatMap((e) => [`${e.role} ${e.company} ${e.location} ${e.start} ${e.end}`, ...e.bullets]),
    ...v.projects.flatMap((p) => [`${p.name} ${p.tech}`, ...p.bullets]),
    ...v.education.map((e) => `${e.degree} ${e.school} ${e.score}`),
    ...v.skills.map((s) => `${s.name}: ${s.items}`),
    ...v.achievements.map((a) => a.text),
    ...v.certifications.map((c) => c.text),
  ];
  return parts.filter(Boolean).join("\n");
}
