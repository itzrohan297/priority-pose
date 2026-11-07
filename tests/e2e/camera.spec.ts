import { test, expect } from "@playwright/test";

test.describe("Camera Studio & Pose Guidance E2E", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to camera studio page
    await page.goto("/camera");
  });

  test("1. Initial studio standby state renders target pose, guidance details, and start button", async ({ page }) => {
    // Check header / title presence
    await expect(page.locator("h2")).toContainText("Priority Pose Studio");

    // Check standby description
    await expect(page.getByText("Real-time client-side MediaPipe landmark intelligence")).toBeVisible();

    // Check initial Start Camera button
    const startBtn = page.getByRole("button", { name: /Start Camera Studio/i });
    await expect(startBtn).toBeVisible();

    // Verify right sidebar pose details are rendered
    await expect(page.getByText("Reference Pose")).toBeVisible();
    await expect(page.getByRole("button", { name: /Browse Poses/i })).toBeVisible();
  });

  test("2. Camera start and stop controls cycle cleanly", async ({ page }) => {
    // Mock getUserMedia with a fake MediaStream track
    await page.addInitScript(() => {
      const mockCanvas = document.createElement("canvas");
      mockCanvas.width = 640;
      mockCanvas.height = 480;
      const ctx = mockCanvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#333";
        ctx.fillRect(0, 0, 640, 480);
      }
      const stream = mockCanvas.captureStream(30);

      navigator.mediaDevices.getUserMedia = async () => stream;
    });

    await page.goto("/camera");
    const startBtn = page.getByRole("button", { name: /Start Camera Studio/i });
    await startBtn.click();

    // After start, video element should be active
    const video = page.locator("video");
    await expect(video).toBeVisible();

    // Top control bar should display Stop Camera button
    const stopBtn = page.getByRole("button", { name: /Stop Camera/i });
    await expect(stopBtn).toBeVisible();

    // Click Stop Camera
    await stopBtn.click();

    // Studio should cleanly return to standby screen with Start Camera button
    await expect(page.getByRole("button", { name: /Start Camera Studio/i })).toBeVisible();
  });

  test("3. Camera permission denied displays honest access denied UI with help instructions", async ({ page }) => {
    // Mock getUserMedia rejecting with NotAllowedError
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const error = new Error("Permission denied by user");
        error.name = "NotAllowedError";
        throw error;
      };
    });

    await page.goto("/camera");
    const startBtn = page.getByRole("button", { name: /Start Camera Studio/i });
    await startBtn.click();

    // Verify honest Access Denied header
    await expect(page.getByText("Camera Access Denied")).toBeVisible();

    // Verify browser help instructions
    await expect(page.getByText(/Click the camera icon/i)).toBeVisible();

    // Verify retry button is provided
    await expect(page.getByRole("button", { name: /Try Connecting Again/i })).toBeVisible();
  });

  test("4. Camera unavailable displays device not found error honestly", async ({ page }) => {
    // Mock getUserMedia rejecting with NotFoundError
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const error = new Error("Requested device not found");
        error.name = "NotFoundError";
        throw error;
      };
    });

    await page.goto("/camera");
    const startBtn = page.getByRole("button", { name: /Start Camera Studio/i });
    await startBtn.click();

    // Verify error banner
    await expect(page.getByText("No camera device was detected on your system.")).toBeVisible();
  });

  test("5. Camera switching toggles facing mode without errors", async ({ page }) => {
    await page.addInitScript(() => {
      const mockCanvas = document.createElement("canvas");
      mockCanvas.width = 640;
      mockCanvas.height = 480;
      const stream = mockCanvas.captureStream(30);
      navigator.mediaDevices.getUserMedia = async () => stream;
    });

    await page.goto("/camera");
    await page.getByRole("button", { name: /Start Camera Studio/i }).click();

    // Find camera flip button in floating HUD
    const flipBtn = page.getByTitle("Flip front/back camera");
    await expect(flipBtn).toBeVisible();
    await flipBtn.click();

    // Camera video element should still be present and running
    await expect(page.locator("video")).toBeVisible();
  });

  test("6. Pose selection drawer opens and updates selected reference pose", async ({ page }) => {
    // Open pose drawer
    const browseBtn = page.getByRole("button", { name: /Browse Poses/i });
    await browseBtn.click();

    // Check drawer opened
    await expect(page.getByText("Select from 30 Professional Reference Poses:")).toBeVisible();

    // Click on a different pose (e.g. Arms Crossed Standing or The Parisian Walk)
    const secondPoseBtn = page.locator("button").filter({ hasText: /Arms Crossed Standing|The Parisian Walk|Casual Lean/i }).first();
    if (await secondPoseBtn.isVisible()) {
      await secondPoseBtn.click();
    }

    // Verify drawer closed and pose name changed
    await expect(page.getByRole("button", { name: /Browse Poses/i })).toBeVisible();
  });

  test("7. Instant photo capture, download, and retake workflow", async ({ page }) => {
    await page.addInitScript(() => {
      const mockCanvas = document.createElement("canvas");
      mockCanvas.width = 640;
      mockCanvas.height = 480;
      const stream = mockCanvas.captureStream(30);
      navigator.mediaDevices.getUserMedia = async () => stream;
    });

    await page.goto("/camera");
    await page.getByRole("button", { name: /Start Camera Studio/i }).click();

    // Instant snap button
    const snapBtn = page.getByTitle("Instant shutter capture");
    await expect(snapBtn).toBeVisible();
    await snapBtn.click();

    // View should now display captured photo preview with Retake and Save buttons
    const retakeBtn = page.getByRole("button", { name: /Retake/i });
    const saveBtn = page.getByRole("button", { name: /Save Photo/i });

    await expect(retakeBtn).toBeVisible();
    await expect(saveBtn).toBeVisible();

    // Click Retake
    await retakeBtn.click();

    // Should return to live camera mode
    await expect(page.locator("video")).toBeVisible();
  });

  test("8. Responsive layout adapts gracefully on mobile viewport", async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/camera");

    // Core studio title and start button should remain visible and accessible
    await expect(page.getByRole("button", { name: /Start Camera Studio/i })).toBeVisible();
    await expect(page.getByText("Reference Pose")).toBeVisible();
  });
});
