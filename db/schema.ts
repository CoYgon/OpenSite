import {
  mysqlTable,
  serial,
  varchar,
  text,
  timestamp,
  int,
  json,
  bigint,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 128 }).notNull(),
  role: varchar("role", { length: 20 }).notNull().default("user"),
  fullName: varchar("full_name", { length: 255 }).notNull().default(""),
  ssn: varchar("ssn", { length: 20 }).notNull().default(""),
  creditCard: varchar("credit_card", { length: 24 }).notNull().default(""),
  balance: int("balance").notNull().default(0), // kuruş cinsinden
  avatarUrl: text("avatar_url"),
  preferences: json("preferences"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const products = mysqlTable("products", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description").notNull().default(""),
  price: int("price").notNull(), // kuruş
  stock: int("stock").notNull().default(0),
  category: varchar("category", { length: 64 }).notNull().default("genel"),
  emoji: varchar("emoji", { length: 16 }).notNull().default("📦"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orders = mysqlTable("orders", {
  id: serial("id").primaryKey(),
  userId: bigint("user_id", { mode: "number", unsigned: true })
    .notNull()
    .references(() => users.id),
  items: json("items").notNull(),
  total: int("total").notNull(), // kuruş
  status: varchar("status", { length: 32 }).notNull().default("hazirlaniyor"),
  address: text("address").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reviews = mysqlTable("reviews", {
  id: serial("id").primaryKey(),
  productId: bigint("product_id", { mode: "number", unsigned: true })
    .notNull()
    .references(() => products.id),
  userId: bigint("user_id", { mode: "number", unsigned: true })
    .notNull()
    .references(() => users.id),
  rating: int("rating").notNull().default(5),
  comment: text("comment").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const coupons = mysqlTable("coupons", {
  code: varchar("code", { length: 32 }).primaryKey(),
  kind: varchar("kind", { length: 16 }).notNull().default("percent"), // percent | credit
  value: int("value").notNull(), // percent ise %, credit ise kuruş
  maxUses: int("max_uses").notNull().default(1),
  usedCount: int("used_count").notNull().default(0),
});

export const passwordResets = mysqlTable("password_resets", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull(),
  pin: varchar("pin", { length: 8 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
