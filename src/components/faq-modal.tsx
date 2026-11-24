"use client";

import { useState } from "react";

const FAQ_ITEMS = [
  {
    q: "What is Cert Planner?",
    a: "A catalogue of data and AI certifications from the major vendors. Browse them on the map, group them by vendor or by job role, put together your own plan and find training material for each one.",
  },
  {
    q: "How do I read the map?",
    a: "Each circle is a certification; bigger circles are higher levels. Clusters follow the \"Group by\" switch. The circle colour shows the other dimension: the role when grouped by vendor, the vendor when grouped by role. A dashed border marks a certification that is being retired, a dotted one a beta exam.",
  },
  {
    q: "What do the arrows mean?",
    a: "A solid arrow means the vendor requires the first certification before the second. A dashed arrow is a recommended path: either the vendor recommends it, or it is the next lower level of the same track. Recommended paths are a judgment, not a rule.",
  },
  {
    q: "Which certifications are included?",
    a: "Proctored certifications about data engineering, analytics, data science, machine learning, generative AI, data architecture and running data platforms. Badges, micro-credentials and general cloud, security or networking certifications are left out, and so are retired exams.",
  },
  {
    q: "How current is the data?",
    a: "Every entry was checked against the vendor's own site; the date is shown at the bottom of the detail panel. Vendors change prices and retire exams often, so follow the link to the official page before you book.",
  },
  {
    q: "How does the plan work?",
    a: "Select a certification and choose \"Add to plan\". Set a status and a target date for each item. The plan warns you when a required prerequisite is missing or scheduled too late, and adds up the remaining exam fees.",
  },
  {
    q: "Where is my plan stored?",
    a: "Only in this browser. There are no accounts. Use Export and Import in the plan panel to move it to another browser or device.",
  },
  {
    q: "What can I ask the assistant?",
    a: "Which certifications fit a role or a vendor, how they compare, what to take first, and where to find training material. It reads the catalogue but cannot change it or your plan.",
  },
];

export function FaqModal() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="absolute top-5 right-5 z-20 w-8 h-8 rounded-full bg-[#252838]/80 border border-[#252838] text-[#666] hover:text-white hover:border-[#3b82f6] flex items-center justify-center transition-colors"
        title="Help / FAQ"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60"
          onClick={() => setIsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Frequently asked questions"
            className="w-[520px] max-h-[80vh] bg-[#161822] border border-[#252838] rounded-xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#252838] shrink-0">
              <h2 className="text-base font-semibold text-white">
                Frequently Asked Questions
              </h2>
              <button
                onClick={() => setIsOpen(false)}
                className="text-[#666] hover:text-white text-xl leading-none"
              >
                x
              </button>
            </div>

            {/* FAQ list */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {FAQ_ITEMS.map((item, i) => (
                <div key={i}>
                  <h3 className="text-sm font-medium text-[#e0e0e0] mb-1">
                    {item.q}
                  </h3>
                  <p className="text-sm text-[#888] leading-relaxed">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
