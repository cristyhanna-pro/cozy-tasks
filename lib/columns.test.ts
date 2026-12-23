import { describe, it, expect } from "vitest";
import { columnsFor } from "./columns";

describe("columnsFor", () => {
  it("keeps 2 on phones and grows to 4 on wide screens", () => {
    expect(columnsFor(0)).toBe(2);
    expect(columnsFor(360)).toBe(2);
    expect(columnsFor(650)).toBe(3);
    expect(columnsFor(820)).toBe(4);
    expect(columnsFor(3000)).toBe(4);
    expect(columnsFor(650, 200, 3)).toBe(3);
  });
});
