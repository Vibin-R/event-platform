/**
 * API tests against a real MongoDB, in a separate database that is wiped each run.
 * Override with TEST_MONGO_URI.
 */
process.env.NODE_ENV = "test";

import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import request from "supertest";

process.env.UPLOAD_DIR = path.join(os.tmpdir(), "eventhub-test-uploads");
const { createApp } = await import("../src/app.js");
const { connectDatabase, ensureAdmin } = await import("../src/db.js");
const { config } = await import("../src/config.js");

const uri = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/event_platform_test";
const app = createApp();

before(async () => {
  await connectDatabase(uri);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.createIndexes()));
  await ensureAdmin();
});
after(() => mongoose.disconnect());

async function signup(email) {
  const agent = request.agent(app);
  const res = await agent
    .post("/api/auth/signup")
    .send({ name: "Test Org", email, phone: "+91 98765 43210", password: "Passw0rdOK" });
  assert.equal(res.status, 201, res.text);
  return agent;
}

const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString();

const details = (overrides = {}) => ({
  name: "TechFest 2027",
  description: "A day of talks",
  category: "Conference",
  startsAt: inDays(30),
  endsAt: inDays(31),
  mode: "offline",
  venue: "Main Hall",
  organizerName: "Test Org",
  contactEmail: "hello@example.com",
  ...overrides,
});

/** Creates and publishes an event with the given ticket categories. */
async function publishedEvent(agent, tickets = [{ name: "General", quantity: 100 }], max = 100) {
  const created = await agent.post("/api/events").send(details());
  assert.equal(created.status, 201, created.text);
  const id = created.body.event._id;
  const saved = await agent
    .put(`/api/events/${id}/tickets`)
    .send({ tickets, maxRegistrations: max, registrationStart: null, registrationEnd: null });
  assert.equal(saved.status, 200, saved.text);
  const published = await agent.post(`/api/events/${id}/actions/publish`);
  assert.equal(published.status, 200, published.text);
  return published.body.event;
}

const signUpFor = (event, email, extra = {}) =>
  request(app)
    .post(`/api/public/events/${event.slug}/register`)
    .send({ ticketId: event.tickets[0]._id, answers: { name: "Asha", email, phone: "9876543210", ...extra } });

describe("authentication", () => {
  test("passwords are hashed and never returned", async () => {
    const agent = await signup("hash@example.com");
    const me = await agent.get("/api/auth/me");
    assert.equal(me.status, 200);
    assert.equal(me.body.organization.passwordHash, undefined);
    const stored = await mongoose.connection.collection("organizations").findOne({ email: "hash@example.com" });
    assert.match(stored.passwordHash, /^\$2[aby]\$/);
  });

  test("login, wrong password, logout", async () => {
    await signup("login@example.com");
    const agent = request.agent(app);
    const bad = await agent.post("/api/auth/login").send({ email: "login@example.com", password: "nope" });
    assert.equal(bad.status, 401);
    const good = await agent.post("/api/auth/login").send({ email: "login@example.com", password: "Passw0rdOK" });
    assert.equal(good.status, 200);
    await agent.post("/api/auth/logout");
    assert.equal((await agent.get("/api/auth/me")).status, 401);
  });

  test("weak input is rejected with per-field messages", async () => {
    const res = await request(app).post("/api/auth/signup").send({ name: "", email: "x", phone: "1", password: "short" });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.fields).sort(), ["email", "name", "password", "phone"]);
  });
});

describe("access control between organizations", () => {
  test("another organization cannot see or change an event", async () => {
    const owner = await signup("owner@example.com");
    const intruder = await signup("intruder@example.com");
    const event = await publishedEvent(owner);
    const base = `/api/events/${event._id}`;

    for (const path of ["", "/stats", "/registrations", "/registrations/export"]) {
      assert.equal((await intruder.get(base + path)).status, 404, `GET ${path}`);
    }
    assert.equal((await intruder.put(`${base}/details`).send(details())).status, 404);
    assert.equal((await intruder.post(`${base}/actions/cancel`)).status, 404);
    assert.equal((await intruder.delete(base)).status, 404);
    assert.equal((await intruder.get("/api/events")).body.events.length, 0);
    assert.equal((await owner.get(base)).status, 200);
  });

  test("logged-out visitors cannot use organizer routes", async () => {
    assert.equal((await request(app).get("/api/events")).status, 401);
    assert.equal((await request(app).get("/api/dashboard")).status, 401);
    assert.equal((await request(app).get("/api/admin/overview")).status, 401);
  });
});

