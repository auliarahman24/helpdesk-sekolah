import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import type { Peran } from "@/lib/enums";

class CustomAuthError extends CredentialsSignin {
  constructor(msg: string) {
    super();
    this.code = msg;
  }
}

declare module "next-auth" {
  interface User {
    peran: Peran;
    unitKerjaId: string | null;
    nomorInduk: string;
  }
  interface Session {
    user: User & {
      id: string;
      peran: Peran;
      unitKerjaId: string | null;
      nomorInduk: string;
    };
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    peran: Peran;
    unitKerjaId: string | null;
    nomorInduk: string;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: {
    signIn: "/masuk",
  },
  session: {
    strategy: "jwt",
  },
  providers: [
    Credentials({
      credentials: {
        nomorInduk: { label: "Nomor Induk", type: "text" },
        kataSandi: { label: "Kata Sandi", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.nomorInduk || !credentials?.kataSandi) {
          throw new CustomAuthError("Nomor induk dan kata sandi wajib diisi");
        }

        const pengguna = await prisma.pengguna.findFirst({
          where: {
            nomorInduk: credentials.nomorInduk as string,
          },
        });

        if (!pengguna || pengguna.dihapus) {
          throw new CustomAuthError("Pengguna tidak ditemukan atau telah dihapus");
        }

        const valid = await bcrypt.compare(
          credentials.kataSandi as string,
          pengguna.sandiHash
        );
        if (!valid) {
          throw new CustomAuthError("Kata sandi salah");
        }

        return {
          id: pengguna.id,
          nomorInduk: pengguna.nomorInduk,
          name: pengguna.namaLengkap,
          peran: pengguna.peran,
          unitKerjaId: pengguna.unitKerjaId,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.peran = user.peran;
        token.unitKerjaId = user.unitKerjaId;
        token.nomorInduk = user.nomorInduk;
        token.sub = user.id;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub!;
      session.user.peran = token.peran;
      session.user.unitKerjaId = token.unitKerjaId;
      session.user.nomorInduk = token.nomorInduk;
      return session;
    },
  },
});
