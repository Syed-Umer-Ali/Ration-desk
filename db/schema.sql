-- R27: Ration Desk tables for Neon Postgres.
-- Safe to run more than once: running it again never drops a table or loses data.
-- Run this once in the Neon SQL editor before using the app.

CREATE TABLE IF NOT EXISTS families (
  id BIGSERIAL,
  cnic TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  area TEXT NOT NULL,
  members INTEGER NOT NULL CHECK (members >= 1 AND members <= 20),
  income INTEGER NOT NULL CHECK (income >= 0),
  status TEXT NOT NULL CHECK (status IN ('eligible', 'review', 'not_eligible'))
);

-- Keep the order families were registered in (also adds the column on an older table).
ALTER TABLE families ADD COLUMN IF NOT EXISTS id BIGSERIAL;

CREATE TABLE IF NOT EXISTS stock (
  item TEXT PRIMARY KEY CHECK (item IN ('flour', 'rice', 'sugar', 'oil', 'daal')),
  amount INTEGER NOT NULL CHECK (amount >= 0)
);

INSERT INTO stock (item, amount)
VALUES ('flour', 0), ('rice', 0), ('sugar', 0), ('oil', 0), ('daal', 0)
ON CONFLICT (item) DO NOTHING;

CREATE TABLE IF NOT EXISTS rations (
  slip TEXT PRIMARY KEY,
  cnic TEXT NOT NULL REFERENCES families (cnic),
  ration_date DATE NOT NULL,
  month TEXT NOT NULL,
  size TEXT NOT NULL CHECK (size IN ('Small', 'Large')),
  flour INTEGER NOT NULL CHECK (flour >= 0),
  rice INTEGER NOT NULL CHECK (rice >= 0),
  sugar INTEGER NOT NULL CHECK (sugar >= 0),
  oil INTEGER NOT NULL CHECK (oil >= 0),
  daal INTEGER NOT NULL CHECK (daal >= 0),
  UNIQUE (cnic, month)
);

CREATE TABLE IF NOT EXISTS counters (
  name TEXT PRIMARY KEY,
  value INTEGER NOT NULL CHECK (value >= 1)
);

-- next_slip = 1 means the next ration gets slip R-0001.
INSERT INTO counters (name, value)
VALUES ('next_slip', 1)
ON CONFLICT (name) DO NOTHING;
