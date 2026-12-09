import { defineConfig } from "cypress";
import {
  createPaidCheckoutOrder,
  ensurePendingRegistrationForTest,
  resetB2bGuestUser,
  resetDatabaseForTests,
  setEmailVerificationToken,
  assertOrderNotificationEmailLog,
  type CreatePaidCheckoutOrderInput,
} from "./cypress/plugins/db-tasks";
import { readRootEnvValue } from "./lib/root-env";

function envFromRoot(key: string): string {
  return process.env[key] ?? readRootEnvValue(key) ?? "";
}

function envFlag(key: string, defaultValue: boolean): boolean {
  const raw = process.env[key] ?? readRootEnvValue(key) ?? "";
  if (raw === "") return defaultValue;
  return raw === "1" || raw.toLowerCase() === "true" || raw.toLowerCase() === "yes";
}

/**
 * The site must be opened on the same host as the backend, or the session
 * cookies set by the backend (admin / customer) are not sent back. Local dev
 * reaches the backend on <host>:3005, so the site is <host>:3006. Override
 * with CYPRESS_BASE_URL; anything else falls back to localhost.
 */
function resolveBaseUrl(): string {
  const explicit = (process.env.CYPRESS_BASE_URL ?? "").trim();
  if (explicit) return explicit;
  try {
    const backend = new URL(envFromRoot("NEXT_PUBLIC_BACKEND_URL") || "http://localhost:3005");
    if (backend.port === "3005") {
      backend.port = "3006";
      return backend.origin;
    }
  } catch {
    // invalid URL: use the default below
  }
  return "http://localhost:3006";
}

export default defineConfig({
  env: {
    infoEmail: envFromRoot("NEXT_PUBLIC_INFO_EMAIL"),
    b2bEmail: envFromRoot("NEXT_PUBLIC_B2B_EMAIL"),
    ordersNotificationTo: envFromRoot("ORDERS_NOTIFICATION_TO") || "orders@boxmag.eu",
    adminPassword: envFromRoot("ADMIN_PASSWORD") || "change-me-admin-password",
    backendUrl:
      envFromRoot("NEXT_PUBLIC_BACKEND_URL") || "http://localhost:3005",
    resetDbBeforeTests: envFlag("CYPRESS_RESET_DB", true),
    // NEXT_PUBLIC_APP_ENV=development prefills forms (lib/app-env.ts).
    devAutofill: ["development", "dev"].includes(
      envFromRoot("NEXT_PUBLIC_APP_ENV").trim().toLowerCase(),
    ),
  },
  e2e: {
    baseUrl: resolveBaseUrl(),
    viewportWidth: 1280,
    viewportHeight: 800,
    video: true,
    videoCompression: 32,
    videosFolder: "cypress/videos",
    screenshotOnRunFailure: true,
    specPattern: "cypress/e2e/**/*.cy.{ts,tsx}",
    supportFile: "cypress/support/e2e.ts",
    setupNodeEvents(on, config) {
      on("before:run", async () => {
        if (config.env.resetDbBeforeTests === true) {
          await resetDatabaseForTests();
        } else {
          console.log("[cypress] Skipping database reset (resetDbBeforeTests=false).");
        }
      });

      on("task", {
        resetDatabase() {
          return resetDatabaseForTests();
        },
        resetB2bGuestUser(email: string) {
          return resetB2bGuestUser(email);
        },
        createPaidCheckoutOrder(input: CreatePaidCheckoutOrderInput) {
          return createPaidCheckoutOrder(input);
        },
        setEmailVerificationToken(options: { email: string; token: string }) {
          return setEmailVerificationToken(options);
        },
        ensurePendingRegistrationForTest(options: {
          email: string;
          password: string;
          token: string;
          firstName: string;
          surname: string;
          companyName: string;
          vatNumber: string;
          phone: string;
        }) {
          return ensurePendingRegistrationForTest(options);
        },
        assertOrderNotificationEmailLog(options: {
          orderId: number;
          mustIncludeRecipient?: string;
        }) {
          return assertOrderNotificationEmailLog(options);
        },
      });
    },
  },
});
