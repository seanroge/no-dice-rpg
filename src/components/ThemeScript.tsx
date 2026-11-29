"use client";

import { useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";

// Runs before paint on the initial document: applies a saved theme preference
// without a flash. Dark is the default and is already set on <html> by the server.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function ThemeScript() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: themeScript }} />;
  });
  return null;
}
