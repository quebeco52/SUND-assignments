import { test, expect } from "@playwright/test";

test("GET /products returns status 200", async ({ request }) => {
    const res = await request.get("/products");
    expect(res.status()).toBe(200);
});

test("GET /products returns JSON", async ({ request }) => {
    const res = await request.get("/products");
    expect(res.headers()["content-type"]).toContain("application/json");
});

test("GET /products returns a non-empty data array", async ({ request }) => {
    const res = await request.get("/products");
    const body = await res.json();

    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
});

test("first product has a name and a price", async ({ request }) => {
    const res = await request.get("/products");
    const body = await res.json();
    const firstProduct = body.data[0];

    expect(firstProduct).toHaveProperty("name");
    expect(firstProduct).toHaveProperty("price");
    expect(typeof firstProduct.name).toBe("string");
    expect(typeof firstProduct.price).toBe("number");
});

test("GET /products/{id} returns the same product as in the list", async ({ request }) => {

    const listRes = await request.get("/products");
    expect(listRes.status()).toBe(200);
    const listBody = await listRes.json();
    const firstProduct = listBody.data[0];


    const singleRes = await request.get(`/products/${firstProduct.id}`);
    expect(singleRes.status()).toBe(200);
    const singleProduct = await singleRes.json();


    expect(singleProduct.id).toBe(firstProduct.id);
    expect(singleProduct.name).toBe(firstProduct.name);
});

test("GET /products/does-not-exist returns 404", async ({ request }) => {
    const res = await request.get("/products/does-not-exist");
    expect(res.status()).toBe(404);
});

test("GET /products?page=2 returns current_page 2", async ({ request }) => {
    const res = await request.get("/products", {
        params: { page: 2 },
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.current_page).toBe(2);
});

test("page 1 and page 2 return different products", async ({ request }) => {
    const page1Res = await request.get("/products", { params: { page: 1 } });
    const page2Res = await request.get("/products", { params: { page: 2 } });

    expect(page1Res.status()).toBe(200);
    expect(page2Res.status()).toBe(200);

    const page1Body = await page1Res.json();
    const page2Body = await page2Res.json();

    const page1Ids = page1Body.data.map((product) => product.id);
    const page2Ids = page2Body.data.map((product) => product.id);

    expect(page1Ids.length).toBeGreaterThan(0);
    expect(page2Ids.length).toBeGreaterThan(0);

    for (const id of page2Ids) {
        expect(page1Ids).not.toContain(id);
    }
});

