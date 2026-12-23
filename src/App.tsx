import { useState } from "react";
import Book from "./components/Book";
import Cover from "./components/Cover";

export default function App() {
  const [opened, setOpened] = useState(false);

  return (
    <div className="relative min-h-[100dvh] bg-ivory font-sans text-burgundy">
      {opened ? <Book /> : <Cover onOpen={() => setOpened(true)} />}
    </div>
  );
}
