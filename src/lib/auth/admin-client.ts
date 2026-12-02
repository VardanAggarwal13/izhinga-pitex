"use client";

import { createAuthClient } from "better-auth/react";

/** Browser client for the admin dashboard's better-auth endpoints. */
export const adminAuthClient = createAuthClient({ basePath: "/api/admin-auth" });
