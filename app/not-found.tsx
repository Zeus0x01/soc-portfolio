import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page" id="main">
      <div className="not-found">
        <p className="eyebrow">{"// 404"}</p>
        <h1 className="not-found__title">Nothing in this drawer.</h1>
        <p className="not-found__body">
          The page you asked for is not here. It may have been renamed or never
          written.
        </p>
        <p className="not-found__links">
          <Link className="btn btn--primary" href="/">
            back home
          </Link>
          <Link className="text-link" href="/blog">
            browse the blog
          </Link>
        </p>
      </div>
    </main>
  );
}
