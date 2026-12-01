import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatSlot,
  isAdminUser,
  isOverlapError,
  isSameInstant,
  validateDuration,
  validateStart,
} from "../_shared/rules.ts";

test("seul app_metadata donne le rôle admin", () => {
  assert.equal(isAdminUser({ app_metadata: { is_admin: true } }), true);
  assert.equal(isAdminUser({ app_metadata: {} }), false);
  const selfPromoted = { app_metadata: {}, user_metadata: { is_admin: true } };
  assert.equal(isAdminUser(selfPromoted), false);
  assert.equal(isAdminUser(null), false);
});

test("les horaires sont jugés à l'heure de Paris, été comme hiver", () => {
  assert.equal(validateStart("2026-12-02T08:00:00+01:00"), null);
  assert.equal(validateStart("2026-12-02T18:00:00+01:00"), null);
  assert.equal(validateStart("2026-07-02T06:00:00Z"), null);
  assert.match(validateStart("2026-12-02T07:00:00+01:00")!, /8h à 19h/);
  assert.match(validateStart("2026-12-02T19:00:00+01:00")!, /8h à 19h/);
});

test("le dimanche reste possible pour les ouvertures exceptionnelles", () => {
  assert.equal(validateStart("2026-12-06T10:00:00+01:00"), null);
});

test("une date absente, illisible ou hors heure pleine est refusée", () => {
  assert.match(validateStart(undefined)!, /invalide/);
  assert.match(validateStart("NaN-NaN-NaN")!, /invalide/);
  assert.match(validateStart("2026-12-02T09:30:00+01:00")!, /pleine/);
  assert.match(validateStart("2026-12-02T09:00:00.500+01:00")!, /pleine/);
});

test("la durée est un nombre entier d'heures", () => {
  assert.equal(validateDuration(60), null);
  assert.equal(validateDuration(180), null);
  for (const invalid of [0, -60, 30, 90, 60.5, "60", undefined]) {
    assert.notEqual(validateDuration(invalid), null, String(invalid));
  }
});

test("deux écritures du même instant sont égales", () => {
  assert.equal(
    isSameInstant("2026-12-02T09:00:00+01:00", "2026-12-02T08:00:00+00:00"),
    true,
  );
  assert.equal(
    isSameInstant("2026-12-02T09:00:00+01:00", "2026-12-02T09:00:00+00:00"),
    false,
  );
});

test("créneau formaté et erreur de chevauchement", () => {
  assert.equal(formatSlot("2026-12-02T08:00:00Z"), "02/12/2026 à 09:00");
  assert.equal(isOverlapError({ code: "23P01" }), true);
  assert.equal(isOverlapError({ code: "23505" }), false);
  assert.equal(isOverlapError(null), false);
});
