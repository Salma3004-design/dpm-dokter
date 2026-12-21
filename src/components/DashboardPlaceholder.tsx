import type { User } from "@/domain/User";

const LABEL = { admin: "Admin", dokter: "Dokter", pasien: "Pasien" } as const;

export function DashboardPlaceholder({ user, tahap, daftar }: { user: User; tahap: string; daftar: string[] }) {
  return (
    <div>
      <h1 className="text-4xl text-sage-800">Selamat datang, {user.name}</h1>
      <p className="mt-2 text-lg text-sage-700">
        Anda masuk sebagai <strong>{LABEL[user.role]}</strong> ({user.email}).
      </p>
      <div className="mt-10 rounded-2xl bg-sage-100 p-8">
        <h2 className="text-2xl text-sage-800">Segera hadir di {tahap}</h2>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sage-900">
          {daftar.map((d) => <li key={d}>{d}</li>)}
        </ul>
      </div>
    </div>
  );
}
