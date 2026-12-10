"use client";

import { Fragment, useActionState } from "react";
import { updateProfile } from "@/app/actions";
import { SubmitButton } from "@/app/submit-button";
import { Input } from "@/components/ui/input";
import type { Court, Profile } from "@/lib/core";

const SELECT = "h-8 w-full rounded-lg border border-input bg-transparent px-2 text-base md:text-sm";

/** Edits the viewer's own profile; `courts` are the home Court choices. */
export function ProfileForm({ profile, courts }: { profile: Profile; courts: Pick<Court, "id" | "name">[] }) {
  const [state, action] = useActionState(updateProfile, null);
  return (
    <form action={action} className="mt-3 space-y-3">
      {/* React resets the form after saving, and a <select> resets to the value it mounted with, not
          the one just saved; remounting the fields on each saved profile makes that the saved one. */}
      <Fragment key={[profile.displayName, profile.position, profile.skill, profile.homeCourt?.id].join("|")}>
        <label className="block space-y-1 text-sm">
          <span>Display name</span>
          <Input name="displayName" required maxLength={64} defaultValue={profile.displayName} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-sm">
            <span>Position</span>
            <select name="position" defaultValue={profile.position ?? ""} className={SELECT}>
              <option value="">Not set</option>
              <option value="guard">Guard</option>
              <option value="forward">Forward</option>
              <option value="center">Center</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span>Skill</span>
            <select name="skill" defaultValue={profile.skill ?? ""} className={SELECT}>
              <option value="">Not set</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
        </div>
        <label className="block space-y-1 text-sm">
          <span>Home Court</span>
          <select name="homeCourtId" defaultValue={profile.homeCourt?.id ?? ""} className={SELECT}>
            <option value="">None</option>
            {courts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </Fragment>
      {/* Always mounted so screen readers announce the result. */}
      <p role="status" className="text-sm empty:hidden">
        {state && "ok" in state && "Profile saved."}
        {state && "error" in state && <span className="text-destructive">Enter a display name of 1–64 characters.</span>}
      </p>
      <SubmitButton pendingLabel="Saving…">Save profile</SubmitButton>
    </form>
  );
}
