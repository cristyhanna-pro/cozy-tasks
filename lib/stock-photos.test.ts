import { describe, expect, it } from "vitest";
import { isOwnStockPhotoPath, newStockPhotoPath } from "./stock-photos";

const user = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const id = "33333333-3333-4333-8333-333333333333";

describe("stock photo paths", () => {
  it("builds {user}/{uuid}.jpg", () => {
    expect(newStockPhotoPath(user, id)).toBe(`${user}/${id}.jpg`);
    expect(isOwnStockPhotoPath(newStockPhotoPath(user, id), user)).toBe(true);
  });
  it.each([
    `${other}/${id}.jpg`,
    `${user}/../${other}/${id}.jpg`,
    `../${user}/${id}.jpg`,
    `${user}/${id}`,
    `${user}/sub/${id}.jpg`,
    `${user}/${id}.jpg/x`,
    `${user}/x.jpg`,
  ])("rejects %s", (path) => {
    expect(isOwnStockPhotoPath(path, user)).toBe(false);
  });
});
