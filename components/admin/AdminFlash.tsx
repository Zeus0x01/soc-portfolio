export function AdminFlash({
  saved,
  deleted,
  error,
}: {
  saved?: boolean;
  deleted?: boolean;
  error?: string;
}) {
  if (error) {
    return (
      <p className="admin-flash admin-flash--error" role="alert">
        {error}
      </p>
    );
  }

  if (saved) {
    return (
      <p className="admin-flash admin-flash--ok" role="status">
        Saved.
      </p>
    );
  }

  if (deleted) {
    return (
      <p className="admin-flash admin-flash--ok" role="status">
        Deleted.
      </p>
    );
  }

  return null;
}
