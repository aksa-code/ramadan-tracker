import NavBawah from "@/components/nav-bawah";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh w-full">
      <NavBawah />
      <main className="mx-auto w-full max-w-[1200px] pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:pb-10 lg:px-12">
        {children}
      </main>
    </div>
  );
}
