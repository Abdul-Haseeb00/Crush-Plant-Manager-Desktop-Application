export const StatusBadge = ({ status }) => {
  const styles = {
    active: 'bg-primary/10 text-primary',
    warning: 'bg-error/10 text-error',
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tight ${
        styles[status] || styles.active
      }`}
    >
      {status}
    </span>
  );
};