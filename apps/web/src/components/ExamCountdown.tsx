import { useEffect, useState } from "react";

type Props = { examName: string; examDate: string };

function remaining(target: number): string {
  const milliseconds = Math.max(0, target - Date.now());
  const days = Math.floor(milliseconds / 86_400_000);
  const hours = Math.floor((milliseconds % 86_400_000) / 3_600_000);
  const minutes = Math.floor((milliseconds % 3_600_000) / 60_000);
  return `${days}d ${hours}h ${minutes}m`;
}

export function ExamCountdown({ examName, examDate }: Props) {
  const target = new Date(examDate).getTime();
  const [timeLeft, setTimeLeft] = useState(() => remaining(target));
  useEffect(() => {
    const timer = window.setInterval(() => setTimeLeft(remaining(target)), 60_000);
    return () => window.clearInterval(timer);
  }, [target]);
  return (
    <div className="rounded-xl bg-teal-900 p-5 text-white">
      <p className="text-sm text-teal-100">Countdown to {examName}</p>
      <p className="mt-1 text-2xl font-bold">{timeLeft}</p>
      <p className="mt-1 text-xs text-teal-100">{new Date(examDate).toLocaleDateString()}</p>
    </div>
  );
}
