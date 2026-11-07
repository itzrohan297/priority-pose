import { describe, it, expect } from "vitest";
import { cn, slugify, truncate, formatCount, debounce } from "../../src/lib/utils";

describe("cn utility", () => {
  it("should merge class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("should handle conditional classes", () => {
    expect(cn("foo", false && "bar", "baz")).toBe("foo baz");
  });

  it("should merge tailwind conflicting classes", () => {
    const result = cn("text-red-500", "text-blue-500");
    expect(result).toBe("text-blue-500");
  });
});

describe("slugify", () => {
  it("should convert to lowercase", () => {
    expect(slugify("Hello World")).toBe("hello-world");
  });

  it("should replace spaces with hyphens", () => {
    expect(slugify("my pose name")).toBe("my-pose-name");
  });

  it("should remove special characters", () => {
    expect(slugify("Pose!@#Name")).toBe("pose-name");
  });

  it("should handle multiple spaces", () => {
    expect(slugify("my   pose")).toBe("my-pose");
  });
});

describe("truncate", () => {
  it("should truncate long strings", () => {
    const result = truncate("Hello World", 8);
    expect(result).toBe("Hello...");
    expect(result.length).toBe(8);
  });

  it("should not truncate short strings", () => {
    expect(truncate("Hi", 10)).toBe("Hi");
  });

  it("should return exact length string unchanged", () => {
    expect(truncate("Hello", 5)).toBe("Hello");
  });
});

describe("formatCount", () => {
  it("should format millions", () => {
    expect(formatCount(1500000)).toBe("1.5M");
  });

  it("should format thousands", () => {
    expect(formatCount(2500)).toBe("2.5K");
  });

  it("should return small numbers as-is", () => {
    expect(formatCount(500)).toBe("500");
  });
});

describe("debounce", () => {
  it("should delay function execution", async () => {
    let callCount = 0;
    const debounced = debounce(() => callCount++, 50);
    debounced();
    debounced();
    debounced();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(callCount).toBe(1);
  });
});
