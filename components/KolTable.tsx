const KolTableContent = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-dark-alpha-secondary rounded-lg border border-dark-secondary overflow-hidden">
    <div className="max-h-[300px] overflow-y-auto">{children}</div>
  </div>
);

const KolTableFooter = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-dark-alpha-tertiary p-3 border-t border-dark-secondary">
    {children}
  </div>
);

export { KolTableContent, KolTableFooter }
