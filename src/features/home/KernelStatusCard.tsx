export function KernelStatusCard() {
  return (
    <div className="card">
      <h2>Kernel client prêt</h2>
      <p>Base URL: <code>{process.env.NEXT_PUBLIC_API_URL}</code></p>
      <p>Services déclarés: <code>auth,file,notification</code></p>
    </div>
  );
}
