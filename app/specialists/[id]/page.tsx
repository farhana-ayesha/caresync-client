import type { Metadata } from "next";
import { DoctorProfile } from "@/components/catalog/doctor-profile";

export const metadata: Metadata = {
  title: "Specialist Profile",
  description:
    "View a specialist's qualifications, experience, chamber details and consultation fee, then book an appointment on CareSync.",
};

export default async function DoctorProfilePage({
  params,
}: PageProps<"/specialists/[id]">) {
  const { id } = await params;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <DoctorProfile doctorId={id} />
    </div>
  );
}
