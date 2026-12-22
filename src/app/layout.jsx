import "@/app/globals.css";
import { FONT_VARIABLE_CLASSES } from "./fonts";
import ProviderWrapper from "./redux/ProviderWrapper";

export const metadata = {
  metadataBase: new URL("https://www.cpccu.club"),
  title: "CPCCU Portal",
  description: "Competitive Programming Camp City University",
  icons: { icon: "/cpccu.png" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={FONT_VARIABLE_CLASSES}>
      <body>
        <ProviderWrapper>{children}</ProviderWrapper>
      </body>
    </html>
  );
}
