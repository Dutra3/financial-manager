import { test as base, expect, APIRequestContext, Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

const API = process.env.E2E_API_BASE ?? "http://localhost:8080/api";
const PASSWORD = "E2eTest123!";

// Seeded by the backend migrations (V1): see resources/db/migration.
export const CATEGORY = {
    salary: "11111111-0000-0000-0000-000000000001",
    food: "11111111-0000-0000-0000-000000000002",
    transport: "11111111-0000-0000-0000-000000000003",
};

export interface TestUser {
    email: string;
    password: string;
    userId: string;
    api: UserApi;
}

export interface UserApi {
    createTransaction(t: { name: string; amount: number; paymentDate: string; categoryId: string; accountId?: string }): Promise<void>;
    createAccount(name: string): Promise<string>;
    createImportRule(rule: { pattern: string; categoryId: string; accountId?: string; matchType?: string; direction?: string }): Promise<void>;
    send(method: "GET" | "POST" | "PUT" | "DELETE", path: string, data?: unknown): Promise<{ status: number; body: any }>;
}

const expectOk = async (response: Awaited<ReturnType<APIRequestContext["post"]>>, what: string) => {
    expect(response.ok(), `${what} failed: ${response.status()} ${await response.text()}`).toBeTruthy();
};

const createUser = async (request: APIRequestContext, withProfile = true): Promise<TestUser> => {
    const userId = randomUUID();
    const email = `e2e-${randomUUID()}@test.com`;

    await expectOk(await request.post(`${API}/users`, { data: { id: userId, email, password: PASSWORD } }), "create user");
    const login = await request.post(`${API}/auth/login`, { data: { email, password: PASSWORD } });
    await expectOk(login, "login");
    const { token, userId: serverUserId } = await login.json();
    const headers = { Authorization: `Bearer ${token}` };

    if (withProfile) {
        await expectOk(await request.post(`${API}/profiles`, {
            headers,
            data: { name: "E2E Tester", profession: "QA", salary: 5000, payDay: 5, initialBalance: 0, financialGoal: 10000 },
        }), "create profile");
    }

    const api: UserApi = {
        async createTransaction(t) {
            await expectOk(await request.post(`${API}/transactions`, {
                headers,
                data: { name: t.name, description: "", amount: t.amount, paymentDate: t.paymentDate, categoryId: t.categoryId, userId, accountId: t.accountId },
            }), "create transaction");
        },
        async createImportRule(rule) {
            await expectOk(await request.post(`${API}/import-rules`, {
                headers,
                data: { accountId: rule.accountId ?? null, matchType: rule.matchType ?? "MEMO", pattern: rule.pattern, direction: rule.direction ?? "ANY", categoryId: rule.categoryId },
            }), "create import rule");
        },
        async send(method, path, data) {
            const response = await request.fetch(`${API}${path}`, { method, headers: { ...headers, "Content-Type": "application/json" }, data });
            return { status: response.status(), body: await response.json().catch(() => null) };
        },
        async createAccount(name) {
            const response = await request.post(`${API}/accounts`, { headers, data: { name, type: "CHECKING", initialBalance: 0 } });
            await expectOk(response, "create account");
            return (await response.json()).id;
        },
    };

    return { email, password: PASSWORD, userId: serverUserId ?? userId, api };
};

export const login = async (page: Page, user: Pick<TestUser, "email" | "password">) => {
    await page.goto("/login");
    await page.getByPlaceholder("Enter your email").fill(user.email);
    await page.getByPlaceholder("Enter your password").fill(user.password);
    await page.getByRole("button", { name: "Login", exact: true }).click();
    await expect(page).toHaveURL("/");
};

export const test = base.extend<{ user: TestUser; bareUser: TestUser; authedPage: Page }>({
    user: async ({ request }, use) => use(await createUser(request)),
    bareUser: async ({ request }, use) => use(await createUser(request, false)),
    authedPage: async ({ page, user }, use) => {
        await login(page, user);
        await use(page);
    },
});

export { expect };
