import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
  // The app around the editor decides how to open links. They must never replace the editor.
  a: ({ href, title, children }) => (
    <a href={href} title={title} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
  // Loading images from the internet would tell their server when somebody opens a project.
  img: ({ alt }) => <em>{alt}</em>,
};

/** Shows formatted Markdown. HTML inside the text is not interpreted. */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="pn-markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
