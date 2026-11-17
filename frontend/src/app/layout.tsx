import { Metadata } from "next";
import { Inter, Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "@/providers/ThemeProvider";
import ToasterProvider from "@/providers/ToasterProvider";
import PlausibleProvider from "@/providers/PlausibleProvider";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getLocale } from "next-intl/server";
import AdminLoginButton from "@/components/AdminLoginButton";
import CustomCursor from "@/components/CustomCursor";
import PageNav from "@/components/PageNav";
import BackgroundWrapper from "@/components/BackgroundWrapper";
import "./global.css";

const inter = Inter({
	subsets: ["latin"],
	variable: "--font-inter",
	display: "swap",
});

// Not --font-display / --font-mono: those names are Tailwind v4 theme variables
const display = Bricolage_Grotesque({
	subsets: ["latin"],
	variable: "--font-bricolage",
	display: "swap",
});

const mono = JetBrains_Mono({
	subsets: ["latin"],
	variable: "--font-jetbrains",
	display: "swap",
});

export const metadata: Metadata = {
	title: "eylexander.fr",
	description: "Personal Portfolio of eylexander",
	icons: {
		shortcut: "/favicon.png",
	},
}

export default async function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const messages = await getMessages();
	const locale = await getLocale();

	let plausibleDomain: string | undefined;
	try {
		plausibleDomain = process.env.SITE_URL ? new URL(process.env.SITE_URL).host : undefined;
	} catch {
		plausibleDomain = undefined;
	}

	return (
		<html lang={locale} suppressHydrationWarning className={`${inter.variable} ${display.variable} ${mono.variable}`}>
			<body className={`antialiased min-h-screen bg-background text-foreground transition-colors duration-300 font-sans`}>
				<NextIntlClientProvider locale={locale} messages={messages}>
					<ThemeProvider>
						<PlausibleProvider domain={plausibleDomain} endpoint={process.env.PLAUSIBLE_ENDPOINT} />
						<CustomCursor />
						<BackgroundWrapper />
						<ToasterProvider />
						<PageNav />
						{children}
						<AdminLoginButton />
					</ThemeProvider>
				</NextIntlClientProvider>
			</body>
		</html>
	)
}
