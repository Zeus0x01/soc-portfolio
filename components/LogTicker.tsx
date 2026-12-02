const LINES = [
  "auth failure burst · 10.0.0.42",
  "dns tunnel signature matched",
  "edr isolation requested",
  "sigma rule deployed · 41 hosts",
  "phishing report triaged",
  "lateral movement · smb",
  "cloudtrail anomaly · root",
  "ioc sweep · 3 hits",
  "brute force · rdp · 118 attempts",
  "triage queue drained",
];

export function LogTicker() {
  return (
    <div className="ticker" data-gate aria-hidden="true">
      <div className="ticker__track">
        {[0, 1].map((copy) => (
          <div className="ticker__group" key={copy}>
            {LINES.map((line) => (
              <span className="ticker__item" key={line}>
                <i />
                {line}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
