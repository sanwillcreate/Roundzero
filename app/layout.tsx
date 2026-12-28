import "./style.css";
export const metadata = {
  title: "RoundZero · Voice interviews",
  description: "The interview before the interview.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
