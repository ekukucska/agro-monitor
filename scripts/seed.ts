// Creates the demo users and creates or restores the 3 demo fields.
// Run it with: npm run seed
import mongoose from "mongoose";
import {
  demoFields,
  demoWeatherDownloadedAt,
  type DemoField,
} from "@/data/demo-fields";
import { toDate } from "@/lib/dates";
import { areaInHa } from "@/lib/field-input";
import { dbConnect } from "@/lib/mongodb";
import Field from "@/models/Field";
import Irrigation from "@/models/Irrigation";
import SatelliteReading from "@/models/SatelliteReading";
import WeatherDaily from "@/models/WeatherDaily";

type Login = {
  name: string;
  role: "admin" | "user";
  email: string;
  password: string;
  passwordVariable: string;
};

// Checks .env.local before anything is written. The messages name the
// variables but never show their values.
function readSettings(): Login[] {
  const required = [
    "MONGODB_URI",
    "BETTER_AUTH_SECRET",
    "BETTER_AUTH_URL",
    "SEED_ADMIN_EMAIL",
    "SEED_ADMIN_PASSWORD",
    "SEED_USER_EMAIL",
    "SEED_USER_PASSWORD",
  ];
  const missing = required.filter((name) => !process.env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing in .env.local: ${missing.join(", ")}`);
  }

  const login = (name: string, role: "admin" | "user"): Login => {
    const prefix = `SEED_${role.toUpperCase()}`;
    const email = process.env[`${prefix}_EMAIL`]!.trim().toLowerCase();
    const password = process.env[`${prefix}_PASSWORD`]!;
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      throw new Error(`${prefix}_EMAIL is not a valid email address.`);
    }
    if (password.length < 8 || password.length > 128) {
      throw new Error(`${prefix}_PASSWORD must have 8 to 128 characters.`);
    }
    return { name, role, email, password, passwordVariable: `${prefix}_PASSWORD` };
  };

  const logins = [login("Demo Admin", "admin"), login("Demo User", "user")];
  if (logins[0].email === logins[1].email) {
    throw new Error("SEED_ADMIN_EMAIL and SEED_USER_EMAIL must be different.");
  }
  return logins;
}

// Returns the ids of the admin and the normal user, in that order.
async function seedUsers(logins: Login[]) {
  // Imported here because this file needs the settings checked above.
  const { auth } = await import("@/lib/auth");
  const { internalAdapter, password: passwords } = await auth.$context;

  // Check both accounts before changing either. The password must match, so
  // the seed can never turn somebody else's account into an admin.
  const ids: (string | undefined)[] = [];
  for (const { email, password, passwordVariable } of logins) {
    const found = await internalAdapter.findUserByEmail(email, {
      includeAccounts: true,
    });
    const hash = found?.accounts.find(
      (account) => account.providerId === "credential",
    )?.password;
    if (found && !(hash && (await passwords.verify({ hash, password })))) {
      throw new Error(
        `${email} is already registered with a password that is not the one in ${passwordVariable}. Nothing was changed.`,
      );
    }
    ids.push(found?.user.id);
  }

  const result: string[] = [];
  for (const [index, { name, role, email, password }] of logins.entries()) {
    const id =
      ids[index] ??
      (await auth.api.signUpEmail({ body: { name, email, password } })).user.id;
    await internalAdapter.updateUser(id, { role });
    console.log(`${role}: ${email} ${ids[index] ? "already exists" : "created"}`);
    result.push(id);
  }
  return result;
}

// Puts one demo field back to its original state. Everything is filtered by
// the field's fixed id, so other fields are never touched.
async function seedField(demo: DemoField, userId: string) {
  const fieldId = demo.id;
  await Field.replaceOne(
    { _id: fieldId, isDemo: true },
    {
      userId,
      name: demo.name,
      geometry: demo.geometry,
      areaHa: Number(areaInHa(demo.geometry).toFixed(2)),
      crop: demo.crop,
      soil: demo.soil,
      plantingDate: toDate(demo.plantingDate),
      isDemo: true,
      demoToday: toDate(demo.today),
    },
    { upsert: true, runValidators: true },
  );

  await Irrigation.deleteMany({ fieldId });
  await Irrigation.insertMany(
    demo.irrigations.map(({ date, mm }) => ({ fieldId, date: toDate(date), mm })),
  );

  await WeatherDaily.deleteMany({ fieldId });
  await WeatherDaily.insertMany(
    demo.weather.map(({ date, ...values }) => ({
      ...values,
      fieldId,
      date: toDate(date),
      isForecast: date >= demo.today,
      fetchedAt: toDate(demoWeatherDownloadedAt),
    })),
  );

  await SatelliteReading.deleteMany({ fieldId });
  await SatelliteReading.insertMany(
    demo.readings.map(({ date, ...values }) => ({
      ...values,
      fieldId,
      date: toDate(date),
      source: "demo" as const,
    })),
  );
  console.log(`field: ${demo.name} restored`);
}

async function main() {
  const logins = readSettings();
  await dbConnect();
  console.log(`Database: ${mongoose.connection.name}`);

  const [, userId] = await seedUsers(logins);

  // Make sure the unique indexes exist before writing.
  await WeatherDaily.init();
  await SatelliteReading.init();
  for (const demo of Object.values(demoFields)) await seedField(demo, userId);
  console.log("Done.");
}

main()
  .then(() => process.exit(0)) // also closes Better Auth's own connection
  .catch((error: unknown) => {
    console.error(
      `Seed stopped: ${error instanceof Error ? error.message : "unknown error"}`,
    );
    process.exit(1);
  });
