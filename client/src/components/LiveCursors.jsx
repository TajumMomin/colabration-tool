import React from 'react';

export default function LiveCursors({ cursors, areaId }) {
  // Filter cursors belonging to the active visual workspace panel (editor vs whiteboard)
  const activeCursors = Object.entries(cursors).filter(
    ([_, data]) => data.cursor && data.cursor.area === areaId
  );

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
      {activeCursors.map(([userId, data]) => {
        const { username, color, cursor } = data;
        const { xPercent, yPercent } = cursor;

        // Position coordinates as percentages inside the relative workspace container
        const left = `${xPercent * 100}%`;
        const top = `${yPercent * 100}%`;

        return (
          <div
            key={userId}
            className="absolute transition-all duration-75 ease-out"
            style={{
              left,
              top,
              transform: 'translate(-2px, -2px)'
            }}
          >
            {/* Elegant Custom Vector Mouse Pointer */}
            <svg
              className="h-5 w-5 drop-shadow-md"
              viewBox="0 0 24 24"
              fill={color}
              stroke="white"
              strokeWidth="1.5"
            >
              <path d="M5.653 2.681l14.122 14.122c.39.39.043 1.057-.51.956l-5.46-1.002-3.155 5.464c-.328.567-1.164.398-1.25-.254l-1.002-7.618-3.701-2.036c-.579-.318-.46-1.18.175-1.341l.83-.211z" />
            </svg>

            {/* Glowing Username Capsule Tag */}
            <div
              className="absolute left-3 top-3.5 px-2 py-0.5 rounded text-[10px] font-bold text-white shadow-sm flex items-center gap-1 select-none backdrop-blur-sm"
              style={{
                backgroundColor: color,
                boxShadow: `0 2px 10px ${color}33`
              }}
            >
              <span>{username}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
