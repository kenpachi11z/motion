import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";

import { db, users } from "@/db";

export async function syncCurrentUser() {
  const user = await currentUser();

  if (!user) {
    return null;
  }

  const email = user.primaryEmailAddress?.emailAddress;

  if (!email) {
    return null;
  }

  const name =
    user.fullName ||
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.username ||
    null;

  const existingUser = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (existingUser) {
    const [updatedUser] = await db
      .update(users)
      .set({
        email,
        name,
      })
      .where(eq(users.email, email))
      .returning();

    return updatedUser;
  }

  const [newUser] = await db
    .insert(users)
    .values({
      email,
      name,
    })
    .returning();

  return newUser;
}