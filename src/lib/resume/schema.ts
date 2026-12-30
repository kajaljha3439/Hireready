/**
 * Step 1 — the resume data model.
 *
 * One JSON document describes the whole resume. The same object drives the
 * editor form, every template, the PDF, the ATS checker and the database.
 * Zod validates it on the server, so a broken or malicious payload is rejected.
 */
import { z } from "zod";

const id = z.string().min(1).max(64);
const short = z.string().max(200);
const long = z.string().max(2000);

export const LinkSchema = z.object({ id, label: short, url: short });
export const ExperienceSchema = z.object({
  id,
  role: short,
  company: short,
  location: short,
  start: short,
  end: short,
  bullets: z.array(long).max(20),
});
export const EducationSchema = z.object({
  id,
  degree: short,
  school: short,
  location: short,
  start: short,
  end: short,
  score: short,
});
export const ProjectSchema = z.object({
  id,
  name: short,
  tech: short,
  link: short,
  bullets: z.array(long).max(20),
});
export const SkillGroupSchema = z.object({ id, name: short, items: long });
export const ListItemSchema = z.object({ id, text: long });

export const SECTION_KEYS = ["summary", "experience", "projects", "education", "skills", "achievements", "certifications"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  summary: "Summary",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  skills: "Skills",
  achievements: "Achievements",
  certifications: "Certifications",
};

export const TEMPLATES = ["classic", "modern", "minimal", "compact"] as const;
export type TemplateId = (typeof TEMPLATES)[number];

export const ResumeSchema = z.object({
  basics: z.object({
    name: short,
    title: short,
    email: short,
    phone: short,
    location: short,
    links: z.array(LinkSchema).max(8),
    summary: long,
  }),
  experience: z.array(ExperienceSchema).max(20),
  projects: z.array(ProjectSchema).max(20),
  education: z.array(EducationSchema).max(10),
  skills: z.array(SkillGroupSchema).max(15),
  achievements: z.array(ListItemSchema).max(20),
  certifications: z.array(ListItemSchema).max(20),
  sectionOrder: z.array(z.enum(SECTION_KEYS)).max(SECTION_KEYS.length),
  hidden: z.array(z.enum(SECTION_KEYS)).max(SECTION_KEYS.length),
  design: z.object({
    template: z.enum(TEMPLATES),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    fontScale: z.number().min(0.8).max(1.2),
  }),
});

export type Resume = z.infer<typeof ResumeSchema>;
export type Experience = z.infer<typeof ExperienceSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Education = z.infer<typeof EducationSchema>;

export const newId = () => crypto.randomUUID().slice(0, 8);

export function blankResume(): Resume {
  return {
    basics: { name: "", title: "", email: "", phone: "", location: "", links: [], summary: "" },
    experience: [],
    projects: [],
    education: [],
    skills: [],
    achievements: [],
    certifications: [],
    sectionOrder: [...SECTION_KEYS],
    hidden: [],
    design: { template: "classic", accent: "#4f46e5", fontScale: 1 },
  };
}
