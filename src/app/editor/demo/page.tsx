import { GuestEditor } from "./GuestEditor";

export const metadata = { title: "Try HireReady — guest mode" };

/** Guest mode: no account needed, the resume is saved in this browser's localStorage. */
export default function DemoPage() {
  return <GuestEditor />;
}
