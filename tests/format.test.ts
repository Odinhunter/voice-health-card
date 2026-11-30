import { describe, expect, it } from "vitest";
import { medicineLabel, shownStrength } from "@/lib/format";

describe("a medicine's strength is said once", () => {
  it("drops the strength when the name already has it", () => {
    expect(medicineLabel({ name: "Dolo 650", strength: "650 mg" })).toBe("Dolo 650");
    expect(shownStrength("Thyronorm 50mcg", "50 mcg")).toBeNull();
  });

  it("keeps it otherwise", () => {
    expect(medicineLabel({ name: "Amlodipine", strength: "5 mg" })).toBe("Amlodipine 5\u00a0mg");
    expect(medicineLabel({ name: "Telma 40", strength: "80 mg" })).toBe("Telma 40 80\u00a0mg");
    expect(shownStrength("Augmentin 625", "6.25 mg")).toBe("6.25 mg");
    expect(medicineLabel({ name: "Pan-D", strength: null })).toBe("Pan-D");
  });
});
