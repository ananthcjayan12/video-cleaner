import { useEffect, useState } from 'react';
import { api, type ClinicDoctorOption } from '../api';

/**
 * Who speaks this reel, for an account with two doctors (Roots & Co, owner 2026-12-21: "By topic"). With a script the
 * topic picks the doctor and one tap changes it; for an uploaded video the person says who is in it. Every other
 * account has no list, so nothing shows.
 */
export function useDoctors(account?: string) {
  const [doctors, setDoctors] = useState<ClinicDoctorOption[]>([]);
  useEffect(() => { let live = true; setDoctors([]); void api.clinicDoctors(account).then((r) => { if (live) setDoctors(r.doctors); }).catch(() => undefined); return () => { live = false; }; }, [account]);
  return doctors;
}
export function DoctorPick({ doctors, value, onPick, label, hint, waiting }: { doctors: ClinicDoctorOption[]; value?: string; onPick: (id: string) => void; label: string; hint?: string; waiting?: boolean }) {
  if (doctors.length < 2) return null;
  return (
    <div className="pr-field" role="group" aria-label={label}>{label}
      <div className="pr-chips">{doctors.map((doctor) => (
        <button key={doctor.id} type="button" aria-pressed={value === doctor.id} className={`pr-chip${value === doctor.id ? ' on' : ''}`} onClick={() => onPick(doctor.id)}>{doctor.short}</button>
      ))}</div>
      {(waiting || hint) && <small>{waiting ? 'Choosing from the topic…' : hint}</small>}
    </div>
  );
}
