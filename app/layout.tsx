import "./style.css";
export const metadata = {
  title: "RoundZero · Voice interviews",
  description: "The interview before the interview.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(()=>{
          let theme;
          try { theme=localStorage.getItem("roundzero-theme") } catch {}
          document.documentElement.dataset.theme=theme==="dark"||theme==="light"?theme:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
        })()`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
