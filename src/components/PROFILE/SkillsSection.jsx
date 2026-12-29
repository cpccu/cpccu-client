import { Sparkles } from "lucide-react";
import { EmptyState, SectionCard } from "./SectionCard";

const LEVEL_BADGE_STYLES = {
  Expert: "border border-emerald-200 bg-emerald-100 text-emerald-800",
  Intermediate: "border border-blue-200 bg-blue-100 text-blue-800",
  Learning: "border border-amber-200 bg-amber-100 text-amber-800",
};

export function SkillsSection({ skillGroups, editMode, onAddSkill, onRemoveSkill, newSkill, setNewSkill }) {
  return (
    <SectionCard title="Skills" icon={Sparkles} id="skills">
      {skillGroups.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No skills listed yet"
          description="Skills will appear here once this member adds them to their profile."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {skillGroups.map((group) => {
            const badgeStyle =
              LEVEL_BADGE_STYLES[group.level] ||
              "border border-border bg-accent text-accent-foreground";
            return (
              <div key={group.level || group.category} className="rounded-lg border border-border p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeStyle}`}>
                      {group.level}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      {group.skills.length} {group.skills.length === 1 ? "skill" : "skills"}
                    </span>
                  </div>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {group.skills.map((skill, idx) => (
                    <li
                      key={`${skill}-${idx}`}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
                    >
                      {skill}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {editMode && (
        <div className="mt-6 pt-6 border-t border-border flex flex-col gap-3">
          <input
            value={newSkill.skillName}
            onChange={(e) => setNewSkill({ ...newSkill, skillName: e.target.value })}
            placeholder="Skill name (e.g., React)"
            className="w-full px-4 py-2 bg-muted border border-border rounded-xl text-sm outline-none focus:border-blue-400 transition-colors"
          />
          <input
            value={newSkill.experience}
            onChange={(e) => setNewSkill({ ...newSkill, experience: e.target.value })}
            placeholder="Experience (e.g., 2+ years)"
            className="w-full px-4 py-2 bg-muted border border-border rounded-xl text-sm outline-none focus:border-blue-400 transition-colors"
          />
          <button
            onClick={onAddSkill}
            className="w-full px-4 py-2 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-colors"
          >
            + Add Skill
          </button>
        </div>
      )}
    </SectionCard>
  );
}