describe("events", () => {
  test("slugs are readable and unique", async () => {
    const agent = await signup("slug@example.com");
    const a = await agent.post("/api/events").send(details({ name: "Slug Night!" }));
    const b = await agent.post("/api/events").send(details({ name: "Slug Night!" }));
    assert.equal(a.body.event.slug, "slug-night");
    assert.equal(b.body.event.slug, "slug-night-2");
  });

  test("drafts are not public; publish and unpublish work", async () => {
    const agent = await signup("draft@example.com");
    const { body } = await agent.post("/api/events").send(details({ name: "Hidden" }));
    const url = `/api/public/events/${body.event.slug}`;
    assert.equal((await request(app).get(url)).status, 404);
    await agent.post(`/api/events/${body.event._id}/actions/publish`);
    assert.equal((await request(app).get(url)).status, 200);
    await agent.post(`/api/events/${body.event._id}/actions/unpublish`);
    assert.equal((await request(app).get(url)).status, 404);
  });

  test("javascript: links are refused", async () => {
    const agent = await signup("xss@example.com");
    const res = await agent.post("/api/events").send(details({ videoUrl: "javascript:alert(1)" }));
    assert.equal(res.status, 400);
  });

  test("only real images can be uploaded", async () => {
    const agent = await signup("upload@example.com");
    const fake = await agent.post("/api/uploads").attach("image", Buffer.from("<script>"), "photo.png");
    assert.equal(fake.status, 400);
    const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
    const real = await agent.post("/api/uploads").attach("image", png, "photo.png");
    assert.equal(real.status, 201);
    assert.match(real.body.url, /^\/uploads\/.+\.png$/);
  });
});

describe("dynamic form and registration", () => {
  test("custom fields are validated and every answer is saved", async () => {
    const agent = await signup("form@example.com");
    const event = await publishedEvent(agent);
    const saved = await agent.put(`/api/events/${event._id}/form`).send({
      fields: [
        ...event.formFields,
        { id: "age", label: "Age", type: "number", required: true, min: 18, max: 60 },
        { id: "track", label: "Track", type: "radio", required: true, options: ["Web", "AI"] },
      ],
    });
    assert.equal(saved.status, 200, saved.text);

    const bad = await signUpFor(event, "not-an-email", { age: "12", track: "Cooking" });
    assert.equal(bad.status, 400);
    assert.deepEqual(Object.keys(bad.body.fields).sort(), ["age", "email", "track"]);

    const good = await signUpFor(event, "ok@example.com", { age: "21", track: "AI" });
    assert.equal(good.status, 201, good.text);
    assert.match(good.body.registrationId, /^REG-[A-Z2-9]{10}$/);

    const list = await agent.get(`/api/events/${event._id}/registrations`);
    const answers = Object.fromEntries(list.body.items[0].answers.map((a) => [a.fieldId, a.value]));
    assert.equal(answers.age, "21");
    assert.equal(answers.track, "AI");

    const ticket = await request(app).get(`/api/public/registrations/${good.body.registrationId}`);
    assert.equal(ticket.status, 200);
    assert.match(ticket.body.qrCode, /^data:image\/png/);
  });

  test("the name and email fields cannot be removed", async () => {
    const agent = await signup("fields@example.com");
    const event = await publishedEvent(agent);
    const res = await agent.put(`/api/events/${event._id}/form`).send({ fields: [] });
    assert.equal(res.status, 400);
  });

  test("the same email cannot register twice, even simultaneously", async () => {
    const agent = await signup("dupe@example.com");
    const event = await publishedEvent(agent);
    const results = await Promise.all(Array.from({ length: 5 }, () => signUpFor(event, "same@example.com")));
    assert.equal(results.filter((r) => r.status === 201).length, 1);
    assert.equal((await agent.get(`/api/events/${event._id}/stats`)).body.total, 1);
  });
});

