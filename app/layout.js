import { fontVars } from "./fonts";

// Shared by the public site (app/(site)) and the admin (app/admin); each brings its own CSS.
export default function RootLayout({ children }) {
  return (
    <html lang="en" style={fontVars} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
