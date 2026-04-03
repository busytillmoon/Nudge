type Props = {
  children: React.ReactNode;
  className?: string;
};

function FormCard({
  children,
  className = "",
}: Props) {
  return (
    <div className={`rounded-lg bg-primary-card border border-neutral-border p-4  md:p-6 ${className}`}>
      {children}
    </div>
  );
}

export { FormCard }
