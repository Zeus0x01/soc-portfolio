import type { ReactNode } from "react";

export function AdminPage({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="admin-page">
      <header className="admin-page__head">
        <div>
          {eyebrow ? <p className="admin-eyebrow">{eyebrow}</p> : null}
          <h1 className="admin-page__title">{title}</h1>
          {description ? (
            <p className="admin-page__lede">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="admin-page__actions">{actions}</div> : null}
      </header>
      {children}
    </div>
  );
}
