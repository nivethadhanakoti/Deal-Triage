import Link from "next/link";

export default function NotFound() {
  return <section className="intro"><h1>No listing here</h1><p>That link doesn&apos;t match a listing. <Link href="/" className="link">See this week&apos;s listings</Link></p></section>;
}
