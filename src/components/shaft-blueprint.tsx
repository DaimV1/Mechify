import "./shaft-blueprint.css";

type Props = { diameter: number; locale: "nl" | "en"; replay: number };

// Orthographic section and right end view. 2.5 drawing units/mm throughout.
// The fit is drawn at basic size: a micrometre clearance is subpixel at this scale.
export function ShaftBlueprint({ diameter, locale, replay }: Props) {
  const id = "hero-shaft";
  const paint = (name: string) => `url(#${id}-${name})`;
  const r = diameter * 1.25;
  const tip = r - 8;
  const fit = `Ø${diameter} H7/g6`;
  const accent = "var(--cyan)";
  return (
    <svg
      key={replay}
      className="shaft-drawing"
      viewBox="0 0 600 345"
      role="img"
      aria-labelledby={id + "-title"}
      stroke="#d8e4e6"
      fill="none"
      strokeWidth="1.45"
    >
      <title
        id={id + "-title"}
      >{`${locale === "nl" ? "Doorsnede en eindaanzicht van een as met flensbus" : "Section and end view of a shaft with a flanged bushing"} · ${fit} · mm`}</title>
      <defs>
        <pattern
          id={id + "-housing"}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(36)"
        >
          <rect width="7" height="7" stroke="none" fill="#19262c" />
          <path d="M0 0V7" stroke="#71878e" strokeWidth="1.6" />
        </pattern>
        <pattern
          id={id + "-sleeve"}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-36)"
        >
          <rect width="5" height="5" stroke="none" fill="#154540" />
          <path d="M0 0V5" stroke={accent} strokeWidth="2" />
        </pattern>
        <linearGradient id={id + "-steel"} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#263941" />
          <stop offset=".25" stopColor="#43565d" />
          <stop offset=".38" stopColor="#32464e" />
          <stop offset=".8" stopColor="#1c2a30" />
          <stop offset="1" stopColor="#2b4149" />
        </linearGradient>
        <marker
          id={id + "-arrow"}
          markerWidth="9"
          markerHeight="6"
          refX="8"
          refY="3"
          orient="auto-start-reverse"
          markerUnits="userSpaceOnUse"
        >
          <path fill={accent} stroke="none" d="M0 0L9 3 0 6Z" />
        </marker>
      </defs>

      <g transform="translate(0 174)">
        <g
          className="shaft-construction"
          stroke="#6b949b"
          opacity=".55"
          strokeWidth="1"
          strokeDasharray="5 6"
        >
          <path d={`M18 ${-r}H584 M18 ${r}H584 M228 -95H486 M228 95H486`} />
          <circle cx="482" r="108" />
        </g>

        <g className="shaft-parts" strokeLinejoin="round">
          {/* The section plane runs through the two vertical flange holes. */}
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(1 ${side})`}>
              <path
                className="shaft-profile"
                pathLength="1"
                fill={paint("housing")}
                d={`M150 ${r + 8} V62 L153 65 H219 Q227 65 227 73 V93 L229 95 H258 L260 93 V${r + 8}Z`}
              />
              <path fill="#10191d" d="M227 74H249V70H260V90H249V86H227Z" />
              <path stroke="#68858c" strokeDasharray="9 3 2 3" strokeWidth="1" d="M216 80H271" />
              <path
                className="shaft-profile"
                pathLength="1"
                stroke={accent}
                fill={paint("sleeve")}
                d={`M150 ${r + 2}L152 ${r}H268L270 ${r + 2} V${r + 15} l-2 2H260 V${r + 8}H152l-2 -2Z`}
              />
            </g>
          ))}
          <path
            className="shaft-profile"
            pathLength="1"
            fill={paint("steel")}
            stroke="#f0f6f7"
            d={`M40 ${3 - tip}l3 -3H91q3 0 3 -3V${-r - 7}l3 -3H129l3 3V${-r - 3}q0 3 3 3H322l3 3V${-tip - 2}q0 2 2 2H367l3 3V${tip - 3}l-3 3H327q-2 0 -2 2V${r - 3}l-3 3H135q-3 0 -3 3V${r + 7}l-3 3H97l-3 -3V${tip + 3}q0 -3 -3 -3H43l-3 -3Z`}
          />
          <g className="shaft-detail">
            {[43, 94, 97, 129, 132, 322, 325, 367].map((x, i) => {
              const h = [tip, tip + 3, r + 10, r + 10, r + 3, r, tip + 2, tip][i];
              return <path key={x} d={`M${x} ${-h}v${2 * h}`} stroke="#b0c2c7" strokeWidth="1" />;
            })}
            <rect x="51" y="-5" width="32" height="10" rx="5" fill="#10191d" />
            <path d={`M341 ${-tip} h5v4h-5Z M341 ${tip}h5v-4h-5Z`} fill="#10191d" />
            <path
              d={`M341 ${4 - tip}v${2 * tip - 8} M346 ${4 - tip}v${2 * tip - 8}`}
              strokeWidth="1"
            />
            <path d={`M150 ${r}H270 M150 ${-r}H270`} stroke={accent} strokeWidth="2.4" />
          </g>
          <g transform="translate(482 0)">
            <circle className="shaft-profile" pathLength="1" r="95" fill="#19262c" />
            <circle r="93" stroke="#80969b" strokeWidth="1" />
            <circle r="80" stroke="#799499" strokeDasharray="12 3 2 3" strokeWidth="1" />
            {[0, 90, 180, 270].map((angle) => (
              <g key={angle} transform={`rotate(${angle}) translate(80 0)`}>
                <circle r="10" fill="#24353b" />
                <circle r="6" fill="#10191d" />
              </g>
            ))}
            <circle
              className="shaft-profile"
              pathLength="1"
              r={r + 17}
              fill="#17403f"
              stroke={accent}
            />
            <circle r={r + 15} stroke={accent} strokeWidth="1" />
            <circle r={r + 8} stroke={accent} strokeDasharray="4 4" strokeWidth="1" />
            <circle data-shaft="" r={r} fill="#304048" stroke={accent} strokeWidth="2" />
            <circle r={r - 3} strokeWidth="1" />
            <circle r={tip} fill="#253238" />
            <circle r={tip - 3} strokeWidth="1" />
          </g>
        </g>
        <g className="shaft-axes" stroke={accent} strokeDasharray="22 5 4 5" strokeWidth="1.15">
          <path d="M12 0H590M482 -108V108" />
        </g>
        <g className="shaft-dims" stroke={accent} strokeWidth="1.15">
          <path
            opacity=".8"
            d={`M40 ${tip + 7}V140 M370 ${tip + 7}V140 M150 -69V-136 M270 ${-r - 21}V-136`}
          />
          <path markerStart={paint("arrow")} markerEnd={paint("arrow")} d="M40 132H370" />
          <path markerStart={paint("arrow")} markerEnd={paint("arrow")} d="M150 -128H270" />
          <path markerEnd={paint("arrow")} d={`M423 -119H316L280 ${-r}`} />
          <g fill={accent} stroke="none" textAnchor="middle">
            <text x="205" y="124">
              132
            </text>
            <text x="210" y="-136">
              48
            </text>
            <text x="370" y="-128">
              {fit}
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
}
