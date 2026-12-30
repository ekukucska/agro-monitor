import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error("MONGODB_URI is missing from .env.local");
}

const client = new MongoClient(uri);

export const auth = betterAuth({
  // The client is deliberately not passed to the adapter: that would turn on
  // transactions, which a standalone MongoDB server does not support.
  database: mongodbAdapter(client.db()),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      // input: false means users cannot choose their own role.
      role: { type: ["user", "admin"], defaultValue: "user", input: false },
    },
  },
  plugins: [nextCookies()], // must stay the last plugin
});
