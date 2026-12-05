import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createUserSessionToken } from "../config/user-auth";
import { USER_COOKIE_NAME } from "../config/user-auth";

const {
  queryMock,
  executeMock,
  getConnectionMock,
  isOrderEmailTransportConfiguredMock,
  sendOrderCreationEmailsMock,
  sendOrderOfferEmailToCustomerMock,
  getOrderAttachmentFromMinioMock,
  removeOrderAttachmentFromMinioMock,
} = vi.hoisted(() => ({
  removeOrderAttachmentFromMinioMock: vi.fn(async () => undefined),
  queryMock: vi.fn(),
  executeMock: vi.fn(),
  getConnectionMock: vi.fn(),
  isOrderEmailTransportConfiguredMock: vi.fn(() => true),
  sendOrderCreationEmailsMock: vi.fn(async () => ({
    notification: true,
    customerConfirmation: true,
    errors: [],
  })),
  sendOrderOfferEmailToCustomerMock: vi.fn(async () => undefined),
  getOrderAttachmentFromMinioMock: vi.fn(async () => ({
    buffer: Buffer.from("sample attachment"),
    contentType: "application/pdf",
    size: 17,
  })),
}));

vi.mock("../db/mysql", () => ({
  mysqlPool: {
    query: queryMock,
    execute: executeMock,
    getConnection: getConnectionMock,
  },
}));

vi.mock("../services/email", () => ({
  isOrderEmailTransportConfigured: isOrderEmailTransportConfiguredMock,
  getOrderOfferSenderOptions: vi.fn(() => [
    { key: "orders", email: "orders@example.com", label: "Orders" },
  ]),
  resolveDefaultOrderOfferFromKey: vi.fn(() => "orders"),
  sendOrderCreationEmails: sendOrderCreationEmailsMock,
  sendOrderOfferEmailToCustomer: sendOrderOfferEmailToCustomerMock,
}));

vi.mock("../services/minio", () => ({
  uploadOrderAttachmentToMinio: vi.fn(async () => ({
    objectName: "orders/attachments/test.pdf",
  })),
  getOrderAttachmentFromMinio: getOrderAttachmentFromMinioMock,
  removeOrderAttachmentFromMinio: removeOrderAttachmentFromMinioMock,
  parseOrderAttachmentObjectNameFromUrl: vi.fn(
    (attachmentUrl: string) => {
      const marker = "/orders/attachments/";
      const index = attachmentUrl.indexOf(marker);
      if (index < 0) return null;
      return attachmentUrl.slice(index + 1);
    },
  ),
}));

import { app } from "../app";
import { getOrderAttachmentFromMinio } from "../services/minio";

/** Every field `POST /api/orders` requires, so tests can vary one at a time. */
function validCreateOrderPayload() {
  return {
    boxTypeName: "Standard Box",
    cardboardType: "3 straturi",
    cardboardColour: "Maro",
    boxPrint: "Fara print",
    sizeType: "Standard",
    transport: "Curier",
    quantity: 100,
    message: "Test order",
    acceptedTerms: true,
    firstName: "Ion",
    surname: "Popescu",
    companyName: "Test SRL",
    email: "customer@example.com",
    phone: "0700000000",
    address: "Str. Test 1",
    postcode: "010101",
    city: "Bucuresti",
    country: "Romania",
  };
}

