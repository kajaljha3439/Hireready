import { notFound, redirect } from "next/navigation";
import { Editor } from "@/components/editor/Editor";
import { getCurrentUser, getResume } from "@/lib/auth/dal";

export const metadata = { title: "Editor — HireReady" };

export default async function EditorPage({ params }: PageProps<"/editor/[id]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const resume = await getResume(user.id, (await params).id);
  if (!resume) notFound();
  return <Editor mode={{ kind: "cloud", resumeId: resume.id }} initialTitle={resume.title} initialData={resume.data} />;
}
