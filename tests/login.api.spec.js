import { test, expect } from "@playwright/test";

const CUSTOMER_EMAIL = "customer@practicesoftwaretesting.com";
const CUSTOMER_PASSWORD = "welcome01";

test("POST /users/login succeeds with valid credentials", async ({ request }) => {
    const res = await request.post("/users/login", {
        data: {
            email: CUSTOMER_EMAIL,
            password: CUSTOMER_PASSWORD,
        },
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("access_token");
    expect(typeof body.access_token).toBe("string");
    expect(body.access_token.length).toBeGreaterThan(0);
});

test("POST /users/login rejects a wrong password", async ({ request }) => {
    const res = await request.post("/users/login", {
        data: {
            email: CUSTOMER_EMAIL,
            password: "wrongpassword",
        },
    });

    expect(res.status()).toBe(401);
});

test("GET /users/me returns the logged-in customer's email", async ({ request }) => {
    const loginRes = await request.post("/users/login", {
        data: {
            email: CUSTOMER_EMAIL,
            password: CUSTOMER_PASSWORD,
        },
    });
    expect(loginRes.status()).toBe(200);
    const { access_token: token } = await loginRes.json();

    const meRes = await request.get("/users/me", {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    expect(meRes.status()).toBe(200);
    const meBody = await meRes.json();
    expect(meBody.email).toBe(CUSTOMER_EMAIL);
});

test("GET /users/me fails without a token", async ({ request }) => {
    const res = await request.get("/users/me");
    expect(res.status()).toBe(401);
});
