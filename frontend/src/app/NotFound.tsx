export function NotFound({ path }: { path: string }) {
  return (
    <main className="grid h-full place-items-center p-6">
      <div className="w-full max-w-md rounded-qt border border-line bg-pane p-4 text-[13px]">
        <p className="text-muted">
          <span className="text-psi-re">qts</span>:~$ open {path}
        </p>
        <p className="mt-1 text-fail">404: no such path</p>
        <p className="mt-3 text-muted">
          The simulator lives at the root.{' '}
          <a href="/" className="text-psi-re underline">
            cd /
          </a>
        </p>
      </div>
    </main>
  );
}
