"use client";

import { useState } from "react";
import PreviousCommitteeData from "@/data/PreviousCommittee.json";
import { FaChevronDown } from "react-icons/fa";
import { optimizeImageUrl } from "@/lib/image-url";

export default function PreviousCommittee({ data = PreviousCommitteeData }) {
  const [expandedYear, setExpandedYear] = useState(null);

  const toggleYear = (year) => {
    setExpandedYear(expandedYear === year ? null : year);
  };

  return (
    <main className="bg-white py-16 md:py-20">
      {/* Header Section */}
      <section className="padding mb-12">
        <div className="text-center mb-8">
          <p className="text-header font-mono text-sm font-semibold mb-2 tracking-wide uppercase">
            // our legacy
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3">
            Previous Committees
          </h2>
          <p className="text-gray-500 max-w-2xl mx-auto">
            Meet the dedicated leaders who have guided CPCCU through the years. 
            Their contributions have shaped the foundation of our community.
          </p>
        </div>
      </section>

      {/* Timeline Accordion */}
      <section className="padding">
        <div className="max-w-7xl mx-auto space-y-6">
          {data.map((yearData, index) => (
            <div
              key={index}
              className="border border-gray-200 rounded-2xl overflow-hidden hover:border-header/50 transition-all duration-300 shadow-sm"
            >
              {/* Year Header */}
              <button
                onClick={() => toggleYear(yearData.year)}
                className="w-full bg-gradient-to-r from-header/5 to-blue-50 hover:from-header/10 hover:to-blue-100 px-4 sm:px-8 py-4 sm:py-6 flex items-center justify-between transition-all duration-300 gap-3"
              >
                <div className="flex items-center gap-3 sm:gap-6 min-w-0">
                  <div className="w-16 sm:w-24 h-14 sm:h-20 shrink-0 rounded-xl sm:rounded-2xl bg-header/20 flex items-center justify-center">
                    <span className="text-header font-bold text-sm sm:text-lg">
                      {yearData.startYear || String(yearData.year || "").split("-")[0]}
                    </span>
                  </div>
                  <div className="text-left min-w-0">
                    <p className="text-lg sm:text-2xl font-bold text-gray-900 truncate">{yearData.year}</p>
                    <p className="text-xs sm:text-base text-gray-500">
                      {yearData.members?.length
                        ? `${yearData.members.length} members`
                        : "No members listed"}
                    </p>
                  </div>
                </div>
                <FaChevronDown
                  className={`text-header shrink-0 transition-transform duration-300 ${
                    expandedYear === yearData.year ? "rotate-180" : ""
                  }`}
                  size={20}
                />
              </button>

              {/* Members Grid - Expandable */}
              {expandedYear === yearData.year && (
                <div className="bg-gray-50 px-4 sm:px-8 py-6 sm:py-12 border-t border-gray-200">
                  {yearData.members?.length ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-10">
                      {yearData.members.map((member, memberIndex) => (
                        <div
                          key={memberIndex}
                          className="bg-white rounded-2xl shadow-md hover:shadow-xl border border-gray-100 hover:border-header/30 transition-all duration-500 overflow-hidden group"
                        >
                          {/* Top accent bar */}
                          <div className="h-2 w-full bg-gradient-to-r from-header to-blue-400" />

                          <div className="p-5 sm:p-8 flex flex-col items-center gap-4 sm:gap-6 text-center">
                            {/* Avatar */}
                            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden ring-4 ring-header/10 group-hover:ring-header/40 transition-all duration-500 shadow-inner shrink-0">
                              <img
                                src={optimizeImageUrl(member?.avatar || member?.img, { width: 500 }) || "/assets/avatar/default-avatar.png"}
                                alt={member?.fullName || member?.name || "Committee Member"}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
                                onError={(e) => {
                                  e.currentTarget.src = "/assets/avatar/default-avatar.png";
                                }}
                              />
                            </div>

                            {/* Info */}
                            <div className="space-y-2">
                              <h3 className="font-extrabold text-gray-900 text-xl capitalize group-hover:text-header transition-colors duration-300">
                                {member?.fullName}
                              </h3>
                              <div className="inline-block bg-header/10 text-header text-sm font-bold px-4 py-1.5 rounded-full border border-header/20">
                                {member?.position}
                              </div>
                            </div>

                            {/* Email */}
                            <a
                              href={`mailto:${member?.email}`}
                              className="text-sm font-medium text-gray-500 hover:text-header transition-colors duration-300 flex items-center gap-2 group/email"
                              title={member?.email}
                            >
                              <span className="truncate max-w-[200px]">{member?.email}</span>
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500">
                      No members are listed for this committee yet.
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Legacy Section */}
      <section className="padding mt-16 bg-gradient-to-r from-header/5 to-blue-50 rounded-2xl py-12 text-center">
        <h3 className="text-2xl font-bold text-gray-900 mb-3">
          A Legacy of Leadership
        </h3>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Each committee has contributed to building a stronger CPCCU community. 
          Their dedication, innovation, and hard work continue to inspire the current 
          and future leaders of our organization.
        </p>
      </section>
    </main>
  );
}
