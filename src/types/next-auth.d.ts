import "next-auth";

declare module "next-auth" {
  interface User {
    id: string;
    name: string;
    email: string;
    phone: string;
    isAdmin: boolean;
    isBodyguard: boolean;
    avatarUrl?: string | null;
    is2025Member?: boolean;
  }

  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      phone: string;
      isAdmin: boolean;
      isBodyguard: boolean;
      avatarUrl?: string | null;
      is2025Member?: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    name?: string | null;
    email: string;
    phone: string;
    isAdmin: boolean;
    isBodyguard: boolean;
    avatarUrl?: string | null;
    is2025Member?: boolean;
  }
}
