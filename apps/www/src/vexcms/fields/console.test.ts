import * as LucideIcons from "lucide-react"
import { describe, expect, it } from "vitest"

import { channelField, checklistIconField, LUCIDE_CHECKLIST_ICONS, procLabelField } from "./console"

describe("LUCIDE_CHECKLIST_ICONS", () => {
  it("names only real lucide-react exports", () => {
    for (const name of LUCIDE_CHECKLIST_ICONS) {
      expect((LucideIcons as Record<string, unknown>)[name], `lucide-react has no export named "${name}"`).toBeDefined()
    }
  })

  it("includes every icon PROMPT Part D.5 names for the checklist points", () => {
    const required = [
      "Braces",
      "Blocks",
      "KeyRound",
      "GitBranch",
      "Activity",
      "Users",
      "Palette",
      "Route",
      "Layers",
      "ShieldX",
      "UserRound",
      "Eye",
    ]
    for (const name of required) {
      expect(LUCIDE_CHECKLIST_ICONS).toContain(name)
    }
  })

  it("has no duplicate names", () => {
    expect(new Set(LUCIDE_CHECKLIST_ICONS).size).toBe(LUCIDE_CHECKLIST_ICONS.length)
  })
})

describe("checklistIconField", () => {
  it("builds one select option per LUCIDE_CHECKLIST_ICONS entry", () => {
    const field = checklistIconField()
    expect(field.options?.map((option) => option.value)).toEqual([...LUCIDE_CHECKLIST_ICONS])
  })

  it("wraps a default value in the select's array shape", () => {
    const field = checklistIconField({ defaultValue: "Braces" })
    expect(field.defaultValue).toEqual(["Braces"])
  })
})

describe("procLabelField / channelField", () => {
  it("are plain text fields, so they carry whatever an editor types", () => {
    expect(procLabelField({ defaultValue: "Your config" }).defaultValue).toBe("Your config")
    expect(channelField({ defaultValue: "CH 04" }).defaultValue).toBe("CH 04")
  })
})
