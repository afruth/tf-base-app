import type { Metadata } from "next";
import "./globals.css";
import { AuthContextProvider } from "@/lib/auth-context";
import { OrganizationProvider } from "@/lib/organization-context";
import { auth } from "@/lib/auth";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "TransfactorAI CRM",
  description: "A modern CRM system with authentication, deals, and pipeline management",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="en">
      <body className="antialiased">
        <AuthContextProvider session={session}>
          <OrganizationProvider>
            {children}
          </OrganizationProvider>
        </AuthContextProvider>
        <Toaster />
      </body>
    </html>
  );
}
