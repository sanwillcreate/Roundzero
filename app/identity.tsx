export function Brand() {
  return (
    <span className="brand">
      <svg aria-hidden="true" viewBox="0 0 44 38" width="42" height="36">
        <path
          d="M26 11c10 0 16 5 16 12 0 4-2 7-5 9l1 5-9-3h-3c-9 0-15-4-15-11s6-12 15-12Z"
          fill="#bba6ff"
          stroke="currentColor"
          strokeWidth="2.4"
        />
        <path
          d="M17 2C8 2 2 7 2 15c0 4 2 7 5 9l-1 6 9-4h2c9 0 16-4 16-12S26 2 17 2Z"
          fill="#d4fa69"
          stroke="currentColor"
          strokeWidth="2.4"
        />
        <path
          d="M11 13v3m6-7v11m6-8v5"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
      RoundZero
    </span>
  );
}

export function Shubh() {
  return (
    <svg
      className="shubh"
      viewBox="0 0 240 222"
      fill="none"
      stroke="#191816"
      strokeWidth="3.4"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path fill="#191816" d="M63 100C44 40 79 13 117 13c36 0 76 20 63 90Z" />
      <path fill="#d4fa69" d="M12 226q3-41 43-53l43-15h46l42 15q38 12 42 53Z" />
      <path fill="#ffb18e" d="M95 130v31l-14 7q36 52 78 0l-16-8v-28Z" />
      <path fill="#191816" d="M96 139q16 35 46 27v-27Z" />
      <path
        fill="#ffb18e"
        d="M67 97C41 76 43 126 69 125q10 34 51 34 39-1 49-34c26 0 27-47 3-28l-3-43-45-23-56 27Z"
      />
      <path
        fill="#191816"
        d="M66 100q-7-19-2-42C42 31 73 14 92 25 111-8 160 3 166 23c36 0 24 46 7 52l-3 22-6-25c-18-4-26-17-28-30q-15 26-59 23Z"
      />
      <path d="M60 90C47-16 193-12 182 93" strokeWidth="10" />
      <path d="M60 90C47-16 193-12 182 93" stroke="#fffaf0" strokeWidth="4" />
      <g fill="#191816">
        <rect x="43" y="84" width="24" height="49" rx="11" />
        <rect x="174" y="84" width="24" height="49" rx="11" />
      </g>
      <path stroke="#c2aaff" strokeWidth="6" d="M50 96v24m141-24v24" />
      <g fill="#fff5df">
        <rect x="77" y="85" width="37" height="29" rx="12" />
        <rect x="128" y="85" width="37" height="29" rx="12" />
      </g>
      <path d="M114 94q7-5 14 0m-61-4 10 2m88 0 8-3m-54 12-4 15 7 2M85 77l15-3m40 0 14 4" />
      <path strokeWidth="6" d="M98 97v5m45-5v5" />
      <path fill="#fffaf0" d="M103 129q16 5 32-2-12 24-32 2Z" />
      <path d="M187 130q0 17-33 15" strokeWidth="4" />
      <rect fill="#191816" x="141" y="140" width="18" height="9" rx="4" />
      <path d="M75 167q45 67 90 0M51 203l3 21m131-21-3 21" />
    </svg>
  );
}
export function Bars() {
  return (
    <div className="bars" aria-hidden="true">
      {[
        4, 9, 15, 7, 20, 31, 24, 12, 18, 29, 12, 6, 15, 22, 34, 26, 12, 19, 9,
        4, 13, 18, 9, 4,
      ].map((h, i) => (
        <span key={i} style={{ height: h }} />
      ))}
    </div>
  );
}
