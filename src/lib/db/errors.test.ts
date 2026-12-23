import { describe, expect, it } from "vitest";
import { dbError } from "./errors";

describe("dbError", () => {
  it("keeps the Supabase code and message readable in logs", () => {
    const error = dbError({ code: "42883", message: "function reserve_intake_request does not exist" });
    expect(String(error)).toBe("Error: database error 42883: function reserve_intake_request does not exist");
  });
});
