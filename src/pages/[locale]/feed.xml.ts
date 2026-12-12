// Previously published feed addresses stay readable in clients that ignore HTML redirects.
export { GET } from "../feed.xml";

export function getStaticPaths() {
  return ["en", "ja"].map(locale => ({ params: { locale } }));
}
