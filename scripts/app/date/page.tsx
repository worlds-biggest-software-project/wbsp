// @wbsp-override
export default function DatePage() {
  const now = new Date();
  const formatted = now.toLocaleDateString("en-AU", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 dark:bg-black">
      <p className="text-3xl font-semibold text-black dark:text-zinc-50">{formatted}</p>
    </div>
  );
}
