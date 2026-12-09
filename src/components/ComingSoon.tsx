export default function ComingSoon({
  title,
  text,
  phase,
}: {
  title: string;
  text: string;
  phase: string;
}) {
  return (
    <div>
      <h1 className="text-3xl font-bold">{title}</h1>
      <div className="mt-6 rounded-2xl border border-white/10 bg-[#111833] p-8">
        <p className="inline-block rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-xs font-medium text-violet-300">
          Planned for {phase}
        </p>
        <p className="mt-4 text-gray-300">{text}</p>
        <p className="mt-2 text-sm text-gray-500">This section is not built yet.</p>
      </div>
    </div>
  );
}