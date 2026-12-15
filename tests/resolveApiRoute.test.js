import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { rm } from "fs/promises";
import mcpFixture from "./helpers/mcpFixture.js";

const mocks = vi.hoisted(() => ({ getConfig: vi.fn() }));

vi.mock("../src/getConfig.js", () => ({ default: mocks.getConfig }));

import resolveApiRoute from "../src/resolveApiRoute.js";

describe("resolveApiRoute", () => {

	let fixture;

	beforeAll(async () => {

		fixture = await mcpFixture();

	});

	afterAll(async () => {

		await rm(fixture.root, {
			recursive: true,
			force: true
		});

	});

	beforeEach(() => {

		mocks.getConfig.mockReturnValue(fixture.config);

	});

	it("prefers the site route over the shared one", async () => {

		const found = await resolveApiRoute({
			site: "site-a",
			route: "override/me"
		});

		expect(found.specific).toBe(true);
		expect(found.info.description).toBe("site version");
		expect(typeof found.index.default).toBe("function");

	});

	it("falls back to the shared route", async () => {

		const found = await resolveApiRoute({
			site: "site-a",
			route: "shared/echo"
		});

		expect(found.specific).toBe(false);
		expect(found.info.description).toBe("Echo text");

	});

	it("returns index null when the route does not exist", async () => {

		const found = await resolveApiRoute({
			site: "site-a",
			route: "nope"
		});

		expect(found.index).toBeNull();
		expect(found.genericRoute).toContain("nope");

	});

	it("reads only _info.js with infoOnly", async () => {

		const found = await resolveApiRoute({
			site: "site-a",
			route: "shared/echo",
			infoOnly: true
		});

		expect(found.index).toBeNull();
		expect(found.indexPath).toContain("echo");
		expect(found.info.description).toBe("Echo text");

	});

	describe("apiSiteFallback", () => {

		const fallback = { "api.site-a": "site-a" };

		beforeEach(() => {

			mocks.getConfig.mockReturnValue({
				...fixture.config,
				apiSiteFallback: fallback
			});

		});

		it("serves the fallback site's route when its publishDocs lists that site", async () => {

			const found = await resolveApiRoute({
				site: "api.site-a",
				route: "published/thing"
			});

			expect(found.site).toBe("site-a");
			expect(found.specific).toBe(true);
			expect(found.info.description).toBe("published to site-a");
			expect(typeof found.index.default).toBe("function");

		});

		it("does not serve a fallback route published to another site or not at all", async () => {

			const other = await resolveApiRoute({
				site: "api.site-a",
				route: "published/other"
			});
			const unlisted = await resolveApiRoute({
				site: "api.site-a",
				route: "override/me"
			});

			expect(other.index).toBeNull();
			expect(unlisted.site).toBe("api.site-a");
			expect(unlisted.specific).toBe(false);
			expect(unlisted.info.description).toBe("shared version");

		});

		it("uses the shared route when the fallback site has none", async () => {

			const found = await resolveApiRoute({
				site: "api.site-a",
				route: "shared/echo"
			});

			expect(found.site).toBe("api.site-a");
			expect(found.specific).toBe(false);

		});

		it("leaves other hosts alone", async () => {

			const found = await resolveApiRoute({
				site: "site-b",
				route: "published/thing"
			});

			expect(found.index).toBeNull();

		});

		it("ignores inherited keys such as constructor", async () => {

			const found = await resolveApiRoute({
				site: "constructor",
				route: "published/thing"
			});

			expect(found.index).toBeNull();

		});

		it("does nothing without apiSiteFallback config", async () => {

			mocks.getConfig.mockReturnValue(fixture.config);

			const found = await resolveApiRoute({
				site: "api.site-a",
				route: "published/thing"
			});

			expect(found.index).toBeNull();

		});

	});

});