describe("orders routes", () => {
  beforeEach(() => {
    queryMock.mockReset();
    // Safe default: any query not explicitly stubbed returns an empty result set
    // instead of undefined, so adding a new query to a route can't crash unrelated
    // tests with a destructure-of-undefined 500. Per-test mockResolvedValueOnce wins.
    queryMock.mockResolvedValue([[]]);
    executeMock.mockReset();
    getOrderAttachmentFromMinioMock.mockReset();
    getOrderAttachmentFromMinioMock.mockResolvedValue({
      buffer: Buffer.from("sample attachment"),
      contentType: "application/pdf",
      size: 17,
    });
    sendOrderCreationEmailsMock.mockReset();
    sendOrderCreationEmailsMock.mockResolvedValue({
      notification: true,
      customerConfirmation: true,
      errors: [],
    });
    isOrderEmailTransportConfiguredMock.mockReset();
    isOrderEmailTransportConfiguredMock.mockReturnValue(true);
    sendOrderOfferEmailToCustomerMock.mockReset();
    process.env.ADMIN_PASSWORD = "test-admin-password";
    process.env.USER_SESSION_SECRET = "test-user-session-secret";
  });

  function adminCookieHeader(): Promise<string> {
    return import("../config/admin-auth").then(
      ({ createAdminSessionToken }) =>
        `boxmag-admin-session=${createAdminSessionToken("test-admin-password")}`,
    );
  }

  it("returns 401 for invalid status transition without admin auth", async () => {
    const response = await request(app)
      .patch("/api/orders/12/status")
      .send({ status: "unknown-status" });

    expect(response.status).toBe(401);
  });

  it("returns 400 for invalid status transition payload when admin", async () => {
    const { createAdminSessionToken } = await import("../config/admin-auth");
    const adminCookie = `boxmag-admin-session=${createAdminSessionToken("test-admin-password")}`;

    const response = await request(app)
      .patch("/api/orders/12/status")
      .set("Cookie", adminCookie)
      .send({ status: "unknown-status" });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(response.body.message).toContain("Invalid order status value");
  });

  it("returns 400 for legacy done status when admin", async () => {
    const { createAdminSessionToken } = await import("../config/admin-auth");
    const adminCookie = `boxmag-admin-session=${createAdminSessionToken("test-admin-password")}`;

    const response = await request(app)
      .patch("/api/orders/12/status")
      .set("Cookie", adminCookie)
      .send({ status: "done" });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(response.body.message).toContain("Invalid order status value");
  });

  it("returns 400 when create order payload is missing required fields", async () => {
    const response = await request(app).post("/api/orders").send({
      boxTypeName: "Standard Box",
      quantity: 100,
    });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(response.body.message).toContain("Invalid order payload");
  });

  it("returns 400 when create order quantity is negative", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({ ...validCreateOrderPayload(), quantity: -500 });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(response.body.message).toContain("Invalid order payload");
  });

  it("returns 400 when create order quantity is zero", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({ ...validCreateOrderPayload(), quantity: 0 });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
  });

  it("returns 400 when create order quantity is a negative numeric string", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({ ...validCreateOrderPayload(), quantity: "-500" });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
  });

  it("returns 400 when create order dimensions are negative", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({ ...validCreateOrderPayload(), lengthMm: -10, widthMm: 200, heightMm: 300 });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(response.body.message).toContain("Dimensions must be at least 1 mm");
  });

  it("returns 400 when create order boxTypeId is negative", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({ ...validCreateOrderPayload(), boxTypeId: -3 });

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(response.body.message).toContain("Invalid boxTypeId");
  });

  it("returns order attachment for authorized account email", async () => {
    const userEmail = "customer@example.com";
    const token = createUserSessionToken(7, userEmail);
    if (!token) throw new Error("Failed to create user session token");

    queryMock.mockResolvedValueOnce([
      [
        {
          id: 12,
          attachment_name: "specs.pdf",
          attachment_object_name: "orders/attachments/specs.pdf",
          attachment_url: "http://localhost:9000/bucket/orders/attachments/specs.pdf",
        },
      ],
    ]);

    const response = await request(app)
      .get("/api/orders/12/attachment")
      .query({ email: userEmail })
      .set("Cookie", `${USER_COOKIE_NAME}=${token}`);

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("application/pdf");
    expect(response.headers["content-disposition"]).toContain("specs.pdf");
    expect(Buffer.from(response.body).toString()).toBe("sample attachment");
    expect(getOrderAttachmentFromMinio).toHaveBeenCalledWith(
      "orders/attachments/specs.pdf",
    );
  });

  it("loads legacy attachment via MinIO SDK when only public URL is stored", async () => {
    const userEmail = "customer@example.com";
    const token = createUserSessionToken(7, userEmail);
    if (!token) throw new Error("Failed to create user session token");

    queryMock.mockResolvedValueOnce([
      [
        {
          id: 15,
          attachment_name: "legacy.pdf",
          attachment_object_name: null,
          attachment_url:
            "http://localhost:9000/boxmag4-images/orders/attachments/legacy.pdf",
        },
      ],
    ]);

    const response = await request(app)
      .get("/api/orders/15/attachment")
      .query({ email: userEmail })
      .set("Cookie", `${USER_COOKIE_NAME}=${token}`);

    expect(response.status).toBe(200);
    expect(getOrderAttachmentFromMinio).toHaveBeenCalledWith(
      "orders/attachments/legacy.pdf",
    );
    expect(Buffer.from(response.body).toString()).toBe("sample attachment");
  });

  it("links business order to user when the session email matches the order email (INV-GUEST-LINK)", async () => {
    const token = createUserSessionToken(7, "customer@example.com");
    if (!token) throw new Error("Failed to create user session token");
    executeMock
      .mockResolvedValueOnce([[{ id: 7 }]])
      .mockResolvedValueOnce([{ insertId: 42, affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const connectionExecute = vi
      .fn()
      .mockResolvedValueOnce([{ insertId: 42, affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);
    const connection = {
      beginTransaction: vi.fn(async () => undefined),
      execute: connectionExecute,
      commit: vi.fn(async () => undefined),
      rollback: vi.fn(async () => undefined),
      release: vi.fn(),
    };
    getConnectionMock.mockResolvedValueOnce(connection);

    const payload = {
      boxTypeName: "Boxfix",
      cardboardType: "B",
      cardboardColour: "Brown",
      boxPrint: "No print",
      sizeType: "Custom",
      transport: "Pallet",
      quantity: 500,
      message: "Test order",
      acceptedTerms: true,
      firstName: "Demo",
      surname: "User",
      companyName: "Boxmag SRL",
      email: "customer@example.com",
      phone: "+40700000000",
      address: "Str. Test 1",
      postcode: "010101",
      city: "Bucharest",
      country: "RO",
      accountEmail: "customer@example.com",
    };

    const response = await request(app)
      .post("/api/orders")
      .set("Cookie", `${USER_COOKIE_NAME}=${token}`)
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.ok).toBe(true);
    expect(response.body.data.emailsSent).toEqual({
      notification: true,
      customerConfirmation: true,
    });
    expect(sendOrderCreationEmailsMock).toHaveBeenCalledTimes(1);
    expect(connectionExecute).toHaveBeenCalled();
    const insertArgs = connectionExecute.mock.calls[0]?.[1] as unknown[];
    expect(insertArgs?.[0]).toBe(7);
  });

  it("ignores client accountEmail without a matching session (INV-GUEST-LINK)", async () => {
    const connectionExecute = vi
      .fn()
      .mockResolvedValueOnce([{ insertId: 43, affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);
    getConnectionMock.mockResolvedValueOnce({
      beginTransaction: vi.fn(async () => undefined),
      execute: connectionExecute,
      commit: vi.fn(async () => undefined),
      rollback: vi.fn(async () => undefined),
      release: vi.fn(),
    });

    const response = await request(app)
      .post("/api/orders")
      .send({
        ...validCreateOrderPayload(),
        email: "victim@example.com",
        accountEmail: "victim@example.com",
      });

    expect(response.status).toBe(201);
    const insertArgs = connectionExecute.mock.calls[0]?.[1] as unknown[];
    expect(insertArgs?.[0]).toBeNull();
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("serves an HTML attachment as a sandboxed download, never inline", async () => {
    getOrderAttachmentFromMinioMock.mockResolvedValueOnce({
      buffer: Buffer.from("<script>alert(1)</script>"),
      contentType: "text/html",
      size: 25,
    });
    queryMock.mockResolvedValueOnce([
      [
        {
          id: 12,
          attachment_name: "invoice.html",
          attachment_object_name: "orders/attachments/invoice.html",
          attachment_url: null,
        },
      ],
    ]);

    const response = await request(app)
      .get("/api/orders/12/attachment")
      .set("Cookie", await adminCookieHeader());

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("application/octet-stream");
    expect(response.headers["content-disposition"]).toMatch(/^attachment;/);
    expect(response.headers["content-security-policy"]).toContain("sandbox");
  });

  it("serves SVG attachments as downloads", async () => {
    getOrderAttachmentFromMinioMock.mockResolvedValueOnce({
      buffer: Buffer.from("<svg onload=alert(1)>"),
      contentType: "image/svg+xml",
      size: 21,
    });
    queryMock.mockResolvedValueOnce([
      [
        {
          id: 12,
          attachment_name: "logo.svg",
          attachment_object_name: "orders/attachments/logo.svg",
          attachment_url: null,
        },
      ],
    ]);

    const response = await request(app)
      .get("/api/orders/12/attachment")
      .set("Cookie", await adminCookieHeader());

    expect(response.headers["content-type"]).toContain("application/octet-stream");
    expect(response.headers["content-disposition"]).toMatch(/^attachment;/);
  });

  it("keeps PDF attachments viewable inline", async () => {
    queryMock.mockResolvedValueOnce([
      [
        {
          id: 12,
          attachment_name: "specs.pdf",
          attachment_object_name: "orders/attachments/specs.pdf",
          attachment_url: null,
        },
      ],
    ]);

    const response = await request(app)
      .get("/api/orders/12/attachment")
      .set("Cookie", await adminCookieHeader());

    expect(response.headers["content-type"]).toContain("application/pdf");
    expect(response.headers["content-disposition"]).toMatch(/^inline;/);
  });

  it("returns guest B2B order for authenticated user after account creation", async () => {
    const userEmail = "cypress.b2b@example.com";
    const token = createUserSessionToken(99, userEmail);
    if (!token) throw new Error("Failed to create user session token");

    queryMock.mockResolvedValueOnce([
      [
        {
          id: 128,
          box_type_name: "Standard Boxes",
          cardboard_type: "B Wave",
          cardboard_colour: "Brown On Both Side",
          box_print: "No Color",
          length_mm: 400,
          width_mm: 300,
          height_mm: 200,
          size_type: "Internal Size - mm",
          transport: "Own",
          quantity: 500,
          attachment_name: null,
          attachment_object_name: null,
          attachment_url: null,
          message: "Cypress B2B full flow test.",
          items_json: null,
          status: "new",
          payment_status: null,
          stripe_session_id: null,
          total_amount_cents: null,
          subtotal_cents: null,
          vat_percent: null,
          vat_cents: null,
          shipping_cents: null,
          shipping_method: null,
          shipping_eta: null,
          offer_sent_at: null,
          offer_sent_from: null,
          currency: null,
          created_at: "2026-07-15T09:00:00.000Z",
          first_name: "Ion",
          surname: "Popescu",
          company_name: "Boxmag Demo SRL",
          email: userEmail,
          phone: "+40799111222",
          city: "Bucuresti",
          country: "RO",
        },
      ],
    ]);

    const response = await request(app)
      .get("/api/orders")
      .query({ email: userEmail })
      .set("Cookie", `${USER_COOKIE_NAME}=${token}`);

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].orderNumber).toBe("ORD-0128");
    expect(response.body.data[0].email).toBe(userEmail);
    expect(queryMock).toHaveBeenCalledWith(
      expect.stringContaining("LOWER(c.email) = ?"),
      [userEmail, userEmail],
    );
    // Abandoned card checkouts are hidden from the customer's order list.
    expect(String(queryMock.mock.calls[0]?.[0])).toContain("NOT (o.payment_status = 'failed'");
  });

  it("returns 401 for order listing without admin auth or email filter", async () => {
    const response = await request(app).get("/api/orders");
    expect(response.status).toBe(401);
  });

  it("returns order detail for admin without email filter (INV-AUTH-EMAIL-SCOPE)", async () => {
    const adminCookie = await adminCookieHeader();
    queryMock.mockResolvedValueOnce([
      [
        {
          id: 12,
          box_type_name: "Standard Box",
          cardboard_type: "B Wave",
          cardboard_colour: "Brown",
          box_print: "No print",
          length_mm: 100,
          width_mm: 80,
          height_mm: 60,
          size_type: "internal",
          transport: "Own",
          quantity: 100,
          attachment_name: null,
          attachment_object_name: null,
          attachment_url: null,
          message: "hello",
          items_json: null,
          status: "new",
          payment_status: "pending",
          stripe_session_id: null,
          total_amount_cents: null,
          subtotal_cents: null,
          vat_percent: null,
          vat_cents: null,
          shipping_cents: null,
          shipping_method: null,
          shipping_eta: null,
          offer_sent_at: null,
          offer_sent_from: null,
          currency: null,
          created_at: "2026-07-01T00:00:00.000Z",
          first_name: "Ana",
          surname: "Ionescu",
          company_name: "Boxmag SRL",
          vat_number: "RO123456",
          email: "ana@example.com",
          phone: "+40700000000",
          address: "Str. Fabricii 1, Hala 2",
          postcode: "010101",
          city: "Bucuresti",
          country: "RO",
        },
      ],
    ]);
    queryMock.mockResolvedValueOnce([[]]);

    const response = await request(app)
      .get("/api/orders/12")
      .set("Cookie", adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.data.orderNumber).toBe("ORD-0012");
    expect(response.body.data.email).toBe("ana@example.com");
    expect(response.body.data).toMatchObject({
      vatNumber: "RO123456",
      address: "Str. Fabricii 1, Hala 2",
      postcode: "010101",
      city: "Bucuresti",
    });
    expect(queryMock).toHaveBeenCalledWith(
      expect.stringContaining("WHERE o.id = ?"),
      [12],
    );
  });

  it("returns order detail scoped by matching user email (INV-AUTH-EMAIL-SCOPE)", async () => {
    const userEmail = "scoped@example.com";
    const token = createUserSessionToken(7, userEmail);
    queryMock.mockResolvedValueOnce([
      [
        {
          id: 44,
          box_type_name: "Custom",
          cardboard_type: "E Wave",
          cardboard_colour: "White",
          box_print: "1 color",
          length_mm: null,
          width_mm: null,
          height_mm: null,
          size_type: "external",
          transport: "Courier",
          quantity: 200,
          attachment_name: null,
          attachment_object_name: null,
          attachment_url: null,
          message: "",
          items_json: null,
          status: "in progress",
          payment_status: null,
          stripe_session_id: null,
          total_amount_cents: null,
          subtotal_cents: null,
          vat_percent: null,
          vat_cents: null,
          shipping_cents: null,
          shipping_method: null,
          shipping_eta: null,
          offer_sent_at: null,
          offer_sent_from: null,
          currency: null,
          created_at: "2026-07-02T00:00:00.000Z",
          first_name: "Ion",
          surname: "Pop",
          company_name: null,
          email: userEmail,
          phone: null,
          city: "Cluj",
          country: "RO",
        },
      ],
    ]);
    queryMock.mockResolvedValueOnce([[]]);

    const response = await request(app)
      .get("/api/orders/44")
      .query({ email: userEmail })
      .set("Cookie", `${USER_COOKIE_NAME}=${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(44);
    expect(queryMock).toHaveBeenCalledWith(
      expect.stringContaining("LOWER(c.email) = ?"),
      [44, userEmail, userEmail],
    );
  });

  it("returns 401 for order detail without admin or email scope", async () => {
    const response = await request(app).get("/api/orders/12");
    expect(response.status).toBe(401);
  });

  it("returns 404 when order detail is missing for admin", async () => {
    const adminCookie = await adminCookieHeader();
    queryMock.mockResolvedValueOnce([[]]);

    const response = await request(app)
      .get("/api/orders/999")
      .set("Cookie", adminCookie);

    expect(response.status).toBe(404);
    expect(response.body.message).toContain("Order not found");
  });

  it("returns 401 for attachment when email does not match session (INV-AUTH-EMAIL-SCOPE)", async () => {
    const response = await request(app)
      .get("/api/orders/12/attachment")
      .query({ email: "other@example.com" })
      .set("Cookie", `${USER_COOKIE_NAME}=${createUserSessionToken(7, "mine@example.com")}`);

    expect(response.status).toBe(401);
  });

  it("returns 401 for attachment without admin auth or email filter", async () => {
    const response = await request(app).get("/api/orders/12/attachment");
    expect(response.status).toBe(401);
  });

  it("lists all orders for an admin with no email filter", async () => {
    const adminCookie = await adminCookieHeader();
    queryMock.mockResolvedValueOnce([
      [
        {
          id: 5,
          box_type_name: "Standard Box",
          cardboard_type: "B Wave",
          cardboard_colour: "Brown",
          box_print: "No print",
          length_mm: null,
          width_mm: null,
          height_mm: null,
          size_type: "Custom",
          transport: "Own",
          quantity: 100,
          attachment_name: null,
          attachment_object_name: null,
          attachment_url: null,
          message: "",
          items_json: null,
          status: "new",
          payment_status: null,
          stripe_session_id: null,
          total_amount_cents: null,
          subtotal_cents: null,
          vat_percent: null,
          vat_cents: null,
          shipping_cents: null,
          shipping_method: null,
          shipping_eta: null,
          offer_sent_at: null,
          offer_sent_from: null,
          currency: null,
          created_at: "2026-07-01T00:00:00.000Z",
          first_name: "Ana",
          surname: "Ionescu",
          company_name: "Boxmag SRL",
          email: "admin-view@example.com",
          phone: "+40700000000",
          city: "Bucuresti",
          country: "RO",
        },
      ],
    ]);

    const response = await request(app)
      .get("/api/orders")
      .set("Cookie", adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.data).toHaveLength(1);
    expect(queryMock).toHaveBeenCalledWith(expect.stringContaining("FROM orders o"), []);
  });

  it("filters admin order list by status, payment status and search", async () => {
    const response = await request(app)
      .get("/api/orders")
      .query({ status: "new", paymentStatus: "paid", q: "ORD-0012" })
      .set("Cookie", await adminCookieHeader());

    expect(response.status).toBe(200);
    const [sql, params] = queryMock.mock.calls[0] ?? [];
    expect(String(sql)).toContain("o.status = ?");
    expect(String(sql)).toContain("o.payment_status = ?");
    expect(String(sql)).toContain("o.id = ? OR LOWER(c.email) LIKE ?");
    expect(params).toEqual(["new", "paid", 12, "%ord-0012%", "%ord-0012%", "%ord-0012%"]);
  });

  it("ignores unknown status filters and escapes LIKE wildcards", async () => {
    await request(app)
      .get("/api/orders")
      .query({ status: "deleted", q: "50%_off" })
      .set("Cookie", await adminCookieHeader());

    const [sql, params] = queryMock.mock.calls[0] ?? [];
    expect(String(sql)).not.toContain("o.status = ?");
    const escaped = String.raw`%50\%\_off%`;
    expect(params).toEqual([escaped, escaped, escaped]);
  });

  it("shows abandoned checkouts only with includeAbandoned=true", async () => {
    await request(app)
      .get("/api/orders")
      .query({ includeAbandoned: "true" })
      .set("Cookie", await adminCookieHeader());

    expect(String(queryMock.mock.calls[0]?.[0])).not.toContain("NOT (o.payment_status");
  });

  it("paginates with LIMIT/OFFSET and reports the total", async () => {
    queryMock
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([[{ total: 57 }]]);

    const response = await request(app)
      .get("/api/orders")
      .query({ page: "3", pageSize: "25" })
      .set("Cookie", await adminCookieHeader());

    expect(response.status).toBe(200);
    expect(response.body.meta).toEqual({ total: 57, page: 3, pageSize: 25 });
    const [sql, params] = queryMock.mock.calls[0] ?? [];
    expect(String(sql)).toContain("LIMIT ? OFFSET ?");
    expect(params).toEqual([25, 50]);
    expect(String(queryMock.mock.calls[1]?.[0])).toContain("COUNT(*) AS total");
  });

  it("caps pageSize at 100", async () => {
    queryMock.mockResolvedValueOnce([[]]).mockResolvedValueOnce([[{ total: 0 }]]);

    const response = await request(app)
      .get("/api/orders")
      .query({ page: "1", pageSize: "5000" })
      .set("Cookie", await adminCookieHeader());

    expect(response.body.meta.pageSize).toBe(100);
  });

  it("removes the uploaded attachment when the order insert fails", async () => {
    getConnectionMock.mockResolvedValueOnce({
      beginTransaction: vi.fn(async () => undefined),
      execute: vi.fn(async () => {
        throw new Error("db down");
      }),
      commit: vi.fn(async () => undefined),
      rollback: vi.fn(async () => undefined),
      release: vi.fn(),
    });

    const response = await request(app)
      .post("/api/orders")
      .send({
        ...validCreateOrderPayload(),
        attachmentName: "specs.pdf",
        attachmentBase64: Buffer.from("pdf").toString("base64"),
        attachmentMimeType: "application/pdf",
      });

    expect(response.status).toBe(500);
    expect(removeOrderAttachmentFromMinioMock).toHaveBeenCalledWith(
      "orders/attachments/test.pdf",
    );
  });

  it("returns configured offer senders for admin", async () => {
    const adminCookie = await adminCookieHeader();
    const response = await request(app)
      .get("/api/orders/offer-senders")
      .set("Cookie", adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.data).toEqual([
      { key: "orders", email: "orders@example.com", label: "Orders" },
    ]);
    expect(response.body.defaultKey).toBe("orders");
  });

  it("returns 401 for offer-senders without admin auth", async () => {
    const response = await request(app).get("/api/orders/offer-senders");
    expect(response.status).toBe(401);
  });

  it("returns 503 when sending an offer but email transport is not configured", async () => {
    const adminCookie = await adminCookieHeader();
    isOrderEmailTransportConfiguredMock.mockReturnValue(false);

    const response = await request(app)
      .post("/api/orders/12/send-offer")
      .set("Cookie", adminCookie)
      .send({ fromKey: "orders" });

    expect(response.status).toBe(503);
    expect(sendOrderOfferEmailToCustomerMock).not.toHaveBeenCalled();
  });

  it("sends an order offer email and records offer-sent metadata", async () => {
    const adminCookie = await adminCookieHeader();
    isOrderEmailTransportConfiguredMock.mockReturnValue(true);

    queryMock
      .mockResolvedValueOnce([
        [
          {
            id: 12,
            box_type_name: "Standard Box",
            cardboard_type: "B Wave",
            cardboard_colour: "Brown",
            box_print: "No print",
            length_mm: null,
            width_mm: null,
            height_mm: null,
            size_type: "Custom",
            transport: "Own",
            quantity: 100,
            attachment_name: null,
            attachment_object_name: null,
            attachment_url: null,
            message: "",
            items_json: null,
            status: "new",
            payment_status: null,
            total_amount_cents: null,
            subtotal_cents: null,
            vat_percent: null,
            vat_cents: null,
            shipping_cents: null,
            shipping_method: null,
            shipping_eta: null,
            offer_sent_at: null,
            offer_sent_from: null,
            currency: null,
            created_at: "2026-07-01T00:00:00.000Z",
            first_name: "Ana",
            surname: "Ionescu",
            company_name: "Boxmag SRL",
            email: "offer-target@example.com",
            phone: "+40700000000",
            city: "Bucuresti",
            country: "RO",
          },
        ],
      ])
      .mockResolvedValueOnce([
        [
          {
            offer_sent_at: "2026-07-19T10:00:00.000Z",
            offer_sent_from: "orders@example.com",
          },
        ],
      ]);
    executeMock.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .post("/api/orders/12/send-offer")
      .set("Cookie", adminCookie)
      .send({ fromKey: "orders", message: "Here is your offer" });

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.data.to).toBe("offer-target@example.com");
    expect(response.body.data.offerSentFrom).toBe("orders@example.com");
    expect(sendOrderOfferEmailToCustomerMock).toHaveBeenCalledTimes(1);
  });

  it("returns 404 when sending an offer for a missing order", async () => {
    const adminCookie = await adminCookieHeader();
    isOrderEmailTransportConfiguredMock.mockReturnValue(true);
    queryMock.mockResolvedValueOnce([[]]);

    const response = await request(app)
      .post("/api/orders/999/send-offer")
      .set("Cookie", adminCookie)
      .send({ fromKey: "orders" });

    expect(response.status).toBe(404);
  });

  it("updates payment status for an admin on a non-Stripe order", async () => {
    const adminCookie = await adminCookieHeader();
    queryMock.mockResolvedValueOnce([[{ stripe_session_id: null }]]);
    executeMock.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .patch("/api/orders/12/payment-status")
      .set("Cookie", adminCookie)
      .send({ paymentStatus: "paid" });

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.data).toEqual({ id: 12, paymentStatus: "paid" });
  });

  it("blocks manual payment-status update for Stripe-managed orders", async () => {
    const adminCookie = await adminCookieHeader();
    queryMock.mockResolvedValueOnce([[{ stripe_session_id: "cs_test_123" }]]);

    const response = await request(app)
      .patch("/api/orders/12/payment-status")
      .set("Cookie", adminCookie)
      .send({ paymentStatus: "paid" });

    expect(response.status).toBe(400);
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("returns 404 when updating payment status for a missing order", async () => {
    const adminCookie = await adminCookieHeader();
    queryMock.mockResolvedValueOnce([[]]);

    const response = await request(app)
      .patch("/api/orders/999/payment-status")
      .set("Cookie", adminCookie)
      .send({ paymentStatus: "paid" });

    expect(response.status).toBe(404);
  });

  it("updates order status for an admin on the happy path", async () => {
    const adminCookie = await adminCookieHeader();
    executeMock.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app)
      .patch("/api/orders/12/status")
      .set("Cookie", adminCookie)
      .send({ status: "completed" });

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.data).toEqual({ id: 12, status: "completed" });
  });

  it("returns 404 when updating status for a missing order", async () => {
    const adminCookie = await adminCookieHeader();
    executeMock.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app)
      .patch("/api/orders/999/status")
      .set("Cookie", adminCookie)
      .send({ status: "completed" });

    expect(response.status).toBe(404);
  });

  it("filters the admin list by archive state only when archived is passed", async () => {
    const adminCookie = await adminCookieHeader();

    await request(app).get("/api/orders").set("Cookie", adminCookie);
    expect(String(queryMock.mock.calls[0]?.[0])).not.toContain("archived_at IS");

    queryMock.mockClear();
    await request(app)
      .get("/api/orders")
      .query({ archived: "false" })
      .set("Cookie", adminCookie);
    expect(String(queryMock.mock.calls[0]?.[0])).toContain("o.archived_at IS NULL");

    queryMock.mockClear();
    await request(app)
      .get("/api/orders")
      .query({ archived: "true" })
      .set("Cookie", adminCookie);
    expect(String(queryMock.mock.calls[0]?.[0])).toContain("o.archived_at IS NOT NULL");
  });

  it("returns archivedAt in the order list", async () => {
    queryMock.mockResolvedValueOnce([
      [
        {
          id: 7,
          box_type_name: "Box",
          size_type: "standard",
          quantity: 100,
          status: "new",
          archived_at: "2026-12-05T10:00:00.000Z",
          created_at: "2026-12-01T10:00:00.000Z",
        },
      ],
    ]);

    const response = await request(app)
      .get("/api/orders")
      .set("Cookie", await adminCookieHeader());

    expect(response.status).toBe(200);
    expect(response.body.data[0].archivedAt).toBe("2026-12-05T10:00:00.000Z");
  });

  it("rejects archiving without admin auth", async () => {
    const response = await request(app)
      .patch("/api/orders/12/archive")
      .send({ archived: true });

    expect(response.status).toBe(401);
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("rejects an archive payload that is not a boolean", async () => {
    const response = await request(app)
      .patch("/api/orders/12/archive")
      .set("Cookie", await adminCookieHeader())
      .send({ archived: "yes" });

    expect(response.status).toBe(400);
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("archives an order without touching status or payment", async () => {
    executeMock.mockResolvedValueOnce([{ affectedRows: 1 }]);
    queryMock.mockResolvedValueOnce([[{ archived_at: "2026-12-05T10:00:00.000Z" }]]);

    const response = await request(app)
      .patch("/api/orders/12/archive")
      .set("Cookie", await adminCookieHeader())
      .send({ archived: true });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      id: 12,
      archivedAt: "2026-12-05T10:00:00.000Z",
    });
    const [sql, params] = executeMock.mock.calls[0] ?? [];
    expect(String(sql)).toContain("archived_at = COALESCE(archived_at, CURRENT_TIMESTAMP)");
    expect(String(sql)).not.toMatch(/status/);
    expect(params).toEqual([12]);
  });

  it("restores an archived order", async () => {
    executeMock.mockResolvedValueOnce([{ affectedRows: 1 }]);
    queryMock.mockResolvedValueOnce([[{ archived_at: null }]]);

    const response = await request(app)
      .patch("/api/orders/12/archive")
      .set("Cookie", await adminCookieHeader())
      .send({ archived: false });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ id: 12, archivedAt: null });
    expect(String(executeMock.mock.calls[0]?.[0])).toContain("archived_at = NULL");
  });

  it("returns 404 when archiving a missing order", async () => {
    executeMock.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app)
      .patch("/api/orders/999/archive")
      .set("Cookie", await adminCookieHeader())
      .send({ archived: true });

    expect(response.status).toBe(404);
  });
});
