"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, BookOpen, CalendarDays, Bus, ClipboardList, Download, Share, X, MoreVertical } from "lucide-react";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/classes", label: "Classes", icon: BookOpen },
  { href: "/attendance", label: "Attendance", icon: ClipboardList },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/bus", label: "Bus", icon: Bus },
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function Navbar() {
  const pathname = usePathname();
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [showIOSHint, setShowIOSHint] = useState(false);
  const [showAndroidHint, setShowAndroidHint] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua);
    const android = /android/i.test(ua);
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    setIsIOS(ios);
    setIsAndroid(android);
    if (standalone) setInstalled(true);

    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => setInstalled(true));
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  async function handleInstall() {
    if (installPrompt) {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === "accepted") setInstalled(true);
      setInstallPrompt(null);
    } else if (isAndroid) {
      setShowAndroidHint(true);
    }
  }

  const showInstallBtn = !installed && (isIOS || isAndroid || !!installPrompt);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-100 h-14 flex items-center px-5">
        <Link href="/" className="flex items-center gap-2.5 flex-1 min-w-0">
          <div className="w-6 h-6 bg-gray-900 rounded-md flex items-center justify-center shrink-0">
            <BookOpen size={12} className="text-white" />
          </div>
          <span className="font-semibold text-gray-900 text-base tracking-tight truncate">Teacher&apos;s Dashboard</span>
        </Link>
        {showInstallBtn && (
          <button
            onClick={isIOS ? () => setShowIOSHint(true) : handleInstall}
            className="flex items-center gap-1.5 text-sm font-medium bg-gray-900 text-white px-3 py-1.5 rounded-lg hover:bg-gray-700 transition-colors shrink-0 ml-3"
          >
            <Download size={14} /> Install
          </button>
        )}
      </header>

      {/* iOS install hint */}
      {showIOSHint && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center" onClick={() => setShowIOSHint(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div
            className="relative w-full max-w-lg bg-white rounded-t-2xl px-6 pt-5 pb-10 mx-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">Install on iPhone / iPad</h2>
              <button onClick={() => setShowIOSHint(false)} className="text-gray-400 hover:text-gray-700 p-1">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-gray-900 text-white text-sm font-bold flex items-center justify-center shrink-0">1</span>
                <p className="text-sm text-gray-700 pt-1">Tap the <Share size={15} className="inline mb-0.5" /> <strong>Share</strong> button at the bottom of Safari</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-gray-900 text-white text-sm font-bold flex items-center justify-center shrink-0">2</span>
                <p className="text-sm text-gray-700 pt-1">Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong></p>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-gray-900 text-white text-sm font-bold flex items-center justify-center shrink-0">3</span>
                <p className="text-sm text-gray-700 pt-1">Tap <strong>Add</strong> — the app will appear on your home screen</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Android install hint */}
      {showAndroidHint && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center" onClick={() => setShowAndroidHint(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div
            className="relative w-full max-w-lg bg-white rounded-t-2xl px-6 pt-5 pb-10 mx-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">Install on Android</h2>
              <button onClick={() => setShowAndroidHint(false)} className="text-gray-400 hover:text-gray-700 p-1">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-gray-900 text-white text-sm font-bold flex items-center justify-center shrink-0">1</span>
                <p className="text-sm text-gray-700 pt-1">Tap the <MoreVertical size={15} className="inline mb-0.5" /> <strong>menu</strong> (three dots) in Chrome&apos;s top-right corner</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-gray-900 text-white text-sm font-bold flex items-center justify-center shrink-0">2</span>
                <p className="text-sm text-gray-700 pt-1">Tap <strong>&ldquo;Add to Home screen&rdquo;</strong></p>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-gray-900 text-white text-sm font-bold flex items-center justify-center shrink-0">3</span>
                <p className="text-sm text-gray-700 pt-1">Tap <strong>Add</strong> — the app icon will appear on your home screen</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-100 flex">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`relative flex-1 flex flex-col items-center justify-center py-2.5 gap-1 transition-colors ${
                active ? "text-gray-900" : "text-gray-400 hover:text-gray-600"
              }`}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-5 h-0.5 bg-gray-900 rounded-full" />
              )}
              <Icon size={17} strokeWidth={active ? 2.5 : 1.8} />
              <span className={`text-xs ${active ? "font-semibold" : ""}`}>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
