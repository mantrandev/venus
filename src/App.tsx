import { CommandPalette } from "./components/CommandPalette";
import { Editor } from "./components/Editor";
import { NoteList } from "./components/NoteList";
import { Sidebar } from "./components/Sidebar";
import { TemplatePicker } from "./components/TemplatePicker";
import { useStore } from "./store";

export default function App() {
  const layout = useStore((s) => (s.distractionFree ? "app focus" : s.sidebarHidden ? "app no-side" : "app"));
  return (
    <div className={layout}>
      <Sidebar />
      <NoteList />
      <Editor />
      <CommandPalette />
      <TemplatePicker />
    </div>
  );
}