describe("capacity and deadlines", () => {
  test("40 people racing for 5 seats: exactly 5 get in", async () => {
    const agent = await signup("race@example.com");
    const event = await publishedEvent(agent, [{ name: "VIP", quantity: 5 }]);
    const results = await Promise.all(Array.from({ length: 40 }, (_, i) => signUpFor(event, `p${i}@example.com`)));
    assert.equal(results.filter((r) => r.status === 201).length, 5);
    assert.equal(results.filter((r) => r.status === 409).length, 35);

    const page = await request(app).get(`/api/public/events/${event.slug}`);
    assert.equal(page.body.event.seatsRemaining, 0);
    assert.equal(page.body.event.registration.reason, "sold_out");
  });

  test("the event-wide limit applies across categories", async () => {
    const agent = await signup("limit@example.com");
    const event = await publishedEvent(agent, [{ name: "A", quantity: 10 }, { name: "B", quantity: 10 }], 3);
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => signUpFor(event, `l${i}@example.com`)));
    assert.equal(results.filter((r) => r.status === 201).length, 3);
  });

  test("registration stops after the end date and when closed by the organizer", async () => {
    const agent = await signup("deadline@example.com");
    const event = await publishedEvent(agent);
    await agent.put(`/api/events/${event._id}/tickets`).send({
      tickets: event.tickets,
      maxRegistrations: 100,
      registrationStart: inDays(-5),
      registrationEnd: inDays(-1),
    });
    assert.equal((await signUpFor(event, "late@example.com")).status, 409);

    await agent.put(`/api/events/${event._id}/tickets`).send({ tickets: event.tickets, maxRegistrations: 100 });
    await agent.post(`/api/events/${event._id}/actions/close-registrations`);
    assert.equal((await signUpFor(event, "late@example.com")).status, 409);
    await agent.post(`/api/events/${event._id}/actions/open-registrations`);
    assert.equal((await signUpFor(event, "late@example.com")).status, 201);
  });

  test("a category with registrations cannot be removed or shrunk below them", async () => {
    const agent = await signup("shrink@example.com");
    const event = await publishedEvent(agent, [{ name: "A", quantity: 10 }]);
    await signUpFor(event, "one@example.com");
    await signUpFor(event, "two@example.com");
    const url = `/api/events/${event._id}/tickets`;
    const shrink = await agent.put(url).send({ tickets: [{ ...event.tickets[0], quantity: 1 }], maxRegistrations: 100 });
    assert.equal(shrink.status, 400);
    const remove = await agent.put(url).send({ tickets: [{ name: "B", quantity: 5 }], maxRegistrations: 100 });
    assert.equal(remove.status, 400);
  });
});

describe("participants", () => {
  test("search, filter and CSV export", async () => {
    const agent = await signup("csv@example.com");
    const event = await publishedEvent(agent);
    await signUpFor(event, "alpha@example.com", { name: "=HYPERLINK(1)" });
    await signUpFor(event, "beta@example.com", { name: "Beta Person" });
    const url = `/api/events/${event._id}/registrations`;

    assert.equal((await agent.get(`${url}?search=beta`)).body.total, 1);
    assert.equal((await agent.get(`${url}?search=.*`)).body.total, 0);
    assert.equal((await agent.get(`${url}?ticket=${event.tickets[0]._id}`)).body.total, 2);
    assert.equal((await agent.get(`${url}?from=${inDays(1)}`)).body.total, 0);

    const csv = await agent.get(`${url}/export`);
    assert.equal(csv.status, 200);
    assert.match(csv.headers["content-type"], /text\/csv/);
    assert.match(csv.text, /"Registration ID","Ticket","Registered at","Full name","Email","Phone"/);
    assert.match(csv.text, /"'=HYPERLINK\(1\)"/); // formula neutralised
  });
});

describe("admin", () => {
  test("can take down events and deactivate organizations", async () => {
    const org = await signup("target@example.com");
    const event = await publishedEvent(org);
    const admin = request.agent(app);
    const login = await admin.post("/api/admin/login").send(config.admin);
    assert.equal(login.status, 200, login.text);

    assert.equal((await admin.patch(`/api/admin/events/${event._id}`).send({ takenDown: true })).status, 204);
    assert.equal((await request(app).get(`/api/public/events/${event.slug}`)).status, 404);
    assert.equal((await org.post(`/api/events/${event._id}/actions/publish`)).status, 403);

    const { body } = await admin.get("/api/admin/overview");
    const target = body.organizations.find((o) => o.email === "target@example.com");
    await admin.patch(`/api/admin/organizations/${target._id}`).send({ isActive: false });
    assert.equal((await org.get("/api/events")).status, 403);
  });

  test("an organization session is not an admin session", async () => {
    const org = await signup("notadmin@example.com");
    assert.equal((await org.get("/api/admin/overview")).status, 401);
  });
});
