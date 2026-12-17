import NavBawah from "@/components/nav-bawah";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px] md:max-w-3xl md:px-6 lg:max-w-5xl">
      <main className="pb-[calc(7rem+env(safe-area-inset-bottom))] md:pt-2">
        {children}
      </main>
      <NavBawah />
    </div>
  );
}
