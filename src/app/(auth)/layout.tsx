export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#000f1f] bg-gradient-to-tr from-navy-950 via-navy-900 to-brand-900 relative overflow-hidden">
      {/* Decorative premium glow elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Main radial glow centered */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-brand-500/15 blur-[120px]" />
        
        {/* Secondary subtle glows */}
        <div className="absolute -top-40 -right-40 h-[450px] w-[450px] rounded-full bg-brand-400/10 blur-[100px]" />
        <div className="absolute -bottom-40 -left-40 h-[450px] w-[450px] rounded-full bg-indigo-500/10 blur-[100px]" />
        
        {/* Very subtle warm light accent */}
        <div className="absolute top-1/4 right-1/4 h-[300px] w-[300px] rounded-full bg-gold-500/5 blur-[90px]" />
      </div>
      
      {/* Container adapts width to support 2-column on desktop */}
      <div className="relative z-10 w-full max-w-md md:max-w-5xl px-4 py-8">
        {children}
      </div>
    </div>
  );
}
