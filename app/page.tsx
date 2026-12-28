import Studio from "./studio";
export default function Page() {
  return <Studio limit={Number(process.env.MAX_MINUTES || 20)} />;
}
