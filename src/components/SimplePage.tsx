import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import type { ReactNode } from "react";

export default function SimplePage({
  title,
  subtitle,
  path,
  children,
}: {
  title: string;
  subtitle?: string;
  path: string;
  children: ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Breadcrumbs
          items={[
            { name: "Inicio", href: "/" },
            { name: title, href: path },
          ]}
        />
        <div className="rounded-3xl border border-[#e7dfd3] bg-white p-6 sm:p-10 shadow-sm">
          <h1 className="text-2xl sm:text-4xl font-black text-stone-900 tracking-tight">{title}</h1>
          {subtitle && (
            <p className="mt-3 text-base text-stone-600 leading-relaxed">{subtitle}</p>
          )}
          <div className="mt-7 article-prose">{children}</div>
        </div>
      </main>
      <Footer />
    </>
  );
}
