import { SECTION_KEYS, type Resume } from "./schema";

/** A realistic example resume of a (fictional) 3rd-year CSE student, to start from. */
export function sampleResume(): Resume {
  return {
    basics: {
      name: "Aarav Sharma",
      title: "Full-Stack Developer · B.Tech CSE",
      email: "aarav.sharma@example.com",
      phone: "+91 98765 43210",
      location: "Bhopal, MP",
      links: [
        { id: "l1", label: "GitHub", url: "github.com/aarav-dev" },
        { id: "l2", label: "LinkedIn", url: "linkedin.com/in/aarav-sharma" },
      ],
      summary:
        "Third-year Computer Science student who builds full-stack web apps with React, Node.js and Python. Looking for a software engineering internship.",
    },
    experience: [
      {
        id: "e1",
        role: "Web Development Intern",
        company: "TechNova Solutions",
        location: "Remote",
        start: "May 2026",
        end: "Jul 2026",
        bullets: ["Made a dashboard for the sales team", "Worked on fixing bugs in the REST API", "Helped in writing unit tests"],
      },
    ],
    projects: [
      {
        id: "p1",
        name: "Kavach — AI Scam Message Detector",
        tech: "Python, scikit-learn, FastAPI, JavaScript",
        link: "github.com/aarav-dev/kavach",
        bullets: [
          "Built an NLP model that classifies SMS as scam, spam or safe with 91.7% scam recall",
          "Added an explainable-AI view that highlights the words behind each decision",
        ],
      },
      {
        id: "p2",
        name: "Real-time Chat App",
        tech: "React, Node.js, Socket.IO, MongoDB",
        link: "",
        bullets: ["Created a chat application with rooms and online status"],
      },
    ],
    education: [
      {
        id: "ed1",
        degree: "B.Tech, Computer Science & Engineering",
        school: "Your College Name",
        location: "Bhopal",
        start: "2024",
        end: "2028",
        score: "CGPA 8.4/10",
      },
    ],
    skills: [
      { id: "s1", name: "Languages", items: "JavaScript, TypeScript, Python, C++, SQL" },
      { id: "s2", name: "Frameworks", items: "React, Next.js, Node.js, Express, FastAPI, Tailwind CSS" },
      { id: "s3", name: "Tools", items: "Git, GitHub, Docker, Postman, VS Code" },
    ],
    achievements: [{ id: "a1", text: "Top 10 out of 120 teams in the college hackathon 2026" }],
    certifications: [],
    sectionOrder: [...SECTION_KEYS],
    hidden: ["certifications"],
    design: { template: "modern", accent: "#4f46e5", fontScale: 1 },
  };
}

export const SAMPLE_JD = `Software Engineer Intern — Frontend

We are looking for a Software Engineer Intern to join our web team.

Requirements:
- Strong knowledge of JavaScript and TypeScript (must have)
- Experience with React and Next.js
- Understanding of REST APIs and Git
- Familiarity with HTML, CSS and Tailwind CSS
- Good problem-solving and communication skills

Nice to have:
- Experience with Node.js, PostgreSQL or Docker
- Knowledge of testing frameworks like Jest
- Exposure to CI/CD and AWS`;
