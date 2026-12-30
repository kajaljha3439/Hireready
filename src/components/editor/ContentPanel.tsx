"use client";
/**
 * Step 2 — the editor form. Every change produces a new Resume object which
 * flows up to <Editor/> (history, autosave) and into the live preview.
 */
import { useState, type ReactNode } from "react";
import { newId, SECTION_LABELS, type Resume, type SectionKey } from "@/lib/resume/schema";
import { BulletList } from "./BulletList";
import { AutoTextarea, Field } from "./fields";
import { SortableList } from "./Sortable";

type Change = (next: Resume, key?: string) => void;

/** Copy -> modify -> emit. Simple immutable updates without extra libraries. */
function useEdit(resume: Resume, onChange: Change) {
  return (fn: (draft: Resume) => void, key?: string) => {
    const draft = structuredClone(resume);
    fn(draft);
    onChange(draft, key);
  };
}

function Card({
  title,
  handle,
  right,
  children,
  defaultOpen = true,
  dimmed,
}: {
  title: string;
  handle?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  dimmed?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`card mb-3 ${dimmed ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-2 px-3 py-2.5">
        {handle}
        <button type="button" onClick={() => setOpen(!open)} className="flex flex-1 items-center gap-2 text-left font-semibold" aria-expanded={open}>
          <span className={`text-xs text-slate-400 transition-transform ${open ? "rotate-90" : ""}`}>▶</span>
          {title}
        </button>
        {right}
      </div>
      {open && <div className="border-t border-slate-100 px-3 py-3 dark:border-slate-800">{children}</div>}
    </div>
  );
}

function ItemShell({ handle, onDelete, children, label }: { handle: ReactNode; onDelete: () => void; children: ReactNode; label: string }) {
  return (
    <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
        {handle}
        <span className="flex-1 truncate font-medium">{label}</span>
        <button
          type="button"
          onClick={onDelete}
          className="rounded px-1.5 py-0.5 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
          aria-label={`Delete ${label}`}
        >
          Delete
        </button>
      </div>
      {children}
    </div>
  );
}

export function ContentPanel({ resume, onChange, jobDescription }: { resume: Resume; onChange: Change; jobDescription: string }) {
  const edit = useEdit(resume, onChange);
  const b = resume.basics;
  const basic = (k: keyof Omit<Resume["basics"], "links">) => ({
    value: b[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      edit((d) => {
        d.basics[k] = e.target.value;
      }, `basics.${k}`),
  });

  const sectionEditor = (k: SectionKey): ReactNode => {
    switch (k) {
      case "summary":
        return (
          <>
            <AutoTextarea
              value={b.summary}
              onChange={(v) =>
                edit((d) => {
                  d.basics.summary = v;
                }, "summary")
              }
              placeholder="2–3 lines: who you are, your top skills, and what role you want."
              aria-label="Summary"
              maxLength={2000}
            />
            <p className="mt-1 text-xs text-slate-500">{b.summary.trim().split(/\s+/).filter(Boolean).length} words · aim for 30–60</p>
          </>
        );
      case "experience":
        return (
          <>
            <SortableList
              items={resume.experience}
              getId={(x) => x.id}
              onReorder={(items) =>
                edit((d) => {
                  d.experience = items;
                })
              }
            >
              {(e, handle, i) => (
                <ItemShell
                  handle={handle}
                  label={e.role || e.company || `Experience ${i + 1}`}
                  onDelete={() =>
                    edit((d) => {
                      d.experience.splice(i, 1);
                    })
                  }
                >
                  <div className="grid grid-cols-2 gap-2">
                    <Field
                      label="Role"
                      value={e.role}
                      onChange={(ev) =>
                        edit((d) => {
                          d.experience[i].role = ev.target.value;
                        }, `exp.${e.id}.role`)
                      }
                    />
                    <Field
                      label="Company"
                      value={e.company}
                      onChange={(ev) =>
                        edit((d) => {
                          d.experience[i].company = ev.target.value;
                        }, `exp.${e.id}.company`)
                      }
                    />
                    <Field
                      label="Start"
                      placeholder="May 2026"
                      value={e.start}
                      onChange={(ev) =>
                        edit((d) => {
                          d.experience[i].start = ev.target.value;
                        }, `exp.${e.id}.start`)
                      }
                    />
                    <Field
                      label="End"
                      placeholder="Present"
                      value={e.end}
                      onChange={(ev) =>
                        edit((d) => {
                          d.experience[i].end = ev.target.value;
                        }, `exp.${e.id}.end`)
                      }
                    />
                    <Field
                      label="Location"
                      className="col-span-2"
                      value={e.location}
                      onChange={(ev) =>
                        edit((d) => {
                          d.experience[i].location = ev.target.value;
                        }, `exp.${e.id}.loc`)
                      }
                    />
                  </div>
                  <div className="mt-3">
                    <BulletList
                      bullets={e.bullets}
                      context={`${e.role} at ${e.company}`}
                      jobDescription={jobDescription}
                      onChange={(bl, key) =>
                        edit((d) => {
                          d.experience[i].bullets = bl;
                        }, key)
                      }
                    />
                  </div>
                </ItemShell>
              )}
            </SortableList>
            <button
              type="button"
              className="btn-ghost w-full"
              onClick={() =>
                edit((d) => {
                  d.experience.push({ id: newId(), role: "", company: "", location: "", start: "", end: "", bullets: [""] });
                })
              }
            >
              + Add experience
            </button>
          </>
        );
      case "projects":
        return (
          <>
            <SortableList
              items={resume.projects}
              getId={(x) => x.id}
              onReorder={(items) =>
                edit((d) => {
                  d.projects = items;
                })
              }
            >
              {(p, handle, i) => (
                <ItemShell
                  handle={handle}
                  label={p.name || `Project ${i + 1}`}
                  onDelete={() =>
                    edit((d) => {
                      d.projects.splice(i, 1);
                    })
                  }
                >
                  <div className="grid grid-cols-2 gap-2">
                    <Field
                      label="Project name"
                      className="col-span-2"
                      value={p.name}
                      onChange={(ev) =>
                        edit((d) => {
                          d.projects[i].name = ev.target.value;
                        }, `proj.${p.id}.name`)
                      }
                    />
                    <Field
                      label="Tech stack"
                      placeholder="React, Node.js, MongoDB"
                      value={p.tech}
                      onChange={(ev) =>
                        edit((d) => {
                          d.projects[i].tech = ev.target.value;
                        }, `proj.${p.id}.tech`)
                      }
                    />
                    <Field
                      label="Link"
                      placeholder="github.com/you/project"
                      value={p.link}
                      onChange={(ev) =>
                        edit((d) => {
                          d.projects[i].link = ev.target.value;
                        }, `proj.${p.id}.link`)
                      }
                    />
                  </div>
                  <div className="mt-3">
                    <BulletList
                      bullets={p.bullets}
                      context={`project: ${p.name} (${p.tech})`}
                      jobDescription={jobDescription}
                      onChange={(bl, key) =>
                        edit((d) => {
                          d.projects[i].bullets = bl;
                        }, key)
                      }
                    />
                  </div>
                </ItemShell>
              )}
            </SortableList>
            <button
              type="button"
              className="btn-ghost w-full"
              onClick={() =>
                edit((d) => {
                  d.projects.push({ id: newId(), name: "", tech: "", link: "", bullets: [""] });
                })
              }
            >
              + Add project
            </button>
          </>
        );
      case "education":
        return (
          <>
            <SortableList
              items={resume.education}
              getId={(x) => x.id}
              onReorder={(items) =>
                edit((d) => {
                  d.education = items;
                })
              }
            >
              {(e, handle, i) => (
                <ItemShell
                  handle={handle}
                  label={e.degree || `Education ${i + 1}`}
                  onDelete={() =>
                    edit((d) => {
                      d.education.splice(i, 1);
                    })
                  }
                >
                  <div className="grid grid-cols-2 gap-2">
                    <Field
                      label="Degree"
                      className="col-span-2"
                      value={e.degree}
                      onChange={(ev) =>
                        edit((d) => {
                          d.education[i].degree = ev.target.value;
                        }, `edu.${e.id}.deg`)
                      }
                    />
                    <Field
                      label="College / School"
                      className="col-span-2"
                      value={e.school}
                      onChange={(ev) =>
                        edit((d) => {
                          d.education[i].school = ev.target.value;
                        }, `edu.${e.id}.school`)
                      }
                    />
                    <Field
                      label="Start"
                      value={e.start}
                      onChange={(ev) =>
                        edit((d) => {
                          d.education[i].start = ev.target.value;
                        }, `edu.${e.id}.start`)
                      }
                    />
                    <Field
                      label="End"
                      value={e.end}
                      onChange={(ev) =>
                        edit((d) => {
                          d.education[i].end = ev.target.value;
                        }, `edu.${e.id}.end`)
                      }
                    />
                    <Field
                      label="Location"
                      value={e.location}
                      onChange={(ev) =>
                        edit((d) => {
                          d.education[i].location = ev.target.value;
                        }, `edu.${e.id}.loc`)
                      }
                    />
                    <Field
                      label="CGPA / %"
                      value={e.score}
                      onChange={(ev) =>
                        edit((d) => {
                          d.education[i].score = ev.target.value;
                        }, `edu.${e.id}.score`)
                      }
                    />
                  </div>
                </ItemShell>
              )}
            </SortableList>
            <button
              type="button"
              className="btn-ghost w-full"
              onClick={() =>
                edit((d) => {
                  d.education.push({ id: newId(), degree: "", school: "", location: "", start: "", end: "", score: "" });
                })
              }
            >
              + Add education
            </button>
          </>
        );
      case "skills":
        return (
          <>
            <SortableList
              items={resume.skills}
              getId={(x) => x.id}
              onReorder={(items) =>
                edit((d) => {
                  d.skills = items;
                })
              }
            >
              {(s, handle, i) => (
                <div className="mb-2 flex items-start gap-2">
                  <div className="pt-6">{handle}</div>
                  <Field
                    label="Group"
                    className="w-32 shrink-0"
                    value={s.name}
                    onChange={(ev) =>
                      edit((d) => {
                        d.skills[i].name = ev.target.value;
                      }, `skill.${s.id}.name`)
                    }
                  />
                  <label className="block flex-1">
                    <span className="label">Skills (comma separated)</span>
                    <AutoTextarea
                      value={s.items}
                      onChange={(v) =>
                        edit((d) => {
                          d.skills[i].items = v;
                        }, `skill.${s.id}.items`)
                      }
                      aria-label="Skills"
                      maxLength={2000}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn-icon mt-6 text-xs"
                    onClick={() =>
                      edit((d) => {
                        d.skills.splice(i, 1);
                      })
                    }
                    aria-label="Delete skill group"
                  >
                    ✕
                  </button>
                </div>
              )}
            </SortableList>
            <button
              type="button"
              className="btn-ghost w-full"
              onClick={() =>
                edit((d) => {
                  d.skills.push({ id: newId(), name: "", items: "" });
                })
              }
            >
              + Add skill group
            </button>
          </>
        );
      case "achievements":
      case "certifications":
        return (
          <>
            {resume[k].map((a, i) => (
              <div key={a.id} className="mb-2 flex items-start gap-2">
                <AutoTextarea
                  value={a.text}
                  onChange={(v) =>
                    edit((d) => {
                      d[k][i].text = v;
                    }, `${k}.${a.id}`)
                  }
                  aria-label={SECTION_LABELS[k]}
                  maxLength={2000}
                />
                <button
                  type="button"
                  className="btn-icon text-xs"
                  onClick={() =>
                    edit((d) => {
                      d[k].splice(i, 1);
                    })
                  }
                  aria-label="Delete"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn-ghost w-full"
              onClick={() =>
                edit((d) => {
                  d[k].push({ id: newId(), text: "" });
                })
              }
            >
              + Add {k === "achievements" ? "achievement" : "certification"}
            </button>
          </>
        );
    }
  };

  return (
    <div>
      <Card title="Personal details">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Full name" {...basic("name")} />
          <Field label="Headline" placeholder="Full-Stack Developer" {...basic("title")} />
          <Field label="Email" type="email" {...basic("email")} />
          <Field label="Phone" {...basic("phone")} />
          <Field label="Location" className="col-span-2" {...basic("location")} />
        </div>
        <div className="mt-3">
          <span className="label">Links</span>
          {b.links.map((l, i) => (
            <div key={l.id} className="mb-2 flex gap-2">
              <input
                className="input w-28"
                placeholder="GitHub"
                value={l.label}
                onChange={(e) =>
                  edit((d) => {
                    d.basics.links[i].label = e.target.value;
                  }, `link.${l.id}.l`)
                }
                aria-label="Link label"
              />
              <input
                className="input flex-1"
                placeholder="github.com/you"
                value={l.url}
                onChange={(e) =>
                  edit((d) => {
                    d.basics.links[i].url = e.target.value;
                  }, `link.${l.id}.u`)
                }
                aria-label="Link URL"
              />
              <button
                type="button"
                className="btn-icon text-xs"
                onClick={() =>
                  edit((d) => {
                    d.basics.links.splice(i, 1);
                  })
                }
                aria-label="Delete link"
              >
                ✕
              </button>
            </div>
          ))}
          {b.links.length < 8 && (
            <button
              type="button"
              className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              onClick={() =>
                edit((d) => {
                  d.basics.links.push({ id: newId(), label: "", url: "" });
                })
              }
            >
              + Add link
            </button>
          )}
        </div>
      </Card>

      <p className="mb-2 px-1 text-xs text-slate-500">Drag ⠿ to reorder sections · 👁 to show or hide a section</p>
      <SortableList
        items={resume.sectionOrder}
        getId={(k) => k}
        onReorder={(order) =>
          edit((d) => {
            d.sectionOrder = order;
          })
        }
      >
        {(k, handle) => {
          const hidden = resume.hidden.includes(k);
          return (
            <Card
              title={SECTION_LABELS[k]}
              handle={handle}
              dimmed={hidden}
              defaultOpen={!hidden && k !== "certifications"}
              right={
                <button
                  type="button"
                  className="btn-icon text-sm"
                  title={hidden ? "Show on resume" : "Hide from resume"}
                  aria-label={hidden ? `Show ${SECTION_LABELS[k]}` : `Hide ${SECTION_LABELS[k]}`}
                  onClick={() =>
                    edit((d) => {
                      d.hidden = hidden ? d.hidden.filter((h) => h !== k) : [...d.hidden, k];
                    })
                  }
                >
                  {hidden ? "🙈" : "👁"}
                </button>
              }
            >
              {sectionEditor(k)}
            </Card>
          );
        }}
      </SortableList>
    </div>
  );
}
