import React, { useId } from "react";
import "./miletus.css";

// Light follows the sun and shoreline in the original 3:1 engraving.
export default function Miletus({ compact = false }) {
  const gradient = useId();
  return (
    <div className="miletus" aria-hidden="true">
      <svg focusable="false" viewBox="0 0 1086 362">
        <defs>
          <radialGradient id={gradient}>
            <stop stopColor="#ffeba1" />
            <stop offset=".4" stopColor="#ffb840" stopOpacity=".6" />
            <stop offset="1" stopColor="#ff9e31" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse
          className="afterglow"
          cx="672"
          cy="195"
          rx="131"
          ry="100"
          fill={"url(#" + gradient + ")"}
        />
        {!compact && (
          <>
            <g fill="#fff2b8">
              <path
                className="starlight"
                transform="translate(801.5 82)"
                d="M0 -7Q.4 -.4 6 0Q.4 .5 0 7Q-.5 .4 -6 0Q-.4 -.4 0 -7Z"
              />
              <path
                className="starlight"
                transform="translate(535.6 113.5)"
                d="M0 -5Q.5 -.4 4 0Q.5 .5 0 5Q-.5 .4 -4 0Q-.5 -.4 0 -5Z"
              />
            </g>
            <g
              fill="none"
              stroke="#fff3b9"
              strokeLinecap="round"
              strokeWidth="1.2"
            >
              <path
                className="glint"
                d="M634 257h17m4 0h6 M622 268h10m4 0h19 M629 281h18"
              />
              <path
                className="glint"
                d="M643 262h19 M629 274h16m3 0h7 M638 288h16"
              />
              <path
                className="glint"
                d="M624 278h12 M637 295h23 M619 305h15m6 0h9"
              />
            </g>
          </>
        )}
      </svg>
    </div>
  );
}
