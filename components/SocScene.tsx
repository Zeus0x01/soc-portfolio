const BARS = [
  42, 66, 38, 80, 54, 90, 48, 72, 60, 86, 44, 68, 58, 76, 34, 64, 50, 82, 40,
  70, 56, 88, 46, 74, 62, 84, 36, 78, 52, 92, 42, 66, 48, 80, 54, 90, 44, 72,
  58, 84,
];

const LOGS: Array<{ time: string; text: string; tone: "ok" | "warn" | "crit" }> = [
  { time: "04:11:02", text: "auth failure burst", tone: "warn" },
  { time: "04:11:19", text: "dns tunnel signature", tone: "crit" },
  { time: "04:11:44", text: "edr isolation ok", tone: "ok" },
  { time: "04:12:03", text: "sigma rule deployed", tone: "ok" },
  { time: "04:12:27", text: "smb lateral movement", tone: "crit" },
];

const UNITS = Array.from({ length: 9 }, (_, index) => index);

function Radar() {
  return (
    <div className="ops__radar">
      <div className="radar">
        <span className="radar__ring radar__ring--1" />
        <span className="radar__ring radar__ring--2" />
        <span className="radar__ring radar__ring--3" />
        <span className="radar__cross radar__cross--x" />
        <span className="radar__cross radar__cross--y" />
        <span className="radar__sweep" />
        <span className="radar__blip radar__blip--1" />
        <span className="radar__blip radar__blip--2" />
        <span className="radar__blip radar__blip--3" />
      </div>
      <p className="ops__cap">network scan</p>
    </div>
  );
}

export function SocScene() {
  return (
    <div className="ops" data-gate aria-hidden="true">
      <div className="ops__bar">
        <span className="ops__live">
          <i />
          live
        </span>
        <span className="ops__label">soc · shift a</span>
        <span className="ops__clock">04:12:31</span>
      </div>

      <div className="ops__body">
        <div className="ops__grid" />

        <Radar />

        <div className="ops__monitors">
          <div className="mon mon--chart">
            <div className="mon__head">
              <span>detections / 24h</span>
              <span className="mon__value">1,284</span>
            </div>
            <div className="mon__chart">
              {BARS.map((height, index) => (
                <i
                  key={index}
                  style={{
                    height: `${height}%`,
                    animationDelay: `${(index % 7) * 0.16}s`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="mon mon--logs">
            <div className="mon__head">
              <span>alert stream</span>
              <span className="mon__value mon__value--crit">3 open</span>
            </div>
            <div className="mon__logs">
              {LOGS.map((log, index) => (
                <p
                  className={`log log--${log.tone}`}
                  key={log.time}
                  style={{ animationDelay: `${index * 1.1}s` }}
                >
                  <span className="log__time">{log.time}</span>
                  {log.text}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="ops__rack">
          <div className="rack">
            {UNITS.map((unit) => (
              <div className="rack__unit" key={unit}>
                <span
                  className="rack__led"
                  style={{ animationDelay: `${unit * 0.31}s` }}
                />
                <span className="rack__slots" />
                <span
                  className="rack__led rack__led--blue"
                  style={{ animationDelay: `${unit * 0.19 + 0.1}s` }}
                />
              </div>
            ))}
          </div>
          <p className="ops__cap">edr · 412 hosts</p>
        </div>
      </div>

      <div className="ops__foot">
        <span>
          alerts <b>03</b>
        </span>
        <span>
          queue <b>12</b>
        </span>
        <span>
          mttd <b>4m</b>
        </span>
        <span className="ops__sep" />
        <span>triage</span>
        <span className="ops__dots">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}
